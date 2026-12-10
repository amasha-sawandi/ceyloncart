
import { Ionicons } from "@expo/vector-icons";
import {
  Redirect,
  router,
  useFocusEffect,
} from "expo-router";

import {
  useCallback,
  useRef,
  useState,
} from "react";

import axios from "axios";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ScreenContainer } from "../../components/common";
import StarRating from "../../components/reviews/StarRating";
import ReviewForm from "../../components/reviews/ReviewForm";

import { THEME } from "../../constants/theme";

import { useAuthStore } from "../../store/authStore";

import reviewService from "../../services/reviewService";
import orderService from "../../services/orderService";

import type {
  MyReview,
  ReviewInput,
} from "../../types/review";

type EligibleProduct = {
  productId: string;
  orderId: string;
  productName: string;
  orderNumber: string;
};

type Editor =
  | {
      mode: "create";
      product: EligibleProduct;
    }
  | {
      mode: "edit";
      review: MyReview;
    };

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.message ||
      "Something went wrong."
    );
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong.";
}

function getProductName(review: MyReview) {
  return typeof review.product === "object"
    ? review.product?.name || "Product"
    : "Product";
}

function getProductId(review: MyReview) {
  return typeof review.product === "string"
    ? review.product
    : review.product?._id;
}

function getStatusColor(status: string) {
  switch (status) {
    case "approved":
      return "#15803D";

    case "rejected":
      return "#DC2626";

    default:
      return "#B45309";
  }
}

