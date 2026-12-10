
import { router, Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import axios from "axios";

import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ScreenContainer } from "../../components/common";
import { THEME } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";
import profileService from "../../services/profileService";

type Section = "menu" | "profile" | "password";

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

export default function AccountScreen() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );
  const isLoading = useAuthStore(
    (state) => state.isLoading
  );
  const authError = useAuthStore((state) => state.error);
  const logout = useAuthStore((state) => state.logout);

  const [section, setSection] =
    useState<Section>("menu");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [currentPassword, setCurrentPassword] =
    useState("");
  const [newPassword, setNewPassword] =
    useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const clearMessages = () => {
    setError("");
    setSuccess("");
  };

  const clearPasswords = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  };

  const openSection = (next: Section) => {
    if (busy || isLoading) return;

    clearMessages();
    clearPasswords();

    if (next === "profile") {
      setName(user?.name || "");
      setPhone(user?.phone || "");
    }

    setSection(next);
  };

  const saveProfile = async () => {
    if (busy || isLoading || !user) return;

    clearMessages();

    if (name.trim().length < 2) {
      setError("Please enter a valid name.");
      return;
    }

    const normalizedPhone = phone.replace(
      /[\s-]/g,
      ""
    );

    if (!/^(?:\+94|0)7\d{8}$/.test(normalizedPhone)) {
      setError("Please enter a valid mobile number.");
      return;
    }

    const owner = user.email;

    setBusy(true);

    try {
      const response = await profileService.updateProfile({
        name: name.trim(),
        phone: normalizedPhone,
      });

      const currentAuth = useAuthStore.getState();

      if (
        !currentAuth.isAuthenticated ||
        currentAuth.user?.email !== owner
      ) {
        return;
      }

      if (
        !response.success ||
        response.user?.email !== owner
      ) {
        throw new Error(
          response.message || "Profile update failed."
        );
      }

      useAuthStore.setState({
        user: response.user,
      });

      setSection("menu");
      setSuccess(
        response.message ||
        "Profile updated successfully."
      );

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    if (busy || isLoading || !user) return;

    clearMessages();

    if (!currentPassword) {
      setError("Enter your current password.");
      return;
    }

    if (newPassword.length < 8) {
      setError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword === currentPassword) {
      setError("New password must be different.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const owner = user.email;

    setBusy(true);

    try {
      const response = await profileService.changePassword({
        currentPassword,
        newPassword,
      });

      if (
        !useAuthStore.getState().isAuthenticated ||
        useAuthStore.getState().user?.email !== owner
      ) {
        return;
      }

      if (!response.success) {
        throw new Error(
          response.message || "Password update failed."
        );
      }

      clearPasswords();
      setSection("menu");
      setSuccess(
        response.message ||
        "Password changed successfully."
      );

    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (busy || isLoading) return;

    clearMessages();

    try {
      await logout();
    } catch (error) {
      setError(getErrorMessage(error));
    }
  };

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  const renderMenuItem = (
    icon: keyof typeof Ionicons.glyphMap,
    title: string,
    subtitle: string,
    onPress: () => void
  ) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      disabled={busy || isLoading}
    >
      <View style={styles.menuIcon}>
        <Ionicons
          name={icon}
          size={23}
          color={THEME.colors.primary}
        />
      </View>

      <View style={styles.menuText}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={20}
        color={THEME.colors.textSecondary}
      />
    </TouchableOpacity>
  );

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <View style={styles.header}>
            {section !== "menu" && (
              <TouchableOpacity
                disabled={busy}
                onPress={() => openSection("menu")}
              >
                <Ionicons
                  name="arrow-back"
                  size={25}
                  color={THEME.colors.text}
                />
              </TouchableOpacity>
            )}

            <Text style={styles.title}>
              {section === "profile"
                ? "Edit Profile"
                : section === "password"
                ? "Change Password"
                : "My Account"}
            </Text>
          </View>

          {!!success && (
            <View style={styles.successBox}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color="#15803D"
              />
              <Text style={styles.successText}>
                {success}
              </Text>
            </View>
          )}

          {!!(error || authError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {error || authError}
              </Text>
            </View>
          )}

          {section === "menu" && (
            <>
              <View style={styles.profileCard}>
                {user?.profileImage ? (
                  <Image
                    source={{ uri: user.profileImage }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatar}>
                    <Ionicons
                      name="person"
                      size={40}
                      color={THEME.colors.primary}
                    />
                  </View>
                )}

                <Text style={styles.name}>
                  {user?.name || "Customer"}
                </Text>

                <Text style={styles.subtitle}>
                  {user?.email}
                </Text>

                {!!user?.phone && (
                  <Text style={styles.subtitle}>
                    {user.phone}
                  </Text>
                )}

                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>
                    Customer
                  </Text>
                </View>
              </View>

              <Text style={styles.sectionTitle}>
                Shopping
              </Text>

              <View style={styles.menuCard}>
                {renderMenuItem(
                  "receipt-outline",
                  "My Orders",
                  "View and track your purchases",
                  () => router.push("/orders")
                )}

                {renderMenuItem(
                  "star-outline",
                  "My Reviews",
                  "Write and manage product reviews",
                  () => router.push("/reviews")
                )}

                {renderMenuItem(
                  "heart-outline",
                  "My Wishlist",
                  "View your saved products",
                  () => router.push("/(tabs)/wishlist")
                )}

                {renderMenuItem(
                  "cart-outline",
                  "Shopping Cart",
                  "Manage your shopping cart",
                  () => router.push("/(tabs)/cart")
                )}
              </View>

              <Text style={styles.sectionTitle}>
                Account Settings
              </Text>

              <View style={styles.menuCard}>
                {renderMenuItem(
                  "person-outline",
                  "Edit Profile",
                  "Update your personal information",
                  () => openSection("profile")
                )}

                {renderMenuItem(
                  "lock-closed-outline",
                  "Change Password",
                  "Manage your account security",
                  () => openSection("password")
                )}
              </View>

              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
                disabled={busy || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator
                    color={THEME.colors.error}
                  />
                ) : (
                  <>
                    <Ionicons
                      name="log-out-outline"
                      size={23}
                      color={THEME.colors.error}
                    />
                    <Text style={styles.logoutText}>
                      Logout
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={styles.footer}>
                CeylonCart • Version 1.0.0
              </Text>
            </>
          )}

          {section === "profile" && (
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>
                Personal Information
              </Text>

              <Text style={styles.label}>Full Name</Text>

              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                editable={!busy}
                maxLength={100}
                placeholder="Enter full name"
              />

              <Text style={styles.label}>
                Email Address
              </Text>

              <TextInput
                style={[
                  styles.input,
                  styles.disabledInput,
                ]}
                value={user?.email || ""}
                editable={false}
              />

              <Text style={styles.hint}>
                Email address cannot be changed.
              </Text>

              <Text style={styles.label}>
                Phone Number
              </Text>

              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!busy}
                placeholder="0771234567"
                maxLength={20}
              />

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  busy && styles.disabledButton,
                ]}
                disabled={busy}
                onPress={saveProfile}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>
                    Save Changes
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {section === "password" && (
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>
                Account Security
              </Text>

              <Text style={styles.label}>
                Current Password
              </Text>

              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!busy}
                placeholder="Current password"
              />

              <Text style={styles.label}>
                New Password
              </Text>

              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!busy}
                placeholder="New password"
              />

              <Text style={styles.hint}>
                Use at least 8 characters.
              </Text>

              <Text style={styles.label}>
                Confirm New Password
              </Text>

              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!busy}
                placeholder="Confirm password"
              />

              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() =>
                  setShowPassword(!showPassword)
                }
              >
                <Ionicons
                  name={
                    showPassword
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={20}
                  color={THEME.colors.primary}
                />

                <Text style={styles.roleText}>
                  {showPassword
                    ? "Hide passwords"
                    : "Show passwords"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  busy && styles.disabledButton,
                ]}
                disabled={busy}
                onPress={savePassword}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>
                    Change Password
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 800,
    alignSelf: "center",
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: THEME.colors.text,
  },
  profileCard: {
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    padding: 28,
    marginBottom: 24,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: THEME.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
    marginBottom: 16,
  },
  name: {
    fontSize: 22,
    fontWeight: "700",
    color: THEME.colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 5,
  },
  roleBadge: {
    marginTop: 14,
    backgroundColor: THEME.colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.primary,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: THEME.colors.text,
    marginBottom: 12,
  },
  menuCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    marginBottom: 24,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: THEME.colors.text,
  },
  logoutButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: 12,
  },
  logoutText: {
    color: THEME.colors.error,
    fontSize: 16,
    fontWeight: "700",
  },
  footer: {
    textAlign: "center",
    marginTop: 24,
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  formCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: THEME.colors.text,
    minHeight: 50,
  },
  disabledInput: {
    opacity: 0.6,
  },
  hint: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    marginTop: 7,
  },
  primaryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  passwordToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#DCFCE7",
    marginBottom: 16,
  },
  successText: {
    flex: 1,
    color: "#15803D",
    fontWeight: "600",
  },
  errorBox: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: "#FEE2E2",
    marginBottom: 16,
  },
  errorText: {
    color: "#B91C1C",
  },
});
