import React from "react";
import { View, Text, Image, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/app/context/ThemeContext";

const { width } = Dimensions.get("window");

const FriendshipCard = () => {
  const { isDark } = useTheme();

  const cardBackground = isDark ? "bg-[#282121]" : "bg-[#FFF8E9]";

  const cardBorder = isDark ? "border-[#514044]" : "border-[#F3E9D8]";

  const captionBackground = isDark ? "bg-[#382E34]" : "bg-white";

  const captionText = isDark ? "text-[#F8E9E5]" : "text-[#39304B]";

  return (
    <View
      className={`relative h-[235px] w-full items-center justify-center overflow-hidden rounded-[18px] border ${cardBorder} ${cardBackground}`}
    >
      {/* Decorative hearts */}
      <Text className="absolute left-3 top-[13px] z-[7] rotate-[-20deg] text-[34px] font-bold text-[#51416D]">
        ♡
      </Text>

      <Text className="absolute right-[13px] top-[9px] z-[7] rotate-[15deg] text-[34px] font-bold text-[#A34F46]">
        ♡
      </Text>

      <Text className="absolute bottom-[30px] left-[14px] z-[7] text-[22px] font-bold text-[#A34F46]">
        ♡
      </Text>

      {/* Decorative flowers */}
      <Text className="absolute bottom-[48px] left-3 z-[7] rotate-[-20deg] text-[27px] text-[#A68B72]">
        ✿
      </Text>

      <Text className="absolute bottom-[43px] right-[13px] z-[7] rotate-[15deg] text-[27px] text-[#8E648F]">
        ❀
      </Text>

      {/* Dennis Polaroid */}
      <View
        className="absolute left-[13%] top-[22px] z-[2] h-[165px] bg-white p-[7px] pb-[19px] shadow-lg"
        style={{
          width: width * 0.36,
          transform: [{ rotate: "-7deg" }],
        }}
      >
        <Image
          source={require("@/assets/images/dennis.jpg")}
          className="h-full w-full bg-[#E8DFD2]"
          resizeMode="cover"
        />
      </View>

      {/* Njambi Polaroid */}
      <View
        className="absolute right-[13%] top-[22px] z-[1] h-[165px] bg-white p-[7px] pb-[19px] shadow-lg"
        style={{
          width: width * 0.36,
          transform: [{ rotate: "7deg" }],
        }}
      >
        <Image
          source={require("@/assets/images/njambi.jpg")}
          className="h-full w-full bg-[#E8DFD2]"
          resizeMode="cover"
        />
      </View>

      {/* Dennis decorative tape */}
      <View className="absolute left-[22%] top-[15px] z-[5] h-[19px] w-[57px] rotate-[-12deg] bg-[#D8D8C9] opacity-80" />

      {/* Njambi decorative tape */}
      <View className="absolute right-[22%] top-[13px] z-[5] h-[19px] w-[57px] rotate-[13deg] bg-[#D9BCE8] opacity-80" />

      {/* Caption */}
      <View
        className={`absolute bottom-[17px] z-[6] rotate-[-2deg] flex-row items-center justify-center px-[17px] py-[6px] shadow-sm ${captionBackground}`}
      >
        <Text className={`text-[15px] font-semibold italic ${captionText}`}>
          Better together
        </Text>

        <Ionicons
          name="heart"
          size={15}
          color="#C46C63"
          style={{ marginLeft: 6 }}
        />
      </View>
    </View>
  );
};

export default FriendshipCard;
