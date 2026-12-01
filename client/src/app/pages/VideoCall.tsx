import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StatusBar,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { RTCView } from "react-native-webrtc";
import type { MediaStream } from "react-native-webrtc";
import type { Socket } from "socket.io-client";

import {
  connectSocket,
  listenForCallStarted,
  listenForCallAccepted,
  listenForCallEnded,
  listenForCallErrors,
  listenForCallOffers,
  listenForCallAnswers,
  listenForIceCandidates,
  initiateCall,
  acceptCall,
  sendCallOffer,
  sendCallAnswer,
  sendIceCandidate,
  endCall,
} from "@/services/socket.service";

import {
  startLocalMedia,
  createPeerConnection,
  createCallOffer,
  handleCallOffer,
  handleCallAnswer,
  addRemoteIceCandidate,
  toggleMicrophone,
  toggleCamera,
  switchCamera,
  cleanupWebRTC,
} from "@/services/webrtc.service";

// ==================================================
// TYPES
// ==================================================

type CallStatus =
  "preparing" | "calling" | "connecting" | "connected" | "ended";

// ==================================================
// SOCKET CONNECTION HELPER
// ==================================================

const waitForSocketConnection = (socket: Socket): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (socket.connected) {
      resolve();
      return;
    }

    const timeout = setTimeout(() => {
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleError);

      reject(new Error("Connection timed out. Please try again."));
    }, 10000);

    const handleConnect = () => {
      clearTimeout(timeout);
      socket.off("connect_error", handleError);
      resolve();
    };

    const handleError = (error: Error) => {
      clearTimeout(timeout);
      socket.off("connect", handleConnect);
      reject(error);
    };

    socket.on("connect", handleConnect);
    socket.on("connect_error", handleError);

    // Handle a connection that completed while listeners were attached.
    if (socket.connected) {
      handleConnect();
    }
  });
};

// ==================================================
// VIDEO CALL SCREEN
// ==================================================

