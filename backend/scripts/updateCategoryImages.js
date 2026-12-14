require("dotenv").config();

const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");

const categoryProducts = {
    "Beauty & Personal Care": "CC-DEMO-4",
    "Electronics": "CC-DEMO-101",
    "Electronics & Accessories": "CC-DEMO-100",
    "Fashion": "CC-DEMO-83",
    "Home & Living": "CC-DEMO-47",
    "Laptops & Computers": "CC-DEMO-78",
    "Mobile Phones": "CC-DEMO-123"
};

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        if (mongoose.connection.name !== "ceyloncart_db") {
            throw new Error("Unexpected database");
        }

        let updated = 0;

        for (const [name, sku] of Object.entries(categoryProducts)) {
            const product = await Product.findOne({
                sku,
                isActive: true,
                status: "approved"
            });

            const image = product?.images?.find(
                url => typeof url === "string" &&
                url.startsWith("https://")
            );

            if (!image) {
                console.log("Missing source image:", name);
                continue;
            }

            const result = await Category.updateOne(
                {
                    name,
                    isActive: true,
                    $or: [
                        { image: "" },
                        { image: null }
                    ]
                },
                {
                    $set: { image }
                }
            );

            updated += result.modifiedCount;

            console.log(
                name,
                result.modifiedCount ? "UPDATED" : "SKIPPED"
            );
        }

        console.log("Categories updated:", updated);

    } catch (error) {
        console.error("Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

main();
