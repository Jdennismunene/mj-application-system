import { Image, Text, View, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useEffect } from "react";

const Index = () => {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/Welcome")
    }, 3500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <SafeAreaView className="flex-1 bg-[#FFF7F2]">
      <StatusBar style="dark" />

        {/* Main Content */}
        <View className="flex-1 justify-center items-center">
          
          {/* Decorative background */}
          <View className="absolute top-8 left-0 w-16 h-16 rounded-full bg-[#FFE4D6] opacity-70" />
          <View className="absolute top-20 right-2 w-10 h-10 rounded-full bg-[#FFB9A9] opacity-50" />
          <View className="absolute bottom-24 left-5 w-12 h-12 rounded-full bg-[#F9D6C9] opacity-60" />

          {/* Logo Container */}
          <View className="w-64 h-64 rounded-[55px] bg-white items-center justify-center shadow-lg shadow-[#D98B7B]/20">
            <View className="w-56 h-56 rounded-[45px] bg-[#FFF7F2] items-center justify-center">
              <Image
                source={require("@/assets/images/logo.png")}
                className="w-48 h-48"
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Heading */}
          <View className="items-center mt-8">
            <Text className="text-[#A94343] text-sm tracking-[4px] font-poppins-semibold uppercase">
              MARY & JDENNIS
            </Text>

            <Text className="text-[#382C2A] text-[34px] leading-[44px] text-center font-poppins-bold mt-3">
              Two Souls,{"\n"}
              <Text className="text-[#FF786B]">One Friendship.</Text>
            </Text>

            <Text className="text-[#A88D85] text-center text-sm leading-6 font-poppins mt-4 px-3">
              A little space for our memories,{"\n"}
              conversations and beautiful moments.
            </Text>
          </View>
        </View>
    </SafeAreaView>
  );
};

export default Index;
