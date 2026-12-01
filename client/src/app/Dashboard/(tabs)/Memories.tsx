import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { useTheme } from "@/app/context/ThemeContext";

type MemoryCategory = "my" | "their";

type Memory = {
  id: string;
  title: string;
  images: string[];
  date: string;
  createdAt: number;
  category: MemoryCategory;
};

const MEMORIES_STORAGE_KEY = "@mj_memories";
const MAX_PHOTOS = 10;

const Memories = () => {
  const { isDark } = useTheme();

  const [memories, setMemories] = useState<Memory[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "my" | "their">(
    "all",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const [isModalVisible, setIsModalVisible] = useState(false);
  const [memoryTitle, setMemoryTitle] = useState("");
  const [memoryCategory, setMemoryCategory] = useState<MemoryCategory>("my");

  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  // Memory viewer
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [isViewerVisible, setIsViewerVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Edit memory
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isEditingMemory, setIsEditingMemory] = useState(false);

  // Theme colors
  const pageBackground = isDark ? "bg-[#211D2A]" : "bg-[#FFF7F2]";

  const cardBackground = isDark ? "bg-[#30283A]" : "bg-white";

  const softBackground = isDark ? "bg-[#39304B]" : "bg-[#F0EAF8]";

  const inputBackground = isDark ? "bg-[#39304B]" : "bg-white";

  const borderColor = isDark ? "border-[#4A4057]" : "border-[#E8E0ED]";

  const primaryText = isDark ? "text-[#F8F0FF]" : "text-[#39304B]";

  const secondaryText = isDark ? "text-[#B9AEC7]" : "text-[#8B8195]";

  const mutedText = isDark ? "text-[#A99DB8]" : "text-[#A69BAE]";

  const placeholderColor = isDark ? "#A99DB8" : "#A69BAE";

  // Load memories and migrate older single-photo memories
  useEffect(() => {
    const loadMemories = async () => {
      try {
        const storedMemories = await AsyncStorage.getItem(MEMORIES_STORAGE_KEY);

        if (storedMemories !== null) {
          const parsedMemories = JSON.parse(storedMemories);

          const migratedMemories: Memory[] = parsedMemories.map(
            (memory: any, index: number) => ({
              ...memory,

              images: Array.isArray(memory.images)
                ? memory.images
                : memory.image
                  ? [memory.image]
                  : [],

              createdAt:
                memory.createdAt ??
                Date.now() - (parsedMemories.length - index) * 1000,
            }),
          );

          setMemories(migratedMemories);

          await AsyncStorage.setItem(
            MEMORIES_STORAGE_KEY,
            JSON.stringify(migratedMemories),
          );
        }
      } catch (error) {
        console.error("Error loading memories:", error);

        Alert.alert("Loading error", "We couldn't load your memories.");
      } finally {
        setIsLoading(false);
      }
    };

    loadMemories();
  }, []);

  // Open Add Memory modal
  const handleOpenModal = () => {
    setMemoryTitle("");
    setMemoryCategory("my");
    setSelectedImages([]);
    setIsEditingMemory(false);
    setIsModalVisible(true);
  };

  // Close Add Memory modal
  const handleCloseModal = () => {
    setIsModalVisible(false);
    setMemoryTitle("");
    setSelectedImages([]);
    setMemoryCategory("my");
    setIsEditingMemory(false);
  };

  // Open Memory Viewer
  const handleOpenViewer = (memoryId: string) => {
    setSelectedMemoryId(memoryId);
    setSelectedImageIndex(0);
    setIsViewerVisible(true);
  };

  // Open Edit Memory modal
  const handleOpenEditModal = () => {
    if (!selectedMemory) return;

    setMemoryTitle(selectedMemory.title);
    setMemoryCategory(selectedMemory.category);
    setSelectedImages([...selectedMemory.images]);

    setIsEditingMemory(true);
    setIsEditModalVisible(true);
  };

  // Close Memory Viewer
  const handleCloseViewer = () => {
    setIsViewerVisible(false);
    setSelectedMemoryId(null);
    setSelectedImageIndex(0);
  };

  // Delete memory album
  const handleDeleteMemory = (memoryId: string) => {
    Alert.alert(
      "Delete memory?",
      "This will remove this memory album and all its photos from MJ. This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const updatedMemories = memories.filter(
                (memory) => memory.id !== memoryId,
              );

              await AsyncStorage.setItem(
                MEMORIES_STORAGE_KEY,
                JSON.stringify(updatedMemories),
              );

              setMemories(updatedMemories);
              handleCloseViewer();

              Alert.alert(
                "Memory deleted",
                "The memory album has been removed from MJ.",
              );
            } catch (error) {
              console.error("Error deleting memory:", error);

              Alert.alert(
                "Delete failed",
                "We couldn't delete this memory. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  // Pick multiple photos from phone gallery
  const handlePickImage = async () => {
    try {
      const remainingSlots = isEditingMemory
        ? MAX_PHOTOS - selectedImages.length
        : MAX_PHOTOS;

      if (remainingSlots <= 0) {
        Alert.alert(
          "Album is full",
          `You can add up to ${MAX_PHOTOS} photos to one memory album.`,
        );
        return;
      }

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow MJ to access your photos so you can add memories.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled) {
        const pickedImages = result.assets.map((asset) => asset.uri);

        if (isEditingMemory) {
          setSelectedImages((previousImages) => {
            const combinedImages = [...previousImages, ...pickedImages];

            const uniqueImages = Array.from(new Set(combinedImages));

            return uniqueImages.slice(0, MAX_PHOTOS);
          });
        } else {
          setSelectedImages(pickedImages.slice(0, MAX_PHOTOS));
        }
      }
    } catch (error) {
      console.error("Error picking images:", error);

      Alert.alert(
        "Photo error",
        "We couldn't open your photo gallery. Please try again.",
      );
    }
  };

  // Remove selected photo
  const handleRemoveSelectedImage = (imageUri: string) => {
    setSelectedImages((previousImages) =>
      previousImages.filter((image) => image !== imageUri),
    );
  };

  // Save new memory album
  const handleSaveMemory = async () => {
    if (selectedImages.length === 0) {
      Alert.alert(
        "Choose photos",
        "Please select at least one photo for your memory.",
      );
      return;
    }

    if (!memoryTitle.trim()) {
      Alert.alert("Add a title", "Please give your memory a lovely title.");
      return;
    }

    const now = Date.now();

    const newMemory: Memory = {
      id: now.toString(),
      title: memoryTitle.trim(),
      images: selectedImages,
      date: new Date(now).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      createdAt: now,
      category: memoryCategory,
    };

    const updatedMemories = [newMemory, ...memories];

    try {
      await AsyncStorage.setItem(
        MEMORIES_STORAGE_KEY,
        JSON.stringify(updatedMemories),
      );

      setMemories(updatedMemories);
      setIsModalVisible(false);
      setMemoryTitle("");
      setSelectedImages([]);
      setMemoryCategory("my");
      setIsEditingMemory(false);

      Alert.alert("Memory saved 💜", "Your photo album has been added.");
    } catch (error) {
      console.error("Error saving memory:", error);

      Alert.alert(
        "Saving failed",
        "Your memory couldn't be saved. Please try again.",
      );
    }
  };

  // Filter memories
  const filteredMemories = memories.filter((memory) => {
    const matchesCategory =
      selectedFilter === "all" || memory.category === selectedFilter;

    const matchesSearch = memory.title
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // Find selected memory
  const selectedMemory = memories.find(
    (memory) => memory.id === selectedMemoryId,
  );

  // Current photo in viewer
  const currentViewerImage = selectedMemory?.images[selectedImageIndex];

  // Previous photo
  const handlePreviousImage = () => {
    if (!selectedMemory || selectedMemory.images.length <= 1) {
      return;
    }

    setSelectedImageIndex((currentIndex) =>
      currentIndex === 0 ? selectedMemory.images.length - 1 : currentIndex - 1,
    );
  };

  // Next photo
  const handleNextImage = () => {
    if (!selectedMemory || selectedMemory.images.length <= 1) {
      return;
    }

    setSelectedImageIndex((currentIndex) =>
      currentIndex === selectedMemory.images.length - 1 ? 0 : currentIndex + 1,
    );
  };

  // Download current photo
  const handleDownloadCurrentImage = async () => {
    if (!currentViewerImage) {
      Alert.alert("Photo unavailable", "This photo cannot be downloaded.");
      return;
    }

    try {
      setIsDownloading(true);

      const permission = await MediaLibrary.requestPermissionsAsync(true);

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow MJ to save photos to your gallery.",
        );
        return;
      }

      await MediaLibrary.Asset.create(currentViewerImage);

      Alert.alert(
        "Photo saved 💜",
        "This memory has been saved to your phone's gallery.",
      );
    } catch (error) {
      console.error("Error downloading photo:", error);

      Alert.alert(
        "Download failed",
        "We couldn't save this photo. Please try again.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  // Save edited memory
  const handleSaveChanges = async () => {
    if (!selectedMemory) return;

    if (!memoryTitle.trim()) {
      Alert.alert("Add a title", "Please give your memory a lovely title.");
      return;
    }

    if (selectedImages.length === 0) {
      Alert.alert(
        "Choose photos",
        "Please keep at least one photo in your memory album.",
      );
      return;
    }

    const updatedMemories = memories.map((memory) =>
      memory.id === selectedMemory.id
        ? {
            ...memory,
            title: memoryTitle.trim(),
            category: memoryCategory,
            images: [...selectedImages],
          }
        : memory,
    );

    try {
      await AsyncStorage.setItem(
        MEMORIES_STORAGE_KEY,
        JSON.stringify(updatedMemories),
      );

      setMemories(updatedMemories);
      setIsEditModalVisible(false);
      setIsEditingMemory(false);
      setSelectedImages([]);

      Alert.alert("Memory updated 💜", "Your changes have been saved.");
    } catch (error) {
      console.error("Error updating memory:", error);

      Alert.alert(
        "Update failed",
        "We couldn't update this memory. Please try again.",
      );
    }
  };

  const filters = [
    { label: "All", value: "all" },
    { label: "My Photos", value: "my" },
    { label: "Their Photos", value: "their" },
  ];

  return (
    <SafeAreaView className={`flex-1 ${pageBackground}`}>
      <View className="flex-1">
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: 150,
          }}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between mx-5 mt-2">
            <View>
              <View className="flex-row items-center">
                <Text className={`text-3xl font-nunito-bold ${primaryText}`}>
                  Our Memories
                </Text>

                <Text className="text-xl ml-1">✿</Text>
              </View>

              <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
                Little moments, forever ours
              </Text>
            </View>

            <View
              className={`w-12 h-12 rounded-full ${softBackground} items-center justify-center`}
            >
              <Ionicons name="heart" size={23} color="#5F4A8B" />
            </View>
          </View>

          {/* Memory Intro Card */}
          <View className={`mx-5 mt-6 ${softBackground} rounded-2xl p-4`}>
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-2xl bg-white items-center justify-center">
                <Ionicons name="images-outline" size={21} color="#5F4A8B" />
              </View>

              <View className="flex-1 ml-3">
                <Text className="text-sm font-nunito-bold text-[#5F4A8B]">
                  Our little story
                </Text>

                <Text
                  className={`text-xs font-nunito mt-1 leading-5 ${secondaryText}`}
                >
                  Every picture holds a moment we never want to forget.
                </Text>
              </View>
            </View>
          </View>

          {/* Category Filters */}
          <View className="flex-row mx-5 mt-6 gap-2">
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter.value}
                onPress={() =>
                  setSelectedFilter(filter.value as "all" | "my" | "their")
                }
                activeOpacity={0.8}
                className={`px-4 py-2.5 rounded-full ${
                  selectedFilter === filter.value
                    ? "bg-[#5F4A8B]"
                    : softBackground
                }`}
              >
                <Text
                  className={`text-xs font-nunito-bold ${
                    selectedFilter === filter.value
                      ? "text-white"
                      : secondaryText
                  }`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Search */}
          <View className="mx-5 mt-5">
            <View
              className={`flex-row items-center ${inputBackground} rounded-2xl px-4 py-3 border ${borderColor}`}
            >
              <Ionicons name="search-outline" size={20} color="#8B8195" />

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search memories..."
                placeholderTextColor={placeholderColor}
                className={`flex-1 ml-3 text-sm font-nunito ${primaryText}`}
                returnKeyType="search"
              />

              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close-circle" size={20} color="#A69BAE" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Gallery Heading */}
          <View className="flex-row items-center justify-between mx-5 mt-7 mb-4">
            <Text className={`text-xl font-nunito-bold ${primaryText}`}>
              {selectedFilter === "all"
                ? "All the little moments"
                : selectedFilter === "my"
                  ? "My Photos"
                  : "Their Photos"}
            </Text>

            <Text className={`text-xs font-nunito ${mutedText}`}>
              {filteredMemories.length} memories
            </Text>
          </View>

          {/* Memories Gallery */}
          {isLoading ? (
            <View className="items-center py-16">
              <ActivityIndicator size="small" color="#5F4A8B" />

              <Text className={`text-sm font-nunito mt-3 ${secondaryText}`}>
                Opening your memories...
              </Text>
            </View>
          ) : filteredMemories.length === 0 ? (
            <View
              className={`items-center mx-5 py-12 px-6 ${cardBackground} rounded-3xl`}
            >
              <View
                className={`w-16 h-16 rounded-full ${softBackground} items-center justify-center`}
              >
                <Ionicons name="images-outline" size={30} color="#5F4A8B" />
              </View>

              <Text
                className={`text-lg font-nunito-bold mt-4 text-center ${primaryText}`}
              >
                No memories yet
              </Text>

              <Text
                className={`text-sm font-nunito mt-2 text-center leading-5 ${secondaryText}`}
              >
                Start collecting your favourite little moments together.
              </Text>

              <TouchableOpacity
                onPress={handleOpenModal}
                activeOpacity={0.85}
                className={`flex-row items-center ${softBackground} rounded-full px-5 py-3 mt-5`}
              >
                <Ionicons name="add" size={19} color="#5F4A8B" />

                <Text className="text-sm font-nunito-bold text-[#5F4A8B] ml-1">
                  Add your first memory
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="flex-row flex-wrap px-5">
              {filteredMemories.map((memory) => (
                <TouchableOpacity
                  key={memory.id}
                  onPress={() => handleOpenViewer(memory.id)}
                  activeOpacity={0.9}
                  className="w-1/2 p-1.5"
                >
                  <View className={`${cardBackground} rounded-3xl p-2.5`}>
                    <View
                      className={`w-full rounded-2xl overflow-hidden ${softBackground}`}
                      style={{ height: 190 }}
                    >
                      {memory.images[0] ? (
                        <Image
                          source={{
                            uri: memory.images[0],
                          }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="flex-1 items-center justify-center">
                          <Ionicons
                            name="image-outline"
                            size={30}
                            color="#8B8195"
                          />
                        </View>
                      )}

                      {memory.images.length > 1 && (
                        <View className="absolute top-2 right-2 flex-row items-center bg-black/55 rounded-full px-2.5 py-1">
                          <Ionicons
                            name="images-outline"
                            size={13}
                            color="#FFFFFF"
                          />

                          <Text className="text-white text-xs font-nunito-bold ml-1">
                            {memory.images.length}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View className="flex-row items-start justify-between mt-3">
                      <View className="flex-1 pr-1">
                        <Text
                          className={`text-sm font-nunito-bold ${primaryText}`}
                          numberOfLines={2}
                        >
                          {memory.title}
                        </Text>

                        <Text
                          className={`text-xs font-nunito mt-1 ${mutedText}`}
                        >
                          {memory.date}
                        </Text>
                      </View>

                      <Ionicons name="heart" size={15} color="#C46C63" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Floating Add Memory Button */}
        <TouchableOpacity
          onPress={handleOpenModal}
          activeOpacity={0.85}
          className="absolute bottom-28 right-5 flex-row items-center bg-[#5F4A8B] rounded-full px-5 py-4"
          style={{
            shadowColor: "#39304B",
            shadowOpacity: 0.2,
            shadowRadius: 8,
            shadowOffset: {
              width: 0,
              height: 4,
            },
            elevation: 6,
          }}
        >
          <Ionicons name="add" size={23} color="#FFFFFF" />

          <Text className="text-white text-sm font-nunito-bold ml-2">
            Add Memory
          </Text>
        </TouchableOpacity>

        {/* Add Memory Modal */}
        <Modal
          visible={isModalVisible}
          animationType="slide"
          transparent
          statusBarTranslucent
          onRequestClose={handleCloseModal}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
            <View className="flex-1 justify-end">
              <TouchableOpacity
                activeOpacity={1}
                onPress={handleCloseModal}
                className="absolute inset-0 bg-black/40"
              />

              <View
                className={`${pageBackground} rounded-t-[30px] overflow-hidden`}
                style={{
                  height: "90%",
                  maxHeight: "90%",
                }}
              >
                {/* Modal Header */}
                <View
                  className={`flex-row items-center justify-between px-5 pt-5 pb-4 border-b ${borderColor}`}
                >
                  <View className="flex-1">
                    <Text
                      className={`text-2xl font-nunito-bold ${primaryText}`}
                    >
                      Add a Memory
                    </Text>

                    <Text
                      className={`text-sm font-nunito mt-1 ${secondaryText}`}
                    >
                      Keep this little moment forever ✿
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={handleCloseModal}
                    activeOpacity={0.8}
                    className={`w-10 h-10 rounded-full ${softBackground} items-center justify-center`}
                  >
                    <Ionicons name="close" size={22} color="#5F4A8B" />
                  </TouchableOpacity>
                </View>

                {/* Scrollable Form */}
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 50,
                    flexGrow: 1,
                  }}
                  showsVerticalScrollIndicator
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="none"
                  automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
                  nestedScrollEnabled
                >
                  {/* Photo Selection */}
                  <TouchableOpacity
                    onPress={handlePickImage}
                    activeOpacity={0.85}
                    className={`w-full rounded-3xl ${softBackground} items-center justify-center overflow-hidden`}
                    style={{ height: 190 }}
                  >
                    {selectedImages.length > 0 ? (
                      <Image
                        source={{ uri: selectedImages[0] }}
                        className="w-full h-full"
                        resizeMode="cover"
                      />
                    ) : (
                      <>
                        <View className="w-14 h-14 rounded-2xl bg-white items-center justify-center">
                          <Ionicons
                            name="camera-outline"
                            size={28}
                            color="#5F4A8B"
                          />
                        </View>

                        <Text className="text-sm font-nunito-bold text-[#5F4A8B] mt-3">
                          Choose photos
                        </Text>

                        <Text
                          className={`text-xs font-nunito mt-1 ${secondaryText}`}
                        >
                          Select up to {MAX_PHOTOS} photos
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {/* Selected Photo Count */}
                  <View className="flex-row items-center justify-between mt-3">
                    <Text
                      className={`text-xs font-nunito-bold ${secondaryText}`}
                    >
                      {selectedImages.length} / {MAX_PHOTOS} photos selected
                    </Text>

                    <TouchableOpacity
                      onPress={handlePickImage}
                      activeOpacity={0.8}
                    >
                      <Text className="text-sm font-nunito-bold text-[#5F4A8B]">
                        {selectedImages.length > 0
                          ? "Choose again"
                          : "Select photos"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Selected Photo Previews */}
                  {selectedImages.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      className="mt-3"
                      nestedScrollEnabled
                    >
                      {selectedImages.map((imageUri, index) => (
                        <View key={`${imageUri}-${index}`} className="mr-3">
                          <Image
                            source={{ uri: imageUri }}
                            className="w-20 h-20 rounded-2xl"
                            resizeMode="cover"
                          />

                          <TouchableOpacity
                            onPress={() => handleRemoveSelectedImage(imageUri)}
                            activeOpacity={0.8}
                            className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#C46C63] items-center justify-center"
                          >
                            <Ionicons name="close" size={15} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      ))}
                    </ScrollView>
                  )}

                  {/* Memory Title */}
                  <Text
                    className={`text-sm font-nunito-bold mt-6 mb-2 ${primaryText}`}
                  >
                    Memory title
                  </Text>

                  <TextInput
                    value={memoryTitle}
                    onChangeText={setMemoryTitle}
                    placeholder="Give this moment a name..."
                    placeholderTextColor={placeholderColor}
                    returnKeyType="done"
                    className={`${inputBackground} rounded-2xl px-4 py-4 ${primaryText} font-nunito`}
                  />

                  {/* Category */}
                  <Text
                    className={`text-sm font-nunito-bold mt-6 mb-3 ${primaryText}`}
                  >
                    Whose photo is this?
                  </Text>

                  <View className="flex-row gap-3">
                    <TouchableOpacity
                      onPress={() => setMemoryCategory("my")}
                      activeOpacity={0.8}
                      className={`flex-1 rounded-2xl p-4 border ${
                        memoryCategory === "my"
                          ? "bg-[#F0EAF8] border-[#5F4A8B]"
                          : `${cardBackground} ${borderColor}`
                      }`}
                    >
                      <Ionicons
                        name="person-outline"
                        size={22}
                        color="#5F4A8B"
                      />

                      <Text className="text-sm font-nunito-bold mt-2 text-[#39304B]">
                        My Photos
                      </Text>

                      <Text className="text-xs font-nunito mt-1 text-[#8B8195]">
                        Photos I added
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setMemoryCategory("their")}
                      activeOpacity={0.8}
                      className={`flex-1 rounded-2xl p-4 border ${
                        memoryCategory === "their"
                          ? "bg-[#F0EAF8] border-[#5F4A8B]"
                          : `${cardBackground} ${borderColor}`
                      }`}
                    >
                      <Ionicons
                        name="heart-outline"
                        size={22}
                        color="#5F4A8B"
                      />

                      <Text className="text-sm font-nunito-bold mt-2 text-[#39304B]">
                        Their Photos
                      </Text>

                      <Text className="text-xs font-nunito mt-1 text-[#8B8195]">
                        Photos they added
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Save Button */}
                  <TouchableOpacity
                    onPress={handleSaveMemory}
                    activeOpacity={0.85}
                    className="bg-[#5F4A8B] rounded-2xl py-4 items-center mt-7"
                  >
                    <Text className="text-white text-base font-nunito-bold">
                      Save Memory 💜
                    </Text>
                  </TouchableOpacity>

                  <View className="h-8" />
                </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Edit Memory Modal */}
        <Modal
          visible={isEditModalVisible}
          animationType="slide"
          transparent
          statusBarTranslucent
          onRequestClose={() => setIsEditModalVisible(false)}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={0}
          >
            <View className="flex-1 justify-end">
              <TouchableOpacity
                activeOpacity={1}
                onPress={() => setIsEditModalVisible(false)}
                className="absolute inset-0 bg-black/40"
              />

              <View
                className={`${pageBackground} rounded-t-[30px] overflow-hidden`}
                style={{
                  height: "90%",
                  maxHeight: "90%",
                }}
              >
                {/* Header */}
                <View
                  className={`flex-row items-center justify-between px-5 pt-5 pb-4 border-b ${borderColor}`}
                >
                  <View className="flex-1">
                    <Text
                      className={`text-2xl font-nunito-bold ${primaryText}`}
                    >
                      Edit Memory
                    </Text>

                    <Text
                      className={`text-sm font-nunito mt-1 ${secondaryText}`}
                    >
                      Update your little moment ✿
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setIsEditModalVisible(false)}
                    className={`w-10 h-10 rounded-full ${softBackground} items-center justify-center`}
                  >
                    <Ionicons name="close" size={22} color="#5F4A8B" />
                  </TouchableOpacity>
                </View>

                {/* Scrollable Form */}
                <ScrollView
                  style={{ flex: 1 }}
                  contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 20,
                    paddingBottom: 50,
                    flexGrow: 1,
                  }}
                  showsVerticalScrollIndicator
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="none"
                  automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
                  nestedScrollEnabled
                >
                  {/* Album Photos */}
                  <View>
                    <View className="flex-row items-center justify-between mb-3">
                      <Text
                        className={`text-sm font-nunito-bold ${primaryText}`}
                      >
                        Album photos
                      </Text>

                      <Text
                        className={`text-xs font-nunito-bold ${secondaryText}`}
                      >
                        {selectedImages.length} / {MAX_PHOTOS}
                      </Text>
                    </View>

                    {/* Add Photos */}
                    <TouchableOpacity
                      onPress={handlePickImage}
                      activeOpacity={0.85}
                      disabled={selectedImages.length >= MAX_PHOTOS}
                      className={`flex-row items-center justify-center rounded-2xl py-3 mb-3 ${
                        selectedImages.length >= MAX_PHOTOS
                          ? "bg-[#E8E0ED]"
                          : softBackground
                      }`}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={20}
                        color="#5F4A8B"
                      />

                      <Text className="text-sm font-nunito-bold text-[#5F4A8B] ml-2">
                        {selectedImages.length >= MAX_PHOTOS
                          ? "Album is full"
                          : "Add more photos"}
                      </Text>
                    </TouchableOpacity>

                    {/* Photo Preview List */}
                    {selectedImages.length > 0 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        nestedScrollEnabled
                      >
                        {selectedImages.map((imageUri, index) => (
                          <View key={`${imageUri}-${index}`} className="mr-3">
                            <Image
                              source={{ uri: imageUri }}
                              className="w-24 h-24 rounded-2xl"
                              resizeMode="cover"
                            />

                            <TouchableOpacity
                              onPress={() =>
                                handleRemoveSelectedImage(imageUri)
                              }
                              activeOpacity={0.8}
                              className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#C46C63] items-center justify-center"
                            >
                              <Ionicons
                                name="close"
                                size={15}
                                color="#FFFFFF"
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </ScrollView>
                    ) : (
                      <Text className={`text-sm font-nunito ${secondaryText}`}>
                        This album has no photos yet. Add some photos to
                        continue.
                      </Text>
                    )}
                  </View>

                  {/* Album Title */}
                  <Text
                    className={`text-sm font-nunito-bold mt-6 mb-2 ${primaryText}`}
                  >
                    Memory title
                  </Text>

                  <TextInput
                    value={memoryTitle}
                    onChangeText={setMemoryTitle}
                    placeholder="Give this moment a name..."
                    placeholderTextColor={placeholderColor}
                    returnKeyType="done"
                    className={`${inputBackground} rounded-2xl px-4 py-4 ${primaryText} font-nunito`}
                  />

                  {/* Category */}
                  <Text
                    className={`text-sm font-nunito-bold mt-6 mb-3 ${primaryText}`}
                  >
                    Whose photo is this?
                  </Text>

                  <View className="flex-row gap-3">
                    <TouchableOpacity
                      onPress={() => setMemoryCategory("my")}
                      activeOpacity={0.8}
                      className={`flex-1 rounded-2xl p-4 border ${
                        memoryCategory === "my"
                          ? "bg-[#F0EAF8] border-[#5F4A8B]"
                          : `${cardBackground} ${borderColor}`
                      }`}
                    >
                      <Ionicons
                        name="person-outline"
                        size={22}
                        color="#5F4A8B"
                      />

                      <Text
                        className={`text-sm font-nunito-bold mt-2 ${
                          memoryCategory === "my"
                            ? "text-[#39304B]"
                            : primaryText
                        }`}
                      >
                        My Photos
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setMemoryCategory("their")}
                      activeOpacity={0.8}
                      className={`flex-1 rounded-2xl p-4 border ${
                        memoryCategory === "their"
                          ? "bg-[#F0EAF8] border-[#5F4A8B]"
                          : `${cardBackground} ${borderColor}`
                      }`}
                    >
                      <Ionicons
                        name="heart-outline"
                        size={22}
                        color="#5F4A8B"
                      />

                      <Text
                        className={`text-sm font-nunito-bold mt-2 ${
                          memoryCategory === "their"
                            ? "text-[#39304B]"
                            : primaryText
                        }`}
                      >
                        Their Photos
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Save Changes */}
                  <TouchableOpacity
                    onPress={handleSaveChanges}
                    activeOpacity={0.85}
                    className="bg-[#5F4A8B] rounded-2xl py-4 items-center mt-7"
                  >
                    <Text className="text-white text-base font-nunito-bold">
                      Save Changes 💜
                    </Text>
                  </TouchableOpacity>

                  <View className="h-8" />
                </ScrollView>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Memory Viewer Modal */}
        <Modal
          visible={isViewerVisible}
          animationType="fade"
          transparent
          statusBarTranslucent
          onRequestClose={handleCloseViewer}
        >
          <View className="flex-1 bg-[#1E1928]">
            <SafeAreaView className="flex-1">
              {/* Viewer Header */}
              <View className="flex-row items-center justify-between px-5 py-3">
                <TouchableOpacity
                  onPress={handleCloseViewer}
                  activeOpacity={0.8}
                  className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
                >
                  <Ionicons name="close" size={23} color="#FFFFFF" />
                </TouchableOpacity>

                <View className="flex-1 items-center px-3">
                  <Text
                    className="text-base font-nunito-bold text-white"
                    numberOfLines={1}
                  >
                    {selectedMemory?.title}
                  </Text>

                  <Text className="text-xs font-nunito text-white/60 mt-1">
                    {selectedMemory?.date}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  {/* Edit */}
                  <TouchableOpacity
                    onPress={handleOpenEditModal}
                    activeOpacity={0.8}
                    className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
                  >
                    <Ionicons name="create-outline" size={21} color="#FFFFFF" />
                  </TouchableOpacity>

                  {/* Delete */}
                  <TouchableOpacity
                    onPress={() =>
                      selectedMemoryId && handleDeleteMemory(selectedMemoryId)
                    }
                    activeOpacity={0.8}
                    className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
                  >
                    <Ionicons name="trash-outline" size={21} color="#F08A8A" />
                  </TouchableOpacity>

                  {/* Download */}
                  <TouchableOpacity
                    onPress={handleDownloadCurrentImage}
                    disabled={isDownloading || !currentViewerImage}
                    activeOpacity={0.8}
                    className="w-10 h-10 rounded-full bg-white/10 items-center justify-center"
                  >
                    {isDownloading ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons
                        name="download-outline"
                        size={22}
                        color="#FFFFFF"
                      />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Main Photo */}
              <View className="flex-1 items-center justify-center">
                {currentViewerImage ? (
                  <Image
                    source={{
                      uri: currentViewerImage,
                    }}
                    className="w-full h-full"
                    resizeMode="contain"
                  />
                ) : (
                  <View className="items-center">
                    <Ionicons name="image-outline" size={50} color="#FFFFFF" />

                    <Text className="text-white/70 font-nunito mt-3">
                      Photo unavailable
                    </Text>
                  </View>
                )}

                {/* Previous Photo */}
                {selectedMemory && selectedMemory.images.length > 1 && (
                  <TouchableOpacity
                    onPress={handlePreviousImage}
                    activeOpacity={0.8}
                    className="absolute left-4 w-11 h-11 rounded-full bg-black/45 items-center justify-center"
                  >
                    <Ionicons name="chevron-back" size={25} color="#FFFFFF" />
                  </TouchableOpacity>
                )}

                {/* Next Photo */}
                {selectedMemory && selectedMemory.images.length > 1 && (
                  <TouchableOpacity
                    onPress={handleNextImage}
                    activeOpacity={0.8}
                    className="absolute right-4 w-11 h-11 rounded-full bg-black/45 items-center justify-center"
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={25}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Viewer Footer */}
              <View className="items-center py-5">
                <Text className="text-sm font-nunito-bold text-white">
                  {selectedMemory
                    ? `${selectedImageIndex + 1} of ${selectedMemory.images.length}`
                    : ""}
                </Text>

                {/* Photo Indicators */}
                {selectedMemory && selectedMemory.images.length > 1 && (
                  <View className="flex-row items-center justify-center mt-3">
                    {selectedMemory.images.map((_, index) => (
                      <View
                        key={index}
                        className={`mx-1 rounded-full ${
                          index === selectedImageIndex
                            ? "w-5 h-2 bg-white"
                            : "w-2 h-2 bg-white/35"
                        }`}
                      />
                    ))}
                  </View>
                )}
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

export default Memories;
