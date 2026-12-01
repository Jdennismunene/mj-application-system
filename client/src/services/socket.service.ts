import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "./api";
import { getAuthToken } from "./auth.storage";

const SOCKET_SERVER_URL = API_BASE_URL.replace(/\/api\/?$/, "");

let socket: Socket | null = null;
let authenticatedSocketUserId: string | null = null;

// ==================================================
// CHAT TYPES
// ==================================================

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

// ==================================================
// PRESENCE TYPES
// ==================================================

export interface UserPresence {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string | null;
}

export interface InitialPresence {
  users: UserPresence[];
}

// ==================================================
// CALL TYPES
// ==================================================

export type CallType = "audio" | "video";

export interface CallStarted {
  callId: string;
  receiverId: string;
  callType: CallType;
}

export interface IncomingCall {
  callId: string;
  callerId: string;
  callType: CallType;
}

export interface CallAccepted {
  callId: string;
  acceptedBy: string;
}

export interface CallEnded {
  callId: string;
  endedBy: string;
  reason: string;
}

export interface CallError {
  message: string;
}

export interface CallOffer {
  callId: string;
  fromUserId: string;
  offer: {
    type: "offer";
    sdp?: string;
  };
}

export interface CallAnswer {
  callId: string;
  fromUserId: string;
  answer: {
    type: "answer";
    sdp?: string;
  };
}

export interface CallIceCandidate {
  callId: string;
  fromUserId: string;
  candidate: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  };
}

// ==================================================
// SOCKET CONNECTION
// ==================================================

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

// ==================================================
// SHARED SOCKET HELPER
// ==================================================

const emitSocketEvent = (event: string, payload: unknown): boolean => {
  if (!socket || !socket.connected) {
    console.warn(`Cannot emit ${event}: Socket is not connected.`);
    return false;
  }

  socket.emit(event, payload);
  return true;
};

const listenToSocketEvent = <T>(
  event: string,
  callback: (data: T) => void,
): (() => void) => {
  if (!socket) {
    console.warn(`Cannot listen for ${event}: Socket is not initialized.`);
    return () => {};
  }

  socket.on(event, callback);

  return () => {
    socket?.off(event, callback);
  };
};

// ==================================================
// SEND MESSAGE
// ==================================================

export const sendMessage = (receiverId: string, content: string): boolean => {
  return emitSocketEvent("message:send", { receiverId, content });
};

// ==================================================
// EDIT MESSAGE
// ==================================================

export const editMessage = (messageId: string, content: string): boolean => {
  return emitSocketEvent("message:edit", {
    messageId,
    content,
  });
};

// ==================================================
// DELETE MESSAGE
// ==================================================

export const deleteMessage = (messageId: string): boolean => {
  return emitSocketEvent("message:delete", { messageId });
};

// ==================================================
// MESSAGE LISTENERS
// ==================================================

export const listenForNewMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  return listenToSocketEvent("message:new", callback);
};

export const listenForSentMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  return listenToSocketEvent("message:sent", callback);
};

export const listenForUpdatedMessages = (
  callback: (message: ChatMessage) => void,
): (() => void) => {
  return listenToSocketEvent("message:updated", callback);
};

export const listenForDeletedMessages = (
  callback: (message: DeletedMessage) => void,
): (() => void) => {
  return listenToSocketEvent("message:deleted", callback);
};

export const listenForMessageErrors = (
  callback: (error: { message: string }) => void,
): (() => void) => {
  return listenToSocketEvent("message:error", callback);
};

// ==================================================
// PRESENCE LISTENERS
// ==================================================

export const listenForInitialPresence = (
  callback: (data: InitialPresence) => void,
): (() => void) => {
  return listenToSocketEvent("presence:initial", callback);
};

export const listenForPresenceUpdates = (
  callback: (presence: UserPresence) => void,
): (() => void) => {
  return listenToSocketEvent("presence:update", callback);
};

// ==================================================
// INITIATE CALL
// ==================================================

