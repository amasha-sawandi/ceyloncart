const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Category = require("../models/Category");
const User = require("../models/User");

// Shipping fee per seller (LKR)
const SHIPPING_FEE = 350;

// Generate unique order number
const generateOrderNumber = () => {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = crypto
    .randomBytes(8)
    .toString("hex")
    .toUpperCase();

  return `CC-${date}-${random}`;
};

// Validate MongoDB ID
const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// Convert price to minor currency units
const toCents = (amount) => {
  return Math.round(amount * 100);
};

const fromCents = (amount) => {
  return amount / 100;
};

// Create custom error
const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Handle errors
const handleError = (res, error) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (
    error.name === "VersionError" ||
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "Order conflict. Please refresh and try again"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  console.error("Order operation failed:", error.name);

  return res.status(500).json({
    success: false,
    message: "Something went wrong"
  });
};

// Validate shipping address
const validateShippingAddress = (address) => {
  if (
    !address ||
    typeof address !== "object" ||
    Array.isArray(address)
  ) {
    return false;
  }

  const requiredFields = [
    "fullName",
    "phone",
    "addressLine1",
    "city",
    "district",
    "postalCode"
  ];

  for (const field of requiredFields) {
    if (
      typeof address[field] !== "string" ||
      !address[field].trim() ||
      address[field].length > 200
    ) {
      return false;
    }
  }

  if (
    address.addressLine2 !== undefined &&
    (
      typeof address.addressLine2 !== "string" ||
      address.addressLine2.length > 200
    )
  ) {
    return false;
  }

  const phonePattern = /^(?:\+94|0)7\d{8}$/;

  if (!phonePattern.test(address.phone.trim())) {
    return false;
  }

  if (!/^\d{5}$/.test(address.postalCode.trim())) {
    return false;
  }

  if (
    address.country !== undefined &&
    address.country !== "Sri Lanka"
  ) {
    return false;
  }

  return true;
};

// ==========================================
// CREATE ORDER FROM SHOPPING CART
// ==========================================

