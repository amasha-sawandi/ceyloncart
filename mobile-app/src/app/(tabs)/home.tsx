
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
import { THEME } from "../../constants/theme";

import {
  categoryService,
  productService,
} from "../../services";

import { useAuthStore } from "../../store/authStore";

import type {
  Category,
  Product,
} from "../../types";

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const { width } = useWindowDimensions();

  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] =
    useState<Product[]>([]);

  const [latestProducts, setLatestProducts] =
    useState<Product[]>([]);

  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const columns = width >= 1000 ? 4 : width >= 650 ? 3 : 2;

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
        throw new Error("Unexpected API response");
      }

      setCategories(categoryData);
      setFeaturedProducts(featuredData);
      setLatestProducts(latestData.data);
    } catch (err) {
      console.error("Home loading failed:", err);

      setError(
        "Unable to load products. Please try again."
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHomeData();
  }, [loadHomeData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadHomeData();
  };

  const handleRetry = async () => {
    setIsLoading(true);
    await loadHomeData();
  };

  const handleProductPress = (product: Product) => {
    router.push({
      pathname: "/product/[id]" as never,
      params: { id: product._id },
    });
  };

  const handleCategoryPress = (category: Category) => {
    router.push({
      pathname: "/categories",
      params: { categoryId: category._id },
    });
  };

  const handleSearch = () => {
    const query = search.trim();

    if (!query) {
      return;
    }

    router.push({
      pathname: "/search" as never,
      params: { q: query },
    });
  };

  const renderProductGrid = (products: Product[]) => {
    if (products.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Ionicons
            name="cube-outline"
            size={42}
            color={THEME.colors.textMuted}
          />

          <Text style={styles.emptyText}>
            No products available
          </Text>
        </View>
      );
    }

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
            />
          </View>
        ))}
      </View>
    );
  };

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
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
            <View>
              <Text style={styles.logo}>
                CeylonCart
              </Text>

              <Text style={styles.greeting}>
                Welcome back, {user?.name || "Customer"}!
              </Text>
            </View>

            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.push("/account")}
              accessibilityLabel="My account"
            >
              <Ionicons
                name="person-circle-outline"
                size={28}
                color={THEME.colors.text}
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
              placeholderTextColor={THEME.colors.textMuted}
              returnKeyType="search"
              onSubmitEditing={handleSearch}
            />

            <TouchableOpacity
              onPress={handleSearch}
              accessibilityLabel="Search products"
            >
              <Ionicons
                name="arrow-forward-circle"
                size={26}
                color={THEME.colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Promotional Banner */}
          <View style={styles.banner}>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerLabel}>
                DISCOVER MORE
              </Text>

              <Text style={styles.bannerTitle}>
                Shop Smart.{"\n"}Live Better.
              </Text>

              <Text style={styles.bannerSubtitle}>
                Discover your everyday favorites
                at CeylonCart.
              </Text>

              <TouchableOpacity
                style={styles.shopButton}
                onPress={() => router.push("/categories")}
              >
                <Text style={styles.shopButtonText}>
                  Shop Now
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={16}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>

            <Ionicons
              name="bag-handle-outline"
              size={90}
              color="rgba(255,255,255,0.35)"
            />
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
                name="cloud-offline-outline"
                size={46}
                color={THEME.colors.error}
              />

              <Text style={styles.errorText}>
                {error}
              </Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetry}
              >
                <Text style={styles.retryText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Categories */}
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
                    <Text style={styles.viewAll}>
                      View All
                    </Text>
                  </TouchableOpacity>
                </View>

                {categories.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No categories available
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={
                      styles.categoryList
                    }
                  >
                    {categories.map((category) => (
                      <TouchableOpacity
                        key={category._id}
                        style={styles.categoryItem}
                        onPress={() =>
                          handleCategoryPress(category)
                        }
                      >
                        <View style={styles.categoryIcon}>
                          {category.image ? (
                            <Image
                              source={{
                                uri: category.image,
                              }}
                              style={styles.categoryImage}
                            />
                          ) : (
                            <Ionicons
                              name="grid-outline"
                              size={28}
                              color={THEME.colors.primary}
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
                    <Text style={styles.sectionTitle}>
                      Featured Products
                    </Text>
                  </View>

                  {renderProductGrid(featuredProducts)}
                </View>
              ) : null}

              {/* Latest Products */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    Latest Products
                  </Text>
                </View>

                {renderProductGrid(latestProducts)}
              </View>
            </>
          )}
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
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  logo: {
    fontSize: 28,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  greeting: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 4,
  },

  headerButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
    gap: 10,
    marginBottom: 20,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: THEME.colors.text,
    paddingVertical: 12,
  },

  banner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 18,
    padding: 22,
    overflow: "hidden",
    marginBottom: 26,
  },

  bannerContent: {
    flex: 1,
  },

  bannerLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#FFFFFF",
    marginBottom: 10,
  },

  bannerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 34,
  },

  bannerSubtitle: {
    fontSize: 13,
    color: "#FFFFFF",
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 16,
  },

  shopButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },

  shopButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  section: {
    marginBottom: 26,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  viewAll: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.primary,
  },

  categoryList: {
    gap: 16,
    paddingVertical: 4,
  },

  categoryItem: {
    width: 78,
    alignItems: "center",
  },

  categoryIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: THEME.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  categoryImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    color: THEME.colors.text,
    marginTop: 8,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },

  loadingText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    marginTop: 14,
  },

  emptyContainer: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 30,
  },

  emptyText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    marginTop: 10,
    textAlign: "center",
  },

  errorContainer: {
    alignItems: "center",
    paddingVertical: 36,
    paddingHorizontal: 20,
  },

  errorText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: "center",
    marginVertical: 16,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },

  retryText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
});
