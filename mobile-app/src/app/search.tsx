
import { Ionicons } from "@expo/vector-icons";
import {
  Redirect,
  router,
  useLocalSearchParams,
} from "expo-router";

import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import { ScreenContainer } from "../components/common";
import { ProductCard } from "../components/product";
import CartFeedback from "../components/common/CartFeedback";

import { THEME } from "../constants/theme";
import { productService } from "../services";
import { useAuthStore } from "../store/authStore";
import { useCartActions } from "../hooks/useCartActions";

import type {
  Product,
  ProductSort,
} from "../types";

interface SearchFilters {
  sort: ProductSort;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
}

const SORT_OPTIONS: {
  label: string;
  value: ProductSort;
}[] = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Top Rated", value: "rating" },
  { label: "Popular", value: "popular" },
];

export default function SearchScreen() {
  const { width } = useWindowDimensions();

  const { q, categoryId } = useLocalSearchParams<{
    q?: string;
    categoryId?: string;
  }>();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  // Search States
  const [search, setSearch] = useState(q || "");
  const [submittedSearch, setSubmittedSearch] =
    useState(q || "");

  const [selectedCategory, setSelectedCategory] =
    useState(categoryId || "");

  const [products, setProducts] =
    useState<Product[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter States
  const [showFilters, setShowFilters] =
    useState(false);

  const [sort, setSort] =
    useState<ProductSort>("newest");

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [filterError, setFilterError] = useState("");

  const [appliedFilters, setAppliedFilters] =
    useState<SearchFilters>({
      sort: "newest",
    });

  // Pagination States
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] =
    useState(0);

  const [refreshKey, setRefreshKey] = useState(0);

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

  // Handle Navigation Parameters
  useEffect(() => {
    setSearch(q || "");
    setSubmittedSearch(q || "");
    setSelectedCategory(categoryId || "");
    setPage(1);
  }, [q, categoryId]);

  // Load Search Results
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setError("");
      setProducts([]);

      try {
        const response =
          await productService.searchProducts(
            submittedSearch,
            {
              ...appliedFilters,
              category:
                selectedCategory || undefined,
              page,
              limit: 12,
            }
          );

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unexpected product response."
          );
        }

        if (active) {
          setProducts(response.data);

          setTotalPages(
            response.pagination?.totalPages || 1
          );

          setTotalProducts(
            response.pagination?.total ??
              response.data.length
          );
        }
      } catch (error) {
        console.error("Search error:", error);

        if (active) {
          setError(
            "Unable to load search results."
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [
    submittedSearch,
    selectedCategory,
    appliedFilters,
    page,
    refreshKey,
    isAuthenticated,
  ]);

  // Authentication Protection
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Back Navigation
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  };

  // Submit Search
  const handleSearch = () => {
    setSubmittedSearch(search.trim());
    setPage(1);
    setCartFeedback(null);
    setRefreshKey((value) => value + 1);
  };

  // Clear Search
  const handleClearSearch = () => {
    setSearch("");
    setSubmittedSearch("");
    setPage(1);
  };

  // Apply Filters
  const handleApplyFilters = () => {
    setFilterError("");

    const minimum =
      minPrice.trim() === ""
        ? undefined
        : Number(minPrice);

    const maximum =
      maxPrice.trim() === ""
        ? undefined
        : Number(maxPrice);

    if (
      minimum !== undefined &&
      (!Number.isFinite(minimum) || minimum < 0)
    ) {
      setFilterError(
        "Please enter a valid minimum price."
      );
      return;
    }

    if (
      maximum !== undefined &&
      (!Number.isFinite(maximum) || maximum < 0)
    ) {
      setFilterError(
        "Please enter a valid maximum price."
      );
      return;
    }

    if (
      minimum !== undefined &&
      maximum !== undefined &&
      minimum > maximum
    ) {
      setFilterError(
        "Minimum price cannot exceed maximum price."
      );
      return;
    }

    setAppliedFilters({
      sort,
      minPrice: minimum,
      maxPrice: maximum,
      inStock: inStock ? true : undefined,
    });

    setPage(1);
    setShowFilters(false);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSort("newest");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setFilterError("");

    setAppliedFilters({
      sort: "newest",
    });

    setSelectedCategory("");
    setPage(1);
    setShowFilters(false);
  };

  // Remove Category Filter
  const handleRemoveCategory = () => {
    setSelectedCategory("");
    setPage(1);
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

  // Active Filter Count
  const activeFilterCount =
    Number(appliedFilters.sort !== "newest") +
    Number(appliedFilters.minPrice !== undefined) +
    Number(appliedFilters.maxPrice !== undefined) +
    Number(appliedFilters.inStock === true) +
    Number(Boolean(selectedCategory));

  return (
    <ScreenContainer padded={false}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleBack}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Search Products
        </Text>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push("/cart")}
          accessibilityLabel="Shopping cart"
        >
          <Ionicons
            name="cart-outline"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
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
              onPress={handleClearSearch}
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

        {/* Filter Button */}
        <TouchableOpacity
          style={[
            styles.filterButton,
            showFilters &&
              styles.activeFilterButton,
          ]}
          onPress={() =>
            setShowFilters((value) => !value)
          }
          accessibilityLabel="Toggle filters"
        >
          <Ionicons
            name="options-outline"
            size={23}
            color={
              showFilters
                ? "#FFFFFF"
                : THEME.colors.primary
            }
          />

          {activeFilterCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>
                {activeFilterCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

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
      >
        <View style={styles.page}>

          {/* Active Category Filter */}
          {selectedCategory ? (
            <View style={styles.categoryChip}>
              <Ionicons
                name="grid-outline"
                size={16}
                color={THEME.colors.primary}
              />

              <Text style={styles.categoryChipText}>
                Category Filter Active
              </Text>

              <TouchableOpacity
                onPress={handleRemoveCategory}
                accessibilityLabel="Remove category filter"
              >
                <Ionicons
                  name="close"
                  size={18}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Filter Panel */}
          {showFilters ? (
            <View style={styles.filterPanel}>
              <View style={styles.filterHeader}>
                <Text style={styles.sectionTitle}>
                  Search Filters
                </Text>

                <TouchableOpacity
                  onPress={() =>
                    setShowFilters(false)
                  }
                  accessibilityLabel="Close filters"
                >
                  <Ionicons
                    name="close"
                    size={24}
                    color={THEME.colors.text}
                  />
                </TouchableOpacity>
              </View>

              {/* Sort Options */}
              <Text style={styles.filterLabel}>
                Sort By
              </Text>

              <View style={styles.sortOptions}>
                {SORT_OPTIONS.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.sortChip,
                      sort === option.value &&
                        styles.selectedSortChip,
                    ]}
                    onPress={() =>
                      setSort(option.value)
                    }
                  >
                    <Text
                      style={[
                        styles.sortChipText,
                        sort === option.value &&
                          styles.selectedSortText,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Price Range */}
              <Text style={styles.filterLabel}>
                Price Range (LKR)
              </Text>

              <View style={styles.priceRow}>
                <View style={styles.priceField}>
                  <Text style={styles.inputLabel}>
                    Minimum Price
                  </Text>

                  <TextInput
                    style={styles.priceInput}
                    value={minPrice}
                    onChangeText={setMinPrice}
                    placeholder="0"
                    placeholderTextColor={
                      THEME.colors.textMuted
                    }
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={styles.priceField}>
                  <Text style={styles.inputLabel}>
                    Maximum Price
                  </Text>

                  <TextInput
                    style={styles.priceInput}
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                    placeholder="Any"
                    placeholderTextColor={
                      THEME.colors.textMuted
                    }
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              {/* Stock Availability */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() =>
                  setInStock((value) => !value)
                }
                accessibilityRole="checkbox"
                accessibilityState={{
                  checked: inStock,
                }}
              >
                <View
                  style={[
                    styles.checkbox,
                    inStock &&
                      styles.checkedCheckbox,
                  ]}
                >
                  {inStock ? (
                    <Ionicons
                      name="checkmark"
                      size={17}
                      color="#FFFFFF"
                    />
                  ) : null}
                </View>

                <Text style={styles.checkboxLabel}>
                  In-stock products only
                </Text>
              </TouchableOpacity>

              {/* Filter Validation Error */}
              {filterError ? (
                <Text style={styles.errorText}>
                  {filterError}
                </Text>
              ) : null}

              {/* Filter Actions */}
              <View style={styles.filterActions}>
                <TouchableOpacity
                  style={styles.resetButton}
                  onPress={handleResetFilters}
                >
                  <Text style={styles.resetButtonText}>
                    Reset All
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={handleApplyFilters}
                >
                  <Text style={styles.primaryButtonText}>
                    Apply Filters
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Search Results Header */}
          <View style={styles.resultsHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                {submittedSearch
                  ? `Results for "${submittedSearch}"`
                  : "All Products"}
              </Text>

              {!isLoading && !error ? (
                <Text style={styles.resultsCount}>
                  {totalProducts} products found
                </Text>
              ) : null}
            </View>

            {activeFilterCount > 0 ? (
              <TouchableOpacity
                onPress={handleResetFilters}
              >
                <Text style={styles.linkText}>
                  Clear Filters
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Loading State */}
          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.stateText}>
                Searching products...
              </Text>
            </View>
          ) : error ? (

            /* Error State */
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
                {error}
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() =>
                  setRefreshKey((value) => value + 1)
                }
              >
                <Text style={styles.primaryButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : products.length === 0 ? (

            /* Empty Search Results */
            <View style={styles.stateContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="search-outline"
                  size={56}
                  color={THEME.colors.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                No products found
              </Text>

              <Text style={styles.stateText}>
                Try another keyword or change
                your search filters.
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => {
                  handleClearSearch();
                  handleResetFilters();
                }}
              >
                <Text style={styles.primaryButtonText}>
                  Browse All Products
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>

              {/* Responsive Product Grid */}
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
                      onPress={() =>
                        handleProductPress(product)
                      }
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

              {/* Pagination */}
              {totalPages > 1 ? (
                <View style={styles.pagination}>
                  <TouchableOpacity
                    style={[
                      styles.pageButton,
                      page <= 1 &&
                        styles.disabled,
                    ]}
                    disabled={page <= 1}
                    onPress={() =>
                      setPage((value) =>
                        Math.max(1, value - 1)
                      )
                    }
                    accessibilityLabel="Previous page"
                  >
                    <Ionicons
                      name="chevron-back"
                      size={22}
                      color={THEME.colors.primary}
                    />
                  </TouchableOpacity>

                  <Text style={styles.pageText}>
                    Page {page} of {totalPages}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.pageButton,
                      page >= totalPages &&
                        styles.disabled,
                    ]}
                    disabled={page >= totalPages}
                    onPress={() =>
                      setPage((value) =>
                        Math.min(
                          totalPages,
                          value + 1
                        )
                      )
                    }
                    accessibilityLabel="Next page"
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={22}
                      color={THEME.colors.primary}
                    />
                  </TouchableOpacity>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  searchSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
    backgroundColor: THEME.colors.surface,
  },

  searchContainer: {
    flex: 1,
    minWidth: 0,
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    paddingVertical: 12,
    color: THEME.colors.text,
  },

  searchButton: {
    width: 34,
    height: 34,
    borderRadius: 7,
    backgroundColor: THEME.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  filterButton: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  activeFilterButton: {
    backgroundColor: THEME.colors.primary,
  },

  filterBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: THEME.colors.error,
    alignItems: "center",
    justifyContent: "center",
  },

  filterBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  page: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    padding: 16,
  },

  categoryChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    marginBottom: 16,
  },

  categoryChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.primary,
  },

  filterPanel: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
    marginBottom: 22,
  },

  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  filterLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
    marginBottom: 12,
  },

  sortOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 24,
  },

  sortChip: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },

  selectedSortChip: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  sortChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.textSecondary,
  },

  selectedSortText: {
    color: "#FFFFFF",
  },

  priceRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 22,
  },

  priceField: {
    flex: 1,
    minWidth: 0,
  },

  inputLabel: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginBottom: 8,
  },

  priceInput: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 8,
    color: THEME.colors.text,
    fontSize: 14,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
  },

  checkedCheckbox: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  checkboxLabel: {
    fontSize: 14,
    color: THEME.colors.text,
  },

  errorText: {
    fontSize: 13,
    color: THEME.colors.error,
    marginBottom: 14,
  },

  filterActions: {
    flexDirection: "row",
    gap: 12,
  },

  resetButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  resetButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  applyButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: THEME.colors.primary,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 9,
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 18,
  },

  resultsCount: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 6,
  },

  linkText: {
    fontSize: 12,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 65,
    paddingHorizontal: 20,
    gap: 16,
  },

  stateText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: THEME.colors.textSecondary,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    color: THEME.colors.text,
  },

  emptyIcon: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    marginTop: 28,
  },

  pageButton: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  pageText: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  disabled: {
    opacity: 0.4,
  },
});
