const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Order = require("../models/Order");

const PAYMENT_STATUSES = [
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "partially_refunded",
  "refunded",
  "chargedback"
];

// Build seller-specific COD payment query
const sellerPaymentPipeline = (sellerId) => [
  {
    $match: {
      paymentMethod: "cod"
    }
  },
  {
    $lookup: {
      from: Order.collection.name,
      localField: "order",
      foreignField: "_id",
      as: "orderData"
    }
  },
  {
    $unwind: "$orderData"
  },
  {
    $addFields: {
      sellerOrderData: {
        $filter: {
          input: "$orderData.sellerOrders",
          as: "item",
          cond: {
            $and: [
              {
                $eq: [
                  "$$item._id",
                  "$sellerOrder"
                ]
              },
              {
                $eq: [
                  "$$item.seller",
                  sellerId
                ]
              }
            ]
          }
        }
      }
    }
  },
  {
    $match: {
      "sellerOrderData.0": {
        $exists: true
      }
    }
  },
  {
    $project: {
      _id: 1,
      paymentReference: 1,
      sellerOrder: 1,
      paymentMethod: 1,
      paymentGateway: 1,
      amount: 1,
      currency: 1,
      status: 1,
      verified: 1,
      verifiedAt: 1,
      paidAt: 1,
      refundedAmount: 1,
      createdAt: 1,
      updatedAt: 1,

      order: {
        _id: "$orderData._id",
        orderNumber: "$orderData.orderNumber",
        status: {
          $arrayElemAt: [
            "$sellerOrderData.status",
            0
          ]
        }
      },

      customerName:
        "$orderData.shippingAddress.fullName"
    }
  }
];

const handleError = (res, error) => {
  console.error(
    "Seller payment error:",
    error.name
  );

  return res.status(500).json({
    success: false,
    message: "Unable to process payment request"
  });
};

// ==========================================
// GET SELLER PAYMENTS
// ==========================================

const getSellerPayments = async (req, res) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const {
      status,
      search,
      page = "1",
      limit = "10"
    } = req.query;

    const currentPage = Number(page);
    const pageLimit = Number(limit);

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit) ||
      !Number.isSafeInteger(currentPage) ||
      currentPage < 1 ||
      currentPage > 100000 ||
      !Number.isSafeInteger(pageLimit) ||
      pageLimit < 1 ||
      pageLimit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination"
      });
    }

    const pipeline = sellerPaymentPipeline(
      new mongoose.Types.ObjectId(
        req.user._id
      )
    );

    if (status !== undefined) {
      if (!PAYMENT_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status"
        });
      }

      pipeline.push({
        $match: { status }
      });
    }

    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        search.length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid search value"
        });
      }

      const escapedSearch = search
        .trim()
        .replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

      if (escapedSearch) {
        pipeline.push({
          $match: {
            $or: [
              {
                paymentReference: {
                  $regex: escapedSearch,
                  $options: "i"
                }
              },
              {
                "order.orderNumber": {
                  $regex: escapedSearch,
                  $options: "i"
                }
              },
              {
                customerName: {
                  $regex: escapedSearch,
                  $options: "i"
                }
              }
            ]
          }
        });
      }
    }

    pipeline.push({
      $facet: {
        payments: [
          {
            $sort: {
              createdAt: -1,
              _id: -1
            }
          },
          {
            $skip:
              (currentPage - 1) * pageLimit
          },
          {
            $limit: pageLimit
          }
        ],

        total: [
          {
            $count: "count"
          }
        ]
      }
    });

    const [result] =
      await Payment.aggregate(pipeline);

    const totalPayments =
      result?.total?.[0]?.count || 0;

    const totalPages = Math.ceil(
      totalPayments / pageLimit
    );

    return res.status(200).json({
      success: true,
      payments: result?.payments || [],

      pagination: {
        currentPage,
        totalPages,
        totalPayments,
        limit: pageLimit,
        hasNextPage:
          currentPage < totalPages,
        hasPreviousPage:
          currentPage > 1
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER PAYMENT DETAILS
// ==========================================

const getSellerPaymentById = async (
  req,
  res
) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID"
      });
    }

    const [payment] = await Payment.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(id)
        }
      },

      ...sellerPaymentPipeline(
        new mongoose.Types.ObjectId(
          req.user._id
        )
      )
    ]);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    return res.status(200).json({
      success: true,
      payment
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER PAYMENT STATISTICS
// ==========================================

const getSellerPaymentStats = async (
  req,
  res
) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const [result] = await Payment.aggregate([
      ...sellerPaymentPipeline(
        new mongoose.Types.ObjectId(
          req.user._id
        )
      ),

      {
        $facet: {
          statuses: [
            {
              $group: {
                _id: "$status",
                count: {
                  $sum: 1
                },
                amount: {
                  $sum: "$amount"
                }
              }
            }
          ],

          collected: [
            {
              $match: {
                verified: true,
                status: {
                  $in: [
                    "paid",
                    "partially_refunded",
                    "refunded"
                  ]
                }
              }
            },
            {
              $group: {
                _id: null,
                grossCollected: {
                  $sum: "$amount"
                },
                totalRefunded: {
                  $sum: "$refundedAmount"
                }
              }
            }
          ]
        }
      }
    ]);

    const collected =
      result?.collected?.[0] || {};

    const round = (value) =>
      Math.round(value * 100) / 100;

    const stats = {
      totalPayments: 0,
      grossCollected: round(
        collected.grossCollected || 0
      ),
      totalRefunded: round(
        collected.totalRefunded || 0
      ),
      netCollected: 0,
      pendingAmount: 0,
      failedAmount: 0,
      chargebackAmount: 0,
      paymentStatuses: {},
      currency: "LKR"
    };

    for (const status of PAYMENT_STATUSES) {
      stats.paymentStatuses[status] = 0;
    }

    for (const item of result?.statuses || []) {
      stats.totalPayments += item.count;

      stats.paymentStatuses[item._id] =
        item.count;

      if (
        ["pending", "processing"]
          .includes(item._id)
      ) {
        stats.pendingAmount += item.amount;
      }

      if (item._id === "failed") {
        stats.failedAmount += item.amount;
      }

      if (item._id === "chargedback") {
        stats.chargebackAmount += item.amount;
      }
    }

    stats.pendingAmount =
      round(stats.pendingAmount);

    stats.failedAmount =
      round(stats.failedAmount);

    stats.chargebackAmount =
      round(stats.chargebackAmount);

    stats.netCollected = round(
      stats.grossCollected -
      stats.totalRefunded
    );

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

module.exports = {
  getSellerPayments,
  getSellerPaymentById,
  getSellerPaymentStats
};