import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import axios from "axios";

import {
  loginUser,
  getCurrentUser,
  logoutUser,
  updateUserProfile,
  uploadProfilePhoto,
  type User,
  type UpdateProfileData,
} from "@/services/auth.service";

import { getAuthToken, removeAuthToken } from "@/services/auth.storage";

import { registerForPushNotifications } from "@/services/notificationService";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextType {
  user: User | null;
  authStatus: AuthStatus;
  authError: string | null;
  signIn: (phone: string, pin: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (profileData: UpdateProfileData) => Promise<User>;
  updateProfilePhoto: (imageUri: string) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);

  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");

  const [authError, setAuthError] = useState<string | null>(null);

  // ==================================================
  // RESTORE EXISTING AUTHENTICATION SESSION
  // ==================================================

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const token = await getAuthToken();

        if (!token) {
          if (isMounted) {
            setAuthStatus("unauthenticated");
          }

          return;
        }

        const currentUser = await getCurrentUser();

        if (isMounted) {
          setUser(currentUser);
          setAuthStatus("authenticated");
          setAuthError(null);
        }

        // Register this device for remote notifications.
        // This function handles its own errors.
        await registerForPushNotifications();
      } catch (error) {
        const status = axios.isAxiosError(error)
          ? error.response?.status
          : undefined;

        if (status === 401 || status === 403) {
          await removeAuthToken();

          if (isMounted) {
            setUser(null);
            setAuthStatus("unauthenticated");
          }
        } else if (isMounted) {
          setAuthError(
            "Unable to restore your session. Please check your connection.",
          );

          setAuthStatus("error");
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==================================================
  // LOGIN
  // ==================================================

  const signIn = async (phone: string, pin: string): Promise<void> => {
    setAuthStatus("loading");
    setAuthError(null);

    try {
      // loginUser must save the JWT before returning.
      const loggedInUser = await loginUser(phone, pin);

      setUser(loggedInUser);
      setAuthStatus("authenticated");

      // Register the authenticated device.
      // Push registration failure must not invalidate login.
      await registerForPushNotifications();
    } catch (error) {
      setAuthStatus("unauthenticated");
      throw error;
    }
  };

  // ==================================================
  // UPDATE PROFILE INFORMATION
  // ==================================================

  const updateProfile = async (
    profileData: UpdateProfileData,
  ): Promise<User> => {
    if (authStatus !== "authenticated") {
      throw new Error("You must be logged in to update your profile.");
    }

    const updatedUser = await updateUserProfile(profileData);

    setUser(updatedUser);

    return updatedUser;
  };

  // ==================================================
  // UPLOAD PROFILE PHOTO
  // ==================================================

  const updateProfilePhoto = async (imageUri: string): Promise<User> => {
    if (authStatus !== "authenticated") {
      throw new Error("You must be logged in to upload a profile photo.");
    }

    const updatedUser = await uploadProfilePhoto(imageUri);

    setUser(updatedUser);

    return updatedUser;
  };

  // ==================================================
  // LOGOUT
  // ==================================================

  const signOut = async (): Promise<void> => {
    await logoutUser();

    setUser(null);
    setAuthError(null);
    setAuthStatus("unauthenticated");
  };

  // ==================================================
  // AUTH CONTEXT PROVIDER
  // ==================================================

  return (
    <AuthContext.Provider
      value={{
        user,
        authStatus,
        authError,
        signIn,
        signOut,
        updateProfile,
        updateProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ==================================================
// AUTH HOOK
// ==================================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
