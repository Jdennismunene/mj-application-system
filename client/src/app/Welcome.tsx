import { View, Text, TouchableOpacity, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";

const Welcome = () => {
  return (
    <SafeAreaView className="flex-1 bg-[#FFF7F2]">
      <View className="flex-1 items-center px-6 py-8">
        {/* Main Content */}
        <View className="flex-1 w-full items-center justify-center">
          {/* Decorative Circles */}
          <View className="absolute top-8 left-0 w-16 h-16 rounded-full bg-[#FFE4D6] opacity-70" />
          <View className="absolute top-20 right-2 w-10 h-10 rounded-full bg-[#FFB9A9] opacity-50" />
          <View className="absolute bottom-24 left-5 w-12 h-12 rounded-full bg-[#F9D6C9] opacity-60" />
          <View className="absolute bottom-10 right-4 w-8 h-8 rounded-full bg-[#FFE4D6] opacity-70" />

          {/* Logo Container */}
          <View className="w-64 h-64 rounded-[55px] bg-white items-center justify-center shadow-lg">
            <View className="w-56 h-56 rounded-[45px] bg-[#FFF7F2] items-center justify-center">
              <Image
                source={require("@/assets/images/logo.png")}
                className="w-48 h-48"
                resizeMode="contain"
              />
            </View>
          </View>

          {/* Welcome Text */}
          <View className="items-center mt-10">
            <Text className="text-[#A94343] text-xs tracking-[4px] font-poppins-semibold">
              MARY & JDENNIS
            </Text>

            <Text className="text-[#382C2A] text-[34px] leading-[44px] text-center font-poppins-bold mt-4">
              Welcome to,{"\n"}
              <Text className="text-[#FF786B]">Our Little World.</Text>
            </Text>

            <Text className="text-[#A88D85] text-center text-base leading-7 font-poppins mt-4 px-3">
              A private space for us to share notes,
              {"\n"}memories, chats and more.
            </Text>
          </View>
        </View>

        {/* Bottom Section */}
        <View className="w-full gap-4">
          {/* Continue with Email */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push("/Login")}
            className="w-full h-16 bg-[#FFB9A9] rounded-2xl flex-row items-center justify-center"
          >
            <Text className="font-poppins-bold text-xl text-black">
              Click to Login
            </Text>
          </TouchableOpacity>

          {/* Footer */}
          <View className="flex-row items-center justify-center mt-2">
            <Ionicons name="heart" size={13} color="#FF786B" />

            <Text className="text-[#B99B91] text-xs font-poppins ml-2">
              Made with friendship, by Mary & Jdennis
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default Welcome;
