import api from "./api";
import { saveAuthToken, getAuthToken, removeAuthToken } from "./auth.storage";

export interface User {
  id: string;
  phone: string;
  fullName: string;
  username: string | null;
  profileImageUrl: string | null;
  bio: string | null;
}

export interface UpdateProfileData {
  fullName: string;
  username: string;
  bio: string;
}

interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

interface CurrentUserResponse {
  success: boolean;
  message: string;
  user: User & { isActive: boolean };
}

interface UpdateProfileResponse {
  success: boolean;
  message: string;
  user: User & { isActive: boolean };
}

interface UploadProfilePhotoResponse {
  success: boolean;
  message: string;
  user: User & { isActive: boolean };
}

export const loginUser = async (phone: string, pin: string): Promise<User> => {
  const response = await api.post<LoginResponse>("/auth/login", {
    phone,
    pin,
  });

  const { token, user } = response.data;

  await saveAuthToken(token);

  return user;
};

export const getCurrentUser = async (): Promise<User> => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await api.get<CurrentUserResponse>("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data.user;
};

export const updateUserProfile = async (
  profileData: UpdateProfileData,
): Promise<User> => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("No authentication token found.");
  }

  const response = await api.patch<UpdateProfileResponse>(
    "/auth/profile",
    profileData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data.user;
};

// Upload or replace the authenticated user's profile photo
export const uploadProfilePhoto = async (imageUri: string): Promise<User> => {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("No authentication token found.");
  }

  const formData = new FormData();

  formData.append("photo", {
    uri: imageUri,
    name: "profile-photo.jpg",
    type: "image/jpeg",
  } as unknown as Blob);

  const response = await api.patch<UploadProfilePhotoResponse>(
    "/auth/profile/photo",
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data.user;
};

export const logoutUser = async (): Promise<void> => {
  await removeAuthToken();
};
