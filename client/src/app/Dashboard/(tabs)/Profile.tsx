
import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useAuth } from "@/app/context/AuthContext";
import { useTheme } from "@/app/context/ThemeContext";

const Profile = () => {
  const router = useRouter();

  const { user, signOut } = useAuth();
  const { isDark } = useTheme();

  const [loggingOut, setLoggingOut] = useState(false);

  // Get user initials for the fallback avatar
  const initials =
    user?.fullName
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name.charAt(0).toUpperCase())
      .join("") || "MJ";

  // Theme colors
  const screenBackground = isDark
    ? "bg-[#191620]"
    : "bg-[#FFF7F2]";

  const cardBackground = isDark
    ? "bg-[#292431]"
    : "bg-white";

  const primaryText = isDark
    ? "text-[#F4EFF8]"
    : "text-[#382C2A]";

  const secondaryText = isDark
    ? "text-[#B9AFCA]"
    : "text-[#A88D85]";

  const borderColor = isDark
    ? "border-[#393342]"
    : "border-[#FFD5CE]";

  const dividerColor = isDark
    ? "bg-[#393342]"
    : "bg-[#F7EAE5]";

  const iconBackground = isDark
    ? "bg-[#393044]"
    : "bg-[#FFF0E9]";

  const iconColor = isDark
    ? "#C8B7E8"
    : "#FF786B";

  const accentText = isDark
    ? "text-[#C8B7E8]"
    : "text-[#A94343]";

  const settingsIconColor = isDark
    ? "#C8B7E8"
    : "#A94343";

  const profileAvatarBackground = isDark
    ? "bg-[#393044]"
    : "bg-[#FFE4D6]";

  const profileAvatarBorder = isDark
    ? "border-[#453B55]"
    : "border-[#FFF0E9]";

  const editButtonBackground = isDark
    ? "bg-[#393044]"
    : "bg-[#FFF0E9]";

  const statusBackground = isDark
    ? "bg-[#203A2C]"
    : "bg-[#EAF7ED]";

  const statusText = isDark
    ? "text-[#8BD5A2]"
    : "text-[#388653]";

  const logoutBackground = isDark
    ? "bg-[#292431]"
    : "bg-white";

  // Handle logout confirmation
  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out of your little world?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: performLogout,
        },
      ],
    );
  };

  // Perform logout
  const performLogout = async () => {
    try {
      setLoggingOut(true);

      await signOut();

      router.replace("/Login");
    } catch (error) {
      console.error("Logout failed:", error);

      Alert.alert(
        "Logout Failed",
        "Something went wrong while logging out. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView className={`flex-1 ${screenBackground}`}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 35 }}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-6 pt-4 pb-5">
          <View>
            <Text
              className={`${primaryText} text-2xl font-poppins-bold`}
            >
              My Profile
            </Text>

            <Text
              className={`${secondaryText} text-sm font-nunito mt-1`}
            >
              Your little corner of our world.
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push("/pages/Settings")}
            className={`w-11 h-11 rounded-full ${cardBackground} items-center justify-center`}
            style={{
              elevation: 3,
              shadowColor: isDark ? "#000000" : "#D98B7B",
              shadowOpacity: isDark ? 0.25 : 0.12,
              shadowRadius: 5,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            <Ionicons
              name="settings-outline"
              size={22}
              color={settingsIconColor}
            />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View
          className={`mx-5 ${cardBackground} rounded-[30px] p-6 items-center`}
          style={{
            elevation: 4,
            shadowColor: isDark ? "#000000" : "#D98B7B",
            shadowOpacity: isDark ? 0.25 : 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          {/* Decorative heart */}
          <View className="absolute top-5 right-6">
            <Ionicons
              name="heart"
              size={20}
              color="#FFB9A9"
            />
          </View>

          {/* Profile Image */}
          <View
            className={`w-28 h-28 rounded-full ${profileAvatarBackground} items-center justify-center border-4 ${profileAvatarBorder}`}
            style={{
              elevation: 3,
              shadowColor: isDark ? "#000000" : "#D98B7B",
              shadowOpacity: isDark ? 0.25 : 0.15,
              shadowRadius: 7,
              shadowOffset: { width: 0, height: 3 },
            }}
          >
            {user?.profileImageUrl ? (
              <Image
                source={{ uri: user.profileImageUrl }}
                className="w-full h-full rounded-full"
                resizeMode="cover"
              />
            ) : (
              <Text
                className={`${accentText} text-3xl font-poppins-bold`}
              >
                {initials}
              </Text>
            )}
          </View>

          {/* Name */}
          <Text
            className={`${primaryText} text-xl font-poppins-bold mt-4 text-center`}
          >
            {user?.fullName || "MJ Member"}
          </Text>

          {/* Username */}
          <Text
            className="text-[#FF786B] text-sm font-nunito-semibold mt-1"
          >
            {user?.username ? `@${user.username}` : "@mj_member"}
          </Text>

          {/* Bio */}
          <Text
            className={`${secondaryText} text-sm font-nunito text-center leading-6 mt-3 px-3`}
          >
            {user?.bio ||
              "Making memories, sharing smiles and creating our little world. ❤️"}
          </Text>

          {/* Edit Profile Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push("/pages/EditProfile")}
            className={`flex-row items-center justify-center ${editButtonBackground} ${borderColor} border rounded-2xl px-6 py-3 mt-5`}
          >
            <Ionicons
              name="create-outline"
              size={19}
              color="#E45F55"
            />

            <Text className="text-[#E45F55] text-sm font-poppins-semibold ml-2">
              Edit Profile
            </Text>
          </TouchableOpacity>

          {/* Account Status */}
          <View
            className={`flex-row items-center ${statusBackground} px-4 py-2 rounded-full mt-5`}
          >
            <View className="w-2 h-2 rounded-full bg-[#46A568] mr-2" />

            <Text
              className={`${statusText} text-xs font-nunito-semibold`}
            >
              Account Active
            </Text>
          </View>
        </View>

        {/* Account Information */}
        <View className="px-5 mt-8">
          <Text
            className={`${primaryText} text-lg font-poppins-semibold mb-4`}
          >
            Account Information
          </Text>

          <View
            className={`${cardBackground} rounded-[25px] px-5 py-2`}
            style={{
              elevation: 2,
              shadowColor: isDark ? "#000000" : "#D98B7B",
              shadowOpacity: isDark ? 0.2 : 0.08,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
            }}
          >
            {/* Full Name */}
            <View className="flex-row items-center py-4">
              <View
                className={`w-11 h-11 rounded-2xl ${iconBackground} items-center justify-center`}
              >
                <Ionicons
                  name="person-outline"
                  size={21}
                  color={iconColor}
                />
              </View>

              <View className="flex-1 ml-4">
                <Text
                  className={`${secondaryText} text-xs font-nunito`}
                >
                  Full Name
                </Text>

                <Text
                  className={`${primaryText} text-sm font-poppins-medium mt-1`}
                >
                  {user?.fullName || "Not available"}
                </Text>
              </View>
            </View>

            <View className={`h-[1px] ${dividerColor} ml-14`} />

            {/* Username */}
            <View className="flex-row items-center py-4">
              <View
                className={`w-11 h-11 rounded-2xl ${iconBackground} items-center justify-center`}
              >
                <Ionicons
                  name="at-outline"
                  size={21}
                  color={iconColor}
                />
              </View>

              <View className="flex-1 ml-4">
                <Text
                  className={`${secondaryText} text-xs font-nunito`}
                >
                  Username
                </Text>

                <Text
                  className={`${primaryText} text-sm font-poppins-medium mt-1`}
                >
                  {user?.username ? `@${user.username}` : "Not set"}
                </Text>
              </View>
            </View>

            <View className={`h-[1px] ${dividerColor} ml-14`} />

            {/* Phone Number */}
            <View className="flex-row items-center py-4">
              <View
                className={`w-11 h-11 rounded-2xl ${iconBackground} items-center justify-center`}
              >
                <Ionicons
                  name="call-outline"
                  size={21}
                  color={iconColor}
                />
              </View>

              <View className="flex-1 ml-4">
                <Text
                  className={`${secondaryText} text-xs font-nunito`}
                >
                  Phone Number
                </Text>

                <Text
                  className={`${primaryText} text-sm font-poppins-medium mt-1`}
                >
                  {user?.phone || "Not available"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Account Settings */}
        <View className="px-5 mt-8">
          <Text
            className={`${primaryText} text-lg font-poppins-semibold mb-4`}
          >
            Account Settings
          </Text>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push("/pages/Settings")}
            className={`${cardBackground} rounded-2xl px-5 py-4 flex-row items-center`}
          >
            <View
              className={`w-11 h-11 rounded-2xl ${iconBackground} items-center justify-center`}
            >
              <Ionicons
                name="settings-outline"
                size={21}
                color={iconColor}
              />
            </View>

            <View className="flex-1 ml-4">
              <Text
                className={`${primaryText} text-sm font-poppins-medium`}
              >
                Settings
              </Text>

              <Text
                className={`${secondaryText} text-xs font-nunito mt-1`}
              >
                Manage your app preferences.
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={20}
              color={isDark ? "#766C88" : "#C4AAA0"}
            />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <View className="px-5 mt-8">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleLogout}
            disabled={loggingOut}
            className={`h-14 rounded-2xl border ${borderColor} ${logoutBackground} flex-row items-center justify-center ${
              loggingOut ? "opacity-60" : ""
            }`}
          >
            {loggingOut ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#E45F55"
                />

                <Text className="text-[#E45F55] text-sm font-poppins-semibold ml-3">
                  Logging Out...
                </Text>
              </>
            ) : (
              <>
                <MaterialCommunityIcons
                  name="logout"
                  size={21}
                  color="#E45F55"
                />

                <Text className="text-[#E45F55] text-sm font-poppins-semibold ml-3">
                  Logout
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View className="items-center mt-8">
          <Ionicons
            name="heart"
            size={19}
            color="#FF786B"
          />

          <Text
            className={`${secondaryText} text-xs font-nunito mt-2`}
          >
            Our Little World © 2026
          </Text>

          <Text
            className={`${isDark ? "text-[#766C88]" : "text-[#C4AAA0]"} text-[10px] font-nunito mt-1`}
          >
            Made with love by Mary & Jdennis
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Profile;
