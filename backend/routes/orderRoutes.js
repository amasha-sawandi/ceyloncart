const express = require("express");

const {
  createOrder,
  getMyOrders,
  getMyOrderById,
  getMyOrderStats,
  getSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
  getSellerOrderStats,
  getAdminOrders,
  getAdminOrderById,
  getAdminOrderStats,
  cancelSellerOrder
} = require("../controllers/orderController");

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const router = express.Router();

// Authentication required for all order routes
router.use(protect);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

// Create order from shopping cart
router.post(
  "/",
  authorize("customer"),
  createOrder
);

// Get customer order history
router.get(
  "/my-orders",
  authorize("customer"),
  getMyOrders
);

// Get customer order statistics
router.get(
  "/my-orders/stats",
  authorize("customer"),
  getMyOrderStats
);

// Get individual customer order
router.get(
  "/my-orders/:id",
  authorize("customer"),
  getMyOrderById
);

// Cancel customer seller order
router.patch(
  "/my-orders/:id/:sellerOrderId/cancel",
  authorize("customer"),
  cancelSellerOrder
);

// ==========================================
// SELLER ROUTES
// ==========================================

// Get seller orders
router.get(
  "/seller/orders",
  authorize("seller"),
  getSellerOrders
);

// Get seller order statistics
router.get(
  "/seller/stats",
  authorize("seller"),
  getSellerOrderStats
);

// Get individual seller order
router.get(
  "/seller/orders/:id",
  authorize("seller"),
  getSellerOrderById
);

// Update seller order status
router.patch(
  "/seller/orders/:id/:sellerOrderId/status",
  authorize("seller"),
  updateSellerOrderStatus
);

// Cancel seller order
router.patch(
  "/seller/orders/:id/:sellerOrderId/cancel",
  authorize("seller"),
  cancelSellerOrder
);

// ==========================================
// ADMIN ROUTES
// ==========================================

// Get all platform orders
router.get(
  "/admin/all",
  authorize("admin"),
  getAdminOrders
);

// Get platform order statistics
router.get(
  "/admin/stats",
  authorize("admin"),
  getAdminOrderStats
);

// Get individual order
router.get(
  "/admin/:id",
  authorize("admin"),
  getAdminOrderById
);

// Cancel any eligible seller order
router.patch(
  "/admin/:id/:sellerOrderId/cancel",
  authorize("admin"),
  cancelSellerOrder
);

module.exports = router;