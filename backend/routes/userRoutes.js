const express = require("express");

const {
    getAllUsers,
    getUserStats,
    getUserById,
    updateUserStatus
} = require("../controllers/adminUserController");

const {
    protect
} = require("../middleware/authMiddleware");

const {
    authorize
} = require("../middleware/roleMiddleware");

const router = express.Router();

// All routes require administrator access
router.use(protect, authorize("admin"));

// Get all users
router.get("/admin/all", getAllUsers);

// Get user statistics
router.get("/admin/stats", getUserStats);

// Get individual user details
router.get("/admin/:id", getUserById);

// Activate or deactivate user
router.patch(
    "/admin/:id/status",
    updateUserStatus
);

module.exports = router;