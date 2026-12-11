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

const {
  getSellerReviews,
  getSellerReviewStats,
  getSellerReviewById
} = require("../controllers/sellerReviewController");

// ==========================================
// PUBLIC REVIEW ROUTES
// ==========================================

router.get(
  "/product/:productId/summary",
  getProductRatingSummary
);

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

router.post(
  "/",
  authorize("customer"),
  createReview
);

router.get(
  "/my-reviews",
  authorize("customer"),
  getMyReviews
);

router.get(
  "/my-reviews/:id",
  authorize("customer"),
  getMyReviewById
);

// ==========================================
// SELLER REVIEW ROUTES
// ==========================================

router.get(
  "/seller/all",
  authorize("seller"),
  getSellerReviews
);

router.get(
  "/seller/stats",
  authorize("seller"),
  getSellerReviewStats
);

router.get(
  "/seller/:id",
  authorize("seller"),
  getSellerReviewById
);

// ==========================================
// ADMIN REVIEW ROUTES
// ==========================================

router.get(
  "/admin/all",
  authorize("admin"),
  getAdminReviews
);

router.get(
  "/admin/stats",
  authorize("admin"),
  getAdminReviewStats
);

router.get(
  "/admin/:id",
  authorize("admin"),
  getAdminReviewById
);

router.patch(
  "/admin/:id/moderate",
  authorize("admin"),
  moderateReview
);

router.delete(
  "/admin/:id",
  authorize("admin"),
  removeAdminReview
);

// ==========================================
// CUSTOMER UPDATE & DELETE
// ==========================================

router.put(
  "/:id",
  authorize("customer"),
  updateReview
);

router.delete(
  "/:id",
  authorize("customer"),
  deleteReview
);

module.exports = router;