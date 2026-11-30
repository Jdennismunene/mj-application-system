import "../../global.css";
import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { useFonts } from "expo-font";

import { SpecialDaysProvider } from "@/app/context/SpecialDaysContext";
import { AuthProvider, useAuth } from "@/app/context/AuthContext";
import { ThemeProvider } from "@/app/context/ThemeContext";

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";

import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
} from "@expo-google-fonts/nunito";

// Handles authentication-based navigation
const RootNavigator = () => {
  const { authStatus } = useAuth();

  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (authStatus === "loading") {
      return;
    }

    const currentRoute = segments[0] as string | undefined;

    const isPublicRoute =
      !currentRoute || ["index", "Welcome", "Login"].includes(currentRoute);

    const isPrivateRoute =
      currentRoute === "Dashboard" || currentRoute === "pages";

    if (authStatus === "authenticated" && isPublicRoute) {
      router.replace("/Dashboard/(tabs)/Home");
      return;
    }

    if (authStatus !== "authenticated" && isPrivateRoute) {
      router.replace("/Login");
    }
  }, [authStatus, segments, router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="Welcome" />
      <Stack.Screen name="Login" />
      <Stack.Screen name="Dashboard/(tabs)" />
      <Stack.Screen name="pages/Calendar" />
      <Stack.Screen name="pages/Settings" />
      <Stack.Screen name="pages/VideoCall" />
      <Stack.Screen name="pages/VoiceCall" />
    </Stack>
  );
};

const RootLayout = () => {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <SpecialDaysProvider>
          <RootNavigator />
        </SpecialDaysProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default RootLayout;
