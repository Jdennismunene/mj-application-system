import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { useAuth } from "@/app/context/AuthContext";
import axios from "axios";

const EditProfile = () => {
  const router = useRouter();

  const { user, updateProfile, updateProfilePhoto } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");

  const [imageUri, setImageUri] = useState<string | null>(
    user?.profileImageUrl || null,
  );

  // Holds a newly selected local photo until the user saves
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  // Select an image from the gallery
  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow access to your photo library to select a profile picture.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        const selectedImage = result.assets[0].uri;

        setImageUri(selectedImage);
        setSelectedPhotoUri(selectedImage);
      }
    } catch (error) {
      console.error("Gallery error:", error);
      Alert.alert("Error", "Unable to open your photo gallery.");
    }
  };

  // Take a new photo using the camera
  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow camera access to take a profile picture.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        const selectedImage = result.assets[0].uri;

        setImageUri(selectedImage);
        setSelectedPhotoUri(selectedImage);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Unable to open your camera.");
    }
  };

  // Choose between gallery and camera
  const showImageOptions = () => {
    Alert.alert("Profile Photo", "How would you like to add your photo?", [
      {
        text: "Choose from Gallery",
        onPress: pickImage,
      },
      {
        text: "Take a Photo",
        onPress: takePhoto,
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name.charAt(0).toUpperCase())
      .join("") || "MJ";

  // Save profile information and upload a newly selected photo

  const handleSave = async () => {
    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim().replace(/^@/, "");
    const trimmedBio = bio.trim();

    if (trimmedName.length < 2) {
      Alert.alert(
        "Invalid Name",
        "Your full name must contain at least 2 characters.",
      );
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmedUsername)) {
      Alert.alert(
        "Invalid Username",
        "Username must be 3–30 characters and contain only letters, numbers or underscores.",
      );
      return;
    }

    if (trimmedBio.length > 160) {
      Alert.alert("Bio Too Long", "Your bio cannot exceed 160 characters.");
      return;
    }

    try {
      setSaving(true);

      console.log("STEP 1: Updating profile information...");

      await updateProfile({
        fullName: trimmedName,
        username: trimmedUsername,
        bio: trimmedBio,
      });

      console.log("STEP 1 SUCCESS");

      if (selectedPhotoUri) {
        console.log("STEP 2: Uploading profile photo...");
        console.log("Selected image URI:", selectedPhotoUri);

        await updateProfilePhoto(selectedPhotoUri);

        console.log("STEP 2 SUCCESS");
      }

      Alert.alert(
        "Profile Updated ❤️",
        "Your profile information and photo have been saved successfully.",
        [
          {
            text: "Done",
            onPress: () => router.replace("/Dashboard/(tabs)/Profile"),
          },
        ],
      );
    } catch (error) {
      console.error("PROFILE SAVE FAILED:", error);

      if (axios.isAxiosError(error)) {
        console.error("HTTP Status:", error.response?.status);
        console.error("Backend Response:", error.response?.data);
        console.error("Request URL:", error.config?.url);
        console.error("Request Method:", error.config?.method);
      } else {
        console.error(
          "Error message:",
          error instanceof Error ? error.message : error,
        );
      }

      Alert.alert(
        "Update Failed",
        axios.isAxiosError(error)
          ? error.response?.data?.message ||
              "Unable to complete your profile update."
          : error instanceof Error
            ? error.message
            : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FFF7F2]">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: 60,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {/* Header */}
          <View className="flex-row items-center px-5 pt-4 pb-6">
            <TouchableOpacity
              onPress={() => router.back()}
              disabled={saving}
              className="w-11 h-11 rounded-full bg-white items-center justify-center"
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={22} color="#382C2A" />
            </TouchableOpacity>

            <View className="flex-1 ml-4">
              <Text className="text-[#382C2A] text-xl font-poppins-bold">
                Edit Profile
              </Text>

              <Text className="text-[#A88D85] text-xs font-nunito mt-1">
                Make your little corner yours.
              </Text>
            </View>
          </View>

          {/* Profile Photo */}
          <View className="items-center mt-3 mb-8">
            <View className="relative">
              <View className="w-36 h-36 rounded-full bg-[#FFE4D6] border-4 border-white items-center justify-center overflow-hidden">
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <Text className="text-[#A94343] text-4xl font-poppins-bold">
                    {initials}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                onPress={showImageOptions}
                disabled={saving}
                activeOpacity={0.8}
                className="absolute bottom-1 right-1 w-11 h-11 rounded-full bg-[#FF786B] border-4 border-[#FFF7F2] items-center justify-center"
              >
                <Ionicons name="camera" size={19} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <Text className="text-[#382C2A] text-base font-poppins-semibold mt-4">
              Your Profile Photo
            </Text>

            <Text className="text-[#A88D85] text-xs font-nunito mt-1">
              Choose a photo or take a new one.
            </Text>

            <View className="flex-row mt-5">
              <TouchableOpacity
                onPress={pickImage}
                disabled={saving}
                activeOpacity={0.8}
                className="flex-row items-center bg-white border border-[#FFD5CE] rounded-2xl px-4 py-3 mr-3"
              >
                <Ionicons name="images-outline" size={19} color="#FF786B" />

                <Text className="text-[#A94343] text-xs font-poppins-semibold ml-2">
                  Gallery
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={takePhoto}
                disabled={saving}
                activeOpacity={0.8}
                className="flex-row items-center bg-[#FF786B] rounded-2xl px-4 py-3"
              >
                <Ionicons name="camera-outline" size={19} color="#FFFFFF" />

                <Text className="text-white text-xs font-poppins-semibold ml-2">
                  Take Photo
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Personal Information */}
          <View className="px-5">
            <Text className="text-[#382C2A] text-lg font-poppins-semibold mb-4">
              Personal Information
            </Text>

            <View className="bg-white rounded-[25px] p-5">
              {/* Full Name */}
              <View className="mb-5">
                <Text className="text-[#382C2A] text-sm font-poppins-medium mb-2">
                  Full Name
                </Text>

                <View className="flex-row items-center bg-[#FFF7F2] border border-[#F7EAE5] rounded-2xl px-4">
                  <Ionicons name="person-outline" size={19} color="#FF786B" />

                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Enter your full name"
                    placeholderTextColor="#C4AAA0"
                    className="flex-1 h-14 ml-3 text-[#382C2A] text-sm font-nunito"
                    autoCapitalize="words"
                    editable={!saving}
                  />
                </View>
              </View>

              {/* Username */}
              <View className="mb-5">
                <Text className="text-[#382C2A] text-sm font-poppins-medium mb-2">
                  Username
                </Text>

                <View className="flex-row items-center bg-[#FFF7F2] border border-[#F7EAE5] rounded-2xl px-4">
                  <Ionicons name="at-outline" size={19} color="#FF786B" />

                  <TextInput
                    value={username}
                    onChangeText={(value) =>
                      setUsername(value.replace(/^@/, "").replace(/\s/g, ""))
                    }
                    placeholder="Choose a username"
                    placeholderTextColor="#C4AAA0"
                    className="flex-1 h-14 ml-3 text-[#382C2A] text-sm font-nunito"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!saving}
                  />
                </View>
              </View>

              {/* Bio */}
              <View>
                <Text className="text-[#382C2A] text-sm font-poppins-medium mb-2">
                  About You
                </Text>

                <View className="bg-[#FFF7F2] border border-[#F7EAE5] rounded-2xl p-4">
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Write something about yourself..."
                    placeholderTextColor="#C4AAA0"
                    multiline
                    maxLength={160}
                    textAlignVertical="top"
                    className="text-[#382C2A] text-sm font-nunito min-h-[100px]"
                    editable={!saving}
                  />

                  <Text className="text-[#C4AAA0] text-xs font-nunito text-right mt-2">
                    {bio.length}/160
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Save Changes */}
          <View className="px-5 mt-8">
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
              className="h-14 rounded-2xl bg-[#FF786B] flex-row items-center justify-center"
              style={{
                elevation: 3,
                shadowColor: "#D98B7B",
                shadowOpacity: 0.2,
                shadowRadius: 7,
                shadowOffset: { width: 0, height: 3 },
              }}
            >
              {saving ? (
                <>
                  <ActivityIndicator color="#FFFFFF" />

                  <Text className="text-white text-sm font-poppins-semibold ml-2">
                    Saving Profile...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={21}
                    color="#FFFFFF"
                  />

                  <Text className="text-white text-sm font-poppins-semibold ml-2">
                    Save Changes
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.back()}
              disabled={saving}
              activeOpacity={0.8}
              className="items-center py-4 mt-2"
            >
              <Text className="text-[#A88D85] text-sm font-nunito-semibold">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default EditProfile;
