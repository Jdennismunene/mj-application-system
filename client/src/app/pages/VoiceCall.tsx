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
import { useTheme } from "@/app/context/ThemeContext";
import type { Socket } from "socket.io-client";

import {
  connectSocket,
  initiateCall,
  acceptCall,
  sendCallOffer,
  sendCallAnswer,
  sendIceCandidate,
  endCall,
  listenForCallStarted,
  listenForCallAccepted,
  listenForCallEnded,
  listenForCallErrors,
  listenForCallOffers,
  listenForCallAnswers,
  listenForIceCandidates,
} from "@/services/socket.service";

import {
  startLocalMedia,
  createPeerConnection,
  createCallOffer,
  handleCallOffer,
  handleCallAnswer,
  addRemoteIceCandidate,
  toggleMicrophone,
  cleanupWebRTC,
} from "@/services/webrtc.service";

// ==================================================
// TYPES
// ==================================================

type CallStatus =
  "preparing" | "calling" | "connecting" | "connected" | "ended";

type CallDirection = "incoming" | "outgoing";

// ==================================================
// HELPERS
// ==================================================

const getParam = (value?: string | string[]): string => {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
};

const waitForSocketConnection = (socket: Socket): Promise<void> => {
  if (socket.connected) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>;

    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleError);
    };

    const handleConnect = () => {
      cleanup();
      resolve();
    };

    const handleError = () => {
      cleanup();
      reject(new Error("Unable to connect to the call server."));
    };

    timeout = setTimeout(() => {
      cleanup();
      reject(
        new Error("Unable to connect to the call server. Please try again."),
      );
    }, 10000);

    socket.once("connect", handleConnect);
    socket.once("connect_error", handleError);
  });
};

// ==================================================
// VOICE CALL SCREEN
// ==================================================

