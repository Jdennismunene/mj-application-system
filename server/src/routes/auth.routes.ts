import { Router } from "express";

import {
  login,
  getCurrentUser,
  getConversationPartner,
  updateProfile,
  uploadProfilePhoto,
  registerPushToken,
} from "../controllers/auth.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";
import { uploadProfileImage } from "../middleware/upload.middleware.js";

const router = Router();

// Login route
router.post("/login", login);

// Get currently authenticated user
router.get("/me", authenticateToken, getCurrentUser);

// Get the other user's profile for the conversation
router.get("/conversation-partner", authenticateToken, getConversationPartner);

// Update currently authenticated user's profile
router.patch("/profile", authenticateToken, updateProfile);

// Upload or replace the authenticated user's profile photo
router.patch(
  "/profile/photo",
  authenticateToken,
  uploadProfileImage,
  uploadProfilePhoto,
);

// Register the authenticated user's push notification token
router.post("/push-token", authenticateToken, registerPushToken);

export default router;
