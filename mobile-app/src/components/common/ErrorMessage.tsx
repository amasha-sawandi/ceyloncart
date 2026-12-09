import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import { THEME } from "../../constants/theme";
import Button from "./Button";

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({
  message,
  onRetry,
}: ErrorMessageProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>⚠️</Text>

      <Text style={styles.title}>
        Something went wrong
      </Text>

      <Text style={styles.message}>
        {message}
      </Text>

      {onRetry && (
        <Button
          title="Try Again"
          onPress={onRetry}
          variant="outline"
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: THEME.spacing.xl,
  },

  icon: {
    fontSize: 48,
    marginBottom: THEME.spacing.base,
  },

  title: {
    fontSize: THEME.fontSize.lg,
    fontWeight: THEME.fontWeight.bold,
    color: THEME.colors.error,
    textAlign: "center",
  },

  message: {
    marginTop: THEME.spacing.sm,
    color: THEME.colors.textSecondary,
    textAlign: "center",
    fontSize: THEME.fontSize.md,
  },

  button: {
    marginTop: THEME.spacing.lg,
    minWidth: 140,
  },
});