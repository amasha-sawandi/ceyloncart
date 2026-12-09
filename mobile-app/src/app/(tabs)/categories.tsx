
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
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

import type {
  Category,
  Product,
} from "../../types";

export default function CategoriesScreen() {
  const { width } = useWindowDimensions();

  const { categoryId } = useLocalSearchParams<{
    categoryId?: string;
  }>();

  const [categories, setCategories] =
    useState<Category[]>([]);

  const [products, setProducts] =
    useState<Product[]>([]);

  const [selectedCategory, setSelectedCategory] =
    useState<string | null>(categoryId || null);

  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [productsLoading, setProductsLoading] =
    useState(false);

  const [error, setError] = useState("");
  const [productError, setProductError] = useState("");

  const [categoryRetry, setCategoryRetry] = useState(0);
  const [productRetry, setProductRetry] = useState(0);

  const columns = width >= 1000 ? 4 : width >= 650 ? 3 : 2;

  // Load categories
  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data =
          await categoryService.getCategories();

        if (!Array.isArray(data)) {
          throw new Error("Unexpected category response");
        }

        if (active) {
          setCategories(data);
        }
      } catch {
        if (active) {
          setError("Unable to load categories.");
        }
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

  // Handle category selected from Home Screen
  useEffect(() => {
    if (categoryId) {
      setSelectedCategory(categoryId);
    }
  }, [categoryId]);

  // Load products for selected category
  useEffect(() => {
    let active = true;

    if (!selectedCategory) {
      setProducts([]);
      setProductsLoading(false);
      setProductError("");
      return;
    }

    const loadProducts = async () => {
      setProductsLoading(true);
      setProductError("");
      setProducts([]);

      try {
        const response =
          await productService.getProductsByCategory(
            selectedCategory,
            1,
            20
          );

        if (!Array.isArray(response.data)) {
          throw new Error("Unexpected product response");
        }

        if (active) {
          setProducts(response.data);
        }
      } catch {
        if (active) {
          setProductError("Unable to load products.");
        }
      } finally {
        if (active) {
          setProductsLoading(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [selectedCategory, productRetry]);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    return categories.filter((category) =>
      category.name.toLowerCase().includes(query)
    );
  }, [categories, search]);

  const selectedCategoryName =
    categories.find(
      (category) => category._id === selectedCategory
    )?.name || "Products";

  const handleProductPress = (product: Product) => {
    router.push({
      pathname: "/product/[id]" as never,
      params: {
        id: product._id,
      },
    });
  };

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.page}>
          {/* Header */}
          <Text style={styles.title}>
            Categories
          </Text>

          <Text style={styles.subtitle}>
            Explore our product categories
          </Text>

          {/* Category Search */}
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
              placeholderTextColor={THEME.colors.textMuted}
            />

            {search.length > 0 ? (
              <TouchableOpacity
                onPress={() => setSearch("")}
                accessibilityLabel="Clear search"
              >
                <Ionicons
                  name="close-circle"
                  size={22}
                  color={THEME.colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Category Loading */}
          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.stateText}>
                Loading categories...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateContainer}>
              <Ionicons
                name="cloud-offline-outline"
                size={42}
                color={THEME.colors.error}
              />

              <Text style={styles.stateText}>
                {error}
              </Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={() =>
                  setCategoryRetry((value) => value + 1)
                }
              >
                <Text style={styles.retryText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : filteredCategories.length === 0 ? (
            <View style={styles.stateContainer}>
              <Ionicons
                name="grid-outline"
                size={42}
                color={THEME.colors.textMuted}
              />

              <Text style={styles.stateText}>
                No categories found
              </Text>
            </View>
          ) : (
            /* Category Grid */
            <View style={styles.categoryGrid}>
              {filteredCategories.map((category) => {
                const isSelected =
                  selectedCategory === category._id;

                return (
                  <View
                    key={category._id}
                    style={styles.categoryWrapper}
                  >
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        setSelectedCategory(category._id)
                      }
                      style={[
                        styles.categoryCard,
                        isSelected &&
                          styles.selectedCategoryCard,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: isSelected,
                      }}
                    >
                      <View style={styles.iconContainer}>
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
                            size={30}
                            color={THEME.colors.primary}
                          />
                        )}
                      </View>

                      <Text
                        style={[
                          styles.categoryName,
                          isSelected &&
                            styles.selectedCategoryName,
                        ]}
                        numberOfLines={2}
                      >
                        {category.name}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}

          {/* Selected Category Products */}
          {selectedCategory ? (
            <View style={styles.productsSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {selectedCategoryName}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    setSelectedCategory(null);
                    router.setParams({
                      categoryId: "",
                    });
                  }}
                >
                  <Text style={styles.clearText}>
                    Clear
                  </Text>
                </TouchableOpacity>
              </View>

              {productsLoading ? (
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
                <View style={styles.stateContainer}>
                  <Text style={styles.stateText}>
                    {productError}
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={() =>
                      setProductRetry((value) => value + 1)
                    }
                  >
                    <Text style={styles.retryText}>
                      Try Again
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : products.length === 0 ? (
                <View style={styles.stateContainer}>
                  <Ionicons
                    name="cube-outline"
                    size={42}
                    color={THEME.colors.textMuted}
                  />

                  <Text style={styles.stateText}>
                    No products in this category
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.productCount}>
                    Showing {products.length} products
                  </Text>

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
                </>
              )}
            </View>
          ) : (
            <View style={styles.stateContainer}>
              <Ionicons
                name="bag-handle-outline"
                size={42}
                color={THEME.colors.textMuted}
              />

              <Text style={styles.stateText}>
                Select a category to explore products
              </Text>
            </View>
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
    padding: 16,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    marginTop: 6,
    marginBottom: 20,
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

  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  categoryWrapper: {
    width: "33.333%",
    padding: 5,
  },

  categoryCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    minHeight: 125,
  },

  selectedCategoryCard: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryLight,
  },

  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 10,
  },

  categoryImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  categoryName: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.text,
    textAlign: "center",
  },

  selectedCategoryName: {
    color: THEME.colors.primary,
  },

  productsSection: {
    marginTop: 28,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  clearText: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.primary,
  },

  productCount: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginBottom: 12,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    paddingHorizontal: 16,
  },

  stateText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: "center",
    marginTop: 12,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 16,
  },

  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
