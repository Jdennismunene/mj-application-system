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

  // Restore existing authentication session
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

  // Login
  const signIn = async (phone: string, pin: string) => {
    setAuthStatus("loading");
    setAuthError(null);

    try {
      const loggedInUser = await loginUser(phone, pin);

      setUser(loggedInUser);
      setAuthStatus("authenticated");
    } catch (error) {
      setAuthStatus("unauthenticated");
      throw error;
    }
  };

  // Update profile information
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

  // Upload or replace profile photo
  const updateProfilePhoto = async (imageUri: string): Promise<User> => {
    if (authStatus !== "authenticated") {
      throw new Error("You must be logged in to upload a profile photo.");
    }

    const updatedUser = await uploadProfilePhoto(imageUri);

    setUser(updatedUser);

    return updatedUser;
  };

  // Logout
  const signOut = async () => {
    await logoutUser();

    setUser(null);
    setAuthError(null);
    setAuthStatus("unauthenticated");
  };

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

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
