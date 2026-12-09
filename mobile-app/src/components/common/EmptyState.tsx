import React from "react";
import {
  View,
  Text,
  StyleSheet,
} from "react-native";

import { THEME } from "../../constants/theme";
import Button from "./Button";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  buttonTitle?: string;
  onPress?: () => void;
}

export default function EmptyState({
  icon = "📦",
  title,
  description,
  buttonTitle,
  onPress,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>

      <Text style={styles.title}>
        {title}
      </Text>

      {description && (
        <Text style={styles.description}>
          {description}
        </Text>
      )}

      {buttonTitle && onPress && (
        <Button
          title={buttonTitle}
          onPress={onPress}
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
    fontSize: 56,
    marginBottom: THEME.spacing.base,
  },

  title: {
    fontSize: THEME.fontSize.xl,
    fontWeight: THEME.fontWeight.bold,
    color: THEME.colors.text,
    textAlign: "center",
  },

  description: {
    marginTop: THEME.spacing.sm,
    fontSize: THEME.fontSize.md,
    color: THEME.colors.textMuted,
    textAlign: "center",
    lineHeight: THEME.lineHeight.md,
  },

  button: {
    marginTop: THEME.spacing.xl,
    minWidth: 180,
  },
});