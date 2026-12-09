import { Redirect } from "expo-router";

import { useAuthStore } from "../store/authStore";
import Loading from "../components/common/Loading";

export default function IndexScreen() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const isInitialized = useAuthStore(
    (state) => state.isInitialized
  );

  if (!isInitialized) {
    return <Loading message="Welcome to CeylonCart" />;
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/home" />;
  }

  return <Redirect href="/(auth)/login" />;
}