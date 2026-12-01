import { randomUUID } from "node:crypto";
import type { Server, Socket } from "socket.io";

type CallType = "audio" | "video";

type CallStatus = "RINGING" | "CONNECTED";

interface ActiveCall {
  callId: string;
  callerId: string;
  receiverId: string;
  callType: CallType;
  status: CallStatus;
}

const activeCalls = new Map<string, ActiveCall>();

// Prevent users from participating in multiple simultaneous calls.
const userActiveCalls = new Map<string, string>();

const getUserRoom = (userId: string) => `user:${userId}`;

export const registerCallHandlers = (io: Server, socket: Socket): void => {
  const userId = socket.data.userId as string;

  const sendError = (message: string) => {
    socket.emit("call:error", { message });
  };

  const getCall = (payload: unknown): ActiveCall | undefined => {
    if (!payload || typeof payload !== "object") return undefined;

    const callId = (payload as { callId?: unknown }).callId;

    if (typeof callId !== "string") return undefined;

    return activeCalls.get(callId);
  };

  const isParticipant = (call: ActiveCall) =>
    call.callerId === userId || call.receiverId === userId;

  const endCall = (call: ActiveCall, endedBy: string, reason = "ENDED") => {
    activeCalls.delete(call.callId);
    userActiveCalls.delete(call.callerId);
    userActiveCalls.delete(call.receiverId);

    io.to(getUserRoom(call.callerId)).emit("call:ended", {
      callId: call.callId,
      endedBy,
      reason,
    });

    io.to(getUserRoom(call.receiverId)).emit("call:ended", {
      callId: call.callId,
      endedBy,
      reason,
    });

    console.log(`Call ${call.callId} ended: ${reason}`);
  };

  // --------------------------------------------------
  // INITIATE CALL
  // --------------------------------------------------

  socket.on(
    "call:initiate",
    async (payload: { receiverId?: unknown; callType?: unknown }) => {
      try {
        const receiverId = payload?.receiverId;
        const callType = payload?.callType;

        if (
          typeof receiverId !== "string" ||
          !receiverId.trim() ||
          receiverId === userId
        ) {
          sendError("Invalid call recipient.");
          return;
        }

        if (callType !== "audio" && callType !== "video") {
          sendError("Invalid call type.");
          return;
        }

        if (userActiveCalls.has(userId)) {
          sendError("You are already in a call.");
          return;
        }

        if (userActiveCalls.has(receiverId)) {
          sendError("This person is currently busy.");
          return;
        }

        const receiverRoom = getUserRoom(receiverId);
        const receiverSockets = await io.in(receiverRoom).fetchSockets();

        if (receiverSockets.length === 0) {
          sendError("This person is currently unavailable.");
          return;
        }

        const call: ActiveCall = {
          callId: randomUUID(),
          callerId: userId,
          receiverId,
          callType,
          status: "RINGING",
        };

        activeCalls.set(call.callId, call);
        userActiveCalls.set(userId, call.callId);
        userActiveCalls.set(receiverId, call.callId);

        // Notify the caller that the call was created.
        socket.emit("call:started", {
          callId: call.callId,
          receiverId,
          callType,
        });

        // Notify all authenticated devices belonging to the recipient.
        io.to(receiverRoom).emit("call:incoming", {
          callId: call.callId,
          callerId: userId,
          callType,
        });

        console.log(
          `User ${userId} started a ${callType} call with ${receiverId}`,
        );
      } catch (error) {
        console.error("Failed to initiate call:", error);
        sendError("Unable to start the call.");
      }
    },
  );

  // --------------------------------------------------
  // ACCEPT CALL
  // --------------------------------------------------

  socket.on("call:accept", (payload: unknown) => {
    const call = getCall(payload);

    if (!call || call.receiverId !== userId) {
      sendError("This call cannot be accepted.");
      return;
    }

    if (call.status !== "RINGING") {
      sendError("This call is no longer ringing.");
      return;
    }

    call.status = "CONNECTED";

    io.to(getUserRoom(call.callerId)).emit("call:accepted", {
      callId: call.callId,
      acceptedBy: userId,
    });

    socket.emit("call:accepted", {
      callId: call.callId,
      acceptedBy: userId,
    });

    console.log(`User ${userId} accepted call ${call.callId}`);
  });

  // --------------------------------------------------
  // REJECT CALL
  // --------------------------------------------------

  socket.on("call:reject", (payload: unknown) => {
    const call = getCall(payload);

    if (!call || call.receiverId !== userId) {
      sendError("This call cannot be rejected.");
      return;
    }

    endCall(call, userId, "REJECTED");
  });

  // --------------------------------------------------
  // WEBRTC OFFER
  // --------------------------------------------------

  socket.on("call:offer", (payload: { callId?: unknown; offer?: unknown }) => {
    const call = getCall(payload);

    if (
      !call ||
      call.callerId !== userId ||
      call.status !== "CONNECTED" ||
      payload?.offer == null
    ) {
      sendError("Invalid call offer.");
      return;
    }

    io.to(getUserRoom(call.receiverId)).emit("call:offer", {
      callId: call.callId,
      fromUserId: userId,
      offer: payload.offer,
    });
  });

  // --------------------------------------------------
  // WEBRTC ANSWER
  // --------------------------------------------------

  socket.on(
    "call:answer",
    (payload: { callId?: unknown; answer?: unknown }) => {
      const call = getCall(payload);

      if (
        !call ||
        call.receiverId !== userId ||
        call.status !== "CONNECTED" ||
        payload?.answer == null
      ) {
        sendError("Invalid call answer.");
        return;
      }

      io.to(getUserRoom(call.callerId)).emit("call:answer", {
        callId: call.callId,
        fromUserId: userId,
        answer: payload.answer,
      });
    },
  );

  // --------------------------------------------------
  // WEBRTC ICE CANDIDATES
  // --------------------------------------------------

  socket.on(
    "call:ice-candidate",
    (payload: { callId?: unknown; candidate?: unknown }) => {
      const call = getCall(payload);

      if (
        !call ||
        !isParticipant(call) ||
        call.status !== "CONNECTED" ||
        payload?.candidate == null
      ) {
        sendError("Invalid ICE candidate.");
        return;
      }

      const otherUserId =
        call.callerId === userId ? call.receiverId : call.callerId;

      io.to(getUserRoom(otherUserId)).emit("call:ice-candidate", {
        callId: call.callId,
        fromUserId: userId,
        candidate: payload.candidate,
      });
    },
  );

  // --------------------------------------------------
  // END CALL
  // --------------------------------------------------

  socket.on("call:end", (payload: unknown) => {
    const call = getCall(payload);

    if (!call || !isParticipant(call)) {
      sendError("This call cannot be ended.");
      return;
    }

    endCall(call, userId);
  });

  // --------------------------------------------------
  // HANDLE DISCONNECTION
  // --------------------------------------------------

  socket.on("disconnect", () => {
    const callId = userActiveCalls.get(userId);

    if (!callId) return;

    // Do not end the call if the same user has another active device.
    void io
      .in(getUserRoom(userId))
      .fetchSockets()
      .then((remainingSockets) => {
        if (remainingSockets.length > 0) return;

        const call = activeCalls.get(callId);

        if (call) {
          endCall(call, userId, "DISCONNECTED");
        }
      })
      .catch((error) => {
        console.error("Failed to check call disconnection:", error);
      });
  });
};
