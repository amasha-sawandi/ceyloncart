
import type { Product } from "../types/product";

export function formatPrice(price: number): string {
  return `Rs. ${price.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getProductPrice(product: Product): number {
  if (
    typeof product.discountPrice === "number" &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }

  return product.price;
}

export function getDiscountPercentage(
  product: Product
): number {
  const sellingPrice = getProductPrice(product);

  if (product.price <= 0 || sellingPrice >= product.price) {
    return 0;
  }

  return Math.round(
    ((product.price - sellingPrice) / product.price) * 100
  );
}

export function getProductImage(
  product: Product
): string | null {
  const image = product.images?.[0];

  if (!image) {
    return null;
  }

  return typeof image === "string" ? image : image.url;
}

export function isProductInStock(product: Product): boolean {
  return (
    product.stock > 0 &&
    product.isActive &&
    product.status === "approved"
  );
}