const createOrder = async (req, res) => {
  const {
    shippingAddress,
    paymentMethod = "cod",
    notes = ""
  } = req.body || {};

  // Validate shipping address
  if (!validateShippingAddress(shippingAddress)) {
    return res.status(400).json({
      success: false,
      message: "Invalid or incomplete shipping address"
    });
  }

  // Only COD until payment gateway integration
  if (paymentMethod !== "cod") {
    return res.status(400).json({
      success: false,
      message: "Only Cash on Delivery is currently supported"
    });
  }

  // Validate order notes
  if (
    typeof notes !== "string" ||
    notes.length > 500
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid order notes"
    });
  }

  let session;
  let createdOrder;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // 1. Retrieve customer's cart
      const cart = await Cart.findOne({
        customer: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        throw createError(
          "Your shopping cart is empty",
          400
        );
      }

      // Group products by seller
      const sellerGroups = new Map();

      let orderSubtotalCents = 0;

      // 2. Validate each cart item
      for (const cartItem of cart.items) {
        const quantity = cartItem.quantity;

        if (
          !Number.isSafeInteger(quantity) ||
          quantity < 1
        ) {
          throw createError(
            "Invalid product quantity in cart",
            400
          );
        }

        const product = await Product.findOne({
          _id: cartItem.product,
          isActive: true,
          status: "approved"
        }).session(session);

        if (!product) {
          throw createError(
            "A product in your cart is no longer available",
            400
          );
        }

        // Validate category
        const category = await Category.exists({
          _id: product.category,
          isActive: true
        }).session(session);

        if (!category) {
          throw createError(
            `${product.name} is no longer available`,
            400
          );
        }

        // Validate seller
        const seller = await User.exists({
          _id: product.seller,
          role: "seller",
          isActive: true
        }).session(session);

        if (!seller) {
          throw createError(
            `Seller for ${product.name} is unavailable`,
            400
          );
        }

        // Validate stock
        if (product.stock < quantity) {
          throw createError(
            `Insufficient stock for ${product.name}`,
            400
          );
        }

        // 3. Calculate current selling price
        const unitPrice =
          product.discountPrice ?? product.price;

        const unitPriceCents = toCents(unitPrice);

        const itemTotalCents =
          unitPriceCents * quantity;

        if (
          !Number.isSafeInteger(unitPriceCents) ||
          unitPriceCents < 0 ||
          !Number.isSafeInteger(itemTotalCents)
        ) {
          throw createError(
            "Invalid product price",
            400
          );
        }

        const sellerId = product.seller.toString();

        // 4. Create seller group
        if (!sellerGroups.has(sellerId)) {
          sellerGroups.set(sellerId, {
            seller: product.seller,
            items: [],
            subtotalCents: 0
          });
        }

        const sellerGroup =
          sellerGroups.get(sellerId);

        // Save product snapshot
        sellerGroup.items.push({
          product: product._id,
          name: product.name,
          image: product.images?.[0] || "",
          sku: product.sku,
          quantity,
          unitPrice: fromCents(unitPriceCents),
          totalPrice: fromCents(itemTotalCents)
        });

        sellerGroup.subtotalCents += itemTotalCents;

        orderSubtotalCents += itemTotalCents;

        // 5. Atomically reduce product stock
        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            isActive: true,
            status: "approved",
            stock: { $gte: quantity }
          },
          {
            $inc: {
              stock: -quantity
            }
          },
          {
            session
          }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw createError(
            `Stock changed for ${product.name}. Please try again`,
            409
          );
        }
      }

      // 6. Prepare seller orders
      const sellerOrders = [];

      let totalShippingCents = 0;

      const shippingFeeCents =
        toCents(SHIPPING_FEE);

      for (const group of sellerGroups.values()) {
        sellerOrders.push({
          seller: group.seller,
          items: group.items,
          subtotal: fromCents(group.subtotalCents),
          shippingFee: SHIPPING_FEE,

          totalAmount: fromCents(
            group.subtotalCents + shippingFeeCents
          ),

          status: "pending"
        });

        totalShippingCents += shippingFeeCents;
      }

      // 7. Calculate final order amount
      const totalAmountCents =
        orderSubtotalCents + totalShippingCents;

      if (!Number.isSafeInteger(totalAmountCents)) {
        throw createError(
          "Order total exceeds supported amount",
          400
        );
      }

      // 8. Create main order
      const order = new Order({
        orderNumber: generateOrderNumber(),

        customer: req.user._id,

        sellerOrders,

        shippingAddress: {
          fullName: shippingAddress.fullName.trim(),
          phone: shippingAddress.phone.trim(),
          addressLine1:
            shippingAddress.addressLine1.trim(),
          addressLine2:
            shippingAddress.addressLine2?.trim() || "",
          city: shippingAddress.city.trim(),
          district: shippingAddress.district.trim(),
          postalCode: shippingAddress.postalCode.trim(),
          country: "Sri Lanka"
        },

        subtotal: fromCents(orderSubtotalCents),

        shippingFee: fromCents(totalShippingCents),

        totalAmount: fromCents(totalAmountCents),

        currency: "LKR",

        paymentMethod,

        paymentStatus: "pending",

        status: "pending",

        notes: notes.trim()
      });

      await order.save({ session });

      // 9. Clear customer's cart
      cart.items = [];

      await cart.save({ session });

      createdOrder = order;
    });

    // Return only after successful transaction
    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: createdOrder
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// GET CUSTOMER ORDER HISTORY
// ==========================================

