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

const {
  getSellerPayments,
  getSellerPaymentById,
  getSellerPaymentStats
} = require("../controllers/sellerPaymentController");

// ==========================================
// PUBLIC PAYHERE WEBHOOK
// ==========================================

router.post(
  "/payhere/notify",
  handlePayHereNotification
);

// ==========================================
// PROTECTED ROUTES
// ==========================================

router.use(protect);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

router.post(
  "/online/:orderId",
  authorize("customer"),
  initiateOnlinePayment
);

router.get(
  "/my-payments",
  authorize("customer"),
  getMyPayments
);

router.get(
  "/my-payments/:id",
  authorize("customer"),
  getMyPaymentById
);

// ==========================================
// SELLER ROUTES
// ==========================================

router.get(
  "/seller/all",
  authorize("seller"),
  getSellerPayments
);

router.get(
  "/seller/stats",
  authorize("seller"),
  getSellerPaymentStats
);

router.get(
  "/seller/:id",
  authorize("seller"),
  getSellerPaymentById
);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.get(
  "/admin/all",
  authorize("admin"),
  getAdminPayments
);

router.get(
  "/admin/stats",
  authorize("admin"),
  getAdminPaymentStats
);

router.patch(
  "/admin/cod/:orderId/:sellerOrderId/confirm",
  authorize("admin"),
  confirmCODPayment
);

router.get(
  "/admin/:id",
  authorize("admin"),
  getAdminPaymentById
);

module.exports = router;