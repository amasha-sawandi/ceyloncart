const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");


// Load environment variables
dotenv.config();

// Initialize Express application
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(express.urlencoded({ extended: true }));

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to CeylonCart API",
        version: "1.0.0"
    });
});

// Health check endpoint
app.get("/api/health", (req, res) => {
    const isConnected = mongoose.connection.readyState === 1;

    res.status(isConnected ? 200 : 503).json({
        success: isConnected,
        status: isConnected ? "UP" : "DOWN",
        service: "CeylonCart Backend",
        database: isConnected ? "Connected" : "Disconnected",
        timestamp: new Date().toISOString()
    });
});

// Server configuration
const PORT = process.env.PORT || 5000;

// Connect database and start server
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`CeylonCart server running on port ${PORT}`);
        console.log(`http://localhost:${PORT}`);
    });
};

startServer();