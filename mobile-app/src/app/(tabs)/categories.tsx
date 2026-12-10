
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import {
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

import { useCartActions } from "../../hooks/useCartActions";

import type {
  Category,
  Product,
} from "../../types";

export default function CategoriesScreen() {
  const { width } = useWindowDimensions();

  const { categoryId } = useLocalSearchParams<{
    categoryId?: string;
  }>();

  // Category States
  const [categories, setCategories] =
    useState<Category[]>([]);

  const [selectedCategory, setSelectedCategory] =
    useState<string>(categoryId || "");

  // Product States
  const [products, setProducts] =
    useState<Product[]>([]);

  const [isLoadingCategories, setIsLoadingCategories] =
    useState(true);

  const [isLoadingProducts, setIsLoadingProducts] =
    useState(true);

  const [categoryError, setCategoryError] =
    useState("");

  const [productError, setProductError] =
    useState("");

  const [refreshing, setRefreshing] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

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

  // Handle Category Navigation from Home
  useEffect(() => {
    setSelectedCategory(categoryId || "");
  }, [categoryId]);

  // Load Categories
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      setIsLoadingCategories(true);
      setCategoryError("");

      try {
        const data =
          await categoryService.getCategories();

        if (!Array.isArray(data)) {
          throw new Error(
            "Unexpected category response."
          );
        }

        if (active) {
          setCategories(data);
        }
      } catch (error) {
        console.error(
          "Category loading error:",
          error
        );

        if (active) {
          setCategoryError(
            "Unable to load categories."
          );
        }
      } finally {
        if (active) {
          setIsLoadingCategories(false);
        }
      }
    };

    void loadCategories();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  // Load Products by Selected Category
  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      setIsLoadingProducts(true);
      setProductError("");
      setProducts([]);

      try {
        const response =
          await productService.getProducts({
            category:
              selectedCategory || undefined,
            page: 1,
            limit: 20,
          });

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unexpected product response."
          );
        }

        if (active) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error(
          "Product loading error:",
          error
        );

        if (active) {
          setProductError(
            "Unable to load products."
          );
        }
      } finally {
        if (active) {
          setIsLoadingProducts(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [selectedCategory, refreshKey]);

  // Complete Refresh
  useEffect(() => {
    if (
      !isLoadingCategories &&
      !isLoadingProducts
    ) {
      setRefreshing(false);
    }
  }, [
    isLoadingCategories,
    isLoadingProducts,
  ]);

  // Pull to Refresh
  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((value) => value + 1);
  };

  // Select Category
  const handleCategoryPress = (
    id: string
  ) => {
    setSelectedCategory(id);
    router.setParams({ categoryId: id });
    setCartFeedback(null);
  };

  // Product Details Navigation
  const handleProductPress = (
    product: Product
  ) => {
    router.push({
      pathname: "/product/[id]" as never,
      params: {
        id: product._id,
      },
    });
  };

  // Add Product to Shopping Cart
  const addProductToCart = async (
    product: Product
  ) => {
    if (isCartBusy) return;

    setCartFeedback(null);

    const result =
      await handleAddToCart(product, 1);

    setCartFeedback(result);
  };

  // Selected Category Name
  const selectedCategoryName =
    categories.find(
      (category) =>
        category._id === selectedCategory
    )?.name || "All Products";

  return (
    <ScreenContainer padded={false}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>
            Categories
          </Text>

          <Text style={styles.subtitle}>
            Explore products by category
          </Text>
        </View>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.push("/search")}
          accessibilityLabel="Search products"
        >
          <Ionicons
            name="search-outline"
            size={24}
            color={THEME.colors.primary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.push("/cart")}
          accessibilityLabel="Shopping cart"
        >
          <Ionicons
            name="cart-outline"
            size={24}
            color={THEME.colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Cart Feedback */}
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
        contentContainerStyle={
          styles.scrollContent
        }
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

          {/* Categories Section */}
          <Text style={styles.sectionTitle}>
            Shop by Category
          </Text>

          {isLoadingCategories ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="small"
                color={THEME.colors.primary}
              />

              <Text style={styles.secondaryText}>
                Loading categories...
              </Text>
            </View>
          ) : categoryError ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={24}
                color={THEME.colors.error}
              />

              <Text style={styles.errorText}>
                {categoryError}
              </Text>

              <TouchableOpacity
                onPress={handleRefresh}
              >
                <Text style={styles.linkText}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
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

              {/* All Categories */}
              <TouchableOpacity
                style={styles.categoryCard}
                onPress={() =>
                  handleCategoryPress("")
                }
              >
                <View
                  style={[
                    styles.categoryIcon,
                    selectedCategory === "" &&
                      styles.selectedCategoryIcon,
                  ]}
                >
                  <Ionicons
                    name="apps-outline"
                    size={30}
                    color={
                      selectedCategory === ""
                        ? "#FFFFFF"
                        : THEME.colors.primary
                    }
                  />
                </View>

                <Text
                  style={[
                    styles.categoryName,
                    selectedCategory === "" &&
                      styles.selectedCategoryName,
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>

              {/* Dynamic Categories */}
              {categories.map((category) => {
                const selected =
                  selectedCategory ===
                  category._id;

                return (
                  <TouchableOpacity
                    key={category._id}
                    style={styles.categoryCard}
                    onPress={() =>
                      handleCategoryPress(
                        category._id
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.categoryIcon,
                        selected &&
                          styles.selectedCategoryIcon,
                      ]}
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
                            selected
                              ? "#FFFFFF"
                              : THEME.colors.primary
                          }
                        />
                      )}
                    </View>

                    <Text
                      style={[
                        styles.categoryName,
                        selected &&
                          styles.selectedCategoryName,
                      ]}
                      numberOfLines={2}
                    >
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Products Section */}
          <View style={styles.productsSection}>

            <View style={styles.sectionHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>
                  {selectedCategoryName}
                </Text>

                {!isLoadingProducts &&
                !productError ? (
                  <Text style={styles.secondaryText}>
                    {products.length} products displayed
                  </Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={styles.filterButton}
                onPress={() =>
                  router.push({
                    pathname: "/search",
                    params: {
                      categoryId:
                        selectedCategory,
                    },
                  })
                }
              >
                <Ionicons
                  name="options-outline"
                  size={20}
                  color={THEME.colors.primary}
                />

                <Text style={styles.linkText}>
                  Filters
                </Text>
              </TouchableOpacity>
            </View>

            {/* Product Loading State */}
            {isLoadingProducts ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator
                  size="large"
                  color={THEME.colors.primary}
                />

                <Text style={styles.stateText}>
                  Loading products...
                </Text>
              </View>
            ) : productError ? (

              /* Product Error State */
              <View style={styles.stateContainer}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={56}
                  color={THEME.colors.error}
                />

                <Text style={styles.emptyTitle}>
                  Something went wrong
                </Text>

                <Text style={styles.stateText}>
                  {productError}
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleRefresh}
                >
                  <Text
                    style={styles.primaryButtonText}
                  >
                    Try Again
                  </Text>
                </TouchableOpacity>
              </View>
            ) : products.length === 0 ? (

              /* Empty Products State */
              <View style={styles.stateContainer}>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="cube-outline"
                    size={56}
                    color={THEME.colors.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  No products found
                </Text>

                <Text style={styles.stateText}>
                  There are no products available
                  in this category right now.
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() =>
                    handleCategoryPress("")
                  }
                >
                  <Text
                    style={styles.primaryButtonText}
                  >
                    Browse All Products
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (

              /* Responsive Product Grid */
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
            )}
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 5,
  },

  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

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

  sectionTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  categoryList: {
    gap: 16,
    paddingVertical: 20,
  },

  categoryCard: {
    width: 85,
    alignItems: "center",
  },

  categoryIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    marginBottom: 10,
  },

  selectedCategoryIcon: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  categoryImage: {
    width: "100%",
    height: "100%",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  selectedCategoryName: {
    color: THEME.colors.primary,
    fontWeight: "800",
  },

  productsSection: {
    marginTop: 12,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 18,
  },

  secondaryText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 5,
  },

  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },

  linkText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 30,
  },

  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingVertical: 65,
    paddingHorizontal: 20,
  },

  stateText: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  emptyIcon: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 13,
    marginTop: 8,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: 10,
    padding: 14,
    marginVertical: 16,
  },

  errorText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.error,
  },
});
