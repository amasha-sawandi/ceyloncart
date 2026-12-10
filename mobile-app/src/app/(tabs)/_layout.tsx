
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";

import { useEffect } from "react";

import { THEME } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";

export default function TabsLayout() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const user = useAuthStore(
    (state) => state.user
  );

  const totalQuantity = useCartStore(
    (state) => state.summary.totalQuantity
  );

  const fetchCart = useCartStore(
    (state) => state.fetchCart
  );

  const resetCart = useCartStore(
    (state) => state.resetCart
  );

  // Initialize cart for the authenticated customer
  useEffect(() => {
    resetCart();

    if (isAuthenticated && user) {
      void fetchCart();
    }

    return () => {
      resetCart();
    };
  }, [
    isAuthenticated,
    user?.email,
    fetchCart,
    resetCart,
  ]);

  // Authentication Protection
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Dynamic Cart Badge
  const cartBadge =
    totalQuantity > 99
      ? "99+"
      : totalQuantity > 0
        ? totalQuantity
        : undefined;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor:
          THEME.colors.primary,

        tabBarInactiveTintColor:
          THEME.colors.textMuted,

        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          backgroundColor:
            THEME.colors.surface,

          borderTopColor:
            THEME.colors.border,

          borderTopWidth: 1,
          paddingTop: 6,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      {/* Home Tab */}
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",

          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? "home"
                  : "home-outline"
              }
              size={size}
              color={
                focused
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />

      {/* Categories Tab */}
      <Tabs.Screen
        name="categories"
        options={{
          title: "Categories",

          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? "grid"
                  : "grid-outline"
              }
              size={size}
              color={
                focused
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />

      {/* Wishlist Tab */}
      <Tabs.Screen
        name="wishlist"
        options={{
          title: "Wishlist",

          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? "heart"
                  : "heart-outline"
              }
              size={size}
              color={
                focused
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />

      {/* Shopping Cart Tab */}
      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",

          tabBarBadge: cartBadge,

          tabBarBadgeStyle: {
            backgroundColor:
              THEME.colors.error,

            color: "#FFFFFF",
            fontSize: 10,
            fontWeight: "700",
          },

          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? "cart"
                  : "cart-outline"
              }
              size={size}
              color={
                focused
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />

      {/* Account Tab */}
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",

          tabBarIcon: ({ size, focused }) => (
            <Ionicons
              name={
                focused
                  ? "person"
                  : "person-outline"
              }
              size={size}
              color={
                focused
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />
    </Tabs>
  );
}
