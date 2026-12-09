import React from "react";

import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
} from "react-native";

import { THEME } from "../../constants/theme";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export default function Input({
  label,
  error,
  style,
  ...props
}: InputProps) {
  return (
    <View style={styles.container}>
      {label ? (
        <Text style={styles.label}>
          {label}
        </Text>
      ) : null}

      <TextInput
        {...props}
        accessibilityLabel={
          props.accessibilityLabel || label
        }
        placeholderTextColor={
          THEME.colors.placeholder
        }
        style={[
          styles.input,
          error ? styles.errorInput : null,
          style,
        ]}
      />

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: THEME.spacing.base,
  },

  label: {
    fontSize: THEME.fontSize.md,
    fontWeight: THEME.fontWeight.medium,
    color: THEME.colors.text,
    marginBottom: THEME.spacing.sm,
  },

  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: THEME.radius.md,
    paddingHorizontal: THEME.spacing.base,
    paddingVertical: THEME.spacing.md,
    backgroundColor: THEME.colors.surface,
    color: THEME.colors.text,
    fontSize: THEME.fontSize.base,
  },

  errorInput: {
    borderColor: THEME.colors.error,
  },

  errorText: {
    color: THEME.colors.error,
    fontSize: THEME.fontSize.sm,
    marginTop: THEME.spacing.xs,
  },
});