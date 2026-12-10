
import { Ionicons } from "@expo/vector-icons";

import {
  Redirect,
  router,
  useFocusEffect,
} from "expo-router";

import {
  useCallback,
  useState,
} from "react";

import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenContainer from "../../components/common/ScreenContainer";

import { THEME } from "../../constants/theme";

import { useAuthStore } from "../../store/authStore";

import { orderService } from "../../services/orderService";

import type {
  Order,
  OrderStatus,
} from "../../types/order";

import { formatPrice } from "../../utils/productUtils";

import {
  formatOrderDate,
  getOrderStatusLabel,
  getOrderStatusColor,
  getPaymentStatusLabel,
  getPaymentStatusColor,
  getPaymentMethodLabel,
  getOrderTotalQuantity,
} from "../../utils/orderUtils";

type OrderFilter = "all" | OrderStatus;

const FILTERS: {
  id: OrderFilter;
  label: string;
}[] = [
  { id: "all", label: "All Orders" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "processing", label: "Processing" },
  { id: "shipped", label: "Shipped" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  {
    id: "partially_cancelled",
    label: "Partially Cancelled",
  },
];

const PAGE_SIZE = 10;

export default function MyOrdersScreen() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const customerEmail = useAuthStore(
    (state) => state.user?.email
  );

  const [orders, setOrders] =
    useState<Order[]>([]);

  const [filter, setFilter] =
    useState<OrderFilter>("all");

  const [isLoading, setIsLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [page, setPage] =
    useState(1);

  const [totalPages, setTotalPages] =
    useState(1);

  const [totalOrders, setTotalOrders] =
    useState(0);

  const [reloadKey, setReloadKey] =
    useState(0);

  const loadOrders = useCallback(
    async (isActive: () => boolean) => {
      setIsLoading(true);
      setError(null);

      try {
        const response =
          await orderService.getMyOrders({
            page,
            limit: PAGE_SIZE,

            ...(filter !== "all"
              ? { status: filter }
              : {}),
          });

        if (!isActive()) return;

        const result =
          response.orders ??
          response.data ??
          [];

        setOrders(result);

        setTotalPages(
          Math.max(
            1,
            response.pagination?.totalPages || 1
          )
        );

        setTotalOrders(
          response.pagination?.totalOrders ??
            response.count ??
            result.length
        );

      } catch (err) {
        if (!isActive()) return;

        const apiError = err as {
          response?: {
            data?: {
              message?: string;
            };
          };
          message?: string;
        };

        setOrders([]);

        setError(
          apiError.response?.data?.message ||
          apiError.message ||
          "Unable to load your orders."
        );

      } finally {
        if (isActive()) {
          setIsLoading(false);
          setRefreshing(false);
        }
      }
    },
    [page, filter]
  );

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;

      let active = true;

      setOrders([]);

      void loadOrders(() => {
        const auth = useAuthStore.getState();

        return (
          active &&
          auth.isAuthenticated &&
          auth.user?.email === customerEmail
        );
      });

      return () => {
        active = false;
      };
    }, [
      isAuthenticated,
      customerEmail,
      loadOrders,
      reloadKey,
    ])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    setReloadKey((value) => value + 1);
  };

  const handleFilter = (
    nextFilter: OrderFilter
  ) => {
    if (nextFilter === filter) return;

    setOrders([]);
    setPage(1);
    setFilter(nextFilter);
  };

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <ScreenContainer padded={false}>

      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/account");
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

        <View style={styles.flexContent}>
          <Text style={styles.headerTitle}>
            My Orders
          </Text>

          <Text style={styles.subtitle}>
            View and track your purchases
          </Text>
        </View>

        <TouchableOpacity
          style={styles.backButton}
          onPress={handleRefresh}
          disabled={isLoading}
          accessibilityLabel="Refresh orders"
        >
          <Ionicons
            name="refresh-outline"
            size={24}
            color={THEME.colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Order Status Filters */}

      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() =>
                handleFilter(item.id)
              }
              style={[
                styles.filterButton,
                filter === item.id &&
                  styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === item.id &&
                    styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        }
      >

        {/* Loading */}

        {isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color={THEME.colors.primary}
            />

            <Text style={styles.subtitle}>
              Loading your orders...
            </Text>
          </View>

        ) : error ? (

          /* Error */

          <View style={styles.centerContainer}>
            <Ionicons
              name="alert-circle-outline"
              size={65}
              color={THEME.colors.error}
            />

            <Text style={styles.emptyTitle}>
              Unable to Load Orders
            </Text>

            <Text style={styles.centerText}>
              {error}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleRefresh}
            >
              <Text style={styles.primaryButtonText}>
                Try Again
              </Text>
            </TouchableOpacity>
          </View>

        ) : orders.length === 0 ? (

          /* Empty State */

          <View style={styles.centerContainer}>
            <Ionicons
              name="receipt-outline"
              size={80}
              color={THEME.colors.textMuted}
            />

            <Text style={styles.emptyTitle}>
              No Orders Found
            </Text>

            <Text style={styles.centerText}>
              {filter === "all"
                ? "You haven't placed any orders yet."
                : "No orders match this status."}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() =>
                filter === "all"
                  ? router.replace("/(tabs)/home")
                  : handleFilter("all")
              }
            >
              <Text style={styles.primaryButtonText}>
                {filter === "all"
                  ? "Start Shopping"
                  : "View All Orders"}
              </Text>
            </TouchableOpacity>
          </View>

        ) : (

          /* Orders List */

          <>
            <Text style={styles.resultCount}>
              {totalOrders} order
              {totalOrders === 1 ? "" : "s"}
            </Text>

            {orders.map((order) => {
              const statusColor =
                getOrderStatusColor(order.status);

              const paymentColor =
                getPaymentStatusColor(
                  order.paymentStatus
                );

              const firstItem =
                order.sellerOrders?.[0]?.items?.[0];

              return (
                <View
                  key={order._id}
                  style={styles.orderCard}
                >

                  {/* Order Number and Status */}

                  <View style={styles.orderHeader}>
                    <View style={styles.flexContent}>
                      <Text style={styles.orderNumber}>
                        {order.orderNumber}
                      </Text>

                      <Text style={styles.subtitle}>
                        {formatOrderDate(
                          order.createdAt
                        )}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            `${statusColor}18`,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: statusColor },
                        ]}
                      >
                        {getOrderStatusLabel(
                          order.status
                        )}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Product Information */}

                  <View style={styles.productRow}>
                    <View style={styles.productIcon}>
                      <Ionicons
                        name="cube-outline"
                        size={32}
                        color={THEME.colors.primary}
                      />
                    </View>

                    <View style={styles.flexContent}>
                      <Text
                        style={styles.productName}
                        numberOfLines={2}
                      >
                        {firstItem?.name ||
                          "Order Items"}
                      </Text>

                      <Text style={styles.subtitle}>
                        {getOrderTotalQuantity(
                          order
                        )} item(s)
                      </Text>

                      <Text style={styles.subtitle}>
                        {order.sellerOrders?.length ||
                          0} seller order(s)
                      </Text>
                    </View>
                  </View>

                  {/* Payment Information */}

                  <View style={styles.paymentBox}>
                    <View style={styles.summaryRow}>
                      <Text style={styles.subtitle}>
                        Payment Method
                      </Text>

                      <Text style={styles.value}>
                        {getPaymentMethodLabel(
                          order.paymentMethod
                        )}
                      </Text>
                    </View>

                    <View style={styles.summaryRow}>
                      <Text style={styles.subtitle}>
                        Payment Status
                      </Text>

                      <Text
                        style={[
                          styles.value,
                          { color: paymentColor },
                        ]}
                      >
                        {getPaymentStatusLabel(
                          order.paymentStatus
                        )}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Order Total */}

                  <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>
                      Order Total
                    </Text>

                    <Text style={styles.total}>
                      {formatPrice(order.total)}
                    </Text>
                  </View>

                  {/* Order Details */}

                  <TouchableOpacity
                    style={styles.detailsButton}
                    onPress={() =>
                      router.push({
                        pathname: "/orders/[id]",
                        params: {
                          id: order._id,
                        },
                      })
                    }
                  >
                    <Text style={styles.detailsText}>
                      View Order Details
                    </Text>

                    <Ionicons
                      name="arrow-forward"
                      size={20}
                      color={THEME.colors.primary}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}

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
                    color={THEME.colors.primary}
                  />
                </TouchableOpacity>

                <Text style={styles.value}>
                  Page {page} of {totalPages}
                </Text>

                <TouchableOpacity
                  disabled={page >= totalPages}
                  style={[
                    styles.pageButton,
                    page >= totalPages &&
                      styles.disabled,
                  ]}
                  onPress={() =>
                    setPage((value) => value + 1)
                  }
                >
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={THEME.colors.primary}
                  />
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  flexContent: {
    flex: 1,
    gap: 5,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 12,
    lineHeight: 19,
    color: THEME.colors.textMuted,
  },

  filterContainer: {
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  filters: {
    padding: 14,
    gap: 9,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.background,
  },

  activeFilter: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  container: {
    width: "100%",
    maxWidth: 850,
    alignSelf: "center",
    padding: 18,
    gap: 16,
    flexGrow: 1,
  },

  resultCount: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.textMuted,
  },

  orderCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 18,
    gap: 16,
  },

  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  orderNumber: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  statusBadge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "800",
  },

  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },

  productRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  productIcon: {
    width: 75,
    height: 75,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  productName: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  paymentBox: {
    backgroundColor: THEME.colors.background,
    padding: 14,
    borderRadius: 10,
    gap: 12,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  value: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  total: {
    fontSize: 21,
    fontWeight: "900",
    color: THEME.colors.primary,
  },

  detailsButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  detailsText: {
    fontSize: 14,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  centerContainer: {
    flex: 1,
    minHeight: 350,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    padding: 20,
  },

  emptyTitle: {
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
    color: THEME.colors.text,
  },

  centerText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: THEME.colors.textMuted,
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 25,
    paddingVertical: 15,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    paddingVertical: 15,
  },

  pageButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.surface,
  },

  disabled: {
    opacity: 0.4,
  },
});
