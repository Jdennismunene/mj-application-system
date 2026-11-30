import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "./api";
import { getAuthToken } from "./auth.storage";

const SOCKET_SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, "");

let socket: Socket | null = null;
let authenticatedSocketUserId: string | null = null;

export interface ChatMessage {
  id: string;
  content: string;
  status: "SENT" | "DELIVERED" | "READ";
  senderId: string;
  receiverId: string;
  createdAt: string;
  updatedAt: string;
  editedAt?: string | null;
  isDeleted?: boolean;
}

export interface DeletedMessage {
  messageId: string;
  senderId: string;
  receiverId: string;
  isDeleted: boolean;
}

export const connectSocket = async (): Promise<Socket | null> => {
  try {
    const token = await getAuthToken();

    if (!token) {
      console.warn("Socket.IO: No authentication token found.");
      return null;
    }

    if (!socket) {
      socket = io(SOCKET_SERVER_URL, {
        autoConnect: false,
        auth: { token },
      });

      const currentSocket = socket;

      currentSocket.on("connect", () => {
        console.log("Socket.IO connected:", currentSocket.id);
      });

      currentSocket.on("connect_error", (error) => {
        console.error("Socket.IO connection error:", error.message);
      });

      currentSocket.on("socket:ready", (data: { userId?: string }) => {
        if (data?.userId) {
          authenticatedSocketUserId = data.userId;
        }

        console.log("Socket.IO authenticated and ready:", data);
      });

      currentSocket.on("disconnect", () => {
        authenticatedSocketUserId = null;
      });
    } else {
      socket.auth = { token };
    }

    if (!socket.connected) {
      socket.connect();
    }

    return socket;
  } catch (error) {
    console.error("Socket.IO connection setup failed:", error);
    return null;
  }
};

export const getSocket = (): Socket | null => socket;

export const getSocketUserId = (): string | null => authenticatedSocketUserId;

// --------------------------------------------------
// SEND MESSAGE
// --------------------------------------------------

export const sendMessage = (receiverId: string, content: string): boolean => {
  if (!socket || !socket.connected) {
    console.warn("Cannot send message: Socket is not connected.");
    return false;
  }

  socket.emit("message:send", { receiverId, content });
  return true;
};

// --------------------------------------------------
// EDIT MESSAGE
// --------------------------------------------------

export const editMessage = (messageId: string, content: string): boolean => {
  if (!socket || !socket.connected) {
    console.warn("Cannot edit message: Socket is not connected.");
    return false;
  }

  socket.emit("message:edit", {
    messageId,
    content,
  });

  return true;
};

// --------------------------------------------------
// DELETE MESSAGE
// --------------------------------------------------

export const deleteMessage = (messageId: string): boolean => {
  if (!socket || !socket.connected) {
    console.warn("Cannot delete message: Socket is not connected.");
    return false;
  }

  socket.emit("message:delete", {
    messageId,
  });

  return true;
};

// --------------------------------------------------
// MESSAGE LISTENERS
// --------------------------------------------------

export const listenForNewMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  if (!socket) {
    console.warn("Cannot listen for messages: Socket is not initialized.");
    return () => {};
  }

  socket.on("message:new", callback);

  return () => socket?.off("message:new", callback);
};

export const listenForSentMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  if (!socket) {
    console.warn("Cannot listen for sent messages: Socket is not initialized.");
    return () => {};
  }

  socket.on("message:sent", callback);

  return () => socket?.off("message:sent", callback);
};

export const listenForUpdatedMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  if (!socket) {
    console.warn(
      "Cannot listen for edited messages: Socket is not initialized.",
    );
    return () => {};
  }

  socket.on("message:updated", callback);

  return () => socket?.off("message:updated", callback);
};

export const listenForDeletedMessages = (
  callback: (message: DeletedMessage) => void,
): (() => void) => {
  if (!socket) {
    console.warn(
      "Cannot listen for deleted messages: Socket is not initialized.",
    );
    return () => {};
  }

  socket.on("message:deleted", callback);

  return () => socket?.off("message:deleted", callback);
};

export const listenForMessageErrors = (
  callback: (error: { message: string }) => void,
): (() => void) => {
  if (!socket) {
    console.warn(
      "Cannot listen for message errors: Socket is not initialized.",
    );
    return () => {};
  }

  socket.on("message:error", callback);

  return () => socket?.off("message:error", callback);
};

// --------------------------------------------------
// PRESENCE LISTENERS
// --------------------------------------------------

export const listenForInitialPresence = (
  callback: (data: InitialPresence) => void,
): (() => void) => {
  if (!socket) {
    console.warn("Cannot listen for presence: Socket is not initialized.");
    return () => {};
  }

  socket.on("presence:initial", callback);

  return () => socket?.off("presence:initial", callback);
};

export const listenForPresenceUpdates = (
  callback: (presence: UserPresence) => void,
): (() => void) => {
  if (!socket) {
    console.warn(
      "Cannot listen for presence updates: Socket is not initialized.",
    );
    return () => {};
  }

  socket.on("presence:update", callback);

  return () => socket?.off("presence:update", callback);
};

// --------------------------------------------------
// DISCONNECT
// --------------------------------------------------

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    authenticatedSocketUserId = null;
  }
};

// --------------------------------------------------
// PRESENCE TYPES
// --------------------------------------------------

export interface UserPresence {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string | null;
}

export interface InitialPresence {
  users: UserPresence[];
}
