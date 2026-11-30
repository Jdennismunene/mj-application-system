import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import axios from "axios";

import { useAuth } from "@/app/context/AuthContext";
import { registerForPushNotifications } from "@/services/pushNotificationService";
import { connectSocket } from "@/services/socket.service";

const Login = () => {
  const [showPin, setShowPin] = useState(false);
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const { signIn } = useAuth();

  // Handle user login
  const handleLogin = async () => {
    if (!phone.trim() || !pin.trim()) {
      Alert.alert("Missing Details", "Please enter your phone number and PIN.");
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      Alert.alert("Invalid PIN", "Your PIN must contain exactly 4 digits.");
      return;
    }

    try {
      setLoading(true);

      // Authenticate and update global authentication state
      await signIn(phone.trim(), pin);

      // Connect to Socket.IO using the saved authentication token
      await connectSocket();

      // Register this device for push notifications
      // Registration failures will not prevent login
      await registerForPushNotifications();

      // Navigate after successful login
      router.replace("/Dashboard/(tabs)/Home");
    } catch (error) {
      console.error("Login failed:", error);

      let message = "Unable to log in. Please try again.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message ||
          (error.code === "ECONNABORTED"
            ? "The request timed out. Please try again."
            : "Unable to connect to the server. Check your network connection.");
      } else if (error instanceof Error) {
        message = error.message;
      }

      Alert.alert("Login Failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FFF7F2]">
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: 30,
        }}
        enableOnAndroid
        keyboardShouldPersistTaps="handled"
        extraScrollHeight={25}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-6">
          {/* Decorative Hearts */}
          <View className="absolute top-24 right-8 opacity-50">
            <Ionicons name="heart" size={27} color="#FFB9A9" />
          </View>

          <View className="absolute top-64 left-5 opacity-40">
            <Ionicons name="heart" size={19} color="#FF786B" />
          </View>

          <View className="absolute bottom-48 right-5 opacity-40">
            <Ionicons name="heart" size={23} color="#FFB9A9" />
          </View>

          {/* Back Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push("/Welcome")}
            className="bg-[#FFB9A9] mt-4 w-11 h-11 items-center justify-center rounded-full"
            style={{
              shadowColor: "#D98B7B",
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.25,
              shadowRadius: 5,
              elevation: 5,
            }}
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color="#A94343"
            />
          </TouchableOpacity>

          {/* Header */}
          <View className="items-center mt-8">
            <View
              className="w-32 h-32 bg-white rounded-[35px] items-center justify-center"
              style={{
                shadowColor: "#D98B7B",
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
                elevation: 6,
              }}
            >
              <Image
                source={require("@/assets/images/logo.png")}
                className="w-28 h-28"
                resizeMode="contain"
              />
            </View>

            <Text className="text-[#382C2A] text-3xl font-poppins-bold mt-3">
              Welcome Back!
            </Text>

            <Text className="text-[#A88D85] text-center text-sm font-nunito mt-3 leading-6 px-4">
              We've missed you! Sign in and let's{"\n"}
              continue making beautiful memories.
            </Text>
          </View>

          {/* Login Form */}
          <View
            className="bg-white rounded-[30px] p-5 mt-10"
            style={{
              shadowColor: "#D98B7B",
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.1,
              shadowRadius: 15,
              elevation: 4,
            }}
          >
            <Text className="text-[#382C2A] text-lg font-poppins-semibold mb-2">
              Sign In
            </Text>

            <Text className="text-[#A88D85] text-sm font-nunito mb-5">
              Enter your details to access your little world.
            </Text>

            {/* Phone Number */}
            <Text className="text-[#5E4943] text-sm font-poppins-medium mb-2">
              Phone Number
            </Text>

            <View className="flex-row items-center bg-[#FFF7F2] border border-[#F5E3DC] rounded-2xl px-4 mb-5">
              <Ionicons name="call-outline" size={21} color="#FF786B" />

              <TextInput
                placeholder="Enter your phone number"
                placeholderTextColor="#B99B91"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoComplete="tel"
                maxLength={20}
                editable={!loading}
                className="flex-1 p-4 font-poppins text-sm text-[#382C2A]"
              />
            </View>

            {/* PIN */}
            <Text className="text-[#5E4943] text-sm font-poppins-medium mb-2">
              4-Digit PIN
            </Text>

            <View className="flex-row items-center bg-[#FFF7F2] border border-[#F5E3DC] rounded-2xl px-4">
              <Ionicons name="lock-closed-outline" size={21} color="#FF786B" />

              <TextInput
                placeholder="Enter your 4-digit PIN"
                placeholderTextColor="#B99B91"
                value={pin}
                onChangeText={(value) =>
                  setPin(value.replace(/\D/g, "").slice(0, 4))
                }
                keyboardType="number-pad"
                secureTextEntry={!showPin}
                maxLength={4}
                editable={!loading}
                className="flex-1 p-4 font-poppins text-sm text-[#382C2A]"
              />

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowPin(!showPin)}
              >
                <Ionicons
                  name={showPin ? "eye-outline" : "eye-off-outline"}
                  size={21}
                  color="#A88D85"
                />
              </TouchableOpacity>
            </View>

            {/* Forgot PIN */}
            <TouchableOpacity
              activeOpacity={0.7}
              className="self-end mt-4 mb-6"
              onPress={() => router.push("/")}
              disabled={loading}
            >
              <Text className="text-[#FF786B] text-sm font-nunito-semibold">
                Forgot PIN?
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleLogin}
              disabled={loading}
              className={`bg-[#FF786B] h-14 rounded-2xl flex-row items-center justify-center ${
                loading ? "opacity-70" : ""
              }`}
              style={{
                shadowColor: "#FF786B",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.25,
                shadowRadius: 7,
                elevation: 5,
              }}
            >
              {loading ? (
                <>
                  <ActivityIndicator color="white" size="small" />
                  <Text className="text-white text-base font-poppins-bold ml-3">
                    Signing In...
                  </Text>
                </>
              ) : (
                <>
                  <Text className="text-white text-base font-poppins-bold">
                    Login
                  </Text>

                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color="white"
                    style={{ marginLeft: 12 }}
                  />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View className="items-center mt-8 mb-4">
            <View className="flex-row items-center">
              <Text className="text-[#A88D85] text-sm font-nunito">
                Made with
              </Text>

              <Ionicons
                name="heart"
                size={14}
                color="#FF786B"
                style={{ marginHorizontal: 5 }}
              />

              <Text className="text-[#A88D85] text-sm font-nunito">
                by Mary & Jdennis
              </Text>
            </View>

            <Text className="text-[#C4AAA0] text-xs font-nunito mt-2">
              Our Little World © 2026
            </Text>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

export default Login;
