import React, { useEffect, useState } from "react";
import { View, Text, Image, TouchableOpacity, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const VideoCall = () => {
  const router = useRouter();

  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [frontCamera, setFrontCamera] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  // Start timer only after the call is answered
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isConnected]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const remainingSeconds = time % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds,
    ).padStart(2, "0")}`;
  };

  const endCall = () => {
    router.back();
  };

  // Temporary testing function
  const simulateAnswer = () => {
    setIsConnected(true);
  };

  return (
    <View className="flex-1 bg-[#241D32]">
      <StatusBar barStyle="light-content" />

      {/* Main Video Area */}
      <View className="flex-1">
        <Image
          source={require("../../../assets/images/njambi.jpg")}
          className="absolute w-full h-full"
          resizeMode="cover"
          blurRadius={cameraOff || !isConnected ? 20 : 0}
        />

        {/* Dark Overlay */}
        <View className="absolute inset-0 bg-black/30" />

        {/* Header */}
        <SafeAreaView className="absolute top-0 left-0 right-0 z-10">
          <View className="flex-row items-center justify-between px-5 pt-3">
            <TouchableOpacity
              onPress={endCall}
              className="w-11 h-11 rounded-full bg-black/30 items-center justify-center"
            >
              <Ionicons name="arrow-back" size={23} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="items-center">
              <Text className="text-white text-lg font-nunito-bold">
                Njambi
              </Text>

              <Text className="text-white/80 text-xs font-nunito">
                {isConnected
                  ? `${formatTime(seconds)} · Video call`
                  : "Calling..."}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setSpeaker(!speaker)}
              className="w-11 h-11 rounded-full bg-black/30 items-center justify-center"
            >
              <Ionicons
                name={speaker ? "volume-high" : "volume-mute"}
                size={23}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>

        {/* Waiting / Camera Off Message */}
        {!isConnected ? (
          <View className="absolute inset-0 items-center justify-center">
            <View className="w-24 h-24 rounded-full bg-[#5F4A8B] items-center justify-center">
              <Ionicons name="videocam" size={42} color="#FFFFFF" />
            </View>

            <Text className="text-white text-lg font-nunito-bold mt-5">
              Calling Njambi...
            </Text>

            <Text className="text-white/70 text-sm font-nunito mt-2">
              Waiting for Njambi to answer
            </Text>
          </View>
        ) : cameraOff ? (
          <View className="absolute inset-0 items-center justify-center">
            <View className="w-28 h-28 rounded-full bg-[#5F4A8B] items-center justify-center">
              <Ionicons name="videocam-off" size={45} color="#FFFFFF" />
            </View>

            <Text className="text-white text-base font-nunito-bold mt-4">
              Camera is off
            </Text>
          </View>
        ) : null}

        {/* Local Video Preview */}
        <View className="absolute top-28 right-5 w-28 h-40 rounded-2xl overflow-hidden border-2 border-white">
          {cameraOff ? (
            <View className="flex-1 bg-[#5F4A8B] items-center justify-center">
              <Ionicons name="videocam-off" size={28} color="#FFFFFF" />

              <Text className="text-white text-xs mt-2">Camera off</Text>
            </View>
          ) : (
            <Image
              source={require("../../../assets/images/dennis.jpg")}
              className="w-full h-full"
              resizeMode="cover"
              style={{
                transform: [{ scaleX: frontCamera ? -1 : 1 }],
              }}
            />
          )}
        </View>

        {/* Participant Name */}
        <View className="absolute bottom-8 left-5">
          <Text className="text-white text-base font-nunito-bold">Njambi</Text>

          <Text className="text-white/70 text-xs font-nunito">
            {isConnected ? "Connected" : "Waiting for answer..."}
          </Text>
        </View>
      </View>

      {/* Bottom Controls */}
      <View className="bg-[#241D32] px-5 pt-7 pb-10 rounded-t-[30px]">
        {!isConnected ? (
          <TouchableOpacity
            onPress={simulateAnswer}
            activeOpacity={0.8}
            className="self-center bg-[#5F4A8B] px-7 py-4 rounded-full"
          >
            <Text className="text-white font-nunito-bold">
              Simulate Answer (Testing)
            </Text>
          </TouchableOpacity>
        ) : (
          <View className="flex-row justify-around items-center">
            {/* Mute */}
            <TouchableOpacity
              onPress={() => setMuted(!muted)}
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

            {/* Camera */}
            <TouchableOpacity
              onPress={() => setCameraOff(!cameraOff)}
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

            {/* Switch Camera */}
            <TouchableOpacity
              onPress={() => setFrontCamera(!frontCamera)}
              activeOpacity={0.8}
              className="w-14 h-14 rounded-full bg-[#393044] items-center justify-center"
            >
              <Ionicons name="camera-reverse" size={25} color="#FFFFFF" />
            </TouchableOpacity>

            {/* End Call */}
            <TouchableOpacity
              onPress={endCall}
              activeOpacity={0.8}
              className="w-16 h-16 rounded-full bg-[#E5484D] items-center justify-center"
            >
              <Ionicons
                name="call"
                size={27}
                color="#FFFFFF"
                style={{ transform: [{ rotate: "135deg" }] }}
              />
            </TouchableOpacity>
          </View>
        )}

        <Text className="text-white/50 text-xs text-center font-nunito mt-5">
          MJ · Video call
        </Text>
      </View>
    </View>
  );
};

export default VideoCall;
