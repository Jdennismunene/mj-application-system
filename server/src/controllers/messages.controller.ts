import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";

// Get conversation history between the logged-in user and another user
export const getConversationMessages = async (req: Request, res: Response) => {
  try {
    // The logged-in user's ID comes from the authentication middleware
    const currentUserId = req.user?.id;

    // The other user's ID comes from the URL
    const recipientParam = req.params.userId;

    const recipientId =
      typeof recipientParam === "string" ? recipientParam : undefined;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!recipientId) {
      return res.status(400).json({
        success: false,
        message: "Recipient ID is required.",
      });
    }

    // Retrieve messages exchanged between these two users
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          {
            senderId: currentUserId,
            receiverId: recipientId,
          },
          {
            senderId: recipientId,
            receiverId: currentUserId,
          },
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 100,
    });

    // Return messages in chronological order
    messages.reverse();

    return res.status(200).json({
      success: true,
      message: "Conversation messages retrieved successfully.",
      messages,
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve conversation messages.",
    });
  }
};
