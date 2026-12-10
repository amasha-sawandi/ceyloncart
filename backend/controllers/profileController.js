const User = require("../models/User");
const bcrypt = require("bcryptjs");

// Update customer profile
const updateProfile = async (req, res) => {
    try {
        const { name, phone } = req.body;

        if (
            typeof name !== "string" ||
            name.trim().length < 2 ||
            name.trim().length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid name"
            });
        }

        if (typeof phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid phone number"
            });
        }

        const normalizedPhone = phone.replace(/[\s-]/g, "");

        if (!/^(?:\+94|0)7\d{8}$/.test(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid Sri Lankan mobile number"
            });
        }

        const user = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: {
                    name: name.trim(),
                    phone: normalizedPhone
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                profileImage: user.profileImage,
                isActive: user.isActive,
                isVerified: user.isVerified,
                createdAt: user.createdAt
            }
        });

    } catch (error) {
        console.error("Update profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};

// Change customer password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            !currentPassword ||
            newPassword.length < 8 ||
            Buffer.byteLength(currentPassword, "utf8") > 72 ||
            Buffer.byteLength(newPassword, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid passwords. New password must contain at least 8 characters and at most 72 bytes."
            });
        }

        if (currentPassword === newPassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different"
            });
        }

        const user = await User.findOne({
            _id: req.user._id,
            isActive: true
        }).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        const result = await User.updateOne(
            {
                _id: user._id,
                password: user.password,
                isActive: true
            },
            {
                $set: {
                    password: hashedPassword
                }
            }
        );

        if (result.modifiedCount !== 1) {
            return res.status(409).json({
                success: false,
                message: "Password update conflict. Please try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Change password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to change password"
        });
    }
};

module.exports = {
    updateProfile,
    changePassword
};