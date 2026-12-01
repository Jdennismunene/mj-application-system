import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import api from "./api";
import { getAuthToken } from "./auth.storage";

// Your existing EAS project ID.
const EAS_PROJECT_ID = "a4fcfcef-3650-4f63-bc7a-fcf28051f32e";

// ==================================================
// NOTIFICATION DISPLAY HANDLER
// ==================================================

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ==================================================
// ANDROID NOTIFICATION CHANNEL
// ==================================================

export const configureNotificationChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") return;

  await Notifications.setNotificationChannelAsync("default", {
    name: "Our Little World",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#5F4A8B",
    sound: "default",
  });
};

// ==================================================
// REQUEST NOTIFICATION PERMISSION
// ==================================================

export const requestNotificationPermission = async (): Promise<boolean> => {
  const currentPermissions = await Notifications.getPermissionsAsync();

  if (currentPermissions.granted) {
    return true;
  }

  const requestedPermissions = await Notifications.requestPermissionsAsync();

  return requestedPermissions.granted;
};

// ==================================================
// REGISTER EXPO PUSH TOKEN WITH BACKEND
// ==================================================

export const registerForPushNotifications = async (): Promise<
  string | null
> => {
  try {
    // Configure Android channel before receiving notifications.
    await configureNotificationChannel();

    // Request permission.
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      console.log("Notification permission was not granted.");
      return null;
    }

    // This must run after successful login, when the auth token exists.
    const authToken = await getAuthToken();

    if (!authToken) {
      console.warn("Cannot register push token: user is not authenticated.");
      return null;
    }

    // Generate an Expo push token using the EAS project ID.
    const expoPushToken = await Notifications.getExpoPushTokenAsync({
      projectId: EAS_PROJECT_ID,
    });

    const token = expoPushToken.data;

    console.log("Expo push token generated successfully.");

    // Save token against the authenticated user.
    await api.post(
      "/auth/push-token",
      { token },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    );

    console.log("Push token registered with MJ backend.");

    return token;
  } catch (error) {
    console.error("Push notification registration failed:", error);

    return null;
  }
};

// ==================================================
// LOCAL TEST NOTIFICATION
// ==================================================

export const scheduleTestNotification = async (): Promise<boolean> => {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return false;
    }

    await configureNotificationChannel();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Our Little World 💜",
        body: "Your notifications are working!",
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        channelId: "default",
      },
    });

    return true;
  } catch (error) {
    console.error("Test notification failed:", error);
    return false;
  }
};