export default function MyReviewsScreen() {
  const user = useAuthStore(
    (state) => state.user
  );

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const owner = user?.email;

  const [reviews, setReviews] =
    useState<MyReview[]>([]);

  const [eligibleProducts, setEligibleProducts] =
    useState<EligibleProduct[]>([]);

  const [loadedOwner, setLoadedOwner] =
    useState<string | undefined>();

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editor, setEditor] =
    useState<Editor | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<MyReview | null>(null);

  const requestVersion = useRef(0);
  const mutationLock = useRef(false);

  const isCurrentOwner = useCallback(() => {
    const auth = useAuthStore.getState();

    return (
      !!owner &&
      auth.isAuthenticated &&
      auth.user?.email === owner
    );
  }, [owner]);

  const loadData = useCallback(async () => {
    if (!isCurrentOwner()) return;

    const version = ++requestVersion.current;

    const isCurrent = () =>
      version === requestVersion.current &&
      isCurrentOwner();

    setLoading(true);
    setError("");

    try {
      const allReviews: MyReview[] = [];

      let reviewPage = 1;
      let reviewTotalPages = 1;

      do {
        const response =
          await reviewService.getMyReviews({
            page: reviewPage,
            limit: 100,
          });

        if (!isCurrent()) return;

        if (
          !response.success ||
          !Array.isArray(response.reviews)
        ) {
          throw new Error(
            response.message ||
            "Unable to load reviews."
          );
        }

        allReviews.push(...response.reviews);

        reviewTotalPages =
          response.pagination?.totalPages || 1;

        reviewPage++;
      } while (reviewPage <= reviewTotalPages);

      const reviewedProductIds = new Set(
        allReviews.map(getProductId)
      );

      const products =
        new Map<string, EligibleProduct>();

      let orderPage = 1;
      let orderTotalPages = 1;

      do {
        const response =
          await orderService.getMyOrders({
            page: orderPage,
            limit: 20,
          });

        if (!isCurrent()) return;

        if (!response.success) {
          throw new Error(
            response.message ||
            "Unable to load orders."
          );
        }

        const orders =
          response.orders ||
          response.data ||
          [];

        for (const order of orders) {
          for (
            const sellerOrder of
            order.sellerOrders || []
          ) {
            if (
              sellerOrder.status !== "delivered"
            ) {
              continue;
            }

            for (
              const item of sellerOrder.items || []
            ) {
              const productId =
                typeof item.product === "string"
                  ? item.product
                  : item.product?._id;

              if (
                !productId ||
                reviewedProductIds.has(productId)
              ) {
                continue;
              }

              const key =
                `${order._id}-${productId}`;

              if (!products.has(key)) {
                products.set(key, {
                  productId,
                  orderId: order._id,
                  productName:
                    item.name || "Product",
                  orderNumber: order.orderNumber,
                });
              }
            }
          }
        }

        orderTotalPages =
          response.pagination?.totalPages || 1;

        orderPage++;
      } while (orderPage <= orderTotalPages);

      if (!isCurrent()) return;

      setReviews(allReviews);

      setEligibleProducts(
        Array.from(products.values())
      );

      setLoadedOwner(owner);
    } catch (err) {
      if (isCurrent()) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (isCurrent()) {
        setLoading(false);
      }
    }
  }, [owner, isCurrentOwner]);

  useFocusEffect(
    useCallback(() => {
      setEditor(null);
      setDeleteTarget(null);
      setSuccess("");

      void loadData();

      return () => {
        requestVersion.current++;
      };
    }, [loadData])
  );

  const openCreate = (
    product: EligibleProduct
  ) => {
    if (mutationLock.current) return;

    setError("");
    setSuccess("");
    setDeleteTarget(null);

    setEditor({
      mode: "create",
      product,
    });
  };

  const openEdit = (review: MyReview) => {
    if (mutationLock.current) return;

    setError("");
    setSuccess("");
    setDeleteTarget(null);

    setEditor({
      mode: "edit",
      review,
    });
  };

  const saveReview = async (
    values: ReviewInput
  ) => {
    if (
      !editor ||
      !isCurrentOwner() ||
      mutationLock.current
    ) {
      throw new Error(
        "Unable to submit review right now."
      );
    }

    mutationLock.current = true;
    setBusy(true);

    try {
      const response =
        editor.mode === "create"
          ? await reviewService.createReview({
              productId:
                editor.product.productId,
              orderId:
                editor.product.orderId,
              ...values,
            })
          : await reviewService.updateReview(
              editor.review._id,
              values
            );

      if (!isCurrentOwner()) return;

      if (!response.success) {
        throw new Error(
          response.message ||
          "Unable to save review."
        );
      }

      setEditor(null);

      setSuccess(
        response.message ||
        "Review submitted for approval."
      );

      await loadData();
    } catch (err) {
      throw new Error(getErrorMessage(err));
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (
      !deleteTarget ||
      !isCurrentOwner() ||
      mutationLock.current
    ) {
      return;
    }

    mutationLock.current = true;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response =
        await reviewService.deleteReview(
          deleteTarget._id
        );

      if (!isCurrentOwner()) return;

      if (!response.success) {
        throw new Error(
          response.message ||
          "Unable to delete review."
        );
      }

      setDeleteTarget(null);

      setSuccess(
        response.message ||
        "Review deleted successfully."
      );

      await loadData();
    } catch (err) {
      if (isCurrentOwner()) {
        setError(getErrorMessage(err));
      }
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  };

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  const visibleReviews =
    loadedOwner === owner ? reviews : [];

  const visibleProducts =
    loadedOwner === owner
      ? eligibleProducts
      : [];

  const approvedCount =
    visibleReviews.filter(
      (review) => review.status === "approved"
    ).length;

  const pendingCount =
    visibleReviews.filter(
      (review) => review.status === "pending"
    ).length;

  const rejectedCount =
    visibleReviews.filter(
      (review) => review.status === "rejected"
    ).length;

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity
              disabled={busy}
              onPress={() => {
                if (editor) {
                  setEditor(null);
                } else {
                  router.replace("/(tabs)/account");
                }
              }}
            >
              <Ionicons
                name="arrow-back"
                size={25}
                color={THEME.colors.text}
              />
            </TouchableOpacity>

            <View style={styles.flex}>
              <Text style={styles.heading}>
                My Reviews
              </Text>

              <Text style={styles.muted}>
                Manage your product feedback
              </Text>
            </View>

            <TouchableOpacity
              disabled={busy || loading}
              onPress={() => void loadData()}
            >
              <Ionicons
                name="refresh-outline"
                size={25}
                color={THEME.colors.primary}
              />
            </TouchableOpacity>
          </View>

          {!!success && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                {success}
              </Text>
            </View>
          )}

          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {error}
              </Text>

              <TouchableOpacity
                disabled={busy}
                onPress={() => void loadData()}
              >
                <Text style={styles.link}>
                  Refresh
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {editor && loadedOwner === owner ? (
            <ReviewForm
              key={
                editor.mode === "edit"
                  ? editor.review._id
                  : `${editor.product.orderId}-${editor.product.productId}`
              }
              mode={editor.mode}
              productName={
                editor.mode === "edit"
                  ? getProductName(editor.review)
                  : editor.product.productName
              }
              initialValues={
                editor.mode === "edit"
                  ? {
                      rating: editor.review.rating,
                      title: editor.review.title,
                      comment: editor.review.comment,
                    }
                  : undefined
              }
              onSubmit={saveReview}
              onCancel={() => setEditor(null)}
            />
          ) : loading ? (
            <View style={styles.empty}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.muted}>
                Loading your reviews...
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.statsRow}>
                {[
                  {
                    label: "Total",
                    value: visibleReviews.length,
                  },
                  {
                    label: "Pending",
                    value: pendingCount,
                  },
                  {
                    label: "Approved",
                    value: approvedCount,
                  },
                  {
                    label: "Rejected",
                    value: rejectedCount,
                  },
                ].map((stat) => (
                  <View
                    key={stat.label}
                    style={styles.statCard}
                  >
                    <Text style={styles.statValue}>
                      {stat.value}
                    </Text>

                    <Text style={styles.muted}>
                      {stat.label}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>
                Products to Review
              </Text>

              <View style={styles.infoBox}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={23}
                  color={THEME.colors.primary}
                />

                <Text style={styles.infoText}>
                  Reviews require a delivered
                  product and verified payment.
                  Eligibility is confirmed by
                  the server when you submit.
                </Text>
              </View>

              {visibleProducts.length === 0 ? (
                <View style={styles.empty}>
                  <Ionicons
                    name="cube-outline"
                    size={42}
                    color={THEME.colors.textMuted}
                  />

                  <Text style={styles.cardTitle}>
                    No products to review
                  </Text>

                  <Text style={styles.muted}>
                    Your delivered products
                    will appear here.
                  </Text>

                  <TouchableOpacity
                    onPress={() =>
                      router.push("/orders")
                    }
                  >
                    <Text style={styles.link}>
                      View My Orders
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                visibleProducts.map((product) => (
                  <View
                    key={`${product.orderId}-${product.productId}`}
                    style={styles.card}
                  >
                    <Text style={styles.cardTitle}>
                      {product.productName}
                    </Text>

                    <Text style={styles.muted}>
                      Order #{product.orderNumber}
                    </Text>

                    <Text style={styles.delivered}>
                      Delivered
                    </Text>

                    <TouchableOpacity
                      disabled={busy}
                      style={styles.primaryButton}
                      onPress={() =>
                        openCreate(product)
                      }
                    >
                      <Ionicons
                        name="create-outline"
                        size={19}
                        color="#FFFFFF"
                      />

                      <Text style={styles.buttonText}>
                        Write Review
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}

              <Text style={styles.sectionTitle}>
                Your Reviews
              </Text>

              {visibleReviews.length === 0 ? (
                <View style={styles.empty}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={45}
                    color={THEME.colors.textMuted}
                  />

                  <Text style={styles.cardTitle}>
                    No reviews yet
                  </Text>

                  <Text style={styles.muted}>
                    Your submitted reviews
                    will appear here.
                  </Text>
                </View>
              ) : (
                visibleReviews.map((review) => (
                  <View
                    key={review._id}
                    style={styles.card}
                  >
                    <View style={styles.row}>
                      <Text style={[
                        styles.cardTitle,
                        styles.flex,
                      ]}>
                        {getProductName(review)}
                      </Text>

                      <Text style={[
                        styles.status,
                        {
                          color: getStatusColor(
                            review.status
                          ),
                        },
                      ]}>
                        {review.status.toUpperCase()}
                      </Text>
                    </View>

                    <StarRating
                      rating={review.rating}
                      size={21}
                    />

                    {!!review.title && (
                      <Text style={styles.cardTitle}>
                        {review.title}
                      </Text>
                    )}

                    <Text style={styles.comment}>
                      {review.comment}
                    </Text>

                    <Text style={styles.muted}>
                      {new Date(
                        review.createdAt
                      ).toLocaleDateString()}
                    </Text>

                    {review.isVerifiedPurchase && (
                      <Text style={styles.delivered}>
                        Verified Purchase
                      </Text>
                    )}

                    {review.status === "rejected" &&
                      !!review.moderationReason && (
                        <View style={styles.errorBox}>
                          <Text style={styles.errorText}>
                            Reason:{" "}
                            {review.moderationReason}
                          </Text>
                        </View>
                      )}

                    {deleteTarget?._id === review._id ? (
                      <View style={styles.errorBox}>
                        <Text style={styles.errorText}>
                          Are you sure you want to
                          delete this review?
                        </Text>

                        <View style={styles.row}>
                          <TouchableOpacity
                            disabled={busy}
                            style={styles.deleteButton}
                            onPress={() =>
                              void confirmDelete()
                            }
                          >
                            <Text style={styles.buttonText}>
                              {busy
                                ? "Deleting..."
                                : "Confirm Delete"}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            disabled={busy}
                            onPress={() =>
                              setDeleteTarget(null)
                            }
                          >
                            <Text style={styles.link}>
                              Cancel
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.row}>
                        <TouchableOpacity
                          disabled={busy}
                          style={styles.outlineButton}
                          onPress={() =>
                            openEdit(review)
                          }
                        >
                          <Ionicons
                            name="create-outline"
                            size={18}
                            color={THEME.colors.primary}
                          />

                          <Text style={styles.link}>
                            Edit
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          disabled={busy}
                          style={styles.outlineButton}
                          onPress={() =>
                            setDeleteTarget(review)
                          }
                        >
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color={THEME.colors.error}
                          />

                          <Text style={styles.errorText}>
                            Delete
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}
            </>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 850,
    alignSelf: "center",
    paddingBottom: 35,
    gap: 16,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 8,
  },

  flex: {
    flex: 1,
  },

  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  muted: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
  },

  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  statCard: {
    flex: 1,
    minWidth: 95,
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 12,
    padding: 16,
    gap: 5,
  },

  statValue: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: THEME.colors.text,
    marginTop: 8,
  },

  card: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
    gap: 12,
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  empty: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 30,
    alignItems: "center",
    gap: 12,
  },

  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.primaryLight,
    padding: 14,
    borderRadius: 10,
    gap: 10,
  },

  infoText: {
    flex: 1,
    color: THEME.colors.primary,
    fontSize: 13,
    lineHeight: 20,
  },

  delivered: {
    color: "#15803D",
    fontSize: 13,
    fontWeight: "700",
  },

  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.primary,
    padding: 13,
    borderRadius: 10,
    gap: 8,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
  },

  status: {
    fontSize: 11,
    fontWeight: "800",
    backgroundColor: THEME.colors.background,
    padding: 8,
    borderRadius: 7,
  },

  comment: {
    fontSize: 14,
    lineHeight: 23,
    color: THEME.colors.text,
  },

  outlineButton: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 9,
    gap: 7,
  },

  link: {
    color: THEME.colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },

  successBox: {
    backgroundColor: "#DCFCE7",
    borderRadius: 10,
    padding: 14,
  },

  successText: {
    color: "#15803D",
    fontWeight: "600",
  },

  errorBox: {
    backgroundColor: "#FEE2E2",
    borderRadius: 10,
    padding: 14,
    gap: 12,
  },

  errorText: {
    color: "#B91C1C",
    fontSize: 13,
    lineHeight: 20,
  },

  deleteButton: {
    backgroundColor: "#DC2626",
    padding: 12,
    borderRadius: 9,
  },
});

