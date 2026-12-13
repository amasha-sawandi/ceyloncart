const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const Payment = require("./models/Payment");
const Review = require("./models/Review");
const mongoose = require("mongoose");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const cartRoutes = require("./routes/cartRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const refundRoutes = require("./routes/refundRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const userRoutes = require("./routes/userRoutes");

// ==========================================
// Load Environment Variables
// ==========================================

dotenv.config();

// ==========================================
// Initialize Express Application
// ==========================================

const app = express();

// ==========================================
// Middleware
// ==========================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// API Routes
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/refunds", refundRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);

// ==========================================
// Root Endpoint
// ==========================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to CeylonCart API",
        version: "1.0.0"
    });
});

// ==========================================
// Health Check Endpoint
// ==========================================

app.get("/api/health", (req, res) => {
    const isConnected =
        mongoose.connection.readyState === 1;

    res.status(isConnected ? 200 : 503).json({
        success: isConnected,
        message: isConnected
            ? "CeylonCart API is running"
            : "Database unavailable",
        database: isConnected
            ? "Connected"
            : "Disconnected",
        timestamp: new Date().toISOString()
    });
});

// ==========================================
// 404 Route Handler
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found"
    });
});

// ==========================================
// Global Error Handler
// ==========================================

app.use((err, req, res, next) => {
    console.error("Server error:", err.message);

    const status = err.status === 400 ? 400 : 500;

    res.status(status).json({
        success: false,
        message: status === 400
            ? "Invalid request"
            : "Internal server error"
    });
});

// ==========================================
// Start Server
// ==========================================

const PORT = process.env.PORT || 5001;

const startServer = async () => {
    try {
        await connectDB();

        await Payment.createIndexes();
        await Review.createIndexes();

        app.listen(PORT, () => {
            console.log(
                `CeylonCart server running on port ${PORT}`
            );

            console.log(`http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error(
            "Failed to start server:",
            error.message
        );

        process.exit(1);
    }
};

startServer();