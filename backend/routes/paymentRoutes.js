const express = require("express");

const router = express.Router();

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const {
  confirmCODPayment,
  initiateOnlinePayment,
  handlePayHereNotification,
  getMyPayments,
  getMyPaymentById,
  getAdminPayments,
  getAdminPaymentById,
  getAdminPaymentStats
} = require("../controllers/paymentController");

// ==========================================
// PUBLIC PAYHERE WEBHOOK
// ==========================================

// PayHere server notifications do not use JWT.
// Authentication is handled by signature verification.

router.post(
  "/payhere/notify",
  handlePayHereNotification
);

// ==========================================
// PROTECTED ROUTES
// ==========================================

router.use(protect);

// ==========================================
// CUSTOMER PAYMENT ROUTES
// ==========================================

// Initiate online payment
router.post(
  "/online/:orderId",
  authorize("customer"),
  initiateOnlinePayment
);

// Get customer payment history
router.get(
  "/my-payments",
  authorize("customer"),
  getMyPayments
);

// Get customer payment details
router.get(
  "/my-payments/:id",
  authorize("customer"),
  getMyPaymentById
);

// ==========================================
// ADMIN PAYMENT ROUTES
// ==========================================

// Get all payments
router.get(
  "/admin/all",
  authorize("admin"),
  getAdminPayments
);

// Get payment statistics
router.get(
  "/admin/stats",
  authorize("admin"),
  getAdminPaymentStats
);

// Confirm Cash on Delivery payment
router.patch(
  "/admin/cod/:orderId/:sellerOrderId/confirm",
  authorize("admin"),
  confirmCODPayment
);

// Get payment details
router.get(
  "/admin/:id",
  authorize("admin"),
  getAdminPaymentById
);

module.exports = router;