const VideoCall = () => {
  const router = useRouter();

  const params = useLocalSearchParams<{
    callDirection?: string;
    callId?: string;
    receiverId?: string;
    receiverName?: string;
    receiverImage?: string;
    callerId?: string;
    callerName?: string;
    callerImage?: string;
  }>();

  // --------------------------------------------------
  // CALL INFORMATION
  // --------------------------------------------------

  const isIncoming = params.callDirection === "incoming";

  const participantId = isIncoming ? params.callerId : params.receiverId;

  const participantName = isIncoming
    ? params.callerName || "Your friend"
    : params.receiverName || "Njambi";

  const participantImage = isIncoming
    ? params.callerImage
    : params.receiverImage;

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [status, setStatus] = useState<CallStatus>("preparing");

  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [frontCamera, setFrontCamera] = useState(true);

  const [seconds, setSeconds] = useState(0);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const socketRef = useRef<Socket | null>(null);

  const callIdRef = useRef<string | null>(params.callId || null);

  const hasEndedRef = useRef(false);
  const mountedRef = useRef(true);

  const statusRef = useRef<CallStatus>("preparing");

  // --------------------------------------------------
  // STATUS HELPER
  // --------------------------------------------------

  const updateStatus = useCallback((nextStatus: CallStatus) => {
    statusRef.current = nextStatus;

    if (mountedRef.current) {
      setStatus(nextStatus);
    }
  }, []);

  // --------------------------------------------------
  // CALL CLEANUP
  // --------------------------------------------------

  const finishCall = useCallback(
    (notifyPeer = true) => {
      if (hasEndedRef.current) {
        return;
      }

      hasEndedRef.current = true;

      const currentCallId = callIdRef.current;

      if (notifyPeer && currentCallId) {
        endCall(currentCallId);
      }

      cleanupWebRTC();

      updateStatus("ended");

      if (mountedRef.current) {
        setLocalStream(null);
        setRemoteStream(null);
      }

      setTimeout(() => {
        router.back();
      }, 800);
    },
    [router, updateStatus],
  );

  // Keep the latest finishCall available to event listeners.
  const finishCallRef = useRef(finishCall);

  useEffect(() => {
    finishCallRef.current = finishCall;
  }, [finishCall]);

  // --------------------------------------------------
  // PEER CONNECTION HANDLERS
  // --------------------------------------------------

  const createCallPeerConnection = useCallback(() => {
    createPeerConnection({
      onIceCandidate: (candidate) => {
        const currentCallId = callIdRef.current;

        if (!currentCallId || hasEndedRef.current) {
          return;
        }

        sendIceCandidate(currentCallId, candidate);
      },

      onRemoteStream: (stream) => {
        if (!mountedRef.current || hasEndedRef.current) {
          return;
        }

        setRemoteStream(stream);

        console.log("VideoCall: Remote video stream received.");
      },

      onConnectionStateChange: (connectionState) => {
        console.log("VideoCall: Peer connection state:", connectionState);

        if (connectionState === "connected") {
          updateStatus("connected");
        }

        if (connectionState === "failed") {
          Alert.alert(
            "Connection failed",
            "Unable to establish the video call. Please try again.",
          );

          finishCallRef.current();
        }
      },
    });
  }, [updateStatus]);

  // --------------------------------------------------
  // SOCKET LISTENERS
  // --------------------------------------------------

  const registerCallListeners = useCallback(() => {
    const removeListeners = [
      listenForCallStarted((data) => {
        if (isIncoming || hasEndedRef.current) {
          return;
        }

        if (data.receiverId !== participantId) {
          return;
        }

        console.log("VideoCall: Call started:", data);

        callIdRef.current = data.callId;

        updateStatus("calling");
      }),

      listenForCallAccepted(async (data) => {
        if (isIncoming || hasEndedRef.current) {
          return;
        }

        if (data.callId !== callIdRef.current) {
          return;
        }

        try {
          console.log("VideoCall: Call accepted:", data);

          updateStatus("connecting");

          const offer = await createCallOffer();

          if (hasEndedRef.current || !callIdRef.current) {
            return;
          }

          sendCallOffer(callIdRef.current, {
            type: "offer",
            sdp: offer.sdp,
          });
        } catch (error) {
          console.error("VideoCall: Unable to create offer:", error);

          Alert.alert(
            "Video call error",
            "Unable to start the video connection.",
          );

          finishCallRef.current();
        }
      }),

      listenForCallEnded((data) => {
        if (data.callId !== callIdRef.current) {
          return;
        }

        console.log("VideoCall: Remote participant ended the call.");

        finishCallRef.current(false);
      }),

      listenForCallErrors((error) => {
        if (hasEndedRef.current) {
          return;
        }

        console.error("VideoCall: Socket call error:", error);

        Alert.alert(
          "Video call error",
          "Something went wrong with the call. Please try again.",
        );

        finishCallRef.current(false);
      }),

      listenForCallOffers(async (data) => {
        if (!isIncoming || hasEndedRef.current) {
          return;
        }

        if (data.callId !== callIdRef.current) {
          return;
        }

        try {
          console.log("VideoCall: Incoming video offer received.");

          updateStatus("connecting");

          const answer = await handleCallOffer(data.offer);

          if (hasEndedRef.current || !callIdRef.current) {
            return;
          }

          sendCallAnswer(callIdRef.current, {
            type: "answer",
            sdp: answer.sdp,
          });
        } catch (error) {
          console.error("VideoCall: Unable to handle offer:", error);

          Alert.alert(
            "Video call error",
            "Unable to establish the video connection.",
          );

          finishCallRef.current();
        }
      }),

      listenForCallAnswers(async (data) => {
        if (isIncoming || hasEndedRef.current) {
          return;
        }

        if (data.callId !== callIdRef.current) {
          return;
        }

        try {
          console.log("VideoCall: Incoming video answer received.");

          await handleCallAnswer(data.answer);
        } catch (error) {
          console.error("VideoCall: Unable to handle answer:", error);

          finishCallRef.current();
        }
      }),

      listenForIceCandidates(async (data) => {
        if (data.callId !== callIdRef.current || hasEndedRef.current) {
          return;
        }

        try {
          await addRemoteIceCandidate(data.candidate);
        } catch (error) {
          console.error("VideoCall: Unable to add ICE candidate:", error);
        }
      }),
    ];

    return () => {
      removeListeners.forEach((removeListener) => {
        removeListener();
      });
    };
  }, [isIncoming, participantId, updateStatus]);

  // --------------------------------------------------
  // INITIALIZE VIDEO CALL
  // --------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    let active = true;
    let removeCallListeners = () => {};

    const initializeCall = async () => {
      try {
        if (!participantId && !params.callId) {
          throw new Error("Missing call participant information.");
        }

        updateStatus("preparing");

        // Connect authenticated user to Socket.IO.
        const socket = await connectSocket();

        if (!active || !socket) {
          return;
        }

        socketRef.current = socket;

        await waitForSocketConnection(socket);

        if (!active) {
          return;
        }

        // Register listeners before starting or accepting the call.
        removeCallListeners = registerCallListeners();

        // Request microphone and camera access.
        const stream = await startLocalMedia("video");

        if (!active) {
          cleanupWebRTC();
          return;
        }

        setLocalStream(stream);

        // Create the WebRTC peer connection.
        createCallPeerConnection();

        if (!active) {
          cleanupWebRTC();
          return;
        }

        // Incoming call.
        if (isIncoming) {
          if (!params.callId) {
            throw new Error("Missing incoming call ID.");
          }

          callIdRef.current = params.callId;

          updateStatus("connecting");

          const accepted = acceptCall(params.callId);

          if (accepted === false) {
            throw new Error("Unable to accept the incoming call.");
          }

          console.log("VideoCall: Incoming video call accepted.");

          return;
        }

        // Outgoing call.
        if (!participantId) {
          throw new Error("Missing recipient information.");
        }

        updateStatus("calling");

        const initiated = initiateCall(participantId, "video");

        if (initiated === false) {
          throw new Error("Unable to initiate the video call.");
        }

        console.log("VideoCall: Outgoing video call initiated.");
      } catch (error) {
        if (!active) {
          return;
        }

        console.error("VideoCall: Initialization failed:", error);

        const message =
          error instanceof Error
            ? error.message
            : "Unable to initialize the video call.";

        Alert.alert("Video call unavailable", message, [
          {
            text: "OK",
            onPress: () => {
              finishCallRef.current(false);
            },
          },
        ]);
      }
    };

    initializeCall();

    return () => {
      active = false;
      mountedRef.current = false;

      removeCallListeners();

      // Release media resources if the screen is closed unexpectedly.
      if (!hasEndedRef.current) {
        hasEndedRef.current = true;

        if (callIdRef.current) {
          endCall(callIdRef.current);
        }

        cleanupWebRTC();
      }
    };
  }, [
    isIncoming,
    participantId,
    params.callId,
    registerCallListeners,
    createCallPeerConnection,
    updateStatus,
  ]);

  // --------------------------------------------------
  // CALL DURATION
  // --------------------------------------------------

  useEffect(() => {
    if (status !== "connected") {
      return;
    }

    const interval = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [status]);

  // --------------------------------------------------
  // FORMAT TIME
  // --------------------------------------------------

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const remainingSeconds = time % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  };

  // --------------------------------------------------
  // MICROPHONE
  // --------------------------------------------------

  const handleToggleMicrophone = () => {
    const enabled = toggleMicrophone();

    setMuted(!enabled);
  };

  // --------------------------------------------------
  // CAMERA
  // --------------------------------------------------

  const handleToggleCamera = () => {
    const enabled = toggleCamera();

    setCameraOff(!enabled);
  };

  // --------------------------------------------------
  // SWITCH CAMERA
  // --------------------------------------------------

  const handleSwitchCamera = () => {
    switchCamera();

    setFrontCamera((previous) => !previous);
  };

  // --------------------------------------------------
  // END CALL
  // --------------------------------------------------

  const handleEndCall = () => {
    finishCall(true);
  };

  // --------------------------------------------------
  // CALL STATUS TEXT
  // --------------------------------------------------

  const getStatusText = () => {
    switch (status) {
      case "preparing":
        return "Preparing camera...";

      case "calling":
        return `Calling ${participantName}...`;

      case "connecting":
        return "Connecting video...";

      case "connected":
        return `${formatTime(seconds)} · Video call`;

      case "ended":
        return "Call ended";

      default:
        return "Connecting...";
    }
  };

  // ==================================================
  // UI
  // ==================================================

  return (
    <View className="flex-1 bg-[#241D32]">
      <StatusBar barStyle="light-content" />

      {/* ============================================== */}
      {/* MAIN VIDEO AREA */}
      {/* ============================================== */}

      <View className="flex-1 bg-[#241D32]">
        {/* Remote Video */}

        {remoteStream ? (
          <RTCView
            streamURL={remoteStream.toURL()}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
            objectFit="cover"
          />
        ) : (
          <>
            <Image
              source={
                participantImage
                  ? { uri: participantImage }
                  : require("../../../assets/images/njambi.jpg")
              }
              className="absolute w-full h-full"
              resizeMode="cover"
              blurRadius={20}
            />

            <View className="absolute inset-0 bg-black/50" />
          </>
        )}

        {/* Dark Overlay */}

        <View className="absolute inset-0 bg-black/10" pointerEvents="none" />

        {/* ========================================== */}
        {/* HEADER */}
        {/* ========================================== */}

        <SafeAreaView className="absolute top-0 left-0 right-0 z-20">
          <View className="flex-row items-center justify-between px-5 pt-3">
            <TouchableOpacity
              onPress={handleEndCall}
              className="w-11 h-11 rounded-full bg-black/30 items-center justify-center"
            >
              <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="items-center">
              <Text className="text-white text-lg font-nunito-bold">
                {participantName}
              </Text>

              <Text className="text-white/80 text-xs font-nunito">
                {getStatusText()}
              </Text>
            </View>

            <View className="w-11 h-11 rounded-full bg-black/30 items-center justify-center">
              <Ionicons name="videocam" size={22} color="#FFFFFF" />
            </View>
          </View>
        </SafeAreaView>

        {/* ========================================== */}
        {/* WAITING FOR REMOTE VIDEO */}
        {/* ========================================== */}

        {!remoteStream && (
          <View className="absolute inset-0 items-center justify-center">
            <View className="w-24 h-24 rounded-full bg-[#5F4A8B] items-center justify-center">
              <Ionicons name="videocam" size={42} color="#FFFFFF" />
            </View>

            <Text className="text-white text-lg font-nunito-bold mt-5">
              {status === "connected"
                ? "Waiting for video..."
                : isIncoming
                  ? `Connecting to ${participantName}...`
                  : `Calling ${participantName}...`}
            </Text>

            <Text className="text-white/70 text-sm font-nunito mt-2">
              {status === "connected"
                ? "Waiting for their camera"
                : "Establishing a secure connection"}
            </Text>
          </View>
        )}

        {/* ========================================== */}
        {/* LOCAL VIDEO PREVIEW */}
        {/* ========================================== */}

        <View className="absolute top-28 right-5 w-28 h-40 rounded-2xl overflow-hidden border-2 border-white bg-[#393044] z-10">
          {cameraOff ? (
            <View className="flex-1 bg-[#5F4A8B] items-center justify-center">
              <Ionicons name="videocam-off" size={28} color="#FFFFFF" />

              <Text className="text-white text-xs mt-2">Camera off</Text>
            </View>
          ) : localStream ? (
            <RTCView
              streamURL={localStream.toURL()}
              style={{
                flex: 1,
              }}
              objectFit="cover"
              mirror={frontCamera}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Ionicons name="camera" size={28} color="#FFFFFF" />

              <Text className="text-white text-xs mt-2">Starting camera</Text>
            </View>
          )}
        </View>

        {/* ========================================== */}
        {/* PARTICIPANT NAME */}
        {/* ========================================== */}

        <View className="absolute bottom-8 left-5 z-10">
          <Text className="text-white text-base font-nunito-bold">
            {participantName}
          </Text>

          <Text className="text-white/70 text-xs font-nunito">
            {status === "connected" ? "Connected" : "Waiting for connection..."}
          </Text>
        </View>
      </View>

      {/* ============================================== */}
      {/* BOTTOM CONTROLS */}
      {/* ============================================== */}

      <View className="bg-[#241D32] px-5 pt-7 pb-10 rounded-t-[30px]">
        <View className="flex-row justify-around items-center">
          {/* MUTE */}

          <TouchableOpacity
            onPress={handleToggleMicrophone}
            activeOpacity={0.8}
            className={`w-14 h-14 rounded-full items-center justify-center ${
              muted ? "bg-[#5F4A8B]" : "bg-[#393044]"
            }`}
          >
            <Ionicons
              name={muted ? "mic-off" : "mic"}
              size={24}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* CAMERA */}

          <TouchableOpacity
            onPress={handleToggleCamera}
            activeOpacity={0.8}
            className={`w-14 h-14 rounded-full items-center justify-center ${
              cameraOff ? "bg-[#5F4A8B]" : "bg-[#393044]"
            }`}
          >
            <Ionicons
              name={cameraOff ? "videocam-off" : "videocam"}
              size={24}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* SWITCH CAMERA */}

          <TouchableOpacity
            onPress={handleSwitchCamera}
            activeOpacity={0.8}
            className="w-14 h-14 rounded-full bg-[#393044] items-center justify-center"
          >
            <Ionicons name="camera-reverse" size={25} color="#FFFFFF" />
          </TouchableOpacity>

          {/* END CALL */}

          <TouchableOpacity
            onPress={handleEndCall}
            activeOpacity={0.8}
            className="w-16 h-16 rounded-full bg-[#E5484D] items-center justify-center"
          >
            <Ionicons
              name="call"
              size={27}
              color="#FFFFFF"
              style={{
                transform: [{ rotate: "135deg" }],
              }}
            />
          </TouchableOpacity>
        </View>

        <Text className="text-white/50 text-xs text-center font-nunito mt-5">
          MJ · Video call
        </Text>
      </View>
    </View>
  );
};

export default VideoCall;
