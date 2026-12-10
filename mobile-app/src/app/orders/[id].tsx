
import { Ionicons } from "@expo/vector-icons";
import {
  Redirect,
  router,
  useLocalSearchParams,
  useFocusEffect,
} from "expo-router";

import {
  useCallback,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenContainer from "../../components/common/ScreenContainer";

import { THEME } from "../../constants/theme";

import { useAuthStore } from "../../store/authStore";

import { orderService } from "../../services/orderService";

import type {
  Order,
  SellerOrder,
} from "../../types/order";

import { formatPrice } from "../../utils/productUtils";

import {
  formatOrderDateTime,
  getOrderStatusLabel,
  getOrderStatusColor,
  getPaymentStatusLabel,
  getPaymentStatusColor,
  getPaymentMethodLabel,
  getOrderShippingFee,
  getOrderTotalQuantity,
  getOrderSellerName,
  canCancelSellerOrder,
  getOrderTrackingIndex,
  ORDER_TRACKING_STEPS,
} from "../../utils/orderUtils";

// Enable only after verifying the backend
// cancellation endpoint and request format.
const CANCELLATION_ENABLED = true;

function getErrorMessage(error: unknown): string {
  const apiError = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  return (
    apiError.response?.data?.message ||
    apiError.message ||
    "Something went wrong. Please try again."
  );
}

export default function OrderDetailsScreen() {
  const params = useLocalSearchParams<{
    id: string;
  }>();

  const orderId = params.id;

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const customerEmail = useAuthStore(
    (state) => state.user?.email
  );

  const [order, setOrder] =
    useState<Order | null>(null);

  const [loadedOwner, setLoadedOwner] =
    useState<string | undefined>(undefined);

  const [isLoading, setIsLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [feedback, setFeedback] =
    useState<{
      message: string;
      success: boolean;
    } | null>(null);

  const [selectedSellerOrder, setSelectedSellerOrder] =
    useState<SellerOrder | null>(null);

  const [cancelReason, setCancelReason] =
    useState("");

  const [cancelError, setCancelError] =
    useState<string | null>(null);

  const [isCancelling, setIsCancelling] =
    useState(false);

  const [reloadKey, setReloadKey] =
    useState(0);

  const requestVersion = useRef(0);

  const cancellationLock = useRef(false);

  const isCurrentCustomer = useCallback(() => {
    const auth = useAuthStore.getState();

    return (
      auth.isAuthenticated &&
      auth.user?.email === customerEmail
    );
  }, [customerEmail]);

  const loadOrder = useCallback(async () => {
    const version = ++requestVersion.current;

    if (!orderId) {
      setError("Order ID is missing.");
      setIsLoading(false);
      setRefreshing(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result =
        await orderService.getOrderById(orderId);

      if (
        version !== requestVersion.current ||
        !isCurrentCustomer()
      ) {
        return;
      }

      setOrder(result);
      setLoadedOwner(customerEmail);
    } catch (err) {
      if (
        version !== requestVersion.current ||
        !isCurrentCustomer()
      ) {
        return;
      }

      setOrder(null);
      setError(getErrorMessage(err));
    } finally {
      if (
        version === requestVersion.current &&
        isCurrentCustomer()
      ) {
        setIsLoading(false);
        setRefreshing(false);
      }
    }
  }, [
    orderId,
    customerEmail,
    isCurrentCustomer,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;

      setOrder(null);
      setLoadedOwner(undefined);
      setSelectedSellerOrder(null);
      setCancelReason("");
      setCancelError(null);
      setFeedback(null);

      void loadOrder();

      return () => {
        requestVersion.current += 1;
      };
    }, [
      isAuthenticated,
      loadOrder,
      reloadKey,
    ])
  );

  const handleBack = () => {
    if (isCancelling) return;

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/orders");
    }
  };

  const handleRefresh = () => {
    if (isCancelling) return;

    setRefreshing(true);
    setReloadKey((value) => value + 1);
  };

  const openCancelModal = (
    sellerOrder: SellerOrder
  ) => {
    if (
      !CANCELLATION_ENABLED ||
      !order ||
      isCancelling ||
      !canCancelSellerOrder(order, sellerOrder)
    ) {
      return;
    }

    setSelectedSellerOrder(sellerOrder);
    setCancelReason("");
    setCancelError(null);
  };

  const closeCancelModal = () => {
    if (isCancelling) return;

    setSelectedSellerOrder(null);
    setCancelReason("");
    setCancelError(null);
  };

  const handleCancelOrder = async () => {
    if (
      !CANCELLATION_ENABLED ||
      !order ||
      !selectedSellerOrder ||
      cancellationLock.current ||
      !isCurrentCustomer()
    ) {
      return;
    }

    if (
      !canCancelSellerOrder(
        order,
        selectedSellerOrder
      )
    ) {
      setCancelError(
        "This order can no longer be cancelled."
      );
      return;
    }

    const reason = cancelReason.trim();

    if (reason.length < 5) {
      setCancelError(
        "Please enter a cancellation reason."
      );
      return;
    }

    const version = requestVersion.current;

    cancellationLock.current = true;

    setIsCancelling(true);
    setCancelError(null);
    setFeedback(null);

    try {
      await orderService.cancelSellerOrder(
        order._id,
        selectedSellerOrder._id,
        reason
      );

      if (
        version !== requestVersion.current ||
        !isCurrentCustomer()
      ) {
        return;
      }

      setSelectedSellerOrder(null);
      setCancelReason("");

      setFeedback({
        success: true,
        message: "Order cancelled successfully.",
      });

      await loadOrder();
    } catch (err) {
      if (
        version !== requestVersion.current ||
        !isCurrentCustomer()
      ) {
        return;
      }

      setSelectedSellerOrder(null);

      setFeedback({
        success: false,
        message:
          getErrorMessage(err) +
          " Please refresh the order before retrying.",
      });

      await loadOrder();
    } finally {
      cancellationLock.current = false;
      setIsCancelling(false);
    }
  };

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const visibleOrder =
    loadedOwner === customerEmail &&
    order?._id === orderId
      ? order
      : null;

  const renderTracking = (
    sellerOrder: SellerOrder
  ) => {
    if (sellerOrder.status === "cancelled") {
      return (
        <View style={styles.cancelledBox}>
          <Ionicons
            name="close-circle-outline"
            size={28}
            color="#DC2626"
          />

          <View style={styles.flex}>
            <Text style={styles.cancelledTitle}>
              Order Cancelled
            </Text>

            {sellerOrder.cancellationReason ? (
              <Text style={styles.muted}>
                {sellerOrder.cancellationReason}
              </Text>
            ) : null}
          </View>
        </View>
      );
    }

    const currentIndex =
      getOrderTrackingIndex(sellerOrder.status);

    return (
      <View style={styles.trackingContainer}>
        <Text style={styles.sectionTitle}>
          Delivery Tracking
        </Text>

        {ORDER_TRACKING_STEPS.map(
          (step, index) => {
            const completed =
              currentIndex >= index;

            const current =
              currentIndex === index;

            return (
              <View
                key={step.status}
                style={styles.trackingRow}
              >
                <View style={styles.timelineColumn}>
                  <View
                    style={[
                      styles.timelineDot,
                      completed &&
                        styles.completedDot,
                    ]}
                  >
                    <Ionicons
                      name={
                        completed
                          ? "checkmark"
                          : "ellipse-outline"
                      }
                      size={18}
                      color={
                        completed
                          ? "#FFFFFF"
                          : THEME.colors.textMuted
                      }
                    />
                  </View>

                  {index <
                  ORDER_TRACKING_STEPS.length - 1 ? (
                    <View
                      style={[
                        styles.timelineLine,
                        currentIndex > index &&
                          styles.completedLine,
                      ]}
                    />
                  ) : null}
                </View>

                <View style={styles.trackingContent}>
                  <Text
                    style={[
                      styles.trackingTitle,
                      current && {
                        color: "#16A34A",
                      },
                    ]}
                  >
                    {step.label}
                  </Text>

                  <Text style={styles.muted}>
                    {completed
                      ? step.description
                      : "Awaiting update"}
                  </Text>

                  {current ? (
                    <Text style={styles.currentStatus}>
                      Current Status
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }
        )}

        {sellerOrder.trackingNumber ? (
          <View style={styles.trackingNumberBox}>
            <Ionicons
              name="location-outline"
              size={24}
              color={THEME.colors.primary}
            />

            <View style={styles.flex}>
              <Text style={styles.muted}>
                Tracking Number
              </Text>

              <Text
                selectable
                style={styles.boldText}
              >
                {sellerOrder.trackingNumber}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <ScreenContainer padded={false}>
      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleBack}
          disabled={isCancelling}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>

        <View style={styles.flex}>
          <Text style={styles.headerTitle}>
            Order Details
          </Text>

          <Text style={styles.muted}>
            View and track your order
          </Text>
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleRefresh}
          disabled={isLoading || isCancelling}
        >
          <Ionicons
            name="refresh-outline"
            size={24}
            color={THEME.colors.primary}
          />
        </TouchableOpacity>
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
        {feedback ? (
          <View
            style={[
              styles.feedback,
              {
                borderColor: feedback.success
                  ? "#16A34A"
                  : "#DC2626",
              },
            ]}
          >
            <Ionicons
              name={
                feedback.success
                  ? "checkmark-circle"
                  : "alert-circle"
              }
              size={24}
              color={
                feedback.success
                  ? "#16A34A"
                  : "#DC2626"
              }
            />

            <Text style={styles.feedbackText}>
              {feedback.message}
            </Text>

            <TouchableOpacity
              onPress={() => setFeedback(null)}
            >
              <Ionicons
                name="close"
                size={22}
                color={THEME.colors.text}
              />
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={THEME.colors.primary}
            />

            <Text style={styles.muted}>
              Loading order details...
            </Text>
          </View>
        ) : error || !visibleOrder ? (
          <View style={styles.center}>
            <Ionicons
              name="alert-circle-outline"
              size={65}
              color={THEME.colors.error}
            />

            <Text style={styles.sectionTitle}>
              Unable to Load Order
            </Text>

            <Text style={styles.centerText}>
              {error || "Order not found."}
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
        ) : (
          <>
            {/* Order Overview */}

            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.muted}>
                    Order Number
                  </Text>

                  <Text style={styles.orderNumber}>
                    {visibleOrder.orderNumber}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        getOrderStatusColor(
                          visibleOrder.status
                        ) + "18",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: getOrderStatusColor(
                          visibleOrder.status
                        ),
                      },
                    ]}
                  >
                    {getOrderStatusLabel(
                      visibleOrder.status
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Order Date
                </Text>

                <Text style={styles.boldText}>
                  {formatOrderDateTime(
                    visibleOrder.createdAt
                  )}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Total Items
                </Text>

                <Text style={styles.boldText}>
                  {getOrderTotalQuantity(
                    visibleOrder
                  )}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Seller Orders
                </Text>

                <Text style={styles.boldText}>
                  {visibleOrder.sellerOrders.length}
                </Text>
              </View>
            </View>

            {/* Seller Orders */}

            {visibleOrder.sellerOrders.map(
              (sellerOrder) => {
                const statusColor =
                  getOrderStatusColor(
                    sellerOrder.status
                  );

                const canCancel =
                  canCancelSellerOrder(
                    visibleOrder,
                    sellerOrder
                  );

                return (
                  <View
                    key={sellerOrder._id}
                    style={styles.card}
                  >
                    <View style={styles.row}>
                      <Ionicons
                        name="storefront-outline"
                        size={24}
                        color={THEME.colors.primary}
                      />

                      <View style={styles.flex}>
                        <Text style={styles.sectionTitle}>
                          {getOrderSellerName(
                            sellerOrder
                          )}
                        </Text>

                        <Text style={styles.muted}>
                          Seller Order
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor:
                              statusColor + "18",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: statusColor },
                          ]}
                        >
                          {getOrderStatusLabel(
                            sellerOrder.status
                          )}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Products */}

                    {sellerOrder.items.map(
                      (item, index) => (
                        <View
                          key={
                            item._id ||
                            `${sellerOrder._id}-${index}`
                          }
                          style={styles.productRow}
                        >
                          {item.image ? (
                            <Image
                              source={{
                                uri: item.image,
                              }}
                              style={styles.productImage}
                              resizeMode="contain"
                            />
                          ) : (
                            <View
                              style={
                                styles.productPlaceholder
                              }
                            >
                              <Ionicons
                                name="cube-outline"
                                size={30}
                                color={
                                  THEME.colors.textMuted
                                }
                              />
                            </View>
                          )}

                          <View style={styles.flex}>
                            <Text
                              style={styles.productName}
                            >
                              {item.name}
                            </Text>

                            <Text style={styles.muted}>
                              SKU: {item.sku}
                            </Text>

                            <Text style={styles.muted}>
                              Quantity: {item.quantity}
                            </Text>

                            <Text style={styles.muted}>
                              {formatPrice(
                                item.unitPrice
                              )}{" "}
                              each
                            </Text>

                            <Text style={styles.price}>
                              {formatPrice(
                                item.totalPrice
                              )}
                            </Text>
                          </View>
                        </View>
                      )
                    )}

                    <View style={styles.divider} />

                    <View style={styles.row}>
                      <Text style={styles.muted}>
                        Subtotal
                      </Text>

                      <Text style={styles.boldText}>
                        {formatPrice(
                          sellerOrder.subtotal
                        )}
                      </Text>
                    </View>

                    <View style={styles.row}>
                      <Text style={styles.muted}>
                        Delivery Fee
                      </Text>

                      <Text style={styles.boldText}>
                        {formatPrice(
                          sellerOrder.shippingFee
                        )}
                      </Text>
                    </View>

                    <View style={styles.row}>
                      <Text style={styles.sectionTitle}>
                        Seller Total
                      </Text>

                      <Text style={styles.price}>
                        {formatPrice(
                          sellerOrder.total
                        )}
                      </Text>
                    </View>

                    <View style={styles.divider} />

                    {renderTracking(sellerOrder)}

                    {/* Cancellation */}

                    {canCancel ? (
                      <>
                        <TouchableOpacity
                          disabled={
                            isCancelling ||
                            !CANCELLATION_ENABLED
                          }
                          style={[
                            styles.cancelButton,
                            (
                              isCancelling ||
                              !CANCELLATION_ENABLED
                            ) && styles.disabled,
                          ]}
                          onPress={() =>
                            openCancelModal(
                              sellerOrder
                            )
                          }
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={22}
                            color="#DC2626"
                          />

                          <Text
                            style={styles.cancelButtonText}
                          >
                            Cancel Order
                          </Text>
                        </TouchableOpacity>

                        {!CANCELLATION_ENABLED ? (
                          <Text style={styles.muted}>
                            Cancellation is temporarily
                            unavailable.
                          </Text>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                );
              }
            )}

            {/* Delivery Address */}

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Ionicons
                  name="location-outline"
                  size={25}
                  color={THEME.colors.primary}
                />

                <Text style={styles.sectionTitle}>
                  Delivery Address
                </Text>
              </View>

              <View style={styles.divider} />

              <Text style={styles.boldText}>
                {visibleOrder.shippingAddress.fullName}
              </Text>

              <Text style={styles.muted}>
                {visibleOrder.shippingAddress.phone}
              </Text>

              <Text style={styles.address}>
                {[
                  visibleOrder.shippingAddress.addressLine1,
                  visibleOrder.shippingAddress.addressLine2,
                  visibleOrder.shippingAddress.city,
                  visibleOrder.shippingAddress.district,
                  visibleOrder.shippingAddress.province,
                  visibleOrder.shippingAddress.postalCode,
                  visibleOrder.shippingAddress.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
            </View>

            {/* Payment Information */}

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Ionicons
                  name="wallet-outline"
                  size={25}
                  color={THEME.colors.primary}
                />

                <Text style={styles.sectionTitle}>
                  Payment Information
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Payment Method
                </Text>

                <Text style={styles.boldText}>
                  {getPaymentMethodLabel(
                    visibleOrder.paymentMethod
                  )}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Payment Status
                </Text>

                <Text
                  style={[
                    styles.boldText,
                    {
                      color: getPaymentStatusColor(
                        visibleOrder.paymentStatus
                      ),
                    },
                  ]}
                >
                  {getPaymentStatusLabel(
                    visibleOrder.paymentStatus
                  )}
                </Text>
              </View>
            </View>

            {/* Order Summary */}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Order Summary
              </Text>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Products Subtotal
                </Text>

                <Text style={styles.boldText}>
                  {formatPrice(
                    visibleOrder.subtotal
                  )}
                </Text>
              </View>

              <View style={styles.row}>
                <Text style={styles.muted}>
                  Delivery Fee
                </Text>

                <Text style={styles.boldText}>
                  {formatPrice(
                    getOrderShippingFee(
                      visibleOrder
                    )
                  )}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.row}>
                <Text style={styles.sectionTitle}>
                  Order Total
                </Text>

                <Text style={styles.grandTotal}>
                  {formatPrice(
                    visibleOrder.total
                  )}
                </Text>
              </View>
            </View>

            {/* Order Notes */}

            {visibleOrder.notes ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                  Order Notes
                </Text>

                <Text style={styles.address}>
                  {visibleOrder.notes}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.primaryButton}
              disabled={isCancelling}
              onPress={() =>
                router.replace("/(tabs)/home")
              }
            >
              <Ionicons
                name="bag-handle-outline"
                size={22}
                color="#FFFFFF"
              />

              <Text style={styles.primaryButtonText}>
                Continue Shopping
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Cancellation Modal */}

      <Modal
        visible={
          Boolean(selectedSellerOrder) &&
          isAuthenticated &&
          loadedOwner === customerEmail
        }
        transparent
        animationType="fade"
        onRequestClose={closeCancelModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="alert-circle-outline"
                size={45}
                color="#DC2626"
              />
            </View>

            <Text style={styles.modalTitle}>
              Cancel Order?
            </Text>

            <Text style={styles.centerText}>
              Are you sure you want to cancel
              this seller order?
            </Text>

            <TextInput
              value={cancelReason}
              onChangeText={(value) => {
                setCancelReason(value);
                setCancelError(null);
              }}
              placeholder="Enter cancellation reason"
              placeholderTextColor={
                THEME.colors.textMuted
              }
              multiline
              maxLength={500}
              editable={!isCancelling}
              style={styles.reasonInput}
            />

            {cancelError ? (
              <Text style={styles.errorText}>
                {cancelError}
              </Text>
            ) : null}

            <View style={styles.modalActions}>
              <TouchableOpacity
                disabled={isCancelling}
                style={styles.keepButton}
                onPress={closeCancelModal}
              >
                <Text style={styles.boldText}>
                  Keep Order
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={
                  isCancelling ||
                  !CANCELLATION_ENABLED
                }
                style={[
                  styles.confirmCancelButton,
                  isCancelling && styles.disabled,
                ]}
                onPress={handleCancelOrder}
              >
                {isCancelling ? (
                  <ActivityIndicator
                    color="#FFFFFF"
                  />
                ) : (
                  <Text
                    style={styles.primaryButtonText}
                  >
                    Confirm Cancel
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  flex: {
    flex: 1,
    gap: 5,
  },

  container: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    padding: 18,
    gap: 18,
    flexGrow: 1,
  },

  card: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 18,
    gap: 15,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
  },

  muted: {
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.textMuted,
  },

  boldText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  orderNumber: {
    fontSize: 19,
    fontWeight: "900",
    color: THEME.colors.primary,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },

  badgeText: {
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
    gap: 15,
    paddingVertical: 8,
  },

  productImage: {
    width: 85,
    height: 85,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
  },

  productPlaceholder: {
    width: 85,
    height: 85,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  productName: {
    fontSize: 15,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  price: {
    fontSize: 17,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  grandTotal: {
    fontSize: 24,
    fontWeight: "900",
    color: THEME.colors.primary,
  },

  address: {
    fontSize: 14,
    lineHeight: 23,
    color: THEME.colors.textMuted,
  },

  trackingContainer: {
    gap: 18,
    paddingVertical: 5,
  },

  trackingRow: {
    flexDirection: "row",
    gap: 14,
  },

  timelineColumn: {
    width: 36,
    alignItems: "center",
  },

  timelineDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  completedDot: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },

  timelineLine: {
    width: 3,
    flex: 1,
    minHeight: 25,
    backgroundColor: THEME.colors.border,
    marginTop: 4,
  },

  completedLine: {
    backgroundColor: "#16A34A",
  },

  trackingContent: {
    flex: 1,
    gap: 5,
    paddingBottom: 15,
  },

  trackingTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  currentStatus: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16A34A",
  },

  trackingNumberBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: THEME.colors.background,
    padding: 15,
    borderRadius: 10,
  },

  cancelledBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FEE2E2",
    padding: 15,
    borderRadius: 10,
  },

  cancelledTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#DC2626",
  },

  cancelButton: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DC2626",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#DC2626",
  },

  primaryButton: {
    minHeight: 52,
    backgroundColor: THEME.colors.primary,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 10,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  center: {
    minHeight: 350,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },

  centerText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: THEME.colors.textMuted,
  },

  feedback: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: THEME.colors.surface,
    padding: 15,
  },

  feedbackText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.text,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },

  modalCard: {
    width: "100%",
    maxWidth: 450,
    borderRadius: 20,
    backgroundColor: THEME.colors.surface,
    padding: 24,
    gap: 18,
  },

  modalIcon: {
    alignSelf: "center",
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },

  modalTitle: {
    fontSize: 23,
    fontWeight: "900",
    textAlign: "center",
    color: THEME.colors.text,
  },

  reasonInput: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.background,
    borderRadius: 10,
    padding: 14,
    fontSize: 14,
    color: THEME.colors.text,
    textAlignVertical: "top",
  },

  errorText: {
    fontSize: 13,
    color: "#DC2626",
  },

  modalActions: {
    flexDirection: "row",
    gap: 12,
  },

  keepButton: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmCancelButton: {
    flex: 1,
    minHeight: 50,
    backgroundColor: "#DC2626",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  disabled: {
    opacity: 0.5,
  },
});
