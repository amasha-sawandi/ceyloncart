
import { Ionicons } from "@expo/vector-icons";

import {
  Redirect,
  router,
  useLocalSearchParams,
} from "expo-router";

import {
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ScreenContainer } from "../../components/common";

import CartFeedback from "../../components/common/CartFeedback";
import WishlistFeedback from "../../components/common/WishlistFeedback";

import { THEME } from "../../constants/theme";

import { productService } from "../../services/productService";

import { useAuthStore } from "../../store/authStore";
import { useWishlistStore } from "../../store/wishlistStore";

import { useCartActions } from "../../hooks/useCartActions";
import { useWishlistActions } from "../../hooks/useWishlistActions";

import type { Product } from "../../types/product";

import {
  formatPrice,
  getProductPrice,
  getDiscountPercentage,
  isProductInStock,
} from "../../utils/productUtils";

type Feedback = {
  success: boolean;
  message: string;
};

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const [product, setProduct] =
    useState<Product | null>(null);

  const [selectedImage, setSelectedImage] =
    useState(0);

  const [quantity, setQuantity] =
    useState(1);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [retry, setRetry] =
    useState(0);

  const [cartFeedback, setCartFeedback] =
    useState<Feedback | null>(null);

  const [wishlistFeedback, setWishlistFeedback] =
    useState<Feedback | null>(null);

  // Shopping Cart

  const {
    isCartBusy,
    handleAddToCart,
  } = useCartActions();

  // Wishlist

  const {
    isWishlistBusy,
    isProductWishlisted,
    handleToggleWishlist,
  } = useWishlistActions();

  const fetchWishlist = useWishlistStore(
    (state) => state.fetchWishlist
  );

  // Load Wishlist

  useEffect(() => {
    if (isAuthenticated) {
      void fetchWishlist();
    }
  }, [isAuthenticated, fetchWishlist]);

  // Load Product Details

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const loadProduct = async () => {
      setIsLoading(true);
      setError(null);
      setProduct(null);
      setSelectedImage(0);
      setQuantity(1);
      setCartFeedback(null);
      setWishlistFeedback(null);

      try {
        if (!id) {
          throw new Error(
            "Product ID is missing."
          );
        }

        const response =
          await productService.getProductById(id);

        if (!response || !response._id) {
          throw new Error(
            "Product not found."
          );
        }

        if (!active) return;

        setProduct(response);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load product details."
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadProduct();

    return () => {
      active = false;
    };
  }, [id, retry, isAuthenticated]);

  // Back Navigation

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  };

  // Add to Cart

  const addProductToCart = async () => {
    if (!product || isCartBusy) return;

    setCartFeedback(null);
    setWishlistFeedback(null);

    const result = await handleAddToCart(
      product,
      quantity
    );

    setCartFeedback(result);
  };

  // Add or Remove Wishlist

  const toggleProductWishlist = async () => {
    if (!product || isWishlistBusy) return;

    setWishlistFeedback(null);
    setCartFeedback(null);

    const result =
      await handleToggleWishlist(product);

    setWishlistFeedback(result);
  };

  // Increase Quantity

  const increaseQuantity = () => {
    if (!product) return;

    setQuantity((previous) =>
      Math.min(previous + 1, product.stock)
    );
  };

  // Decrease Quantity

  const decreaseQuantity = () => {
    setQuantity((previous) =>
      Math.max(previous - 1, 1)
    );
  };

  // Protected Route

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Loading State

  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={THEME.colors.primary}
          />

          <Text style={styles.loadingText}>
            Loading product details...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  // Error State

  if (error || !product) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={55}
            color={THEME.colors.error}
          />

          <Text style={styles.errorTitle}>
            Unable to load product
          </Text>

          <Text style={styles.errorText}>
            {error || "Product not found."}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              setRetry((previous) => previous + 1)
            }
          >
            <Text style={styles.buttonText}>
              Try Again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleBack}
          >
            <Text style={styles.linkText}>
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  // Product Information

  const sellingPrice = getProductPrice(product);

  const discount =
    getDiscountPercentage(product);

  const inStock =
    isProductInStock(product);

  const isWishlisted =
    isProductWishlisted(product._id);

  const subtotal =
    sellingPrice * quantity;

  const images = (product.images || [])
    .map((image) =>
      typeof image === "string"
        ? image
        : image.url
    )
    .filter(Boolean);

  const categoryName =
    typeof product.category === "object"
      ? product.category?.name
      : undefined;

  const sellerName =
    typeof product.seller === "object"
      ? product.seller?.name
      : undefined;

  const rating = product.rating || 0;

  const reviewCount =
    product.numReviews || 0;

  return (
    <ScreenContainer padded={false}>

      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={handleBack}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={25}
            color={THEME.colors.text}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Product Details
        </Text>

        <TouchableOpacity
          style={styles.headerButton}
          disabled={isWishlistBusy}
          onPress={() =>
            void toggleProductWishlist()
          }
          accessibilityLabel={
            isWishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
          accessibilityState={{
            selected: isWishlisted,
            disabled: isWishlistBusy,
          }}
        >
          <Ionicons
            name={
              isWishlisted
                ? "heart"
                : "heart-outline"
            }
            size={26}
            color={
              isWishlisted
                ? THEME.colors.error
                : THEME.colors.text
            }
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() =>
            router.push("/cart")
          }
          accessibilityLabel="View cart"
        >
          <Ionicons
            name="cart-outline"
            size={26}
            color={THEME.colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Shopping Cart Feedback */}

      {cartFeedback ? (
        <CartFeedback
          message={cartFeedback.message}
          success={cartFeedback.success}
          onClose={() =>
            setCartFeedback(null)
          }
          onViewCart={() =>
            router.push("/cart")
          }
        />
      ) : null}

      {/* Wishlist Feedback */}

      {wishlistFeedback ? (
        <WishlistFeedback
          message={wishlistFeedback.message}
          success={wishlistFeedback.success}
          onClose={() =>
            setWishlistFeedback(null)
          }
          onViewWishlist={() =>
            router.push("/wishlist")
          }
        />
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* Product Image */}

        <View style={styles.imageCard}>
          {images.length > 0 ? (
            <Image
              source={{
                uri: images[selectedImage],
              }}
              style={styles.mainImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons
                name="image-outline"
                size={85}
                color={THEME.colors.textMuted}
              />

              <Text style={styles.placeholderText}>
                No product image
              </Text>
            </View>
          )}

          {/* Discount Badge */}

          {discount > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>
                -{discount}%
              </Text>
            </View>
          ) : null}

          {/* Wishlist Button */}

          <TouchableOpacity
            style={[
              styles.imageWishlistButton,
              isWishlistBusy &&
                styles.disabledButton,
            ]}
            disabled={isWishlistBusy}
            onPress={() =>
              void toggleProductWishlist()
            }
            accessibilityLabel={
              isWishlisted
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
            accessibilityState={{
              selected: isWishlisted,
              disabled: isWishlistBusy,
            }}
          >
            <Ionicons
              name={
                isWishlisted
                  ? "heart"
                  : "heart-outline"
              }
              size={27}
              color={
                isWishlisted
                  ? THEME.colors.error
                  : THEME.colors.text
              }
            />
          </TouchableOpacity>
        </View>

        {/* Image Gallery */}

        {images.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.gallery}
          >
            {images.map((image, index) => (
              <TouchableOpacity
                key={`${image}-${index}`}
                style={[
                  styles.thumbnail,
                  selectedImage === index &&
                    styles.thumbnailActive,
                ]}
                onPress={() =>
                  setSelectedImage(index)
                }
              >
                <Image
                  source={{ uri: image }}
                  style={styles.thumbnailImage}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        {/* Product Information */}

        <View style={styles.card}>
          {product.brand ? (
            <Text style={styles.brand}>
              {product.brand}
            </Text>
          ) : null}

          <Text style={styles.productName}>
            {product.name}
          </Text>

          {/* Rating */}

          <View style={styles.ratingRow}>
            <Ionicons
              name="star"
              size={19}
              color="#eab308"
            />

            <Text style={styles.ratingText}>
              {rating.toFixed(1)}
            </Text>

            <Text style={styles.mutedText}>
              ({reviewCount} reviews)
            </Text>
          </View>

          {/* Product Price */}

          <View style={styles.priceRow}>
            <Text style={styles.price}>
              {formatPrice(sellingPrice)}
            </Text>

            {discount > 0 ? (
              <Text style={styles.originalPrice}>
                {formatPrice(product.price)}
              </Text>
            ) : null}
          </View>

          {discount > 0 ? (
            <Text style={styles.savingsText}>
              You save{" "}
              {formatPrice(
                product.price - sellingPrice
              )}
            </Text>
          ) : null}

          {/* Stock Status */}

          <View style={styles.stockRow}>
            <Ionicons
              name={
                inStock
                  ? "checkmark-circle"
                  : "close-circle"
              }
              size={20}
              color={
                inStock
                  ? "#16a34a"
                  : THEME.colors.error
              }
            />

            <Text
              style={[
                styles.stockText,
                {
                  color: inStock
                    ? "#16a34a"
                    : THEME.colors.error,
                },
              ]}
            >
              {inStock
                ? `In Stock (${product.stock} available)`
                : "Out of Stock"}
            </Text>
          </View>
        </View>

        {/* Quantity Selection */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Quantity
          </Text>

          <View style={styles.quantityRow}>
            <View style={styles.quantityControl}>
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  quantity <= 1 &&
                    styles.disabledButton,
                ]}
                disabled={
                  quantity <= 1 || !inStock
                }
                onPress={decreaseQuantity}
              >
                <Ionicons
                  name="remove"
                  size={23}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>

              <Text style={styles.quantityText}>
                {quantity}
              </Text>

              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  quantity >= product.stock &&
                    styles.disabledButton,
                ]}
                disabled={
                  !inStock ||
                  quantity >= product.stock
                }
                onPress={increaseQuantity}
              >
                <Ionicons
                  name="add"
                  size={23}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.mutedText}>
              {product.stock} available
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.subtotalRow}>
            <Text style={styles.subtotalLabel}>
              Subtotal
            </Text>

            <Text style={styles.subtotalPrice}>
              {formatPrice(subtotal)}
            </Text>
          </View>
        </View>

        {/* Save to Wishlist */}

        <TouchableOpacity
          style={[
            styles.wishlistCard,
            isWishlistBusy &&
              styles.disabledButton,
          ]}
          disabled={isWishlistBusy}
          onPress={() =>
            void toggleProductWishlist()
          }
        >
          <View style={styles.wishlistIcon}>
            <Ionicons
              name={
                isWishlisted
                  ? "heart"
                  : "heart-outline"
              }
              size={28}
              color={
                isWishlisted
                  ? THEME.colors.error
                  : THEME.colors.primary
              }
            />
          </View>

          <View style={styles.wishlistInfo}>
            <Text style={styles.wishlistTitle}>
              {isWishlisted
                ? "Saved to Wishlist"
                : "Save to Wishlist"}
            </Text>

            <Text style={styles.mutedText}>
              {isWishlisted
                ? "Tap to remove this product"
                : "Save this product for later"}
            </Text>
          </View>

          {isWishlistBusy ? (
            <ActivityIndicator
              size="small"
              color={THEME.colors.primary}
            />
          ) : (
            <Ionicons
              name="chevron-forward"
              size={22}
              color={THEME.colors.textMuted}
            />
          )}
        </TouchableOpacity>

        {/* Product Description */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Product Description
          </Text>

          <Text style={styles.description}>
            {product.description ||
              "No description available."}
          </Text>
        </View>

        {/* Product Specifications */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Product Specifications
          </Text>

          <View style={styles.specificationRow}>
            <Text style={styles.specificationLabel}>
              SKU
            </Text>

            <Text style={styles.specificationValue}>
              {product.sku || "N/A"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.specificationRow}>
            <Text style={styles.specificationLabel}>
              Brand
            </Text>

            <Text style={styles.specificationValue}>
              {product.brand || "N/A"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.specificationRow}>
            <Text style={styles.specificationLabel}>
              Category
            </Text>

            <Text style={styles.specificationValue}>
              {categoryName || "N/A"}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.specificationRow}>
            <Text style={styles.specificationLabel}>
              Availability
            </Text>

            <Text style={styles.specificationValue}>
              {inStock
                ? "In Stock"
                : "Out of Stock"}
            </Text>
          </View>
        </View>

        {/* Seller Information */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Sold By
          </Text>

          <View style={styles.sellerRow}>
            <View style={styles.sellerIcon}>
              <Ionicons
                name="storefront-outline"
                size={30}
                color={THEME.colors.primary}
              />
            </View>

            <View style={styles.sellerInfo}>
              <Text style={styles.sellerName}>
                {sellerName || "CeylonCart Seller"}
              </Text>

              <Text style={styles.mutedText}>
                Marketplace Seller
              </Text>
            </View>
          </View>
        </View>

        {/* Ratings and Reviews */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Ratings & Reviews
          </Text>

          <View style={styles.reviewSummary}>
            <Text style={styles.largeRating}>
              {rating.toFixed(1)}
            </Text>

            <View style={styles.reviewInfo}>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={
                      rating >= star
                        ? "star"
                        : rating >= star - 0.5
                          ? "star-half"
                          : "star-outline"
                    }
                    size={23}
                    color="#eab308"
                  />
                ))}
              </View>

              <Text style={styles.mutedText}>
                Based on {reviewCount} reviews
              </Text>
            </View>
          </View>

          {reviewCount === 0 ? (
            <Text style={styles.emptyReview}>
              No customer reviews yet.
            </Text>
          ) : null}
        </View>

      </ScrollView>

      {/* Bottom Shopping Actions */}

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.bottomWishlistButton,
            isWishlistBusy &&
              styles.disabledButton,
          ]}
          disabled={isWishlistBusy}
          onPress={() =>
            void toggleProductWishlist()
          }
          accessibilityLabel={
            isWishlisted
              ? "Remove from wishlist"
              : "Add to wishlist"
          }
        >
          <Ionicons
            name={
              isWishlisted
                ? "heart"
                : "heart-outline"
            }
            size={27}
            color={
              isWishlisted
                ? THEME.colors.error
                : THEME.colors.primary
            }
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.addToCartButton,
            (!inStock || isCartBusy) &&
              styles.disabledButton,
          ]}
          disabled={!inStock || isCartBusy}
          onPress={() =>
            void addProductToCart()
          }
        >
          {isCartBusy ? (
            <ActivityIndicator
              size="small"
              color="#ffffff"
            />
          ) : (
            <Ionicons
              name="cart-outline"
              size={22}
              color="#ffffff"
            />
          )}

          <Text style={styles.buttonText}>
            {isCartBusy
              ? "Adding..."
              : "Add to Cart"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.buyNowButton,
            styles.disabledButton,
          ]}
          disabled
        >
          <Text style={styles.buyNowText}>
            Buy Now
          </Text>
        </TouchableOpacity>
      </View>

    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 8,
  },

  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  scroll: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },

  content: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 30,
    gap: 16,
  },

  imageCard: {
    height: 340,
    borderRadius: 16,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },

  mainImage: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    gap: 15,
  },

  placeholderText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
  },

  discountBadge: {
    position: "absolute",
    top: 16,
    left: 16,
    backgroundColor: THEME.colors.error,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },

  discountText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },

  imageWishlistButton: {
    position: "absolute",
    top: 15,
    right: 15,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  gallery: {
    gap: 10,
  },

  thumbnail: {
    width: 75,
    height: 75,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
    padding: 5,
  },

  thumbnailActive: {
    borderWidth: 2,
    borderColor: THEME.colors.primary,
  },

  thumbnailImage: {
    width: "100%",
    height: "100%",
  },

  card: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 18,
    gap: 13,
  },

  brand: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  productName: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.text,
    lineHeight: 33,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  ratingText: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  mutedText: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 19,
  },

  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },

  price: {
    fontSize: 29,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  originalPrice: {
    fontSize: 15,
    color: THEME.colors.textMuted,
    textDecorationLine: "line-through",
  },

  savingsText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#16a34a",
  },

  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  stockText: {
    fontSize: 13,
    fontWeight: "700",
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    overflow: "hidden",
  },

  quantityButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  quantityText: {
    minWidth: 45,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    color: THEME.colors.text,
  },

  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },

  subtotalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },

  subtotalLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  subtotalPrice: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  wishlistCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },

  wishlistIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  wishlistInfo: {
    flex: 1,
    gap: 5,
  },

  wishlistTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  description: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    lineHeight: 24,
  },

  specificationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 15,
    paddingVertical: 5,
  },

  specificationLabel: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    flex: 1,
  },

  specificationValue: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.text,
    textAlign: "right",
    flex: 2,
  },

  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  sellerIcon: {
    width: 58,
    height: 58,
    borderRadius: 15,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  sellerInfo: {
    flex: 1,
    gap: 5,
  },

  sellerName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  reviewSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },

  largeRating: {
    fontSize: 42,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  reviewInfo: {
    flex: 1,
    gap: 7,
  },

  stars: {
    flexDirection: "row",
    gap: 3,
  },

  emptyReview: {
    textAlign: "center",
    fontSize: 13,
    color: THEME.colors.textMuted,
    paddingVertical: 15,
  },

  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 10,
  },

  bottomWishlistButton: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  addToCartButton: {
    flex: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    minHeight: 50,
    gap: 7,
    paddingHorizontal: 8,
  },

  buyNowButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  buyNowText: {
    fontSize: 14,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  disabledButton: {
    opacity: 0.45,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 16,
  },

  loadingText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
  },

  errorTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  errorText: {
    fontSize: 14,
    color: THEME.colors.error,
    textAlign: "center",
    lineHeight: 22,
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 25,
    paddingVertical: 14,
  },

  linkText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.primary,
  },
});
