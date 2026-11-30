import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

import api from "./api";
import { getAuthToken } from "./auth.storage";

interface RegisterPushTokenResponse {
  success: boolean;
  message: string;
}

export const registerForPushNotifications = async (): Promise<
  string | null
> => {
  try {
    // Push notifications require a physical device.
    if (!Device.isDevice) {
      console.log("Push notifications require a physical device.");
      return null;
    }

    // Check notification permissions.
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Notification permission was not granted.");
      return null;
    }

    // Get the EAS project ID.
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      throw new Error("EAS project ID is missing.");
    }

    // Retrieve the Expo push token.
    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    const pushToken = tokenResponse.data;

    // Retrieve the authenticated user's JWT.
    const authToken = await getAuthToken();

    if (!authToken) {
      throw new Error("Authentication token not found.");
    }

    // Register the push token with the MJ backend.
    await api.post<RegisterPushTokenResponse>(
      "/auth/push-token",
      {
        token: pushToken,
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    );

    console.log("MJ push token registered successfully.");

    return pushToken;
  } catch (error) {
    console.error("Push notification registration failed:", error);

    return null;
  }
};
