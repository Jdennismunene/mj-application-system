import React from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useTheme, ThemePreference } from "@/app/context/ThemeContext";
import { useAuth } from "@/app/context/AuthContext";

const Settings = () => {
  const router = useRouter();

  const { theme, isDark, setTheme, isReady } = useTheme();
  const { signOut } = useAuth();

  const backgroundColor = isDark ? "bg-[#171414]" : "bg-[#FFF7F2]";

  const cardColor = isDark ? "bg-[#282121]" : "bg-white";

  const primaryText = isDark ? "text-white" : "text-[#382C2A]";

  const secondaryText = isDark ? "text-[#BCAAA5]" : "text-[#A88D85]";

  const themes: {
    label: string;
    value: ThemePreference;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    {
      label: "Light",
      value: "light",
      icon: "sunny-outline",
    },
    {
      label: "Dark",
      value: "dark",
      icon: "moon-outline",
    },
    {
      label: "System",
      value: "system",
      icon: "phone-portrait-outline",
    },
  ];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/Dashboard/(tabs)/Home");
    }
  };

  const handleThemeChange = async (selectedTheme: ThemePreference) => {
    try {
      await setTheme(selectedTheme);
    } catch {
      Alert.alert("Theme Error", "Unable to save your appearance preference.");
    }
  };

  const handleLogout = () => {
    Alert.alert("Log out", "Are you sure you want to log out of MJ?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut();
            router.replace("/Login");
          } catch {
            Alert.alert(
              "Logout Failed",
              "Something went wrong. Please try again.",
            );
          }
        },
      },
    ]);
  };

  const renderSectionTitle = (title: string) => (
    <Text className={`font-poppins-semibold text-base mb-3 ${primaryText}`}>
      {title}
    </Text>
  );

  return (
    <SafeAreaView className={`flex-1 ${backgroundColor}`} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 22,
          paddingTop: 18,
          paddingBottom: 40,
        }}
      >
        {/* Header */}
        <View className="flex-row items-center mb-8">
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.7}
            className={`w-11 h-11 rounded-full items-center justify-center ${
              isDark ? "bg-[#282121]" : "bg-white"
            }`}
          >
            <Ionicons
              name="arrow-back"
              size={22}
              color={isDark ? "#FFFFFF" : "#382C2A"}
            />
          </TouchableOpacity>

          <View className="ml-4">
            <Text className={`font-poppins-bold text-2xl ${primaryText}`}>
              Settings
            </Text>

            <Text className={`font-nunito text-sm mt-1 ${secondaryText}`}>
              Make MJ feel more like yours.
            </Text>
          </View>
        </View>

        {/* Appearance */}
        <View className="mb-8">
          {renderSectionTitle("Appearance")}

          <View className={`${cardColor} rounded-2xl p-4`}>
            <View className="flex-row items-center mb-4">
              <View className="w-11 h-11 rounded-full bg-[#FFF0E9] items-center justify-center">
                <Ionicons
                  name="color-palette-outline"
                  size={22}
                  color="#FF786B"
                />
              </View>

              <View className="ml-3 flex-1">
                <Text
                  className={`font-poppins-semibold text-sm ${primaryText}`}
                >
                  App Theme
                </Text>

                <Text className={`font-nunito text-xs mt-1 ${secondaryText}`}>
                  Choose how MJ looks on your device.
                </Text>
              </View>
            </View>

            <View className="flex-row gap-2">
              {themes.map((item) => {
                const selected = theme === item.value;

                return (
                  <TouchableOpacity
                    key={item.value}
                    disabled={!isReady}
                    onPress={() => handleThemeChange(item.value)}
                    className={`flex-1 rounded-xl py-3 items-center border ${
                      selected
                        ? "bg-[#FF786B] border-[#FF786B]"
                        : isDark
                          ? "bg-[#382F2D] border-[#514441]"
                          : "bg-[#FFF7F2] border-[#F3E4DD]"
                    }`}
                  >
                    <Ionicons
                      name={item.icon}
                      size={20}
                      color={
                        selected ? "#FFFFFF" : isDark ? "#D8C6C0" : "#A88D85"
                      }
                    />

                    <Text
                      className={`font-nunito-semibold text-xs mt-2 ${
                        selected ? "text-white" : primaryText
                      }`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Account */}
        <View className="mb-8">
          {renderSectionTitle("Account")}

          <TouchableOpacity
            onPress={handleLogout}
            className={`${cardColor} rounded-2xl p-4 flex-row items-center`}
          >
            <View className="w-11 h-11 rounded-full bg-[#FFF0E9] items-center justify-center">
              <Ionicons name="log-out-outline" size={22} color="#E45D5D" />
            </View>

            <View className="flex-1 ml-3">
              <Text className="font-poppins-semibold text-sm text-[#E45D5D]">
                Log Out
              </Text>

              <Text className={`font-nunito text-xs mt-1 ${secondaryText}`}>
                Sign out of your MJ account.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={19}
              color={isDark ? "#BCAAA5" : "#A88D85"}
            />
          </TouchableOpacity>
        </View>

        {/* About */}
        <View className="mb-6">
          {renderSectionTitle("About")}

          <View className={`${cardColor} rounded-2xl p-4`}>
            <View className="flex-row items-center">
              <View className="w-11 h-11 rounded-full bg-[#FFF0E9] items-center justify-center">
                <Ionicons name="heart-outline" size={22} color="#FF786B" />
              </View>

              <View className="flex-1 ml-3">
                <Text
                  className={`font-poppins-semibold text-sm ${primaryText}`}
                >
                  MJ
                </Text>

                <Text className={`font-nunito text-xs mt-1 ${secondaryText}`}>
                  Made with love, just for us.
                </Text>
              </View>

              <Text className={`font-nunito text-xs ${secondaryText}`}>
                Version 1.0.0
              </Text>
            </View>
          </View>
        </View>

        <Text
          className={`font-nunito text-xs text-center mt-4 ${secondaryText}`}
        >
          Made with ❤️
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Settings;
