const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();
const cors = require('cors');
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");

const app = express();

// Middleware
app.use(express.json());
// Enable CORS for frontend development
app.use(cors());

// Serve product photos (local cache) — works even without Vite dev server
app.use('/products/photos', express.static(path.join(__dirname, 'frontend/public/products/photos')));

// Centralized error handler
const errorHandler = require("./middleware/errorHandler");

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
    console.error("MONGO_URI is not set in .env");
    process.exit(1);
}

mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
})
    .then(() => console.log("MongoDB Connected:", mongoose.connection.name))
    .catch((error) => console.error("MongoDB Error:", error.message));

mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected — auth and data requests may fail until reconnected");
});

// Health check — used to verify backend is running
app.get("/health", (req, res) => {
    const dbState = mongoose.connection.readyState;
    res.json({
        status: "ok",
        db: dbState === 1 ? "connected" : "disconnected"
    });
});

// Minimal Routes for SMARTCART (core features only)
app.use("/products", productRoutes);
app.use("/users", userRoutes);
app.use("/auth", authRoutes);
app.use("/cart", cartRoutes);
app.use("/wishlist", require("./routes/wishlistRoutes"));
app.use("/orders", require("./routes/orderRoutes"));
app.use("/payments", require("./routes/paymentRoutes"));
app.use("/customer", require("./routes/customerRoutes"));
app.use("/seller", require("./routes/sellerRoutes"));
app.use("/admin", require("./routes/adminRoutes"));
app.use("/ai", require("./routes/aiRoutes"));

// error handler should be last
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set in .env");
  process.exit(1);
}

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
