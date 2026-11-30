import * as SecureStore from "expo-secure-store";

// Storage key for authentication token
const AUTH_TOKEN_KEY = "mj_auth_token";

// Save authentication token
export const saveAuthToken = async (token: string): Promise<void> => {
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
};

// Retrieve authentication token
export const getAuthToken = async (): Promise<string | null> => {
  return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
};

// Delete authentication token
export const removeAuthToken = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
};
