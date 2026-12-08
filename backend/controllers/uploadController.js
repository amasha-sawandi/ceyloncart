const cloudinary = require("../config/cloudinary");

// Validate image file signatures
const isValidImage = (file) => {
  const buffer = file.buffer;

  if (file.mimetype === "image/jpeg") {
    return buffer.length >= 3 &&
      buffer.subarray(0, 3).equals(
        Buffer.from([0xff, 0xd8, 0xff])
      );
  }

  if (file.mimetype === "image/png") {
    return buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );
  }

  if (file.mimetype === "image/webp") {
    return buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }

  return false;
};

// Upload a single image to Cloudinary
const uploadToCloudinary = (buffer, sellerId) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `ceyloncart/products/${sellerId}`,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [
          {
            width: 1200,
            height: 1200,
            crop: "limit"
          },
          {
            quality: "auto"
          }
        ]
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });
};

// ==========================================
// Upload Product Images
// Access: Seller
// ==========================================

const uploadImages = async (req, res) => {
  const uploadedImages = [];

  try {
    // Verify seller role
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can upload product images"
      });
    }

    // Check uploaded files
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one image"
      });
    }

    // Validate image content
    if (req.files.some(file => !isValidImage(file))) {
      return res.status(400).json({
        success: false,
        message: "Invalid image file detected"
      });
    }

    // Upload images
    for (const file of req.files) {
      const result = await uploadToCloudinary(
        file.buffer,
        req.user._id.toString()
      );

      uploadedImages.push({
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        size: result.bytes
      });
    }

    return res.status(201).json({
      success: true,
      message: "Images uploaded successfully",
      count: uploadedImages.length,
      images: uploadedImages,
      imageUrls: uploadedImages.map(image => image.url)
    });

  } catch (error) {
    // Remove partially uploaded images if upload fails
    await Promise.allSettled(
      uploadedImages.map(image =>
        cloudinary.uploader.destroy(image.publicId)
      )
    );

    console.error("Image upload failed");

    return res.status(500).json({
      success: false,
      message: "Failed to upload product images"
    });
  }
};

module.exports = {
  uploadImages
};