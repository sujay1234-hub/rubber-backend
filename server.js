const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = 5000;

// ================== Middleware ==================
app.use(cors());
app.use(express.json());
mongoose.set("strictQuery", false);

// ================== MongoDB Connection ==================
  mongoose.connect(
  "mongodb+srv://admin:Admin123@rubber.7rgyv4g.mongodb.net/rubberDB?retryWrites=true&w=majority&serverSelectionTimeoutMS=5000"
)

  mongoose.connection.on("connected", () => {
  console.log("🟢 Mongoose connected to DB");
});

mongoose.connection.on("error", (err) => {
  console.error("🔴 Mongoose connection error:", err);
});


// ================== Schemas ==================

// 🔹 Latest price schema
const PriceSchema = new mongoose.Schema({
  shreepur: { sundry: Number, smoke: Number },
  fatikroy: { sundry: Number, smoke: Number },
  sarda: { sundry: Number, smoke: Number },
  kumarghat: { sundry: Number, smoke: Number },
  kanchanbari: { sundry: Number, smoke: Number },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const Price = mongoose.model("Price", PriceSchema);

// 🔹 Price history schema (FOR GRAPH)
const HistorySchema = new mongoose.Schema({
  city: String,   // shreepur, fatikroy...
  type: String,   // sundry or smoke
  price: Number,
  date: {
    type: Date,
    default: Date.now,
  },
});

const History = mongoose.model("History", HistorySchema);

// ================== Routes ==================

// ✅ GET latest prices (used by rubber.html & admin.html)
app.get("/api/prices", async (req, res) => {
  try {
    const prices = await Price.findOne().sort({ updatedAt: -1 });

    if (!prices) {
      return res.json({
        shreepur: { sundry: 0, smoke: 0 },
        fatikroy: { sundry: 0, smoke: 0 },
        sarda: { sundry: 0, smoke: 0 },
        kumarghat: { sundry: 0, smoke: 0 },
        kanchanbari: { sundry: 0, smoke: 0 },
        updatedAt: null,
      });
    }

    res.json({
      shreepur: prices.shreepur,
      fatikroy: prices.fatikroy,
      sarda: prices.sarda,
      kumarghat: prices.kumarghat,
      kanchanbari: prices.kanchanbari,
      updatedAt: prices.updatedAt,
    });

  } catch (err) {
    console.error("GET prices error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ POST prices (admin panel)
// ALSO saves history automatically (FOR GRAPH)
app.post("/api/prices", async (req, res) => {
  try {
    // Save latest prices
    const newPrices = new Price(req.body);
    await newPrices.save();

    // 🔥 Save history for each city & type
    for (const city of Object.keys(req.body)) {
      for (const type of ["sundry", "smoke"]) {
        await History.create({
          city,
          type,
          price: req.body[city][type],
        });
      }
    }

    res.json({
      success: true,
      message: "Prices & history saved successfully",
    });
  } catch (err) {
    console.error("POST prices error:", err);
    res.status(500).json({ error: "Failed to save prices" });
  }
});

// ✅ GET history (used for graph)
app.get("/api/history", async (req, res) => {
  const { city, type } = req.query;

  if (!city || !type) {
    return res.status(400).json({ error: "city and type required" });
  }

  try {
    const history = await History.find({ city, type })
      .sort({ date: 1 })
      .limit(60); // last 60 records

    res.json(history);
  } catch (err) {
    console.error("GET history error:", err);
    res.status(500).json({ error: "History fetch failed" });
  }
});

// ================== Start Server ==================
app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
});
