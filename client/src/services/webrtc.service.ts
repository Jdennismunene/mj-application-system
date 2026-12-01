import {
  mediaDevices,
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
} from "react-native-webrtc";

import type { MediaStream } from "react-native-webrtc";

import type { CallType } from "./socket.service";

// ==================================================
// TYPES
// ==================================================

type PeerConnection = InstanceType<typeof RTCPeerConnection>;

export interface IceCandidateData {
  candidate: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
  usernameFragment?: string | null;
}

export interface SessionDescriptionData {
  type: "offer" | "answer";
  sdp?: string;
}

interface WebRTCHandlers {
  onIceCandidate?: (candidate: IceCandidateData) => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: string) => void;
}

// ==================================================
// PEER CONNECTION CONFIGURATION
// ==================================================

const peerConfiguration = {
  iceServers: [
    {
      urls: "stun:stun.l.google.com:19302",
    },
  ],
};

// ==================================================
// WEBRTC STATE
// ==================================================

let localStream: MediaStream | null = null;
let remoteStream: MediaStream | null = null;
let peerConnection: PeerConnection | null = null;

let pendingIceCandidates: IceCandidateData[] = [];

// ==================================================
// GET CURRENT STREAMS
// ==================================================

export const getLocalStream = (): MediaStream | null => {
  return localStream;
};

export const getRemoteStream = (): MediaStream | null => {
  return remoteStream;
};

export const getPeerConnection = (): PeerConnection | null => {
  return peerConnection;
};

// ==================================================
// START LOCAL MEDIA
// ==================================================

export const startLocalMedia = async (
  callType: CallType,
): Promise<MediaStream> => {
  // Reuse an existing stream if one is already active.
  if (localStream) {
    return localStream;
  }

  try {
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video:
        callType === "video"
          ? {
              facingMode: "user",
              frameRate: 24,
            }
          : false,
    });

    localStream = stream;

    console.log(`WebRTC: Local ${callType} media initialized successfully.`);

    return stream;
  } catch (error) {
    console.error("WebRTC: Failed to access local media:", error);

    throw new Error(
      "Unable to access your microphone or camera. Please check app permissions.",
    );
  }
};

// ==================================================
// CREATE PEER CONNECTION
// ==================================================

export const createPeerConnection = (
  handlers: WebRTCHandlers = {},
): PeerConnection => {
  if (peerConnection) {
    return peerConnection;
  }

  if (!localStream) {
    throw new Error(
      "Local media must be initialized before creating a peer connection.",
    );
  }

  const connection = new RTCPeerConnection(peerConfiguration);

  peerConnection = connection;

  // Add local audio and video tracks to the connection.
  localStream.getTracks().forEach((track) => {
    connection.addTrack(track, localStream!);
  });

  // Send discovered network candidates to the other participant.
  connection.addEventListener("icecandidate", (event) => {
    if (!event.candidate) return;

    handlers.onIceCandidate?.({
      candidate: event.candidate.candidate,
      sdpMid: event.candidate.sdpMid,
      sdpMLineIndex: event.candidate.sdpMLineIndex,
    });
  });

  // Receive the other participant's media stream.
  connection.addEventListener("track", (event) => {
    const stream = event.streams[0];

    if (!stream) return;

    remoteStream = stream;

    handlers.onRemoteStream?.(stream);

    console.log("WebRTC: Remote media stream received.");
  });

  // Monitor connection status.
  connection.addEventListener("connectionstatechange", () => {
    const state = connection.connectionState;

    handlers.onConnectionStateChange?.(state);

    console.log("WebRTC connection state:", state);
  });

  return connection;
};

// ==================================================
// CREATE OFFER
// ==================================================

export const createCallOffer = async (): Promise<SessionDescriptionData> => {
  if (!peerConnection) {
    throw new Error("Peer connection has not been created.");
  }

  const offer = await peerConnection.createOffer();

  await peerConnection.setLocalDescription(offer);

  if (!peerConnection.localDescription) {
    throw new Error("Failed to create local offer.");
  }

  return {
    type: "offer",
    sdp: peerConnection.localDescription.sdp,
  };
};

// ==================================================
// HANDLE INCOMING OFFER
// ==================================================

export const handleCallOffer = async (
  offer: SessionDescriptionData,
): Promise<SessionDescriptionData> => {
  if (!peerConnection) {
    throw new Error("Peer connection has not been created.");
  }

  await peerConnection.setRemoteDescription(
    new RTCSessionDescription(offer as any),
  );

  // Process candidates received before the remote description.
  await flushPendingIceCandidates();

  const answer = await peerConnection.createAnswer();

  await peerConnection.setLocalDescription(answer);

  if (!peerConnection.localDescription) {
    throw new Error("Failed to create local answer.");
  }

  return {
    type: "answer",
    sdp: peerConnection.localDescription.sdp,
  };
};

// ==================================================
// HANDLE INCOMING ANSWER
// ==================================================

export const handleCallAnswer = async (
  answer: SessionDescriptionData,
): Promise<void> => {
  if (!peerConnection) {
    throw new Error("Peer connection has not been created.");
  }

  await peerConnection.setRemoteDescription(
    new RTCSessionDescription(answer as any),
  );

  await flushPendingIceCandidates();
};

// ==================================================
// HANDLE ICE CANDIDATES
// ==================================================

export const addRemoteIceCandidate = async (
  candidate: IceCandidateData,
): Promise<void> => {
  if (!peerConnection) {
    throw new Error("Peer connection has not been created.");
  }

  // ICE candidates must be added after the remote description.
  if (!peerConnection.remoteDescription) {
    pendingIceCandidates.push(candidate);
    return;
  }

  await peerConnection.addIceCandidate(new RTCIceCandidate(candidate as any));
};

// ==================================================
// PROCESS PENDING ICE CANDIDATES
// ==================================================

const flushPendingIceCandidates = async (): Promise<void> => {
  if (!peerConnection || !peerConnection.remoteDescription) {
    return;
  }

  const candidates = [...pendingIceCandidates];

  pendingIceCandidates = [];

  for (const candidate of candidates) {
    await peerConnection.addIceCandidate(new RTCIceCandidate(candidate as any));
  }
};

// ==================================================
// MICROPHONE CONTROLS
// ==================================================

export const toggleMicrophone = (): boolean => {
  const audioTrack = localStream?.getAudioTracks()[0];

  if (!audioTrack) {
    return false;
  }

  audioTrack.enabled = !audioTrack.enabled;

  return audioTrack.enabled;
};

// ==================================================
// CAMERA CONTROLS
// ==================================================

export const toggleCamera = (): boolean => {
  const videoTrack = localStream?.getVideoTracks()[0];

  if (!videoTrack) {
    return false;
  }

  videoTrack.enabled = !videoTrack.enabled;

  return videoTrack.enabled;
};

export const switchCamera = (): void => {
  const videoTrack = localStream?.getVideoTracks()[0];

  if (!videoTrack) return;

  videoTrack._switchCamera();
};

// ==================================================
// CLEANUP
// ==================================================

export const cleanupWebRTC = (): void => {
  // Close the peer connection.
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }

  // Stop local camera and microphone.
  if (localStream) {
    localStream.getTracks().forEach((track) => {
      track.stop();
    });

    localStream = null;
  }

  remoteStream = null;
  pendingIceCandidates = [];

  console.log("WebRTC: Call resources cleaned up.");
};
