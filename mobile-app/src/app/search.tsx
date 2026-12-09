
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
import { THEME } from "../constants/theme";
import { productService } from "../services";
import { useAuthStore } from "../store/authStore";

import type {
  Product,
  ProductSort,
} from "../types";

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
  const { q } = useLocalSearchParams<{
    q?: string;
  }>();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const { width } = useWindowDimensions();

  const [search, setSearch] = useState(q || "");
  const [query, setQuery] = useState(q || "");

  const [products, setProducts] =
    useState<Product[]>([]);

  const [sort, setSort] =
    useState<ProductSort>("newest");

  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const [appliedMin, setAppliedMin] =
    useState<number | undefined>();

  const [appliedMax, setAppliedMax] =
    useState<number | undefined>();

  const [inStock, setInStock] = useState(false);
  const [appliedStock, setAppliedStock] = useState(false);

  const [showSort, setShowSort] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [retry, setRetry] = useState(0);

  const columns =
    width >= 1000 ? 4 : width >= 650 ? 3 : 2;

  useEffect(() => {
    setSearch(q || "");
    setQuery(q || "");
    setPage(1);
  }, [q]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setError("");
      setProducts([]);

      try {
        const response =
          await productService.searchProducts(query, {
            sort,
            minPrice: appliedMin,
            maxPrice: appliedMax,
            inStock: appliedStock || undefined,
            page,
            limit: 12,
          });

        if (!Array.isArray(response.data)) {
          throw new Error("Unexpected product response");
        }

        if (active) {
          setProducts(response.data);
          setTotalPages(
            response.pagination?.totalPages || 1
          );
        }
      } catch {
        if (active) {
          setError("Unable to load search results.");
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
    query,
    sort,
    appliedMin,
    appliedMax,
    appliedStock,
    page,
    retry,
    isAuthenticated,
  ]);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  const handleSearch = () => {
    setPage(1);
    setQuery(search.trim());
  };

  const applyFilters = () => {
    setFilterError("");

    const min =
      minPrice.trim() === ""
        ? undefined
        : Number(minPrice);

    const max =
      maxPrice.trim() === ""
        ? undefined
        : Number(maxPrice);

    if (
      (min !== undefined &&
        (!Number.isFinite(min) || min < 0)) ||
      (max !== undefined &&
        (!Number.isFinite(max) || max < 0))
    ) {
      setFilterError("Enter valid price values.");
      return;
    }

    if (
      min !== undefined &&
      max !== undefined &&
      min > max
    ) {
      setFilterError(
        "Maximum price must be greater than or equal to minimum price."
      );
      return;
    }

    setAppliedMin(min);
    setAppliedMax(max);
    setAppliedStock(inStock);
    setPage(1);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setAppliedMin(undefined);
    setAppliedMax(undefined);
    setAppliedStock(false);
    setSort("newest");
    setFilterError("");
    setPage(1);
    setShowFilters(false);
  };

  const handleProductPress = (product: Product) => {
    router.push({
      pathname: "/product/[id]" as never,
      params: { id: product._id },
    });
  };

  return (
    <ScreenContainer padded={false}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.page}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/home");
                }
              }}
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={THEME.colors.text}
              />
            </TouchableOpacity>

            <Text style={styles.title}>
              Search Products
            </Text>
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

            {search.length > 0 ? (
              <TouchableOpacity
                onPress={() => {
                  setSearch("");
                  setQuery("");
                  setPage(1);
                }}
                accessibilityLabel="Clear search"
              >
                <Ionicons
                  name="close-circle"
                  size={22}
                  color={THEME.colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={handleSearch}
              accessibilityLabel="Search"
            >
              <Ionicons
                name="arrow-forward-circle"
                size={28}
                color={THEME.colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Sort and Filter Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                setShowSort(!showSort);
                setShowFilters(false);
              }}
            >
              <Ionicons
                name="swap-vertical-outline"
                size={20}
                color={THEME.colors.text}
              />

              <Text style={styles.actionText}>
                Sort
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                setShowFilters(!showFilters);
                setShowSort(false);
              }}
            >
              <Ionicons
                name="options-outline"
                size={20}
                color={THEME.colors.text}
              />

              <Text style={styles.actionText}>
                Filters
              </Text>
            </TouchableOpacity>
          </View>

          {/* Sort Options */}
          {showSort ? (
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>
                Sort By
              </Text>

              {SORT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={styles.sortOption}
                  onPress={() => {
                    setSort(option.value);
                    setPage(1);
                    setShowSort(false);
                  }}
                >
                  <Text style={styles.actionText}>
                    {option.label}
                  </Text>

                  <Ionicons
                    name={
                      sort === option.value
                        ? "radio-button-on"
                        : "radio-button-off"
                    }
                    size={22}
                    color={
                      sort === option.value
                        ? THEME.colors.primary
                        : THEME.colors.textMuted
                    }
                  />
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {/* Filter Panel */}
          {showFilters ? (
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>
                Price Range (LKR)
              </Text>

              <View style={styles.priceRow}>
                <TextInput
                  style={styles.priceInput}
                  value={minPrice}
                  onChangeText={setMinPrice}
                  placeholder="Min price"
                  placeholderTextColor={THEME.colors.textMuted}
                  keyboardType="decimal-pad"
                />

                <Text style={styles.actionText}>
                  -
                </Text>

                <TextInput
                  style={styles.priceInput}
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  placeholder="Max price"
                  placeholderTextColor={THEME.colors.textMuted}
                  keyboardType="decimal-pad"
                />
              </View>

              <TouchableOpacity
                style={styles.stockOption}
                onPress={() => setInStock(!inStock)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: inStock }}
              >
                <Ionicons
                  name={
                    inStock
                      ? "checkbox"
                      : "square-outline"
                  }
                  size={24}
                  color={THEME.colors.primary}
                />

                <Text style={styles.actionText}>
                  In-stock products only
                </Text>
              </TouchableOpacity>

              {filterError ? (
                <Text style={styles.errorText}>
                  {filterError}
                </Text>
              ) : null}

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={resetFilters}
                >
                  <Text style={styles.actionText}>
                    Reset
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={applyFilters}
                >
                  <Text style={styles.primaryButtonText}>
                    Apply Filters
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* Results Header */}
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>
              {query
                ? `Results for "${query}"`
                : "All Products"}
            </Text>

            {!isLoading && !error ? (
              <Text style={styles.secondaryText}>
                {products.length} products on this page
              </Text>
            ) : null}
          </View>

          {/* Search Results */}
          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.secondaryText}>
                Loading products...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateContainer}>
              <Ionicons
                name="cloud-offline-outline"
                size={48}
                color={THEME.colors.error}
              />

              <Text style={styles.secondaryText}>
                {error}
              </Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={() =>
                  setRetry((value) => value + 1)
                }
              >
                <Text style={styles.primaryButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : products.length === 0 ? (
            <View style={styles.stateContainer}>
              <Ionicons
                name="search-outline"
                size={48}
                color={THEME.colors.textMuted}
              />

              <Text style={styles.resultsTitle}>
                No products found
              </Text>

              <Text style={styles.secondaryText}>
                Try another keyword or change your filters.
              </Text>

              <TouchableOpacity
                onPress={resetFilters}
              >
                <Text style={styles.linkText}>
                  Reset Filters
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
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

              {/* Pagination */}
              {totalPages > 1 ? (
                <View style={styles.pagination}>
                  <TouchableOpacity
                    disabled={page <= 1}
                    style={[
                      styles.pageButton,
                      page <= 1 && styles.disabled,
                    ]}
                    onPress={() =>
                      setPage((value) => value - 1)
                    }
                  >
                    <Ionicons
                      name="chevron-back"
                      size={20}
                      color={THEME.colors.text}
                    />
                  </TouchableOpacity>

                  <Text style={styles.actionText}>
                    Page {page} of {totalPages}
                  </Text>

                  <TouchableOpacity
                    disabled={page >= totalPages}
                    style={[
                      styles.pageButton,
                      page >= totalPages && styles.disabled,
                    ]}
                    onPress={() =>
                      setPage((value) => value + 1)
                    }
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={THEME.colors.text}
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
    alignItems: "center",
    gap: 16,
    marginBottom: 20,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 14,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    marginBottom: 16,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: THEME.colors.text,
    paddingVertical: 12,
  },

  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },

  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
  },

  actionText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  panel: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },

  panelTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: THEME.colors.text,
    marginBottom: 16,
  },

  sortOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },

  priceInput: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: THEME.colors.text,
  },

  stockOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  primaryButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },

  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  errorText: {
    color: THEME.colors.error,
    fontSize: 13,
    marginBottom: 12,
  },

  resultsHeader: {
    marginVertical: 16,
    gap: 6,
  },

  resultsTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  secondaryText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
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
    paddingVertical: 50,
    gap: 14,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },

  linkText: {
    color: THEME.colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },

  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    marginTop: 24,
  },

  pageButton: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  disabled: {
    opacity: 0.4,
  },
});
