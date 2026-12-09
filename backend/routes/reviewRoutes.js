const express = require("express");

const router = express.Router();


const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");
const {
  createReview,
  getMyReviews,
  getMyReviewById,
  updateReview,
  deleteReview,
  getProductReviews,
  getProductRatingSummary,
  getAdminReviews,
  getAdminReviewById,
  moderateReview,
  removeAdminReview,
  getAdminReviewStats
} = require("../controllers/reviewController");

// ==========================================
// PUBLIC REVIEW ROUTES
// No authentication required
// ==========================================

// Get product rating summary

router.get(
  "/product/:productId/summary",
  getProductRatingSummary
);

// Get public product reviews

router.get(
  "/product/:productId",
  getProductReviews
);

// ==========================================
// PROTECTED ROUTES
// ==========================================

router.use(protect);

// ==========================================
// CUSTOMER REVIEW ROUTES
// ==========================================

// Create product review

router.post(
  "/",
  authorize("customer"),
  createReview
);

// Get customer reviews

router.get(
  "/my-reviews",
  authorize("customer"),
  getMyReviews
);

// Get customer review by ID

router.get(
  "/my-reviews/:id",
  authorize("customer"),
  getMyReviewById
);

// ==========================================
// ADMIN REVIEW ROUTES
// ==========================================

// Get all reviews

router.get(
  "/admin/all",
  authorize("admin"),
  getAdminReviews
);

// Get review statistics

router.get(
  "/admin/stats",
  authorize("admin"),
  getAdminReviewStats
);

// Get review details

router.get(
  "/admin/:id",
  authorize("admin"),
  getAdminReviewById
);

// Approve or reject review

router.patch(
  "/admin/:id/moderate",
  authorize("admin"),
  moderateReview
);

// Remove review

router.delete(
  "/admin/:id",
  authorize("admin"),
  removeAdminReview
);

// ==========================================
// CUSTOMER UPDATE & DELETE ROUTES
// ==========================================

// Update customer review

router.put(
  "/:id",
  authorize("customer"),
  updateReview
);

// Delete customer review

router.delete(
  "/:id",
  authorize("customer"),
  deleteReview
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;