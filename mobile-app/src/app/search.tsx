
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
  RefreshControl,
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
import WishlistFeedback from "../components/common/WishlistFeedback";

import { THEME } from "../constants/theme";

import { productService } from "../services/productService";

import { useAuthStore } from "../store/authStore";
import { useWishlistStore } from "../store/wishlistStore";

import { useCartActions } from "../hooks/useCartActions";
import { useWishlistActions } from "../hooks/useWishlistActions";

import type {
  Product,
  ProductSort,
} from "../types/product";

type Feedback = {
  success: boolean;
  message: string;
};

type SearchFilters = {
  sort: ProductSort;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
};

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

const DEFAULT_FILTERS: SearchFilters = {
  sort: "newest",
};

const PAGE_SIZE = 12;

export default function SearchScreen() {
  const { width } = useWindowDimensions();

  const params = useLocalSearchParams<{
    q?: string;
  }>();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const [search, setSearch] = useState(
    params.q || ""
  );

  const [query, setQuery] = useState(
    params.q || ""
  );

  const [products, setProducts] =
    useState<Product[]>([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [showFilters, setShowFilters] =
    useState(false);

  const [sort, setSort] =
    useState<ProductSort>("newest");

  const [minPrice, setMinPrice] =
    useState("");

  const [maxPrice, setMaxPrice] =
    useState("");

  const [inStock, setInStock] =
    useState(false);

  const [filterError, setFilterError] =
    useState<string | null>(null);

  const [appliedFilters, setAppliedFilters] =
    useState<SearchFilters>({
      ...DEFAULT_FILTERS,
    });

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] =
    useState(1);

  const [totalProducts, setTotalProducts] =
    useState(0);

  const [retry, setRetry] = useState(0);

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

  const activeFilterCount =
    Number(appliedFilters.sort !== "newest") +
    Number(appliedFilters.minPrice !== undefined) +
    Number(appliedFilters.maxPrice !== undefined) +
    Number(appliedFilters.inStock === true);

  // Synchronize Search Parameters

  useEffect(() => {
    const nextQuery = params.q || "";

    setSearch(nextQuery);
    setQuery(nextQuery);
    setPage(1);
  }, [params.q]);

  // Load Customer Wishlist

  useEffect(() => {
    if (isAuthenticated) {
      void fetchWishlist();
    }
  }, [isAuthenticated, fetchWishlist]);

  // Fetch Search Results

  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const filters = {
          ...appliedFilters,
          page,
          limit: PAGE_SIZE,
        };

        const response = query.trim()
          ? await productService.searchProducts(
              query.trim(),
              filters
            )
          : await productService.getProducts(
              filters
            );

        if (!Array.isArray(response.data)) {
          throw new Error(
            "Unexpected product API response."
          );
        }

        if (!active) return;

        setProducts(response.data);

        setTotalPages(
          Math.max(
            1,
            response.pagination?.totalPages || 1
          )
        );

        setTotalProducts(
          response.pagination?.total ??
            response.data.length
        );
      } catch (err) {
        if (!active) return;

        setProducts([]);
        setTotalProducts(0);
        setTotalPages(1);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load products."
        );
      } finally {
        if (active) {
          setIsLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadProducts();

    return () => {
      active = false;
    };
  }, [
    isAuthenticated,
    query,
    appliedFilters,
    page,
    retry,
  ]);

  // Submit Search

  const handleSearch = () => {
    const keyword = search.trim();

    setCartFeedback(null);
    setWishlistFeedback(null);

    setQuery(keyword);
    setPage(1);

    router.setParams({
      q: keyword,
    });

    setRetry((previous) => previous + 1);
  };

  // Clear Search

  const handleClearSearch = () => {
    setSearch("");
    setQuery("");
    setPage(1);

    router.setParams({
      q: "",
    });

    setRetry((previous) => previous + 1);
  };

  // Apply Filters

  const handleApplyFilters = () => {
    setFilterError(null);

    const minimum = minPrice.trim()
      ? Number(minPrice)
      : undefined;

    const maximum = maxPrice.trim()
      ? Number(maxPrice)
      : undefined;

    if (
      minimum !== undefined &&
      (!Number.isFinite(minimum) || minimum < 0)
    ) {
      setFilterError(
        "Enter a valid minimum price."
      );
      return;
    }

    if (
      maximum !== undefined &&
      (!Number.isFinite(maximum) || maximum < 0)
    ) {
      setFilterError(
        "Enter a valid maximum price."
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
    setFilterError(null);

    setAppliedFilters({
      ...DEFAULT_FILTERS,
    });

    setPage(1);
    setShowFilters(false);
  };

  // Pull to Refresh

  const handleRefresh = () => {
    setRefreshing(true);

    setCartFeedback(null);
    setWishlistFeedback(null);

    setRetry((previous) => previous + 1);

    void fetchWishlist();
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

  // Toggle Wishlist Product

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

  // Previous Page

  const handlePreviousPage = () => {
    if (page <= 1 || isLoading) return;

    setPage((previous) => previous - 1);
  };

  // Next Page

  const handleNextPage = () => {
    if (
      page >= totalPages ||
      isLoading
    ) {
      return;
    }

    setPage((previous) => previous + 1);
  };

  // Protected Route

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <ScreenContainer padded={false}>

      {/* Header */}

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            accessibilityLabel="Go back"
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/home");
              }
            }}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={THEME.colors.text}
            />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.title}>
              Search Products
            </Text>

            <Text style={styles.subtitle}>
              Find your favorite products
            </Text>
          </View>

          <TouchableOpacity
            style={styles.headerIcon}
            accessibilityLabel="View wishlist"
            onPress={() =>
              router.push("/wishlist")
            }
          >
            <Ionicons
              name="heart-outline"
              size={25}
              color={THEME.colors.primary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerIcon}
            accessibilityLabel="View cart"
            onPress={() =>
              router.push("/cart")
            }
          >
            <Ionicons
              name="cart-outline"
              size={25}
              color={THEME.colors.primary}
            />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}

        <View style={styles.searchRow}>
          <View style={styles.searchContainer}>
            <Ionicons
              name="search-outline"
              size={21}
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
                accessibilityLabel="Clear search"
                onPress={handleClearSearch}
              >
                <Ionicons
                  name="close-circle"
                  size={21}
                  color={THEME.colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.searchButton}
              accessibilityLabel="Search"
              onPress={handleSearch}
            >
              <Ionicons
                name="search"
                size={20}
                color="#ffffff"
              />
            </TouchableOpacity>
          </View>

          {/* Filter Button */}

          <TouchableOpacity
            style={[
              styles.filterButton,
              showFilters &&
                styles.filterButtonActive,
            ]}
            accessibilityLabel="Product filters"
            onPress={() =>
              setShowFilters((previous) => !previous)
            }
          >
            <Ionicons
              name="options-outline"
              size={24}
              color={
                showFilters
                  ? "#ffffff"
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
      </View>

      {/* Cart Feedback */}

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

        {/* Filter Panel */}

        {showFilters ? (
          <View style={styles.filterPanel}>
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>
                Filter & Sort
              </Text>

              <TouchableOpacity
                onPress={handleResetFilters}
              >
                <Text style={styles.resetText}>
                  Reset All
                </Text>
              </TouchableOpacity>
            </View>

            {/* Sort Options */}

            <Text style={styles.fieldLabel}>
              Sort By
            </Text>

            <View style={styles.sortOptions}>
              {SORT_OPTIONS.map((option) => {
                const selected =
                  sort === option.value;

                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.sortOption,
                      selected &&
                        styles.sortOptionActive,
                    ]}
                    onPress={() =>
                      setSort(option.value)
                    }
                  >
                    {selected ? (
                      <Ionicons
                        name="checkmark"
                        size={16}
                        color="#ffffff"
                      />
                    ) : null}

                    <Text
                      style={[
                        styles.sortOptionText,
                        selected &&
                          styles.sortOptionTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Price Range */}

            <Text style={styles.fieldLabel}>
              Price Range (LKR)
            </Text>

            <View style={styles.priceRow}>
              <View style={styles.priceField}>
                <Text style={styles.priceLabel}>
                  Minimum Price
                </Text>

                <TextInput
                  style={styles.priceInput}
                  value={minPrice}
                  onChangeText={(value) => {
                    setMinPrice(value);
                    setFilterError(null);
                  }}
                  placeholder="Rs. 0"
                  placeholderTextColor={
                    THEME.colors.textMuted
                  }
                  keyboardType="decimal-pad"
                />
              </View>

              <Text style={styles.priceSeparator}>
                —
              </Text>

              <View style={styles.priceField}>
                <Text style={styles.priceLabel}>
                  Maximum Price
                </Text>

                <TextInput
                  style={styles.priceInput}
                  value={maxPrice}
                  onChangeText={(value) => {
                    setMaxPrice(value);
                    setFilterError(null);
                  }}
                  placeholder="No limit"
                  placeholderTextColor={
                    THEME.colors.textMuted
                  }
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            {/* Stock Filter */}

            <TouchableOpacity
              style={styles.checkboxRow}
              accessibilityRole="checkbox"
              accessibilityState={{
                checked: inStock,
              }}
              onPress={() =>
                setInStock((previous) => !previous)
              }
            >
              <View
                style={[
                  styles.checkbox,
                  inStock &&
                    styles.checkboxActive,
                ]}
              >
                {inStock ? (
                  <Ionicons
                    name="checkmark"
                    size={17}
                    color="#ffffff"
                  />
                ) : null}
              </View>

              <Text style={styles.checkboxText}>
                In-stock products only
              </Text>
            </TouchableOpacity>

            {filterError ? (
              <Text style={styles.filterError}>
                {filterError}
              </Text>
            ) : null}

            {/* Filter Actions */}

            <View style={styles.filterActions}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleResetFilters}
              >
                <Text style={styles.secondaryButtonText}>
                  Reset
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applyButton}
                onPress={handleApplyFilters}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#ffffff"
                />

                <Text style={styles.buttonText}>
                  Apply Filters
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Results Header */}

        <View style={styles.resultsHeader}>
          <View style={styles.resultsInfo}>
            <Text style={styles.resultsTitle}>
              {query
                ? `Results for "${query}"`
                : "All Products"}
            </Text>

            <Text style={styles.resultsCount}>
              {isLoading
                ? "Searching..."
                : `${totalProducts} products found`}
            </Text>
          </View>

          {activeFilterCount > 0 ? (
            <TouchableOpacity
              style={styles.activeFilterChip}
              onPress={handleResetFilters}
            >
              <Text style={styles.activeFilterText}>
                Clear Filters
              </Text>

              <Ionicons
                name="close"
                size={16}
                color={THEME.colors.primary}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Loading State */}

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={THEME.colors.primary}
            />

            <Text style={styles.loadingText}>
              Finding products...
            </Text>
          </View>
        ) : error ? (

          /* Error State */

          <View style={styles.errorContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={45}
              color={THEME.colors.error}
            />

            <Text style={styles.emptyTitle}>
              Unable to load products
            </Text>

            <Text style={styles.errorText}>
              {error}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() =>
                setRetry(
                  (previous) => previous + 1
                )
              }
            >
              <Text style={styles.buttonText}>
                Try Again
              </Text>
            </TouchableOpacity>
          </View>
        ) : products.length === 0 ? (

          /* Empty Search Results */

          <View style={styles.center}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="search-outline"
                size={60}
                color={THEME.colors.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No products found
            </Text>

            <Text style={styles.emptyText}>
              Try a different keyword or adjust
              your filters to find more products.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {
                handleClearSearch();
                handleResetFilters();
              }}
            >
              <Text style={styles.buttonText}>
                Browse All Products
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>

            {/* Product Grid */}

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

            {/* Pagination */}

            {totalPages > 1 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  disabled={
                    page <= 1 || isLoading
                  }
                  style={[
                    styles.pageButton,
                    page <= 1 &&
                      styles.disabledButton,
                  ]}
                  onPress={handlePreviousPage}
                >
                  <Ionicons
                    name="chevron-back"
                    size={19}
                    color={THEME.colors.primary}
                  />

                  <Text style={styles.pageButtonText}>
                    Previous
                  </Text>
                </TouchableOpacity>

                <View style={styles.pageIndicator}>
                  <Text style={styles.pageText}>
                    Page {page} of {totalPages}
                  </Text>
                </View>

                <TouchableOpacity
                  disabled={
                    page >= totalPages ||
                    isLoading
                  }
                  style={[
                    styles.pageButton,
                    page >= totalPages &&
                      styles.disabledButton,
                  ]}
                  onPress={handleNextPage}
                >
                  <Text style={styles.pageButtonText}>
                    Next
                  </Text>

                  <Ionicons
                    name="chevron-forward"
                    size={19}
                    color={THEME.colors.primary}
                  />
                </TouchableOpacity>
              </View>
            ) : null}

          </>
        )}

        {/* Continue Shopping */}

        <TouchableOpacity
          style={styles.continueButton}
          onPress={() =>
            router.push("/home")
          }
        >
          <Ionicons
            name="arrow-back"
            size={18}
            color={THEME.colors.primary}
          />

          <Text style={styles.continueText}>
            Back to Home
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    gap: 16,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  headerContent: {
    flex: 1,
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 4,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 8,
  },

  searchInput: {
    flex: 1,
    minHeight: 40,
    fontSize: 14,
    color: THEME.colors.text,
  },

  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: THEME.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  filterButton: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  filterButtonActive: {
    backgroundColor: THEME.colors.primary,
  },

  filterBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: THEME.colors.error,
    alignItems: "center",
    justifyContent: "center",
  },

  filterBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#ffffff",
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

  filterPanel: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 18,
    marginBottom: 22,
  },

  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  filterTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  resetText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  fieldLabel: {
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

  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  sortOptionActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  sortOptionText: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  sortOptionTextActive: {
    color: "#ffffff",
  },

  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 22,
  },

  priceField: {
    flex: 1,
  },

  priceLabel: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginBottom: 8,
  },

  priceInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 14,
    color: THEME.colors.text,
    backgroundColor: THEME.colors.background,
  },

  priceSeparator: {
    fontSize: 18,
    color: THEME.colors.textMuted,
    marginTop: 22,
  },

  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 22,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  checkboxActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  checkboxText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  filterError: {
    fontSize: 13,
    color: THEME.colors.error,
    marginBottom: 15,
  },

  filterActions: {
    flexDirection: "row",
    gap: 12,
  },

  secondaryButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
  },

  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  applyButton: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 10,
    backgroundColor: THEME.colors.primary,
  },

  buttonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    textAlign: "center",
  },

  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 18,
  },

  resultsInfo: {
    flex: 1,
  },

  resultsTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  resultsCount: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    marginTop: 6,
  },

  activeFilterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
  },

  activeFilterText: {
    fontSize: 11,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  productGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -5,
  },

  productGridItem: {
    padding: 5,
  },

  center: {
    minHeight: 330,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
    gap: 15,
  },

  loadingText: {
    fontSize: 14,
    color: THEME.colors.textMuted,
  },

  emptyIcon: {
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: THEME.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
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
    maxWidth: 320,
  },

  errorContainer: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    padding: 25,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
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
    paddingVertical: 14,
    marginTop: 8,
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 25,
  },

  pageButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },

  pageButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  disabledButton: {
    opacity: 0.4,
  },

  pageIndicator: {
    flex: 1,
    alignItems: "center",
  },

  pageText: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.textMuted,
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