export const initiateCall = (
  receiverId: string,
  callType: CallType,
): boolean => {
  return emitSocketEvent("call:initiate", {
    receiverId,
    callType,
  });
};

// ==================================================
// ACCEPT CALL
// ==================================================

export const acceptCall = (callId: string): boolean => {
  return emitSocketEvent("call:accept", { callId });
};

// ==================================================
// REJECT CALL
// ==================================================

export const rejectCall = (callId: string): boolean => {
  return emitSocketEvent("call:reject", { callId });
};

// ==================================================
// SEND WEBRTC OFFER
// ==================================================

export const sendCallOffer = (
  callId: string,
  offer: CallOffer["offer"],
): boolean => {
  return emitSocketEvent("call:offer", {
    callId,
    offer,
  });
};

// ==================================================
// SEND WEBRTC ANSWER
// ==================================================

export const sendCallAnswer = (
  callId: string,
  answer: CallAnswer["answer"],
): boolean => {
  return emitSocketEvent("call:answer", {
    callId,
    answer,
  });
};

// ==================================================
// SEND WEBRTC ICE CANDIDATE
// ==================================================

export const sendIceCandidate = (
  callId: string,
  candidate: CallIceCandidate["candidate"],
): boolean => {
  return emitSocketEvent("call:ice-candidate", {
    callId,
    candidate,
  });
};

// ==================================================
// END CALL
// ==================================================

export const endCall = (callId: string): boolean => {
  return emitSocketEvent("call:end", { callId });
};

// ==================================================
// CALL LISTENERS
// ==================================================

export const listenForCallStarted = (
  callback: (data: CallStarted) => void,
): (() => void) => {
  return listenToSocketEvent("call:started", callback);
};

export const listenForIncomingCalls = (
  callback: (data: IncomingCall) => void,
): (() => void) => {
  return listenToSocketEvent("call:incoming", callback);
};

export const listenForCallAccepted = (
  callback: (data: CallAccepted) => void,
): (() => void) => {
  return listenToSocketEvent("call:accepted", callback);
};

export const listenForCallEnded = (
  callback: (data: CallEnded) => void,
): (() => void) => {
  return listenToSocketEvent("call:ended", callback);
};

export const listenForCallErrors = (
  callback: (error: CallError) => void,
): (() => void) => {
  return listenToSocketEvent("call:error", callback);
};

export const listenForCallOffers = (
  callback: (data: CallOffer) => void,
): (() => void) => {
  return listenToSocketEvent("call:offer", callback);
};

export const listenForCallAnswers = (
  callback: (data: CallAnswer) => void,
): (() => void) => {
  return listenToSocketEvent("call:answer", callback);
};

export const listenForIceCandidates = (
  callback: (data: CallIceCandidate) => void,
): (() => void) => {
  return listenToSocketEvent("call:ice-candidate", callback);
};

// ==================================================
// DISCONNECT
// ==================================================

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    authenticatedSocketUserId = null;
  }
};

// ==================================================
// NOTES REAL-TIME EVENTS
// ==================================================

export interface SocketNote {
  id: string;
  title: string;
  content: string;
  visibility: "SHARED" | "PRIVATE";
  authorId: string;
  recipientId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type NoteSocketEvent =
  "notes:created" | "notes:updated" | "notes:deleted";

export interface NoteCreatedOrUpdatedPayload {
  note: SocketNote;
}

export interface NoteDeletedPayload {
  noteId: string;
}

export function subscribeToNoteEvents(
  event: NoteSocketEvent,
  callback: (payload: NoteCreatedOrUpdatedPayload | NoteDeletedPayload) => void,
) {
  const currentSocket = getSocket();

  if (!currentSocket) {
    console.warn(
      "Cannot subscribe to Notes events: socket is not initialized.",
    );
    return () => {};
  }

  currentSocket.on(event, callback);

  return () => {
    currentSocket.off(event, callback);
  };
}
