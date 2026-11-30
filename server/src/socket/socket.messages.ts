import type { Server, Socket } from "socket.io";
import { prisma } from "../config/prisma.js";

interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

interface SendMessagePayload {
  receiverId: string;
  content: string;
}

interface EditMessagePayload {
  messageId: string;
  content: string;
}

interface DeleteMessagePayload {
  messageId: string;
}

export const registerMessageHandlers = (
  io: Server,
  socket: AuthenticatedSocket,
): void => {
  // The sender's ID comes from the verified JWT
  const senderId = socket.data.userId;

  // --------------------------------------------------
  // SEND MESSAGE
  // --------------------------------------------------

  socket.on("message:send", async (payload: SendMessagePayload) => {
    try {
      if (
        !payload ||
        typeof payload.receiverId !== "string" ||
        typeof payload.content !== "string"
      ) {
        socket.emit("message:error", {
          message: "Invalid message data.",
        });
        return;
      }

      const receiverId = payload.receiverId;
      const content = payload.content.trim();

      if (!receiverId || !content) {
        socket.emit("message:error", {
          message: "Receiver and message content are required.",
        });
        return;
      }

      if (content.length > 4000) {
        socket.emit("message:error", {
          message: "Message cannot exceed 4000 characters.",
        });
        return;
      }

      const receiver = await prisma.user.findUnique({
        where: {
          id: receiverId,
        },
        select: {
          id: true,
          isActive: true,
        },
      });

      if (!receiver || !receiver.isActive) {
        socket.emit("message:error", {
          message: "Recipient not found or inactive.",
        });
        return;
      }

      const message = await prisma.message.create({
        data: {
          content,
          senderId,
          receiverId,
        },
      });

      io.to(`user:${receiverId}`).emit("message:new", message);

      socket.emit("message:sent", message);

      console.log(
        `Message saved from ${senderId} to ${receiverId}: ${message.id}`,
      );
    } catch (error) {
      console.error("Failed to send message:", error);

      socket.emit("message:error", {
        message: "Unable to send message. Please try again.",
      });
    }
  });

  // --------------------------------------------------
  // EDIT MESSAGE
  // --------------------------------------------------

  socket.on("message:edit", async (payload: EditMessagePayload) => {
    try {
      if (
        !payload ||
        typeof payload.messageId !== "string" ||
        typeof payload.content !== "string"
      ) {
        socket.emit("message:error", {
          message: "Invalid message edit data.",
        });
        return;
      }

      const messageId = payload.messageId;
      const content = payload.content.trim();

      if (!messageId || !content) {
        socket.emit("message:error", {
          message: "Message ID and content are required.",
        });
        return;
      }

      if (content.length > 4000) {
        socket.emit("message:error", {
          message: "Message cannot exceed 4000 characters.",
        });
        return;
      }

      // Find the message and verify ownership
      const existingMessage = await prisma.message.findUnique({
        where: {
          id: messageId,
        },
      });

      if (!existingMessage) {
        socket.emit("message:error", {
          message: "Message not found.",
        });
        return;
      }

      if (existingMessage.senderId !== senderId) {
        socket.emit("message:error", {
          message: "You can only edit your own messages.",
        });
        return;
      }

      if (existingMessage.isDeleted) {
        socket.emit("message:error", {
          message: "Deleted messages cannot be edited.",
        });
        return;
      }

      // Save the edited message
      const updatedMessage = await prisma.message.update({
        where: {
          id: messageId,
        },
        data: {
          content,
          editedAt: new Date(),
        },
      });

      // Notify both users in real time
      io.to(`user:${updatedMessage.senderId}`)
        .to(`user:${updatedMessage.receiverId}`)
        .emit("message:updated", updatedMessage);

      console.log(`Message edited: ${messageId}`);
    } catch (error) {
      console.error("Failed to edit message:", error);

      socket.emit("message:error", {
        message: "Unable to edit message. Please try again.",
      });
    }
  });

  // --------------------------------------------------
  // DELETE MESSAGE
  // --------------------------------------------------

  socket.on("message:delete", async (payload: DeleteMessagePayload) => {
    try {
      if (
        !payload ||
        typeof payload.messageId !== "string" ||
        !payload.messageId
      ) {
        socket.emit("message:error", {
          message: "Invalid message deletion data.",
        });
        return;
      }

      const messageId = payload.messageId;

      // Find the message and verify ownership
      const existingMessage = await prisma.message.findUnique({
        where: {
          id: messageId,
        },
      });

      if (!existingMessage) {
        socket.emit("message:error", {
          message: "Message not found.",
        });
        return;
      }

      if (existingMessage.senderId !== senderId) {
        socket.emit("message:error", {
          message: "You can only delete your own messages.",
        });
        return;
      }

      if (existingMessage.isDeleted) {
        socket.emit("message:error", {
          message: "This message has already been deleted.",
        });
        return;
      }

      // Soft delete the message
      const deletedMessage = await prisma.message.update({
        where: {
          id: messageId,
        },
        data: {
          content: "",
          isDeleted: true,
        },
      });

      // Notify both users in real time
      io.to(`user:${deletedMessage.senderId}`)
        .to(`user:${deletedMessage.receiverId}`)
        .emit("message:deleted", {
          messageId: deletedMessage.id,
          senderId: deletedMessage.senderId,
          receiverId: deletedMessage.receiverId,
          isDeleted: true,
        });

      console.log(`Message deleted: ${messageId}`);
    } catch (error) {
      console.error("Failed to delete message:", error);

      socket.emit("message:error", {
        message: "Unable to delete message. Please try again.",
      });
    }
  });
};
