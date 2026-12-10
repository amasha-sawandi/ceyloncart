
import { Ionicons } from "@expo/vector-icons";
import {
  router,
  useLocalSearchParams,
} from "expo-router";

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

import { useCartActions } from "../../hooks/useCartActions";
import { useWishlistActions } from "../../hooks/useWishlistActions";
import { useWishlistStore } from "../../store/wishlistStore";

import type {
  Category,
  Product,
} from "../../types";

type Feedback = {
  success: boolean;
  message: string;
};

export default function CategoriesScreen() {
  const { width } = useWindowDimensions();

  const params = useLocalSearchParams<{
    categoryId?: string;
  }>();

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [products, setProducts] =
    useState<Product[]>([]);

  const [selectedCategory, setSelectedCategory] =
    useState<string | null>(
      params.categoryId || null
    );

  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [isProductsLoading, setIsProductsLoading] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [productsError, setProductsError] =
    useState<string | null>(null);

  const [categoryRetry, setCategoryRetry] =
    useState(0);

  const [productRetry, setProductRetry] =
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

  const productColumns =
    width >= 1000 ? 4 : width >= 650 ? 3 : 2;

  const categoryColumns =
    width >= 1000 ? 6 : width >= 650 ? 4 : 3;

  // Synchronize category navigation

  useEffect(() => {
    setSelectedCategory(
      params.categoryId || null
    );
  }, [params.categoryId]);

  // Load Wishlist

  useEffect(() => {
    void fetchWishlist();
  }, [fetchWishlist]);

  // Load Categories

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response =
          await categoryService.getCategories();

        if (!Array.isArray(response)) {
          throw new Error(
            "Unable to load categories."
          );
        }

        if (!active) return;

        setCategories(
          response.filter(
            (category) => category.isActive
          )
        );
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load categories."
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadCategories();

    return () => {
      active = false;
    };
  }, [categoryRetry]);

  // Load Products by Category

  useEffect(() => {
    let active = true;

    setProducts([]);
    setProductsError(null);

    if (!selectedCategory) {
      setIsProductsLoading(false);
      return;
    }

    const loadProducts = async () => {
      setIsProductsLoading(true);

      try {
        const response =
          await productService.getProductsByCategory(
            selectedCategory,
            1,
            20
          );

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unable to load category products."
          );
        }

        if (!active) return;

        setProducts(response.data);
      } catch (err) {
        if (!active) return;

        setProductsError(
          err instanceof Error
            ? err.message
            : "Unable to load products."
        );
      } finally {
        if (active) {
          setIsProductsLoading(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [selectedCategory, productRetry]);

  // Pull to Refresh

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);

    setCartFeedback(null);
    setWishlistFeedback(null);

    try {
      setCategoryRetry(
        (previous) => previous + 1
      );

      if (selectedCategory) {
        setProductRetry(
          (previous) => previous + 1
        );
      }

      await fetchWishlist();
    } finally {
      setRefreshing(false);
    }
  }, [selectedCategory, fetchWishlist]);

  // Category Search

  const filteredCategories = categories.filter(
    (category) =>
      category.name
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

  const currentCategory = categories.find(
    (category) =>
      category._id === selectedCategory
  );

  // Select Category

  const handleCategoryPress = (
    category: Category
  ) => {
    setSelectedCategory(category._id);

    setSearch("");
    setProducts([]);
    setProductsError(null);

    setCartFeedback(null);
    setWishlistFeedback(null);

    router.setParams({
      categoryId: category._id,
    });
  };

  // Back to Categories

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setProducts([]);
    setProductsError(null);

    setCartFeedback(null);
    setWishlistFeedback(null);

    router.setParams({
      categoryId: "",
    });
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

  return (
    <ScreenContainer padded={false}>

      {/* Header */}

      <View style={styles.header}>
        <View style={styles.headerRow}>
          {selectedCategory ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBackToCategories}
              accessibilityLabel="Back to categories"
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={THEME.colors.text}
              />
            </TouchableOpacity>
          ) : null}

          <View style={styles.headerContent}>
            <Text style={styles.title}>
              {selectedCategory
                ? currentCategory?.name ||
                  "Category Products"
                : "Categories"}
            </Text>

            <Text style={styles.subtitle}>
              {selectedCategory
                ? `${products.length} products`
                : "Explore products by category"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() =>
              router.push("/search")
            }
            accessibilityLabel="Search products"
          >
            <Ionicons
              name="search-outline"
              size={25}
              color={THEME.colors.primary}
            />
          </TouchableOpacity>
        </View>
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
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={THEME.colors.primary}
          />
        }
      >

        {!selectedCategory ? (
          <>

            {/* Category Search Bar */}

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
                placeholder="Search categories..."
                placeholderTextColor={
                  THEME.colors.textMuted
                }
              />

              {search.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setSearch("")}
                  accessibilityLabel="Clear search"
                >
                  <Ionicons
                    name="close-circle"
                    size={21}
                    color={THEME.colors.textMuted}
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Categories Banner */}

            <View style={styles.banner}>
              <View style={styles.bannerContent}>
                <Text style={styles.bannerLabel}>
                  DISCOVER MORE
                </Text>

                <Text style={styles.bannerTitle}>
                  Find What You Love
                </Text>

                <Text style={styles.bannerSubtitle}>
                  Explore our wide range of
                  shopping categories.
                </Text>
              </View>

              <Ionicons
                name="grid-outline"
                size={65}
                color="rgba(255,255,255,0.85)"
              />
            </View>

            {/* Category Loading State */}

            {isLoading ? (
              <View style={styles.center}>
                <ActivityIndicator
                  size="large"
                  color={THEME.colors.primary}
                />

                <Text style={styles.loadingText}>
                  Loading categories...
                </Text>
              </View>
            ) : error ? (

              /* Category Error State */

              <View style={styles.errorContainer}>
                <Ionicons
                  name="alert-circle-outline"
                  size={42}
                  color={THEME.colors.error}
                />

                <Text style={styles.errorTitle}>
                  Unable to load categories
                </Text>

                <Text style={styles.errorText}>
                  {error}
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() =>
                    setCategoryRetry(
                      (previous) => previous + 1
                    )
                  }
                >
                  <Text style={styles.buttonText}>
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>

                {/* Category Grid Header */}

                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    All Categories
                  </Text>

                  <Text style={styles.countText}>
                    {filteredCategories.length} categories
                  </Text>
                </View>

                {/* Category Grid */}

                {filteredCategories.length > 0 ? (
                  <View style={styles.grid}>
                    {filteredCategories.map(
                      (category) => (
                        <View
                          key={category._id}
                          style={[
                            styles.gridItem,
                            {
                              width: `${100 / categoryColumns}%`,
                            },
                          ]}
                        >
                          <TouchableOpacity
                            style={styles.categoryCard}
                            activeOpacity={0.8}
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
                                  size={34}
                                  color={
                                    THEME.colors.primary
                                  }
                                />
                              )}
                            </View>

                            <Text
                              style={
                                styles.categoryName
                              }
                              numberOfLines={2}
                            >
                              {category.name}
                            </Text>

                            <Ionicons
                              name="chevron-forward"
                              size={16}
                              color={
                                THEME.colors.textMuted
                              }
                            />
                          </TouchableOpacity>
                        </View>
                      )
                    )}
                  </View>
                ) : (
                  <View style={styles.center}>
                    <Ionicons
                      name="search-outline"
                      size={55}
                      color={THEME.colors.textMuted}
                    />

                    <Text style={styles.emptyTitle}>
                      No categories found
                    </Text>

                    <Text style={styles.emptyText}>
                      Try searching with another
                      keyword.
                    </Text>

                    {search.length > 0 ? (
                      <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={() =>
                          setSearch("")
                        }
                      >
                        <Text style={styles.buttonText}>
                          Clear Search
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                )}
              </>
            )}
          </>
        ) : (
          <>

            {/* Selected Category */}

            <View style={styles.selectedCategoryCard}>
              <View style={styles.selectedCategoryIcon}>
                {currentCategory?.image ? (
                  <Image
                    source={{
                      uri: currentCategory.image,
                    }}
                    style={styles.selectedCategoryImage}
                    resizeMode="contain"
                  />
                ) : (
                  <Ionicons
                    name="grid-outline"
                    size={36}
                    color={THEME.colors.primary}
                  />
                )}
              </View>

              <View style={styles.selectedCategoryInfo}>
                <Text style={styles.selectedCategoryName}>
                  {currentCategory?.name ||
                    "Category Products"}
                </Text>

                <Text style={styles.selectedCategoryDescription}>
                  {currentCategory?.description ||
                    "Discover products in this category."}
                </Text>
              </View>
            </View>

            {/* Product Section Header */}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Products
              </Text>

              <Text style={styles.countText}>
                {products.length} items
              </Text>
            </View>

            {/* Products Loading State */}

            {isProductsLoading ? (
              <View style={styles.center}>
                <ActivityIndicator
                  size="large"
                  color={THEME.colors.primary}
                />

                <Text style={styles.loadingText}>
                  Loading products...
                </Text>
              </View>
            ) : productsError ? (

              /* Products Error State */

              <View style={styles.errorContainer}>
                <Ionicons
                  name="alert-circle-outline"
                  size={42}
                  color={THEME.colors.error}
                />

                <Text style={styles.errorTitle}>
                  Unable to load products
                </Text>

                <Text style={styles.errorText}>
                  {productsError}
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() =>
                    setProductRetry(
                      (previous) => previous + 1
                    )
                  }
                >
                  <Text style={styles.buttonText}>
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : products.length > 0 ? (

              /* Product Grid */

              <View style={styles.grid}>
                {products.map((product) => (
                  <View
                    key={product._id}
                    style={[
                      styles.gridItem,
                      {
                        width: `${100 / productColumns}%`,
                      },
                    ]}
                  >
                    <ProductCard
                      product={product}

                      onPress={() =>
                        handleProductPress(product)
                      }

                      isWishlisted={
                        isProductWishlisted(
                          product._id
                        )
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
            ) : (

              /* Empty Products State */

              <View style={styles.center}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="cube-outline"
                    size={60}
                    color={THEME.colors.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No products available
                </Text>

                <Text style={styles.emptyText}>
                  There are currently no products
                  in this category.
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleBackToCategories}
                >
                  <Text style={styles.buttonText}>
                    Browse Other Categories
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Back Button */}

            <TouchableOpacity
              style={styles.continueButton}
              onPress={handleBackToCategories}
            >
              <Ionicons
                name="arrow-back"
                size={18}
                color={THEME.colors.primary}
              />

              <Text style={styles.continueText}>
                View All Categories
              </Text>
            </TouchableOpacity>
          </>
        )}

      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  headerContent: {
    flex: 1,
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    marginTop: 5,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  scroll: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },

  content: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    padding: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 18,
  },

  searchInput: {
    flex: 1,
    minHeight: 50,
    fontSize: 14,
    color: THEME.colors.text,
  },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 16,
    padding: 22,
    minHeight: 145,
    marginBottom: 25,
    gap: 12,
  },

  bannerContent: {
    flex: 1,
  },

  bannerLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 8,
  },

  bannerTitle: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 8,
  },

  bannerSubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    lineHeight: 20,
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

  countText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  gridItem: {
    padding: 5,
  },

  categoryCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 8,
    minHeight: 155,
    gap: 10,
  },

  categoryImageContainer: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  categoryImage: {
    width: "80%",
    height: "80%",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "700",
    color: THEME.colors.text,
    textAlign: "center",
    minHeight: 30,
  },

  selectedCategoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
    marginBottom: 25,
    gap: 15,
  },

  selectedCategoryIcon: {
    width: 75,
    height: 75,
    borderRadius: 15,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  selectedCategoryImage: {
    width: "85%",
    height: "85%",
  },

  selectedCategoryInfo: {
    flex: 1,
  },

  selectedCategoryName: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    marginBottom: 7,
  },

  selectedCategoryDescription: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
  },

  center: {
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },

  loadingText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
  },

  emptyIcon: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: THEME.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  emptyText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 300,
  },

  errorContainer: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 12,
  },

  errorTitle: {
    fontSize: 18,
    fontWeight: "700",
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
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 8,
    alignItems: "center",
  },

  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },

  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 20,
    marginTop: 15,
  },

  continueText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.primary,
  },
});
