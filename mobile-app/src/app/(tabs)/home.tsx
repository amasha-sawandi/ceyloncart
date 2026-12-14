
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import { ScreenContainer } from "../../components/common";
import { ProductCard } from "../../components/product";

import CartFeedback from "../../components/common/CartFeedback";
import WishlistFeedback from "../../components/common/WishlistFeedback";

import { THEME } from "../../constants/theme";

import {
  categoryService,
  productService,
} from "../../services";

import { useAuthStore } from "../../store/authStore";
import { useWishlistStore } from "../../store/wishlistStore";

import { useCartActions } from "../../hooks/useCartActions";
import { useWishlistActions } from "../../hooks/useWishlistActions";

import type {
  Category,
  Product,
} from "../../types";

type Feedback = {
  success: boolean;
  message: string;
};

export default function HomeScreen() {
  const { width } = useWindowDimensions();

  const user = useAuthStore(
    (state) => state.user
  );

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [featuredProducts, setFeaturedProducts] =
    useState<Product[]>([]);

  const [latestProducts, setLatestProducts] =
    useState<Product[]>([]);

  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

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

  const columns =
    width >= 1000 ? 4 : width >= 650 ? 3 : 2;

  // Load Home Screen Data

  const loadHomeData = useCallback(async () => {
    setError(null);

    try {
      const [
        categoryData,
        featuredData,
        latestData,
      ] = await Promise.all([
        categoryService.getCategories(),

        productService.getFeaturedProducts(8),

        productService.getProducts({
          page: 1,
          limit: 100,
        }),
      ]);

      if (!Array.isArray(categoryData)) {
        throw new Error(
          "Unable to load categories."
        );
      }

      if (!Array.isArray(featuredData)) {
        throw new Error(
          "Unable to load featured products."
        );
      }

      if (!Array.isArray(latestData.data)) {
        throw new Error(
          "Unable to load latest products."
        );
      }

      setCategories(
        categoryData.filter(
          (category) => category.isActive
        )
      );

      setFeaturedProducts(
        featuredData.filter(
          (product) => product.isFeatured
        )
      );

      setLatestProducts(latestData.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load products. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  // Refresh Home Screen

  const handleRefresh = async () => {
    setRefreshing(true);

    setCartFeedback(null);
    setWishlistFeedback(null);

    try {
      await Promise.all([
        loadHomeData(),
        fetchWishlist(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // Retry

  const handleRetry = () => {
    setIsLoading(true);
    void loadHomeData();
  };

  // Product Details Navigation

  const handleProductPress = (
    product: Product
  ) => {
    router.push({
      pathname: "/product/[id]",
      params: {
        id: product._id,
      },
    });
  };

  // Category Navigation

  const handleCategoryPress = (
    category: Category
  ) => {
    router.push({
      pathname: "/categories",
      params: {
        categoryId: category._id,
      },
    });
  };

  // Product Search

  const handleSearch = () => {
    const query = search.trim();

    if (!query) return;

    router.push({
      pathname: "/search",
      params: {
        q: query,
      },
    });
  };

  // Add Product to Cart

  const addProductToCart = async (
    product: Product
  ) => {
    if (isCartBusy) return;

    setCartFeedback(null);
    setWishlistFeedback(null);

    const result = await handleAddToCart(
      product,
      1
    );

    setCartFeedback(result);
  };

  // Add or Remove Wishlist Product

  const toggleProductWishlist = async (
    product: Product
  ) => {
    if (isWishlistBusy) return;

    setWishlistFeedback(null);
    setCartFeedback(null);

    const result =
      await handleToggleWishlist(product);

    setWishlistFeedback(result);
  };

  // Reusable Product Grid

  const renderProductGrid = (
    products: Product[]
  ) => {
    return (
      <View style={styles.productGrid}>
        {products.map((product) => (
          <View
            key={product._id}
            style={[
              styles.productGridItem,
              {
                width: `${100 / columns}%`,
              },
            ]}
          >
            <ProductCard
              product={product}

              onPress={() =>
                handleProductPress(product)
              }

              isWishlisted={
                isProductWishlisted(product._id)
              }

              onWishlistPress={() => {
                if (!isWishlistBusy) {
                  void toggleProductWishlist(
                    product
                  );
                }
              }}

              onAddToCart={() => {
                if (!isCartBusy) {
                  void addProductToCart(
                    product
                  );
                }
              }}
            />
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScreenContainer padded={false}>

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
        contentContainerStyle={
          styles.scrollContent
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={THEME.colors.primary}
          />
        }
      >
        <View style={styles.container}>

          {/* Header */}

          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.brandRow}>
                <View style={styles.logoIcon}>
                  <Image
                    source={require("../../../assets/branding/logo.svg.png")}
                    style={{ width: 36, height: 36, borderRadius: 10 }}
                    resizeMode="contain"
                  />
                </View>

                <Text style={styles.brandName}>
                  CeylonCart
                </Text>
              </View>

              <Text style={styles.greeting}>
                Hello, {user?.name || "Customer"}!
              </Text>

              <Text style={styles.headerSubtitle}>
                What are you shopping for today?
              </Text>
            </View>

            <TouchableOpacity
              style={styles.profileButton}
              accessibilityLabel="My account"
              onPress={() =>
                router.push("/account")
              }
            >
              <Ionicons
                name="person-outline"
                size={25}
                color={THEME.colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}

          <View style={styles.searchContainer}>
            <Ionicons
              name="search-outline"
              size={22}
              color={THEME.colors.textMuted}
            />

            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search products..."
              placeholderTextColor={
                THEME.colors.textMuted
              }
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />

            {search.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearch("")}
                accessibilityLabel="Clear search"
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={THEME.colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.searchButton}
              onPress={handleSearch}
              accessibilityLabel="Search products"
            >
              <Ionicons
                name="search"
                size={21}
                color="#ffffff"
              />
            </TouchableOpacity>
          </View>

          {/* Promotional Banner */}

          <View style={styles.banner}>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerLabel}>
                WELCOME TO CEYLONCART
              </Text>

              <Text style={styles.bannerTitle}>
                Shop Smart.{"\n"}
                Live Better.
              </Text>

              <Text style={styles.bannerSubtitle}>
                Discover amazing products
                at great prices.
              </Text>

              <TouchableOpacity
                style={styles.bannerButton}
                onPress={() =>
                  router.push("/categories")
                }
              >
                <Text style={styles.bannerButtonText}>
                  Shop Now
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.bannerIconContainer}>
              <Ionicons
                name="bag-handle-outline"
                size={85}
                color={THEME.colors.gold}
              />
            </View>
          </View>

          {/* Loading State */}

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.loadingText}>
                Loading products...
              </Text>
            </View>
          ) : error ? (

            /* Error State */

            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={42}
                color={THEME.colors.error}
              />

              <Text style={styles.errorTitle}>
                Something went wrong
              </Text>

              <Text style={styles.errorText}>
                {error}
              </Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetry}
              >
                <Text style={styles.retryButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>

              {/* Categories Section */}

              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    Categories
                  </Text>

                  <TouchableOpacity
                    style={styles.viewAllButton}
                    onPress={() =>
                      router.push("/categories")
                    }
                  >
                    <Text style={styles.viewAllText}>
                      View All
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={THEME.colors.primary}
                    />
                  </TouchableOpacity>
                </View>

                {categories.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                      false
                    }
                    contentContainerStyle={
                      styles.categoryList
                    }
                  >
                    {categories.map((category) => (
                      <TouchableOpacity
                        key={category._id}
                        style={styles.categoryCard}
                        onPress={() =>
                          handleCategoryPress(
                            category
                          )
                        }
                      >
                        <View
                          style={
                            styles.categoryImageContainer
                          }
                        >
                          {category.image ? (
                            <Image
                              source={{
                                uri: category.image,
                              }}
                              style={
                                styles.categoryImage
                              }
                              resizeMode="contain"
                            />
                          ) : (
                            <Ionicons
                              name="grid-outline"
                              size={30}
                              color={
                                THEME.colors.primary
                              }
                            />
                          )}
                        </View>

                        <Text
                          style={styles.categoryName}
                        >
                          {category.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                ) : (
                  <Text style={styles.emptyText}>
                    No categories available.
                  </Text>
                )}
              </View>

              {/* Featured Products */}

              {featuredProducts.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleRow}>
                      <Ionicons
                        name="star"
                        size={21}
                        color="#eab308"
                      />

                      <Text style={styles.sectionTitle}>
                        Featured Products
                      </Text>
                    </View>
                  </View>

                  {renderProductGrid(
                    featuredProducts
                  )}
                </View>
              ) : null}

              {/* Latest Products */}

              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    Latest Products
                  </Text>

                  <TouchableOpacity
                    style={styles.viewAllButton}
                    onPress={() =>
                      router.push("/search")
                    }
                  >
                    <Text style={styles.viewAllText}>
                      View All
                    </Text>

                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={THEME.colors.primary}
                    />
                  </TouchableOpacity>
                </View>

                {latestProducts.length > 0 ? (
                  renderProductGrid(latestProducts)
                ) : (
                  <View style={styles.emptyContainer}>
                    <Ionicons
                      name="cube-outline"
                      size={45}
                      color={THEME.colors.textMuted}
                    />

                    <Text style={styles.emptyTitle}>
                      No products available
                    </Text>

                    <Text style={styles.emptyText}>
                      Check back later for new
                      products.
                    </Text>
                  </View>
                )}
              </View>

              {/* Shopping Benefits */}

              <View style={styles.benefitsContainer}>
                <View style={styles.benefitItem}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={26}
                    color={THEME.colors.primary}
                  />

                  <Text style={styles.benefitText}>
                    Secure Shopping
                  </Text>
                </View>

                <View style={styles.benefitItem}>
                  <Ionicons
                    name="car-outline"
                    size={26}
                    color={THEME.colors.primary}
                  />

                  <Text style={styles.benefitText}>
                    Islandwide Delivery
                  </Text>
                </View>

                <View style={styles.benefitItem}>
                  <Ionicons
                    name="headset-outline"
                    size={26}
                    color={THEME.colors.primary}
                  />

                  <Text style={styles.benefitText}>
                    Customer Support
                  </Text>
                </View>
              </View>

            </>
          )}

          {/* Footer */}

          <View style={styles.footer}>
            <Text style={styles.footerBrand}>
              CeylonCart
            </Text>

            <Text style={styles.footerText}>
              Shop Smart. Live Better.
            </Text>
          </View>

        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  container: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    paddingHorizontal: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 20,
    paddingBottom: 20,
    gap: 12,
  },

  headerContent: {
    flex: 1,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },

  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: THEME.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  brandName: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  greeting: {
    fontSize: 23,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  headerSubtitle: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    marginTop: 5,
  },

  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 10,
    marginBottom: 20,
  },

  searchInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 14,
    color: THEME.colors.text,
  },

  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 9,
    backgroundColor: THEME.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 18,
    padding: 22,
    minHeight: 205,
    overflow: "hidden",
    marginBottom: 26,
  },

  bannerContent: {
    flex: 1,
  },

  bannerLabel: {
    color: THEME.colors.gold,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 10,
  },

  bannerTitle: {
    fontSize: 29,
    fontWeight: "800",
    color: THEME.colors.goldLight,
    lineHeight: 35,
  },

  bannerSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: "rgba(255,255,255,0.9)",
    marginTop: 10,
    marginBottom: 18,
  },

  bannerButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: THEME.colors.gold,
    borderRadius: 9,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },

  bannerButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  bannerIconContainer: {
    width: 95,
    justifyContent: "center",
    alignItems: "center",
  },

  section: {
    marginBottom: 28,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 10,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },

  viewAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.goldDark,
  },

  categoryList: {
    gap: 12,
    paddingBottom: 5,
  },

  categoryCard: {
    width: 135,
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.goldLight,
    padding: 12,
    gap: 10,
  },

  categoryImageContainer: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: THEME.colors.background,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  categoryImage: {
    width: "80%",
    height: "80%",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.text,
    textAlign: "center",
    minHeight: 48,
    lineHeight: 16,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  productGridItem: {
    padding: 5,
  },

  loadingContainer: {
    minHeight: 250,
    justifyContent: "center",
    alignItems: "center",
    gap: 15,
  },

  loadingText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
  },

  errorContainer: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    padding: 24,
    marginBottom: 24,
    gap: 12,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  errorText: {
    fontSize: 14,
    color: THEME.colors.error,
    textAlign: "center",
    lineHeight: 22,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 9,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 8,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },

  emptyContainer: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    gap: 10,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  emptyText: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },

  benefitsContainer: {
    flexDirection: "row",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    paddingVertical: 20,
    paddingHorizontal: 10,
    marginBottom: 25,
    gap: 8,
  },

  benefitItem: {
    flex: 1,
    alignItems: "center",
    gap: 8,
  },

  benefitText: {
    fontSize: 11,
    fontWeight: "600",
    color: THEME.colors.text,
    textAlign: "center",
  },

  footer: {
    alignItems: "center",
    paddingVertical: 18,
    gap: 5,
  },

  footerBrand: {
    fontSize: 19,
    fontWeight: "800",
    color: THEME.colors.goldDark,
  },

  footerText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },
});
