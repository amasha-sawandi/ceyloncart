
import { useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";

import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";
import StarRating from "./StarRating";
import type { ReviewInput } from "../../types/review";

interface ReviewFormProps {
  productName: string;
  initialValues?: ReviewInput;
  mode?: "create" | "edit";
  onSubmit: (values: ReviewInput) => Promise<void>;
  onCancel: () => void;
}

const RATING_LABELS = [
  "Select your rating",
  "Very Poor",
  "Poor",
  "Average",
  "Good",
  "Excellent",
];

export default function ReviewForm({
  productName,
  initialValues,
  mode = "create",
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(
    initialValues?.rating || 0
  );

  const [title, setTitle] = useState(
    initialValues?.title || ""
  );

  const [comment, setComment] = useState(
    initialValues?.comment || ""
  );

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  const submitLock = useRef(false);

  const handleSubmit = async () => {
    if (submitLock.current) return;

    setError("");

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      setError("Please select a star rating.");
      return;
    }

    const normalizedTitle = title.trim();
    const normalizedComment = comment.trim();

    if (normalizedTitle.length > 100) {
      setError(
        "Title cannot exceed 100 characters."
      );
      return;
    }

    if (
      normalizedComment.length < 3 ||
      normalizedComment.length > 1000
    ) {
      setError(
        "Review must contain 3 to 1000 characters."
      );
      return;
    }

    if (
      mode === "edit" &&
      initialValues &&
      rating === initialValues.rating &&
      normalizedTitle === initialValues.title &&
      normalizedComment === initialValues.comment
    ) {
      setError("Please make a change before saving.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);

    try {
      await onSubmit({
        rating,
        title: normalizedTitle,
        comment: normalizedComment,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your review."
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={28}
            color={THEME.colors.primary}
          />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.heading}>
            {mode === "edit"
              ? "Edit Review"
              : "Write a Review"}
          </Text>

          <Text style={styles.muted}>
            Share your shopping experience
          </Text>
        </View>
      </View>

      <View style={styles.productBox}>
        <Ionicons
          name="cube-outline"
          size={24}
          color={THEME.colors.primary}
        />

        <Text style={styles.productName}>
          {productName}
        </Text>
      </View>

      <View style={styles.ratingBox}>
        <Text style={styles.label}>
          Overall Rating *
        </Text>

        <StarRating
          rating={rating}
          size={30}
          editable={!submitting}
          onRatingChange={(value) => {
            setRating(value);
            setError("");
          }}
        />

        <Text style={styles.ratingLabel}>
          {RATING_LABELS[rating] ||
            RATING_LABELS[0]}
        </Text>

        <Text style={styles.muted}>
          Tap a star to rate this product
        </Text>
      </View>

      <Text style={styles.label}>
        Review Title (Optional)
      </Text>

      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Summarize your experience"
        placeholderTextColor={
          THEME.colors.textMuted
        }
        maxLength={100}
        editable={!submitting}
      />

      <Text style={styles.counter}>
        {title.length}/100
      </Text>

      <Text style={styles.label}>
        Your Review *
      </Text>

      <TextInput
        style={[
          styles.input,
          styles.textArea,
        ]}
        value={comment}
        onChangeText={setComment}
        placeholder="Tell us what you liked or disliked about this product..."
        placeholderTextColor={
          THEME.colors.textMuted
        }
        multiline
        numberOfLines={6}
        textAlignVertical="top"
        maxLength={1000}
        editable={!submitting}
      />

      <Text style={styles.counter}>
        {comment.length}/1000
      </Text>

      {!!error && (
        <View style={styles.errorBox}>
          <Ionicons
            name="alert-circle-outline"
            size={21}
            color={THEME.colors.error}
          />

          <Text style={styles.errorText}>
            {error}
          </Text>
        </View>
      )}

      <View style={styles.infoBox}>
        <Ionicons
          name="shield-checkmark-outline"
          size={24}
          color={THEME.colors.primary}
        />

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>
            Review Moderation
          </Text>

          <Text style={styles.infoText}>
            Your review will be visible to other
            customers after admin approval.
            Edited reviews also require approval.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.submitButton,
          submitting && styles.disabled,
        ]}
        disabled={submitting}
        onPress={() => void handleSubmit()}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Ionicons
              name="checkmark-circle-outline"
              size={22}
              color="#FFFFFF"
            />

            <Text style={styles.submitText}>
              {mode === "edit"
                ? "Save Changes"
                : "Submit Review"}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.cancelButton,
          submitting && styles.disabled,
        ]}
        disabled={submitting}
        onPress={onCancel}
      >
        <Text style={styles.cancelText}>
          Cancel
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 8,
  },

  headerIcon: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  headerInfo: {
    flex: 1,
    gap: 4,
  },

  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  muted: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
  },

  productBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 15,
    backgroundColor: THEME.colors.background,
    borderRadius: 10,
  },

  productName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  ratingBox: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 10,
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  ratingLabel: {
    fontSize: 17,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  input: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    padding: 14,
    minHeight: 50,
    fontSize: 14,
    color: THEME.colors.text,
    backgroundColor: THEME.colors.background,
  },

  textArea: {
    minHeight: 140,
    lineHeight: 22,
  },

  counter: {
    fontSize: 12,
    textAlign: "right",
    color: THEME.colors.textMuted,
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEE2E2",
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },

  errorText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.error,
  },

  infoBox: {
    flexDirection: "row",
    backgroundColor: THEME.colors.primaryLight,
    padding: 14,
    borderRadius: 10,
    gap: 10,
    marginVertical: 6,
  },

  infoContent: {
    flex: 1,
    gap: 5,
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  infoText: {
    fontSize: 12,
    lineHeight: 19,
    color: THEME.colors.primary,
  },

  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    padding: 16,
    gap: 8,
    minHeight: 52,
  },

  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  cancelButton: {
    alignItems: "center",
    padding: 15,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
  },

  cancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  disabled: {
    opacity: 0.6,
  },
});