const getMyOrders = async (req, res) => {
  try {
    const {
      status,
      page = "1",
      limit = "10"
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    // Validate pagination
    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters"
      });
    }

    // Only retrieve logged-in customer's orders
    const filter = {
      customer: req.user._id
    };

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "partially_shipped",
      "shipped",
      "partially_delivered",
      "delivered",
      "partially_cancelled",
      "cancelled",
      "completed"
    ];

    // Filter by order status
    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status"
        });
      }

      filter.status = status;
    }

    const skip =
      (pageNumber - 1) * limitNumber;

    const [orders, totalOrders] =
      await Promise.all([
        Order.find(filter)
          .populate(
            "sellerOrders.seller",
            "name profileImage"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(skip)
          .limit(limitNumber)
          .lean(),

        Order.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,

      count: orders.length,

      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalOrders / limitNumber
        ),
        totalOrders,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalOrders,
        hasPreviousPage: pageNumber > 1
      },

      orders
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET CUSTOMER ORDER BY ID
// ==========================================

const getMyOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const order = await Order.findOne({
      _id: id,
      customer: req.user._id
    })
      .populate(
        "sellerOrders.seller",
        "name profileImage"
      )
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    return res.status(200).json({
      success: true,
      order
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET CUSTOMER ORDER STATISTICS
// ==========================================

const getMyOrderStats = async (req, res) => {
  try {
    const results = await Order.aggregate([
      {
        $match: {
          customer: req.user._id
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      totalOrders: 0,
      pending: 0,
      confirmed: 0,
      processing: 0,
      partially_shipped: 0,
      shipped: 0,
      partially_delivered: 0,
      delivered: 0,
      partially_cancelled: 0,
      cancelled: 0,
      completed: 0
    };

    for (const result of results) {
      stats.totalOrders += result.count;

      if (
        Object.prototype.hasOwnProperty.call(
          stats,
          result._id
        )
      ) {
        stats[result._id] = result.count;
      }
    }

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Export controllers
// ==========================================
// CALCULATE MAIN ORDER STATUS
// ==========================================

const calculateOrderStatus = (sellerOrders) => {
  const statuses = sellerOrders.map(
    order => order.status
  );

  if (statuses.every(s => s === "cancelled")) {
    return "cancelled";
  }

  const activeStatuses = statuses.filter(
    s => s !== "cancelled"
  );

  if (statuses.includes("cancelled")) {
    return "partially_cancelled";
  }

  if (activeStatuses.every(s => s === "delivered")) {
    return "delivered";
  }

  if (activeStatuses.includes("delivered")) {
    return "partially_delivered";
  }

  if (activeStatuses.every(s => s === "shipped")) {
    return "shipped";
  }

  if (activeStatuses.includes("shipped")) {
    return "partially_shipped";
  }

  if (activeStatuses.includes("processing")) {
    return "processing";
  }

  if (activeStatuses.every(s => s === "confirmed")) {
    return "confirmed";
  }

  return "pending";
};

// ==========================================
// FORMAT SELLER ORDER RESPONSE
// ==========================================

const formatSellerOrder = (order, sellerId) => {
  const sellerOrders = order.sellerOrders.filter(
    item => item.seller.toString() === sellerId.toString()
  );

  return {
    id: order._id,
    orderNumber: order.orderNumber,
    shippingAddress: order.shippingAddress,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    sellerOrders,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
};

// ==========================================
// GET SELLER ORDERS
// ==========================================

const getSellerOrders = async (req, res) => {
  try {
    const {
      status,
      page = "1",
      limit = "10"
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters"
      });
    }

    const sellerFilter = {
      seller: req.user._id
    };

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled"
    ];

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid seller order status"
        });
      }

      sellerFilter.status = status;
    }

    const filter = {
      sellerOrders: {
        $elemMatch: sellerFilter
      }
    };

    const [orders, totalOrders] =
      await Promise.all([
        Order.find(filter)
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip((pageNumber - 1) * limitNumber)
          .limit(limitNumber)
          .lean(),

        Order.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,
      count: orders.length,

      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalOrders / limitNumber
        ),
        totalOrders,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalOrders,
        hasPreviousPage: pageNumber > 1
      },

      orders: orders.map(order =>
        formatSellerOrder(order, req.user._id)
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER ORDER BY ID
// ==========================================

const getSellerOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const order = await Order.findOne({
      _id: id,
      "sellerOrders.seller": req.user._id
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    return res.status(200).json({
      success: true,
      order: formatSellerOrder(
        order,
        req.user._id
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// UPDATE SELLER ORDER STATUS
// ==========================================

const updateSellerOrderStatus = async (req, res) => {
  try {
    const { id, sellerOrderId } = req.params;

    const {
      status,
      trackingNumber
    } = req.body || {};

    if (
      !isValidId(id) ||
      !isValidId(sellerOrderId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const allowedStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status"
      });
    }

    const order = await Order.findOne({
      _id: id,
      sellerOrders: {
        $elemMatch: {
          _id: sellerOrderId,
          seller: req.user._id
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Seller order not found"
      });
    }

    const sellerOrder =
      order.sellerOrders.id(sellerOrderId);

    // Allowed status transitions
    const allowedTransitions = {
      pending: ["confirmed"],
      confirmed: ["processing"],
      processing: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: []
    };

    const nextStatuses =
      allowedTransitions[sellerOrder.status] || [];

    if (!nextStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          `Cannot change status from ${sellerOrder.status} to ${status}`
      });
    }

    // Tracking number is required when shipping
    if (status === "shipped") {
      if (
        typeof trackingNumber !== "string" ||
        !trackingNumber.trim() ||
        trackingNumber.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid tracking number is required"
        });
      }

      sellerOrder.trackingNumber =
        trackingNumber.trim();

      sellerOrder.shippedAt = new Date();
    }

    if (status === "delivered") {
      sellerOrder.deliveredAt = new Date();
    }

    sellerOrder.status = status;

    // Recalculate main order status
    order.status = calculateOrderStatus(
      order.sellerOrders
    );

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order: formatSellerOrder(
        order.toObject(),
        req.user._id
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER ORDER STATISTICS
// ==========================================

const getSellerOrderStats = async (req, res) => {
  try {
    const results = await Order.aggregate([
      {
        $match: {
          "sellerOrders.seller": req.user._id
        }
      },
      {
        $unwind: "$sellerOrders"
      },
      {
        $match: {
          "sellerOrders.seller": req.user._id
        }
      },
      {
        $group: {
          _id: "$sellerOrders.status",

          count: {
            $sum: 1
          },

          totalAmount: {
            $sum: "$sellerOrders.totalAmount"
          }
        }
      }
    ]);

    const stats = {
      totalOrders: 0,
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      deliveredOrderValue: 0
    };

    for (const result of results) {
      stats.totalOrders += result.count;

      if (
        Object.prototype.hasOwnProperty.call(
          stats,
          result._id
        )
      ) {
        stats[result._id] = result.count;
      }

      if (result._id === "delivered") {
        stats.deliveredOrderValue =
          fromCents(toCents(result.totalAmount));
      }
    }

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Export controllers
// ==========================================
// GET ALL ORDERS - ADMIN
// ==========================================

const getAdminOrders = async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      paymentMethod,
      customer,
      seller,
      search,
      page = "1",
      limit = "20"
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    // Validate pagination
    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters"
      });
    }

    const filter = {};

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "partially_shipped",
      "shipped",
      "partially_delivered",
      "delivered",
      "partially_cancelled",
      "cancelled",
      "completed"
    ];

    const allowedPaymentStatuses = [
      "pending",
      "paid",
      "failed",
      "partially_refunded",
      "refunded"
    ];

    // Filter by order status
    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status"
        });
      }

      filter.status = status;
    }

    // Filter by payment status
    if (paymentStatus !== undefined) {
      if (
        !allowedPaymentStatuses.includes(paymentStatus)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status"
        });
      }

      filter.paymentStatus = paymentStatus;
    }

    // Filter by payment method
    if (paymentMethod !== undefined) {
      if (!["cod", "card"].includes(paymentMethod)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment method"
        });
      }

      filter.paymentMethod = paymentMethod;
    }

    // Filter by customer
    if (customer !== undefined) {
      if (!isValidId(customer)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer ID"
        });
      }

      filter.customer = customer;
    }

    // Filter by seller
    if (seller !== undefined) {
      if (!isValidId(seller)) {
        return res.status(400).json({
          success: false,
          message: "Invalid seller ID"
        });
      }

      filter["sellerOrders.seller"] = seller;
    }

    // Search by order number
    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        !search.trim() ||
        search.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid search parameter"
        });
      }

      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.orderNumber = {
        $regex: escapedSearch,
        $options: "i"
      };
    }

    const [orders, totalOrders] =
      await Promise.all([
        Order.find(filter)
          .populate(
            "customer",
            "name email phone"
          )
          .populate(
            "sellerOrders.seller",
            "name email"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(
            (pageNumber - 1) * limitNumber
          )
          .limit(limitNumber)
          .lean(),

        Order.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,

      count: orders.length,

      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalOrders / limitNumber
        ),
        totalOrders,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalOrders,
        hasPreviousPage: pageNumber > 1
      },

      orders
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ORDER BY ID - ADMIN
// ==========================================

const getAdminOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const order = await Order.findById(id)
      .populate(
        "customer",
        "name email phone profileImage"
      )
      .populate(
        "sellerOrders.seller",
        "name email phone"
      )
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    return res.status(200).json({
      success: true,
      order
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ADMIN ORDER STATISTICS
// ==========================================

const getAdminOrderStats = async (req, res) => {
  try {
    const results = await Order.aggregate([
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,

                totalOrders: {
                  $sum: 1
                },

                grossOrderValue: {
                  $sum: "$totalAmount"
                }
              }
            }
          ],

          orderStatuses: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 }
              }
            }
          ],

          paymentStatuses: [
            {
              $group: {
                _id: "$paymentStatus",
                count: { $sum: 1 }
              }
            }
          ],

          paymentMethods: [
            {
              $group: {
                _id: "$paymentMethod",
                count: { $sum: 1 }
              }
            }
          ],

          sellerSummary: [
            {
              $unwind: "$sellerOrders"
            },
            {
              $group: {
                _id: "$sellerOrders.status",

                count: {
                  $sum: 1
                },

                totalAmount: {
                  $sum: "$sellerOrders.totalAmount"
                }
              }
            }
          ]
        }
      }
    ]);

    const data = results[0] || {};

    const overview = data.overview?.[0] || {};

    const stats = {
      totalOrders: overview.totalOrders || 0,

      grossOrderValue: fromCents(
        toCents(overview.grossOrderValue || 0)
      ),

      deliveredOrderValue: 0,

      cancelledOrderValue: 0,

      activeOrderValue: 0,

      orderStatuses: {
        pending: 0,
        confirmed: 0,
        processing: 0,
        partially_shipped: 0,
        shipped: 0,
        partially_delivered: 0,
        delivered: 0,
        partially_cancelled: 0,
        cancelled: 0,
        completed: 0
      },

      paymentStatuses: {
        pending: 0,
        paid: 0,
        failed: 0,
        partially_refunded: 0,
        refunded: 0
      },

      paymentMethods: {
        cod: 0,
        card: 0
      },

      sellerOrders: {
        total: 0,
        pending: 0,
        confirmed: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0
      }
    };

    for (const item of data.orderStatuses || []) {
      if (
        Object.prototype.hasOwnProperty.call(
          stats.orderStatuses,
          item._id
        )
      ) {
        stats.orderStatuses[item._id] = item.count;
      }
    }

    for (const item of data.paymentStatuses || []) {
      if (
        Object.prototype.hasOwnProperty.call(
          stats.paymentStatuses,
          item._id
        )
      ) {
        stats.paymentStatuses[item._id] = item.count;
      }
    }

    for (const item of data.paymentMethods || []) {
      if (
        Object.prototype.hasOwnProperty.call(
          stats.paymentMethods,
          item._id
        )
      ) {
        stats.paymentMethods[item._id] = item.count;
      }
    }

    let activeValueCents = 0;

    for (const item of data.sellerSummary || []) {
      stats.sellerOrders.total += item.count;

      if (
        Object.prototype.hasOwnProperty.call(
          stats.sellerOrders,
          item._id
        )
      ) {
        stats.sellerOrders[item._id] = item.count;
      }

      const amountCents = toCents(item.totalAmount);

      if (item._id === "delivered") {
        stats.deliveredOrderValue =
          fromCents(amountCents);
      }

      if (item._id === "cancelled") {
        stats.cancelledOrderValue =
          fromCents(amountCents);
      } else {
        activeValueCents += amountCents;
      }
    }

    stats.activeOrderValue =
      fromCents(activeValueCents);

    return res.status(200).json({
      success: true,
      currency: "LKR",
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Export controllers
// ==========================================
// CANCEL SELLER ORDER & RESTORE STOCK
// ==========================================

const cancelSellerOrder = async (req, res) => {
  const { id, sellerOrderId } = req.params;
  const { reason } = req.body || {};

  // Validate order IDs
  if (
    !isValidId(id) ||
    !isValidId(sellerOrderId)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID"
    });
  }

  // Validate cancellation reason
  if (
    typeof reason !== "string" ||
    !reason.trim() ||
    reason.length > 500
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid cancellation reason is required"
    });
  }

  const role = req.user.role;

  if (!["customer", "seller", "admin"].includes(role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied"
    });
  }

  let session;
  let cancelledOrder;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // 1. Build ownership filter
      const filter = {
        _id: id,
        sellerOrders: {
          $elemMatch: {
            _id: sellerOrderId
          }
        }
      };

      if (role === "customer") {
        filter.customer = req.user._id;
      }

      if (role === "seller") {
        filter.sellerOrders.$elemMatch.seller =
          req.user._id;
      }

      // 2. Retrieve order
      const order = await Order.findOne(
        filter
      ).session(session);

      if (!order) {
        throw createError(
          "Order not found",
          404
        );
      }

      const sellerOrder =
        order.sellerOrders.id(sellerOrderId);

      if (!sellerOrder) {
        throw createError(
          "Seller order not found",
          404
        );
      }

      // 3. Prevent duplicate cancellation
      if (sellerOrder.status === "cancelled") {
        throw createError(
          "Order has already been cancelled",
          409
        );
      }

      // 4. Validate cancellation eligibility
      const allowedStatuses =
        role === "customer"
          ? ["pending", "confirmed"]
          : ["pending", "confirmed", "processing"];

      if (!allowedStatuses.includes(sellerOrder.status)) {
        throw createError(
          `Cannot cancel an order with status: ${sellerOrder.status}`,
          400
        );
      }

      // Paid orders require refund integration
      if (
        order.paymentMethod !== "cod" ||
        order.paymentStatus !== "pending"
      ) {
        throw createError(
          "This order requires payment or refund review",
          409
        );
      }

      // 5. Restore product stock
      for (const item of sellerOrder.items) {

        if (
          !Number.isSafeInteger(item.quantity) ||
          item.quantity < 1
        ) {
          throw createError(
            "Invalid stored order quantity",
            409
          );
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: item.product,
            stock: {
              $gte: 0,
              $lte:
                Number.MAX_SAFE_INTEGER - item.quantity
            }
          },
          {
            $inc: {
              stock: item.quantity
            }
          },
          {
            session
          }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw createError(
            `Unable to restore stock for ${item.name}`,
            409
          );
        }
      }

      // 6. Update seller order
      sellerOrder.status = "cancelled";

      sellerOrder.cancelledAt = new Date();

      sellerOrder.cancellationReason =
        reason.trim();

      // 7. Recalculate main order status
      order.status = calculateOrderStatus(
        order.sellerOrders
      );

      if (order.status === "cancelled") {
        order.cancelledAt = new Date();
      }

      // 8. Save order changes
      await order.save({ session });

      cancelledOrder = order.toObject();
    });

    // 9. Return role-appropriate response
    const responseOrder =
      role === "seller"
        ? formatSellerOrder(
            cancelledOrder,
            req.user._id
          )
        : cancelledOrder;

    return res.status(200).json({
      success: true,
      message:
        "Order cancelled and stock restored successfully",
      order: responseOrder
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// EXPORT ALL ORDER CONTROLLERS
// ==========================================

module.exports = {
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
};