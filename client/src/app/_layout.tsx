import "../../global.css";
import { useEffect } from "react";
import { Alert } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { useFonts } from "expo-font";

import { SpecialDaysProvider } from "@/app/context/SpecialDaysContext";
import { AuthProvider, useAuth } from "@/app/context/AuthContext";
import { ThemeProvider } from "@/app/context/ThemeContext";

import {
  connectSocket,
  listenForIncomingCalls,
  rejectCall,
} from "@/services/socket.service";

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

// ==================================================
// ROOT NAVIGATOR
// ==================================================

const RootNavigator = () => {
  const { authStatus } = useAuth();

  const router = useRouter();
  const segments = useSegments();

  // --------------------------------------------------
  // AUTHENTICATION-BASED NAVIGATION
  // --------------------------------------------------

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

  // --------------------------------------------------
  // GLOBAL INCOMING CALL LISTENER
  // --------------------------------------------------

  useEffect(() => {
    if (authStatus !== "authenticated") {
      return;
    }

    let active = true;
    let removeIncomingCallListener = () => {};

    const initializeIncomingCallListener = async () => {
      try {
        // Connect the authenticated user to Socket.IO.
        const socket = await connectSocket();

        if (!active || !socket) {
          return;
        }

        // Listen globally for incoming calls.
        removeIncomingCallListener = listenForIncomingCalls((data) => {
          if (!active) return;

          console.log("Incoming call received:", data);

          const isVideoCall = data.callType === "video";

          const callTitle = isVideoCall
            ? "Incoming video call"
            : "Incoming voice call";

          const callMessage = isVideoCall
            ? "Your friend is inviting you to a video call."
            : "Your friend is calling you.";

          // Display the incoming call prompt.
          Alert.alert(
            callTitle,
            callMessage,
            [
              {
                text: "Decline",
                style: "destructive",
                onPress: () => {
                  rejectCall(data.callId);
                },
              },
              {
                text: "Accept",
                onPress: () => {
                  const callParams = {
                    callDirection: "incoming",
                    callId: data.callId,
                    callerId: data.callerId,
                    callerName: "Your friend",
                    callerImage: "",
                  };

                  if (isVideoCall) {
                    router.push({
                      pathname: "/pages/VideoCall",
                      params: callParams,
                    });
                  } else {
                    router.push({
                      pathname: "/pages/VoiceCall",
                      params: callParams,
                    });
                  }
                },
              },
            ],
            {
              cancelable: false,
            },
          );
        });

        console.log("Global incoming-call listener initialized.");
      } catch (error) {
        console.error("Unable to initialize incoming-call listener:", error);
      }
    };

    initializeIncomingCallListener();

    return () => {
      active = false;
      removeIncomingCallListener();
    };
  }, [authStatus, router]);

  // --------------------------------------------------
  // ROOT STACK
  // --------------------------------------------------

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
      <Stack.Screen name="pages/EditProfile" />
      <Stack.Screen name="pages/Notification" />
      <Stack.Screen name="pages/VideoCall" />
      <Stack.Screen name="pages/VoiceCall" />
    </Stack>
  );
};

// ==================================================
// ROOT LAYOUT
// ==================================================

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
