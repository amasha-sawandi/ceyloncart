
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import axios from "axios";

import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";
import reviewService from "../../services/reviewService";
import StarRating from "./StarRating";

import type {
  ProductReviewsResponse,
} from "../../types/review";

interface ReviewSectionProps {
  productId: string;
}

export default function ReviewSection({
  productId,
}: ReviewSectionProps) {
  const [data, setData] =
    useState<ProductReviewsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setPage(1);
    setData(null);
  }, [productId]);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response =
          await reviewService.getProductReviews(
            productId,
            {
              page,
              limit: 5,
            }
          );

        if (
          !response.success ||
          !Array.isArray(response.reviews)
        ) {
          throw new Error(
            response.message ||
            "Unable to load reviews."
          );
        }

        if (active) {
          setData(response);
        }
      } catch (err) {
        if (!active) return;

        setError(
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
              "Unable to load reviews."
            : err instanceof Error
              ? err.message
              : "Unable to load reviews."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadReviews();

    return () => {
      active = false;
    };
  }, [productId, page, retry]);

  const averageRating =
    data?.product?.rating || 0;

  const totalReviews =
    data?.pagination?.totalReviews ||
    data?.product?.numReviews ||
    0;

  const totalPages = Math.max(
    1,
    data?.pagination?.totalPages || 1
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>
        Ratings & Reviews
      </Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator
            color={THEME.colors.primary}
            size="large"
          />

          <Text style={styles.muted}>
            Loading reviews...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons
            name="alert-circle-outline"
            size={35}
            color={THEME.colors.error}
          />

          <Text style={styles.error}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              setRetry((value) => value + 1)
            }
          >
            <Text style={styles.buttonText}>
              Try Again
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.average}>
              {averageRating.toFixed(1)}
            </Text>

            <View style={styles.summaryInfo}>
              <StarRating
                rating={averageRating}
                size={23}
              />

              <Text style={styles.muted}>
                Based on {totalReviews} reviews
              </Text>
            </View>
          </View>

          <View style={styles.distribution}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count =
                data?.ratingSummary?.distribution?.[
                  star as 1 | 2 | 3 | 4 | 5
                ] || 0;

              const percentage =
                totalReviews > 0
                  ? Math.min(
                      100,
                      (count / totalReviews) * 100
                    )
                  : 0;

              return (
                <View
                  key={star}
                  style={styles.distributionRow}
                >
                  <Text style={styles.starLabel}>
                    {star}
                  </Text>

                  <Ionicons
                    name="star"
                    size={15}
                    color="#EAB308"
                  />

                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${percentage}%`,
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.count}>
                    {count}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.divider} />

          {!data?.reviews.length ? (
            <View style={styles.center}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={44}
                color={THEME.colors.textMuted}
              />

              <Text style={styles.reviewTitle}>
                No customer reviews yet
              </Text>

              <Text style={styles.muted}>
                Reviews from verified customers
                will appear here after approval.
              </Text>
            </View>
          ) : (
            data.reviews.map((review) => (
              <View
                key={review._id}
                style={styles.reviewCard}
              >
                <View style={styles.customerRow}>
                  <View style={styles.avatar}>
                    <Ionicons
                      name="person"
                      size={22}
                      color={THEME.colors.primary}
                    />
                  </View>

                  <View style={styles.customerInfo}>
                    <Text style={styles.customerName}>
                      {review.customer?.name ||
                        "Customer"}
                    </Text>

                    <Text style={styles.muted}>
                      {new Date(
                        review.createdAt
                      ).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                <StarRating
                  rating={review.rating}
                  size={19}
                />

                {review.isVerifiedPurchase && (
                  <View style={styles.verifiedRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color="#16A34A"
                    />

                    <Text style={styles.verifiedText}>
                      Verified Purchase
                    </Text>
                  </View>
                )}

                {!!review.title && (
                  <Text style={styles.reviewTitle}>
                    {review.title}
                  </Text>
                )}

                <Text style={styles.comment}>
                  {review.comment}
                </Text>

                {review.isEdited && (
                  <Text style={styles.muted}>
                    Edited
                  </Text>
                )}
              </View>
            ))
          )}

          {totalPages > 1 && (
            <View style={styles.pagination}>
              <TouchableOpacity
                disabled={page <= 1}
                style={[
                  styles.pageButton,
                  page <= 1 && styles.disabled,
                ]}
                onPress={() =>
                  setPage((value) =>
                    Math.max(1, value - 1)
                  )
                }
              >
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>

              <Text style={styles.muted}>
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
                  setPage((value) =>
                    Math.min(totalPages, value + 1)
                  )
                }
              >
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={THEME.colors.primary}
                />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.infoBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color={THEME.colors.primary}
            />

            <Text style={styles.infoText}>
              Only customers with delivered products
              and verified payments can submit reviews.
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 18,
    gap: 16,
  },

  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },

  average: {
    fontSize: 48,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  summaryInfo: {
    flex: 1,
    gap: 7,
  },

  muted: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
  },

  distribution: {
    gap: 9,
  },

  distributionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  starLabel: {
    width: 15,
    color: THEME.colors.text,
    fontWeight: "600",
  },

  track: {
    flex: 1,
    height: 9,
    backgroundColor: THEME.colors.border,
    borderRadius: 6,
    overflow: "hidden",
  },

  fill: {
    height: "100%",
    backgroundColor: "#EAB308",
    borderRadius: 6,
  },

  count: {
    width: 35,
    textAlign: "right",
    color: THEME.colors.textMuted,
    fontSize: 12,
  },

  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },

  center: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 12,
  },

  reviewCard: {
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingVertical: 15,
    gap: 10,
  },

  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  customerInfo: {
    flex: 1,
  },

  customerName: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  verifiedText: {
    color: "#16A34A",
    fontSize: 12,
    fontWeight: "600",
  },

  reviewTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  comment: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.text,
  },

  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },

  pageButton: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },

  disabled: {
    opacity: 0.4,
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },

  error: {
    color: THEME.colors.error,
    textAlign: "center",
  },

  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.primaryLight,
    borderRadius: 10,
    padding: 14,
    gap: 10,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: THEME.colors.primary,
  },
});
