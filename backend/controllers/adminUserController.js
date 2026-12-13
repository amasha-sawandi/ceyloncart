const mongoose = require("mongoose");
const User = require("../models/User");

const USER_FIELDS =
    "_id name email phone role profileImage isActive isVerified createdAt updatedAt";

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// GET ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const {
            search = "",
            role = "all",
            status = "all",
            page = "1",
            limit = "10"
        } = req.query;

        if (
            typeof search !== "string" ||
            search.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid search value"
            });
        }

        if (
            !["all", "customer", "seller", "admin"]
                .includes(role)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid user role"
            });
        }

        if (
            !["all", "active", "inactive"]
                .includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid account status"
            });
        }

        const currentPage = Number(page);
        const pageLimit = Number(limit);

        if (
            typeof page !== "string" ||
            typeof limit !== "string" ||
            !Number.isSafeInteger(currentPage) ||
            currentPage < 1 ||
            currentPage > 100000 ||
            !Number.isInteger(pageLimit) ||
            pageLimit < 1 ||
            pageLimit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pagination values"
            });
        }

        const filter = {};

        if (role !== "all") {
            filter.role = role;
        }

        if (status === "active") {
            filter.isActive = true;
        }

        if (status === "inactive") {
            filter.isActive = false;
        }

        if (search.trim()) {
            const safeSearch = escapeRegex(search.trim());

            filter.$or = [
                {
                    name: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    email: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    phone: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                }
            ];
        }

        const [users, totalUsers] = await Promise.all([
            User.find(filter)
                .select(USER_FIELDS)
                .sort({ createdAt: -1, _id: -1 })
                .skip((currentPage - 1) * pageLimit)
                .limit(pageLimit)
                .lean(),

            User.countDocuments(filter)
        ]);

        const totalPages = Math.ceil(
            totalUsers / pageLimit
        );

        return res.status(200).json({
            success: true,
            users,
            pagination: {
                currentPage,
                totalPages,
                totalUsers,
                limit: pageLimit,
                hasNextPage: currentPage < totalPages,
                hasPreviousPage: currentPage > 1
            }
        });

    } catch (error) {
        console.error(
            "Get admin users error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve users"
        });
    }
};

// GET USER STATISTICS
const getUserStats = async (req, res) => {
    try {
        const [
            totalUsers,
            totalCustomers,
            totalSellers,
            totalAdmins,
            activeUsers,
            inactiveUsers,
            verifiedUsers
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: "customer" }),
            User.countDocuments({ role: "seller" }),
            User.countDocuments({ role: "admin" }),
            User.countDocuments({ isActive: true }),
            User.countDocuments({ isActive: false }),
            User.countDocuments({ isVerified: true })
        ]);

        return res.status(200).json({
            success: true,
            stats: {
                totalUsers,
                totalCustomers,
                totalSellers,
                totalAdmins,
                activeUsers,
                inactiveUsers,
                verifiedUsers
            }
        });

    } catch (error) {
        console.error(
            "Get user statistics error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve user statistics"
        });
    }
};

// GET USER BY ID
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(id)
            .select(USER_FIELDS)
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error(
            "Get user details error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve user details"
        });
    }
};

// ACTIVATE OR DEACTIVATE USER
const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body || {};

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be a boolean"
            });
        }

        const adminId = String(
            req.user._id || req.user.id
        );

        if (adminId === id) {
            return res.status(403).json({
                success: false,
                message: "You cannot modify your own account status"
            });
        }

        const existingUser = await User.findById(id)
            .select("_id role isActive")
            .lean();

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (existingUser.role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator accounts cannot be modified"
            });
        }

        const user = await User.findOneAndUpdate(
            {
                _id: id,
                role: { $in: ["customer", "seller"] }
            },
            {
                $set: { isActive }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .select(USER_FIELDS)
            .lean();

        if (!user) {
            return res.status(409).json({
                success: false,
                message: "User status could not be updated"
            });
        }

        return res.status(200).json({
            success: true,
            message: isActive
                ? "User activated successfully"
                : "User deactivated successfully",
            user
        });

    } catch (error) {
        console.error(
            "Update user status error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to update user status"
        });
    }
};

module.exports = {
    getAllUsers,
    getUserStats,
    getUserById,
    updateUserStatus
};