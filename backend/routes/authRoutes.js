const express = require("express");

const {
    registerUser,
    loginUser,
    getMe
} = require("../controllers/authController");

const {
    updateProfile,
    changePassword
} = require("../controllers/profileController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile route
router.get("/me", protect, getMe);

// Update customer and seller profile
router.put(
    "/profile",
    protect,
    authorize("customer", "seller"),
    updateProfile
);

// Change customer and seller password
router.put(
    "/change-password",
    protect,
    authorize("customer", "seller"),
    changePassword
);

// Customer-only route
router.get(
    "/customer",
    protect,
    authorize("customer"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome to Customer Dashboard"
        });
    }
);

// Seller-only route
router.get(
    "/seller",
    protect,
    authorize("seller"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome to Seller Dashboard"
        });
    }
);

// Admin-only route
router.get(
    "/admin",
    protect,
    authorize("admin"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome to Admin Dashboard"
        });
    }
);

module.exports = router;