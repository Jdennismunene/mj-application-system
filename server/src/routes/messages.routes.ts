import { Router } from "express";

import { getConversationMessages } from "../controllers/messages.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = Router();

// Get conversation history with another user
router.get("/:userId", authenticateToken, getConversationMessages);

export default router;
