import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const bundles = {
  b1: { name: "150MB (1 day)", price: 1.5 },
  b2: { name: "500MB (3 days)", price: 3.5 },
  b3: { name: "1.5GB (7 days)", price: 7.0 },
  b4: { name: "3GB (14 days)", price: 12.0 },
  b5: { name: "5GB (30 days)", price: 18.0 }
};

// -------- PAYSTACK PAYMENT INITIALIZATION --------
app.post("/api/pay", async (req, res) => {
  const { phone, bundleId, qty } = req.body;

  if(!bundles[bundleId]) return res.status(400).json({success:false, message:"Invalid bundle"});

  const amount = bundles[bundleId].price * qty * 100; // in pesewas

  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: "customer@example.com",
        amount,
        currency: "GHS",
        callback_url: "http://localhost:5500/frontend/payment-success.html", // frontend page
        metadata: { bundleId, qty, phone }
      },
      { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } }
    );

    return res.json({
      success: true,
      authorization_url: response.data.data.authorization_url,
      reference: response.data.data.reference,
      amount
    });

  } catch(err) {
    console.log(err.response?.data);
    return res.status(500).json({success:false, message:"Payment initialization failed"});
  }
});

// -------- VERIFY PAYMENT --------
app.get("/api/verify", async (req,res)=>{
  const { reference } = req.query;
  if(!reference) return res.status(400).json({success:false,message:"No reference"});

  try{
    const result = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`,{
      headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`}
    });

    if(result.data.data.status!=="success")
      return res.json({success:false, message:"Payment not successful"});

    // Simulate data delivery (replace with Hubtel API later)
    await new Promise(r=>setTimeout(r,800));

    return res.json({success:true, reference, message:"Data delivered ✅"});
  }catch(err){
    console.log(err.response?.data);
    return res.status(500).json({success:false,message:"Verification failed"});
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log("✅ Backend running on port "+PORT));