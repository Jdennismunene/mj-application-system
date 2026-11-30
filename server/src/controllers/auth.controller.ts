import type { Request, Response } from "express";
import { Readable } from "node:stream";
import { compare } from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";

import { prisma } from "../config/prisma.js";
import cloudinary from "../config/cloudinary.js";

// Login validation
const loginSchema = z.object({
  phone: z.string().trim().min(8).max(20),
  pin: z.string().regex(/^\d{4}$/, "PIN must contain exactly 4 digits"),
});

// Profile update validation
const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers and underscores.",
    ),
  bio: z.string().trim().max(160).optional().nullable(),
});

// Login controller
export const login = async (req: Request, res: Response) => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number or PIN format.",
      });
    }

    const { phone, pin } = validation.data;

    const user = await prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or PIN.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account is currently inactive.",
      });
    }

    const isPinValid = await compare(pin, user.pinHash);

    if (!isPinValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or PIN.",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error("JWT_SECRET is missing from environment variables.");

      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured.",
      });
    }

    const token = jwt.sign({ sub: user.id }, jwtSecret, {
      expiresIn: "7d",
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        phone: user.phone,
        fullName: user.fullName,
        username: user.username,
        profileImageUrl: user.profileImageUrl,
        bio: user.bio,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred during login.",
    });
  }
};

// Get authenticated user's profile
export const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phone: true,
        fullName: true,
        username: true,
        profileImageUrl: true,
        bio: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User profile retrieved successfully.",
      user,
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user profile.",
    });
  }
};

// Update authenticated user's profile
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const validation = updateProfileSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid profile information.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { fullName, username, bio } = validation.data;

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true },
    });

    if (!existingUser || !existingUser.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive.",
      });
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (existingUsername && existingUsername.id !== userId) {
      return res.status(409).json({
        success: false,
        message: "This username is already taken.",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName,
        username,
        bio: bio?.trim() || null,
      },
      select: {
        id: true,
        phone: true,
        fullName: true,
        username: true,
        profileImageUrl: true,
        bio: true,
        isActive: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update your profile.",
    });
  }
};

// Upload authenticated user's profile photo
export const uploadProfilePhoto = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a profile photo.",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!existingUser || !existingUser.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive.",
      });
    }

    const uploadResult = await new Promise<string>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "mj/profile-photos",
          public_id: userId,
          resource_type: "image",
          overwrite: true,
          invalidate: true,
        },
        (error, result) => {
          if (error || !result) {
            reject(error || new Error("Cloudinary upload failed."));
            return;
          }

          resolve(result.secure_url);
        },
      );

      Readable.from(req.file!.buffer).pipe(uploadStream);
    });

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        profileImageUrl: uploadResult,
      },
      select: {
        id: true,
        phone: true,
        fullName: true,
        username: true,
        profileImageUrl: true,
        bio: true,
        isActive: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Profile photo uploaded successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Profile photo upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload your profile photo. Please try again.",
    });
  }
};

/**
 * Register the authenticated user's Expo push token.
 */
export const registerPushToken = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const token =
      typeof req.body.token === "string" ? req.body.token.trim() : "";

    const isValidExpoToken = /^(Exponent|Expo)PushToken\[[^\]]+\]$/.test(token);

    if (!isValidExpoToken) {
      return res.status(400).json({
        success: false,
        message: "Invalid Expo push token.",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive.",
      });
    }

    await prisma.pushToken.upsert({
      where: {
        token,
      },
      update: {
        userId,
      },
      create: {
        token,
        userId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Push token registered successfully.",
    });
  } catch (error) {
    console.error("Register push token error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register push token.",
    });
  }
};

/**
 * Get the other user's profile for the authenticated user's conversation.
 */
export const getConversationPartner = async (req: Request, res: Response) => {
  try {
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const partner = await prisma.user.findFirst({
      where: {
        id: {
          not: currentUserId,
        },
        isActive: true,
      },
      select: {
        id: true,
        phone: true,
        fullName: true,
        username: true,
        profileImageUrl: true,
        bio: true,
      },
    });

    if (!partner) {
      return res.status(404).json({
        success: false,
        message: "No conversation partner was found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation partner retrieved successfully.",
      user: partner,
    });
  } catch (error) {
    console.error("Get conversation partner error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve conversation partner.",
    });
  }
};
