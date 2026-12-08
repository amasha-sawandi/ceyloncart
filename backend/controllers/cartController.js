const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Category = require("../models/Category");

// Validate MongoDB ID
const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// Validate quantity
const isValidQuantity = (quantity) => {
  return Number.isSafeInteger(quantity) && quantity > 0;
};

// Handle errors
const handleError = (res, error) => {
  if (
    error.name === "VersionError" ||
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "Cart was modified. Please try again"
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

  console.error("Cart operation failed:", error.name);

  return res.status(500).json({
    success: false,
    message: "Something went wrong"
  });
};

// Find an available product
const findAvailableProduct = async (productId) => {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    status: "approved"
  });

  if (!product) {
    return null;
  }

  const category = await Category.exists({
    _id: product.category,
    isActive: true
  });

  return category ? product : null;
};

// Calculate cart totals
const formatCart = async (cart) => {
  if (!cart) {
    return {
      items: [],
      totalItems: 0,
      totalQuantity: 0,
      subtotal: 0,
      hasUnavailableItems: false
    };
  }

  const populatedCart = await Cart.findById(cart._id)
    .populate({
      path: "items.product",
      select: `
        name slug price discountPrice stock
        images brand seller category status isActive
      `,
      populate: [
        {
          path: "seller",
          select: "name"
        },
        {
          path: "category",
          select: "name slug isActive"
        }
      ]
    });

  const items = populatedCart.items.map((item, index) => {
    const product = item.product;

    const isAvailable = Boolean(
      product &&
      product.isActive &&
      product.status === "approved" &&
      product.category?.isActive &&
      product.stock >= item.quantity
    );

    const unitPrice = product
      ? product.discountPrice ?? product.price
      : 0;

    // Calculate using cents to reduce rounding errors
    const unitPriceCents = Math.round(unitPrice * 100);

    const itemTotal = isAvailable
      ? (unitPriceCents * item.quantity) / 100
      : 0;

    return {
      productId:
        cart.items[index].product.toString(),
      product,
      quantity: item.quantity,
      unitPrice,
      itemTotal,
      isAvailable
    };
  });

  const subtotalCents = items.reduce(
    (total, item) =>
      total + Math.round(item.itemTotal * 100),
    0
  );

  return {
    id: populatedCart._id,
    customer: populatedCart.customer,
    items,
    totalItems: items.length,
    totalQuantity: items.reduce(
      (total, item) => total + item.quantity,
      0
    ),
    subtotal: subtotalCents / 100,
    hasUnavailableItems: items.some(
      item => !item.isAvailable
    ),
    updatedAt: populatedCart.updatedAt
  };
};

// ==========================================
// GET SHOPPING CART
// ==========================================

const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      customer: req.user._id
    });

    return res.status(200).json({
      success: true,
      cart: await formatCart(cart)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// ADD PRODUCT TO CART
// ==========================================

const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (
      !isValidId(productId) ||
      !isValidQuantity(quantity)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID or quantity"
      });
    }

    const product = await findAvailableProduct(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product is not available"
      });
    }

    let cart = await Cart.findOne({
      customer: req.user._id
    });

    if (!cart) {
      cart = new Cart({
        customer: req.user._id,
        items: []
      });
    }

    const existingItem = cart.items.find(
      item => item.product.equals(productId)
    );

    const newQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "Insufficient product stock",
        availableStock: product.stock
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: productId,
        quantity
      });
    }

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      cart: await formatCart(cart)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// UPDATE CART ITEM QUANTITY
// ==========================================

const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (
      !isValidId(productId) ||
      !isValidQuantity(quantity)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID or quantity"
      });
    }

    const cart = await Cart.findOne({
      customer: req.user._id
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    const item = cart.items.find(
      item => item.product.equals(productId)
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart"
      });
    }

    const product = await findAvailableProduct(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product is no longer available"
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "Insufficient product stock",
        availableStock: product.stock
      });
    }

    item.quantity = quantity;

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully",
      cart: await formatCart(cart)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// REMOVE PRODUCT FROM CART
// ==========================================

const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const cart = await Cart.findOne({
      customer: req.user._id
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    const itemIndex = cart.items.findIndex(
      item => item.product.equals(productId)
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart"
      });
    }

    cart.items.splice(itemIndex, 1);

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      cart: await formatCart(cart)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// CLEAR SHOPPING CART
// ==========================================

const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      customer: req.user._id
    });

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart: await formatCart(cart)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
};