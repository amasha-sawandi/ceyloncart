const express = require("express");

const router = express.Router();

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const {
  createRefundRequest,
  processRefund,
  confirmManualRefund,
  getPaymentRefunds
} = require("../controllers/refundController");

// ==========================================
// ADMIN ONLY ROUTES
// ==========================================

router.use(
  protect,
  authorize("admin")
);

// ==========================================
// REFUND MANAGEMENT
// ==========================================

// Create refund request
router.post(
  "/:paymentId",
  createRefundRequest
);

// Get all refunds for a payment
router.get(
  "/:paymentId",
  getPaymentRefunds
);

// Start refund processing
router.patch(
  "/:paymentId/:refundId/process",
  processRefund
);

// Confirm manual refund
router.patch(
  "/:paymentId/:refundId/confirm",
  confirmManualRefund
);

module.exports = router;