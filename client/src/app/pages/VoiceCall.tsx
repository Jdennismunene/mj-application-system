import React, { useEffect, useState } from "react";
import { View, Text, Image, TouchableOpacity, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTheme } from "@/app/context/ThemeContext";

const VoiceCall = () => {
  const router = useRouter();
  const { isDark } = useTheme();

  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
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

  const backgroundColor = isDark ? "bg-[#191620]" : "bg-[#FFF7F2]";

  const headerButtonColor = isDark ? "bg-[#292431]" : "bg-white";

  const primaryTextColor = isDark ? "text-[#F4EFF8]" : "text-[#39304B]";

  const secondaryTextColor = isDark ? "text-[#B9AFCA]" : "text-[#8B8195]";

  const iconColor = isDark ? "#B9AFCA" : "#39304B";

  const statusTextColor = isDark ? "text-[#C8B7E8]" : "text-[#5F4A8B]";

  const profileOuterColor = isDark ? "bg-[#30283E]" : "bg-[#F0EAF8]";

  const profileInnerColor = isDark ? "bg-[#403451]" : "bg-[#E5D9F2]";

  return (
    <SafeAreaView className={`flex-1 ${backgroundColor}`}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <View className="flex-1 px-6">
        {/* Header */}
        <View className="flex-row items-center justify-between pt-3">
          <TouchableOpacity
            onPress={endCall}
            activeOpacity={0.8}
            className={`w-11 h-11 rounded-full ${headerButtonColor} items-center justify-center`}
          >
            <Ionicons name="arrow-back" size={23} color={iconColor} />
          </TouchableOpacity>

          <Text
            className={`${statusTextColor} text-base font-nunito-bold tracking-widest`}
          >
            MJ VOICE CALL
          </Text>

          <View className="w-11 h-11" />
        </View>

        {/* Profile Section */}
        <View className="flex-1 items-center justify-center">
          <View className="items-center">
            <View
              className={`w-64 h-64 rounded-full ${profileOuterColor} items-center justify-center`}
            >
              <View
                className={`w-56 h-56 rounded-full ${profileInnerColor} items-center justify-center`}
              >
                <Image
                  source={require("../../../assets/images/njambi.jpg")}
                  className="w-48 h-48 rounded-full"
                  resizeMode="cover"
                />
              </View>
            </View>

            <Text
              className={`${primaryTextColor} text-3xl font-nunito-bold mt-8`}
            >
              Njambi
            </Text>

            <Text
              className={`${secondaryTextColor} text-base font-nunito mt-2`}
            >
              {isConnected ? "Voice call" : "Outgoing voice call"}
            </Text>

            {/* Call Status */}
            <View className="flex-row items-center mt-5">
              <View
                className={`w-2 h-2 rounded-full mr-2 ${
                  isConnected ? "bg-green-500" : "bg-orange-400"
                }`}
              />

              <Text className={`${statusTextColor} text-lg font-nunito-bold`}>
                {isConnected ? formatTime(seconds) : "Calling..."}
              </Text>
            </View>

            <Text className={`${secondaryTextColor} text-sm font-nunito mt-2`}>
              {isConnected
                ? "Call in progress"
                : "Waiting for Njambi to answer"}
            </Text>
          </View>
        </View>

        {/* Call Controls */}
        <View className="pb-12">
          {isConnected ? (
            <View className="flex-row justify-center items-center gap-8">
              {/* Mute */}
              <TouchableOpacity
                onPress={() => setMuted(!muted)}
                activeOpacity={0.8}
                className={`w-16 h-16 rounded-full items-center justify-center ${
                  muted ? "bg-[#5F4A8B]" : headerButtonColor
                }`}
              >
                <Ionicons
                  name={muted ? "mic-off" : "mic"}
                  size={27}
                  color={muted ? "#FFFFFF" : "#5F4A8B"}
                />

                <Text
                  className={`text-xs font-nunito mt-1 ${
                    muted ? "text-white" : statusTextColor
                  }`}
                >
                  {muted ? "Unmute" : "Mute"}
                </Text>
              </TouchableOpacity>

              {/* Speaker */}
              <TouchableOpacity
                onPress={() => setSpeaker(!speaker)}
                activeOpacity={0.8}
                className={`w-16 h-16 rounded-full items-center justify-center ${
                  speaker ? "bg-[#5F4A8B]" : headerButtonColor
                }`}
              >
                <Ionicons
                  name={speaker ? "volume-high" : "volume-medium"}
                  size={27}
                  color={speaker ? "#FFFFFF" : "#5F4A8B"}
                />

                <Text
                  className={`text-xs font-nunito mt-1 ${
                    speaker ? "text-white" : statusTextColor
                  }`}
                >
                  Speaker
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={simulateAnswer}
              activeOpacity={0.8}
              className="self-center bg-[#5F4A8B] px-7 py-3 rounded-full mb-5"
            >
              <Text className="text-white font-nunito-bold">
                Simulate Answer (Testing)
              </Text>
            </TouchableOpacity>
          )}

          {/* End Call */}
          <TouchableOpacity
            onPress={endCall}
            activeOpacity={0.8}
            className="self-center w-20 h-20 rounded-full bg-[#E5484D] items-center justify-center mt-12"
          >
            <Ionicons
              name="call"
              size={34}
              color="#FFFFFF"
              style={{ transform: [{ rotate: "135deg" }] }}
            />
          </TouchableOpacity>

          <Text
            className={`text-center ${secondaryTextColor} text-sm font-nunito mt-4`}
          >
            {isConnected ? "End call" : "Cancel call"}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default VoiceCall;
