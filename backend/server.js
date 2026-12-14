require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const Payment = require("./models/Payment");
const Review = require("./models/Review");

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

const app = express();

const isProduction = process.env.NODE_ENV === "production";

// ==========================================
// Security Configuration
// ==========================================

app.disable("x-powered-by");

app.use(helmet({
    strictTransportSecurity: isProduction ? undefined : false
}));

// ==========================================
// CORS Configuration
// ==========================================

const developmentOrigins = [
    "http://localhost:8081",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:8081",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174"
];

const configuredOrigins = (
    process.env.ALLOWED_ORIGINS || ""
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

const allowedOrigins = new Set([
    ...(!isProduction ? developmentOrigins : []),
    ...configuredOrigins
]);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }

        const error = new Error("Origin not allowed");
        error.status = 403;

        return callback(error);
    },
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ]
}));

// ==========================================
// API Rate Limiting
// ==========================================

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) =>
        req.path === "/health" ||
        req.path === "/payments/payhere/notify",
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later."
    }
});

app.use("/api", apiLimiter);

app.post("/api/auth/login", authLimiter);
app.post("/api/auth/register", authLimiter);
app.put("/api/auth/change-password", authLimiter);

// ==========================================
// Request Body Middleware
// ==========================================

app.use(express.json({
    limit: "100kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "100kb"
}));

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
// Health Check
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
// 404 Handler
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
    if (res.headersSent) {
        return next(err);
    }

    const status = [400, 403, 413, 415].includes(err.status)
        ? err.status
        : 500;

    if (status === 500) {
        console.error("Internal server error");
    }

    const messages = {
        400: "Invalid request",
        403: "Request not allowed",
        413: "Request body is too large",
        415: "Unsupported media type",
        500: "Internal server error"
    };

    res.status(status).json({
        success: false,
        message: messages[status]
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
            console.log("Security middleware enabled");
        });

    } catch (error) {
        console.error(
            "Failed to start server:",
            error.name
        );

        process.exit(1);
    }
};

startServer();
