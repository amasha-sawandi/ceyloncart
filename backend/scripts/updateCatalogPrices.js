require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");
const prices = require("./catalogPrices");

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        if (mongoose.connection.name !== "ceyloncart_db") {
            throw new Error("Unexpected database");
        }

        const updates = [];

        for (const [id, discountPrice] of Object.entries(prices)) {
            const sku = `CC-DEMO-${id}`;

            const product = await Product.findOne({
                sku,
                isActive: true
            });

            if (!product) {
                throw new Error(`Product not found: ${sku}`);
            }

            const price = Math.ceil(
                discountPrice / 0.9 / 100
            ) * 100;

            updates.push({
                updateOne: {
                    filter: {
                        _id: product._id,
                        sku,
                        isActive: true
                    },
                    update: {
                        $set: {
                            price,
                            discountPrice
                        }
                    }
                }
            });
        }

        const result = await Product.bulkWrite(updates);

        console.log("Price update completed!");
        console.log("Matched:", result.matchedCount);
        console.log("Modified:", result.modifiedCount);

        const products = await Product.find({
            sku: { $in: Object.keys(prices).map(
                id => `CC-DEMO-${id}`
            )}
        }).select("name price discountPrice");

        console.table(
            products.map(p => ({
                Product: p.name,
                Price: p.price,
                SellingPrice: p.discountPrice
            }))
        );

    } catch (error) {
        console.error("Error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

main();
