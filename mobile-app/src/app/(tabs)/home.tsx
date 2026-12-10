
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

import { THEME } from "../../constants/theme";

import {
  categoryService,
  productService,
} from "../../services";

import { useAuthStore } from "../../store/authStore";
import { useCartActions } from "../../hooks/useCartActions";

import type {
  Category,
  Product,
} from "../../types";

export default function HomeScreen() {
  const { width } = useWindowDimensions();

  const user = useAuthStore(
    (state) => state.user
  );

  // Home Screen States
  const [categories, setCategories] =
    useState<Category[]>([]);

  const [featuredProducts, setFeaturedProducts] =
    useState<Product[]>([]);

  const [latestProducts, setLatestProducts] =
    useState<Product[]>([]);

  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Shopping Cart Integration
  const { handleAddToCart, isCartBusy } =
    useCartActions();

  const [cartFeedback, setCartFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Responsive Product Grid
  const columns =
    width >= 1000 ? 4 : width >= 650 ? 3 : 2;

  // Load Home Screen Data
  const loadHomeData = useCallback(async () => {
    setError("");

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
          limit: 12,
        }),
      ]);

      if (
        !Array.isArray(categoryData) ||
        !Array.isArray(featuredData) ||
        !Array.isArray(latestData.data)
      ) {
        throw new Error("Unexpected API response.");
      }

      setCategories(categoryData);
      setFeaturedProducts(featuredData);
      setLatestProducts(latestData.data);
    } catch (error) {
      console.error(
        "Home Screen loading error:",
        error
      );

      setError(
        "Unable to load products. Please try again."
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial Data Loading
  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  // Pull to Refresh
  const handleRefresh = () => {
    setRefreshing(true);
    void loadHomeData();
  };

  // Retry Loading
  const handleRetry = () => {
    setIsLoading(true);
    void loadHomeData();
  };

  // Product Details Navigation
  const handleProductPress = (product: Product) => {
    router.push({
      pathname: "/product/[id]" as never,
      params: {
        id: product._id,
      },
    });
  };

  // Category Navigation
  const handleCategoryPress = (category: Category) => {
    router.push({
      pathname: "/categories",
      params: {
        categoryId: category._id,
      },
    });
  };

  // Product Search Navigation
  const handleSearch = () => {
    const query = search.trim();

    if (!query) return;

    router.push({
      pathname: "/search" as never,
      params: {
        q: query,
      },
    });
  };

  // Add Product to Shopping Cart
  const addProductToCart = async (
    product: Product
  ) => {
    if (isCartBusy) return;

    setCartFeedback(null);

    const result = await handleAddToCart(
      product,
      1
    );

    setCartFeedback(result);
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
            style={{
              width: `${100 / columns}%`,
              padding: 5,
            }}
          >
            <ProductCard
              product={product}
              onPress={handleProductPress}
              onAddToCart={(selectedProduct) => {
                if (!isCartBusy) {
                  void addProductToCart(
                    selectedProduct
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
          onClose={() => setCartFeedback(null)}
          onViewCart={() => router.push("/cart")}
        />
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={THEME.colors.primary}
            colors={[THEME.colors.primary]}
          />
        }
      >
        <View style={styles.page}>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.brandRow}>
                <Ionicons
                  name="bag-handle"
                  size={28}
                  color={THEME.colors.primary}
                />

                <Text style={styles.logo}>
                  CeylonCart
                </Text>
              </View>

              <Text style={styles.greeting}>
                Hello, {user?.name || "Customer"}!
              </Text>

              <Text style={styles.subtitle}>
                Find everything you need
              </Text>
            </View>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => router.push("/account")}
              accessibilityLabel="My account"
            >
              <Ionicons
                name="person-outline"
                size={24}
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
              placeholder="Search for products..."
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
                name="arrow-forward"
                size={20}
                color="#FFFFFF"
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
                Shop Smart.{"\n"}Live Better.
              </Text>

              <Text style={styles.bannerDescription}>
                Discover amazing products and
                exciting deals.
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
                  size={16}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.bannerIcon}>
              <Ionicons
                name="bag-handle-outline"
                size={85}
                color="#FFFFFF"
              />
            </View>
          </View>

          {/* Loading State */}
          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.stateText}>
                Loading your shopping experience...
              </Text>
            </View>
          ) : error ? (

            /* Error State */
            <View style={styles.stateContainer}>
              <Ionicons
                name="cloud-offline-outline"
                size={50}
                color={THEME.colors.error}
              />

              <Text style={styles.errorTitle}>
                Something went wrong
              </Text>

              <Text style={styles.stateText}>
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
                    onPress={() =>
                      router.push("/categories")
                    }
                  >
                    <Text style={styles.seeAllText}>
                      See All
                    </Text>
                  </TouchableOpacity>
                </View>

                {categories.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No categories available.
                  </Text>
                ) : (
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
                        activeOpacity={0.8}
                        onPress={() =>
                          handleCategoryPress(category)
                        }
                      >
                        <View
                          style={
                            styles.categoryIconContainer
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
                              resizeMode="cover"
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
                          numberOfLines={2}
                        >
                          {category.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>

              {/* Featured Products */}
              {featuredProducts.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleRow}>
                      <Ionicons
                        name="flash"
                        size={22}
                        color={THEME.colors.primary}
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
                    onPress={() =>
                      router.push({
                        pathname: "/search" as never,
                        params: {
                          q: "",
                        },
                      })
                    }
                  >
                    <Text style={styles.seeAllText}>
                      See All
                    </Text>
                  </TouchableOpacity>
                </View>

                {latestProducts.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons
                      name="cube-outline"
                      size={48}
                      color={THEME.colors.textMuted}
                    />

                    <Text style={styles.emptyText}>
                      No products available.
                    </Text>
                  </View>
                ) : (
                  renderProductGrid(latestProducts)
                )}
              </View>

              {/* Shopping Benefits */}
              <View style={styles.benefitsContainer}>
                <Text style={styles.sectionTitle}>
                  Why Shop With Us?
                </Text>

                <View style={styles.benefitsRow}>
                  <View style={styles.benefitItem}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={28}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.benefitText}>
                      Secure Shopping
                    </Text>
                  </View>

                  <View style={styles.benefitItem}>
                    <Ionicons
                      name="car-outline"
                      size={28}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.benefitText}>
                      Islandwide Delivery
                    </Text>
                  </View>

                  <View style={styles.benefitItem}>
                    <Ionicons
                      name="headset-outline"
                      size={28}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.benefitText}>
                      Customer Support
                    </Text>
                  </View>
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
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },

  page: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    padding: 16,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },

  logo: {
    fontSize: 28,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  greeting: {
    fontSize: 20,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 5,
  },

  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 20,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: THEME.colors.text,
    paddingVertical: 12,
  },

  searchButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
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
    minHeight: 210,
    overflow: "hidden",
    marginBottom: 12,
  },

  bannerContent: {
    flex: 1,
    zIndex: 1,
  },

  bannerLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#FFFFFF",
    opacity: 0.9,
    marginBottom: 12,
  },

  bannerTitle: {
    fontSize: 29,
    lineHeight: 35,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  bannerDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: "#FFFFFF",
    opacity: 0.9,
    marginTop: 10,
    marginBottom: 16,
  },

  bannerButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },

  bannerButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  bannerIcon: {
    position: "absolute",
    right: 12,
    bottom: 22,
    opacity: 0.2,
  },

  section: {
    marginTop: 26,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 16,
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  seeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  categoryList: {
    gap: 14,
    paddingVertical: 4,
  },

  categoryCard: {
    width: 88,
    alignItems: "center",
  },

  categoryIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 10,
  },

  categoryImage: {
    width: "100%",
    height: "100%",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.text,
    textAlign: "center",
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 20,
    gap: 14,
  },

  stateText: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  errorTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 28,
    paddingVertical: 13,
    marginTop: 6,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    gap: 14,
  },

  emptyText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  benefitsContainer: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
    marginTop: 30,
  },

  benefitsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 22,
  },

  benefitItem: {
    flex: 1,
    alignItems: "center",
    gap: 10,
  },

  benefitText: {
    fontSize: 11,
    fontWeight: "600",
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  footer: {
    alignItems: "center",
    paddingVertical: 32,
    marginTop: 16,
  },

  footerBrand: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  footerText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 6,
  },
});
