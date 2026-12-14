
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { useEffect } from "react";

import { THEME } from "../../constants/theme";

import { useAuthStore } from "../../store/authStore";
import { useCartStore } from "../../store/cartStore";
import { useWishlistStore } from "../../store/wishlistStore";

export default function TabsLayout() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const user = useAuthStore(
    (state) => state.user
  );

  // Shopping Cart Store

  const cartQuantity = useCartStore(
    (state) => state.summary.totalQuantity
  );

  const fetchCart = useCartStore(
    (state) => state.fetchCart
  );

  const resetCart = useCartStore(
    (state) => state.resetCart
  );

  // Wishlist Store

  const wishlistQuantity = useWishlistStore(
    (state) => state.summary.totalItems
  );

  const fetchWishlist = useWishlistStore(
    (state) => state.fetchWishlist
  );

  const resetWishlist = useWishlistStore(
    (state) => state.resetWishlist
  );

  // Initialize Customer Stores

  useEffect(() => {
    resetCart();
    resetWishlist();

    if (isAuthenticated && user?.email) {
      void fetchCart();
      void fetchWishlist();
    }

    return () => {
      resetCart();
      resetWishlist();
    };
  }, [
    isAuthenticated,
    user?.email,
    fetchCart,
    resetCart,
    fetchWishlist,
    resetWishlist,
  ]);

  // Protected Navigation

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Dynamic Cart Badge

  const cartBadge =
    cartQuantity > 0
      ? cartQuantity > 99
        ? "99+"
        : cartQuantity
      : undefined;

  // Dynamic Wishlist Badge

  const wishlistBadge =
    wishlistQuantity > 0
      ? wishlistQuantity > 99
        ? "99+"
        : wishlistQuantity
      : undefined;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor:
          THEME.colors.goldDark,

        tabBarInactiveTintColor:
          THEME.colors.textMuted,

        tabBarStyle: {
          backgroundColor:
            THEME.colors.surface,

          borderTopColor:
            THEME.colors.border,

          borderTopWidth: 1,
          paddingTop: 7,
          paddingBottom: 7,
          height: 65,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },

        tabBarBadgeStyle: {
          backgroundColor:
            THEME.colors.error,

          color: "#ffffff",
          fontSize: 10,
          fontWeight: "700",
        },
      }}
    >

      {/* Home Tab */}

      <Tabs.Screen
        name="home"
        options={{
          title: "Home",

          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={
                focused
                  ? "home"
                  : "home-outline"
              }
              size={24}
              color={
                focused
                  ? THEME.colors.goldDark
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

          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={
                focused
                  ? "grid"
                  : "grid-outline"
              }
              size={24}
              color={
                focused
                  ? THEME.colors.goldDark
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

          tabBarBadge: wishlistBadge,

          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={
                focused
                  ? "heart"
                  : "heart-outline"
              }
              size={25}
              color={
                focused
                  ? THEME.colors.goldDark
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

          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={
                focused
                  ? "cart"
                  : "cart-outline"
              }
              size={25}
              color={
                focused
                  ? THEME.colors.goldDark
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

          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={
                focused
                  ? "person"
                  : "person-outline"
              }
              size={24}
              color={
                focused
                  ? THEME.colors.goldDark
                  : THEME.colors.textMuted
              }
            />
          ),
        }}
      />

    </Tabs>
  );
}