const VoiceCall = () => {
  const router = useRouter();
  const { isDark } = useTheme();

  const params = useLocalSearchParams<{
    callDirection?: string | string[];
    callId?: string | string[];
    receiverId?: string | string[];
    receiverName?: string | string[];
    receiverImage?: string | string[];
    callerId?: string | string[];
    callerName?: string | string[];
    callerImage?: string | string[];
  }>();

  // --------------------------------------------------
  // CALL PARAMETERS
  // --------------------------------------------------

  const directionValue = getParam(params.callDirection);

  const direction: CallDirection =
    directionValue === "incoming" ? "incoming" : "outgoing";

  const isIncoming = direction === "incoming";

  const initialCallId = getParam(params.callId);

  const participantId = isIncoming
    ? getParam(params.callerId)
    : getParam(params.receiverId);

  const participantName = isIncoming
    ? getParam(params.callerName) || "Your friend"
    : getParam(params.receiverName) || "Njambi";

  const participantImage = isIncoming
    ? getParam(params.callerImage)
    : getParam(params.receiverImage);

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [status, setStatus] = useState<CallStatus>("preparing");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const callIdRef = useRef<string | null>(initialCallId || null);
  const hasEndedRef = useRef(false);

  const finishCallRef = useRef<(notifyPeer: boolean) => void>(() => {});

  const navigationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --------------------------------------------------
  // CALL CLEANUP
  // --------------------------------------------------

  const finishCall = useCallback(
    (notifyPeer: boolean) => {
      if (hasEndedRef.current) return;

      hasEndedRef.current = true;

      const currentCallId = callIdRef.current;

      if (notifyPeer && currentCallId) {
        endCall(currentCallId);
      }

      cleanupWebRTC();

      setStatus("ended");
      setMuted(false);

      navigationTimerRef.current = setTimeout(() => {
        router.back();
      }, 800);
    },
    [router],
  );

  finishCallRef.current = finishCall;

  // --------------------------------------------------
  // INITIALIZE CALL
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    let removeCallStarted = () => {};
    let removeCallAccepted = () => {};
    let removeCallEnded = () => {};
    let removeCallErrors = () => {};
    let removeCallOffers = () => {};
    let removeCallAnswers = () => {};
    let removeIceCandidates = () => {};

    // ------------------------------------------------
    // CREATE WEBRTC PEER CONNECTION
    // ------------------------------------------------

    const initializePeerConnection = () => {
      createPeerConnection({
        onIceCandidate: (candidate) => {
          const currentCallId = callIdRef.current;

          if (!currentCallId || hasEndedRef.current) return;

          sendIceCandidate(currentCallId, candidate);
        },

        onConnectionStateChange: (connectionState) => {
          if (!active || hasEndedRef.current) return;

          console.log("Voice call connection:", connectionState);

          if (connectionState === "connected") {
            setStatus("connected");
          }

          if (connectionState === "failed" || connectionState === "closed") {
            if (connectionState === "failed") {
              Alert.alert(
                "Connection failed",
                "Unable to establish the voice call. Please try again.",
                [
                  {
                    text: "OK",
                    onPress: () => finishCallRef.current(true),
                  },
                ],
              );
            }
          }
        },
      });
    };

    // ------------------------------------------------
    // REGISTER CALL SIGNALING LISTENERS
    // ------------------------------------------------

    const registerCallListeners = () => {
      // ----------------------------------------------
      // CALL ENDED
      // ----------------------------------------------

      removeCallEnded = listenForCallEnded((data) => {
        if (!active || hasEndedRef.current) return;

        if (data.callId !== callIdRef.current) return;

        console.log("Voice call ended:", data.reason);

        finishCallRef.current(false);
      });

      // ----------------------------------------------
      // CALL ERRORS
      // ----------------------------------------------

      removeCallErrors = listenForCallErrors((error) => {
        if (!active || hasEndedRef.current) return;

        Alert.alert("Call error", error.message || "Something went wrong.", [
          {
            text: "OK",
            onPress: () => finishCallRef.current(false),
          },
        ]);
      });

      // ----------------------------------------------
      // RECEIVE WEBRTC OFFER
      // ----------------------------------------------

      removeCallOffers = listenForCallOffers(async (data) => {
        if (!active || hasEndedRef.current) return;

        if (data.callId !== callIdRef.current) return;

        if (!isIncoming) return;

        try {
          console.log("WebRTC: Incoming offer received.");

          setStatus("connecting");

          const answer = await handleCallOffer(data.offer);

          if (!active || hasEndedRef.current) return;

          const sent = sendCallAnswer(data.callId, {
            type: "answer",
            sdp: answer.sdp,
          });

          if (!sent) {
            throw new Error("Unable to send the WebRTC answer.");
          }

          console.log("WebRTC: Answer sent successfully.");
        } catch (error) {
          console.error("Unable to process incoming offer:", error);

          Alert.alert(
            "Connection error",
            error instanceof Error
              ? error.message
              : "Unable to establish the voice connection.",
            [
              {
                text: "OK",
                onPress: () => finishCallRef.current(true),
              },
            ],
          );
        }
      });

      // ----------------------------------------------
      // RECEIVE WEBRTC ANSWER
      // ----------------------------------------------

      removeCallAnswers = listenForCallAnswers(async (data) => {
        if (!active || hasEndedRef.current) return;

        if (data.callId !== callIdRef.current) return;

        if (isIncoming) return;

        try {
          console.log("WebRTC: Answer received.");

          await handleCallAnswer(data.answer);

          console.log("WebRTC: Remote description configured.");
        } catch (error) {
          console.error("Unable to process WebRTC answer:", error);

          Alert.alert(
            "Connection error",
            "Unable to process the call response.",
            [
              {
                text: "OK",
                onPress: () => finishCallRef.current(true),
              },
            ],
          );
        }
      });

      // ----------------------------------------------
      // RECEIVE ICE CANDIDATES
      // ----------------------------------------------

      removeIceCandidates = listenForIceCandidates(async (data) => {
        if (!active || hasEndedRef.current) return;

        if (data.callId !== callIdRef.current) return;

        try {
          await addRemoteIceCandidate(data.candidate);
        } catch (error) {
          console.error("Unable to add remote ICE candidate:", error);
        }
      });
    };

    // ------------------------------------------------
    // OUTGOING CALL INITIALIZATION
    // ------------------------------------------------

    const initializeOutgoingCall = async () => {
      if (!participantId) {
        throw new Error("The recipient information is missing.");
      }

      // Listen for the server confirming the call.
      removeCallStarted = listenForCallStarted((data) => {
        if (!active || hasEndedRef.current) return;

        if (data.receiverId !== participantId) return;

        callIdRef.current = data.callId;

        setStatus("calling");

        try {
          initializePeerConnection();

          console.log("WebRTC: Outgoing peer connection initialized.");
        } catch (error) {
          console.error("Peer connection initialization failed:", error);

          Alert.alert(
            "Call error",
            "Unable to initialize the voice connection.",
            [
              {
                text: "OK",
                onPress: () => finishCallRef.current(true),
              },
            ],
          );
        }
      });

      // Wait for the receiver to accept.
      removeCallAccepted = listenForCallAccepted(async (data) => {
        if (!active || hasEndedRef.current) return;

        if (data.callId !== callIdRef.current) return;

        try {
          setStatus("connecting");

          const offer = await createCallOffer();

          if (!active || hasEndedRef.current) return;

          const sent = sendCallOffer(data.callId, {
            type: "offer",
            sdp: offer.sdp,
          });

          if (!sent) {
            throw new Error("Unable to send the call offer.");
          }

          console.log("WebRTC: Offer sent successfully.");
        } catch (error) {
          console.error("Unable to create call offer:", error);

          Alert.alert(
            "Connection error",
            error instanceof Error
              ? error.message
              : "Unable to establish the call.",
            [
              {
                text: "OK",
                onPress: () => finishCallRef.current(true),
              },
            ],
          );
        }
      });

      // Prepare microphone.
      await startLocalMedia("audio");

      if (!active || hasEndedRef.current) return;

      setStatus("calling");

      const initiated = initiateCall(participantId, "audio");

      if (!initiated) {
        throw new Error("Unable to initiate the call. Please try again.");
      }

      console.log("Voice call initiated.");
    };

    // ------------------------------------------------
    // INCOMING CALL INITIALIZATION
    // ------------------------------------------------

    const initializeIncomingCall = async () => {
      if (!initialCallId) {
        throw new Error("The incoming call ID is missing.");
      }

      // Store the existing call ID.
      callIdRef.current = initialCallId;

      // Prepare microphone before accepting.
      await startLocalMedia("audio");

      if (!active || hasEndedRef.current) return;

      // Create the peer connection before accepting.
      // This ensures ICE listeners are ready when the caller
      // starts sending signaling data.
      initializePeerConnection();

      if (!active || hasEndedRef.current) return;

      setStatus("connecting");

      // Notify the server that the receiver accepted.
      const accepted = acceptCall(initialCallId);

      if (!accepted) {
        throw new Error("Unable to accept the incoming call.");
      }

      console.log("Incoming voice call accepted.");
    };

    // ------------------------------------------------
    // MAIN INITIALIZATION
    // ------------------------------------------------

    const initializeCall = async () => {
      try {
        // Connect to Socket.IO.
        const currentSocket = await connectSocket();

        if (!active) return;

        if (!currentSocket) {
          throw new Error("Unable to initialize the call connection.");
        }

        // Ensure the socket has connected.
        await waitForSocketConnection(currentSocket);

        if (!active) return;

        // Register listeners before accepting or initiating.
        registerCallListeners();

        if (isIncoming) {
          await initializeIncomingCall();
        } else {
          await initializeOutgoingCall();
        }
      } catch (error) {
        console.error("Voice call initialization failed:", error);

        if (!active || hasEndedRef.current) return;

        Alert.alert(
          "Unable to start call",
          error instanceof Error
            ? error.message
            : "Something went wrong while starting the call.",
          [
            {
              text: "OK",
              onPress: () => finishCallRef.current(false),
            },
          ],
        );
      }
    };

    initializeCall();

    // ------------------------------------------------
    // SCREEN CLEANUP
    // ------------------------------------------------

    return () => {
      active = false;

      removeCallStarted();
      removeCallAccepted();
      removeCallEnded();
      removeCallErrors();
      removeCallOffers();
      removeCallAnswers();
      removeIceCandidates();

      if (navigationTimerRef.current) {
        clearTimeout(navigationTimerRef.current);
      }

      // If the screen closes while the call is active,
      // notify the other participant and release resources.
      if (!hasEndedRef.current) {
        const currentCallId = callIdRef.current;

        if (currentCallId) {
          endCall(currentCallId);
        }

        hasEndedRef.current = true;

        cleanupWebRTC();
      }
    };
  }, [participantId, initialCallId, isIncoming]);

  // --------------------------------------------------
  // CALL TIMER
  // --------------------------------------------------

  useEffect(() => {
    if (status !== "connected") return;

    const interval = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [status]);

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  };

  // --------------------------------------------------
  // MICROPHONE CONTROL
  // --------------------------------------------------

  const handleToggleMicrophone = () => {
    const enabled = toggleMicrophone();

    setMuted(!enabled);
  };

  // --------------------------------------------------
  // END CALL
  // --------------------------------------------------

  const handleEndCall = () => {
    finishCall(true);
  };

  // --------------------------------------------------
  // THEME
  // --------------------------------------------------

  const backgroundColor = isDark ? "#211D2A" : "#FFF7F2";
  const primaryText = isDark ? "#F8F0FF" : "#39304B";
  const secondaryText = isDark ? "#B9AEC7" : "#8B8195";
  const cardBackground = isDark ? "#30283A" : "#FFFFFF";

  const isConnected = status === "connected";
  const isEnded = status === "ended";

  const statusText =
    status === "preparing"
      ? "Preparing your call..."
      : status === "calling"
        ? "Calling..."
        : status === "connecting"
          ? "Connecting..."
          : status === "connected"
            ? "Voice call"
            : "Call ended";

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor }}
      edges={["top", "bottom"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      {/* HEADER */}
      <View className="flex-row items-center justify-between px-5 py-4">
        <TouchableOpacity
          onPress={handleEndCall}
          activeOpacity={0.8}
          className="w-10 h-10 items-center justify-center"
        >
          <Ionicons name="chevron-back" size={26} color={primaryText} />
        </TouchableOpacity>

        <Text
          className="text-sm font-nunito-bold tracking-widest"
          style={{ color: secondaryText }}
        >
          MJ VOICE CALL
        </Text>

        <View className="w-10" />
      </View>

      {/* CALL CONTENT */}
      <View className="flex-1 items-center justify-center px-6">
        {/* PROFILE IMAGE */}
        <View
          className="w-36 h-36 rounded-full items-center justify-center mb-7"
          style={{
            backgroundColor: isDark ? "#39304B" : "#F0EAF8",
          }}
        >
          <Image
            source={
              participantImage
                ? { uri: participantImage }
                : require("../../../assets/images/njambi.jpg")
            }
            className="w-32 h-32 rounded-full"
            resizeMode="cover"
          />
        </View>

        {/* NAME */}
        <Text
          className="text-3xl font-nunito-bold text-center"
          style={{ color: primaryText }}
        >
          {participantName}
        </Text>

        <Text
          className="text-base font-nunito mt-3"
          style={{ color: secondaryText }}
        >
          {statusText}
        </Text>

        {/* CALL DURATION */}
        <View
          className="mt-7 px-6 py-3 rounded-full"
          style={{ backgroundColor: cardBackground }}
        >
          <Text
            className="text-lg font-nunito-bold tracking-widest"
            style={{ color: isConnected ? "#79B98B" : secondaryText }}
          >
            {isConnected ? formatTime(seconds) : " "}
          </Text>
        </View>

        {/* CALL STATUS */}
        <View className="flex-row items-center mt-5">
          <View
            className="w-2 h-2 rounded-full mr-2"
            style={{
              backgroundColor: isConnected
                ? "#79B98B"
                : isEnded
                  ? "#C46C63"
                  : "#E5B86B",
            }}
          />

          <Text
            className="text-sm font-nunito"
            style={{ color: secondaryText }}
          >
            {isConnected
              ? "Call in progress"
              : isEnded
                ? "Disconnected"
                : isIncoming
                  ? "Connecting to caller"
                  : "Waiting for your friend to answer"}
          </Text>
        </View>
      </View>

      {/* CALL CONTROLS */}
      <View className="px-8 pb-8">
        {!isEnded && (
          <View className="flex-row items-center justify-center mb-10">
            {/* MUTE */}
            <View className="items-center">
              <TouchableOpacity
                onPress={handleToggleMicrophone}
                disabled={status === "preparing"}
                activeOpacity={0.8}
                className="w-16 h-16 rounded-full items-center justify-center"
                style={{
                  backgroundColor: muted ? "#C46C63" : cardBackground,
                }}
              >
                <Ionicons
                  name={muted ? "mic-off" : "mic"}
                  size={25}
                  color={muted ? "#FFFFFF" : primaryText}
                />
              </TouchableOpacity>

              <Text
                className="text-xs font-nunito mt-3"
                style={{ color: secondaryText }}
              >
                {muted ? "Unmute" : "Mute"}
              </Text>
            </View>
          </View>
        )}

        {/* END CALL */}
        <TouchableOpacity
          onPress={handleEndCall}
          activeOpacity={0.85}
          className="w-full h-16 rounded-2xl flex-row items-center justify-center"
          style={{ backgroundColor: "#C46C63" }}
        >
          <Ionicons
            name="call"
            size={22}
            color="#FFFFFF"
            style={{ transform: [{ rotate: "135deg" }] }}
          />

          <Text className="text-white text-base font-nunito-bold ml-3">
            {isEnded ? "Close" : "End call"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default VoiceCall;
