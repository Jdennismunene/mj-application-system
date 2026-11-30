import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/app/context/ThemeContext";

type NoteCategory = "njambi" | "private";
type NoteFilter = "all" | "recent";

type Note = {
  id: string;
  title: string;
  content: string;
  date: string;
  createdAt?: number;
  category: NoteCategory;
  icon: string;
  color: string;
};

const NOTES_STORAGE_KEY = "@mj_notes";

const INITIAL_NOTES: Note[] = [
  {
    id: "1",
    title: "A little reminder 💜",
    content:
      "I just wanted to remind you that you are one of the most special people in my life. Thank you for being you.",
    date: "Today",
    category: "njambi",
    icon: "heart",
    color: "#FBE5E2",
  },
  {
    id: "2",
    title: "Our little memory",
    content:
      "Remember that day we spent laughing about absolutely nothing? Those are the moments I never want to forget.",
    date: "Yesterday",
    category: "njambi",
    icon: "images",
    color: "#F0EAF8",
  },
  {
    id: "3",
    title: "For a difficult day",
    content:
      "If today feels heavy, remember that you don't have to figure everything out at once. I'm always cheering for you.",
    date: "Nov 18",
    category: "njambi",
    icon: "sunny",
    color: "#FFF0D5",
  },
  {
    id: "4",
    title: "Things I want to remember",
    content:
      "Keep appreciating the little moments. They are often the ones that matter most.",
    date: "Today",
    category: "private",
    icon: "book",
    color: "#E3F0E7",
  },
  {
    id: "5",
    title: "My personal thoughts",
    content:
      "Take things one day at a time. Keep growing, stay kind, and believe in yourself.",
    date: "Yesterday",
    category: "private",
    icon: "lock-closed",
    color: "#F0EAF8",
  },
];

const Notes = () => {
  const { isDark } = useTheme();

  const [selectedCategory, setSelectedCategory] =
    useState<NoteCategory>("njambi");

  const [searchQuery, setSearchQuery] = useState("");
  const [noteFilter, setNoteFilter] = useState<NoteFilter>("all");

  const [isAddNoteVisible, setIsAddNoteVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isNoteDetailsVisible, setIsNoteDetailsVisible] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCategory, setNoteCategory] = useState<NoteCategory>("njambi");

  const [allNotes, setAllNotes] = useState<Note[]>(INITIAL_NOTES);
  const [isNotesLoaded, setIsNotesLoaded] = useState(false);

  const background = isDark ? "bg-[#171414]" : "bg-[#FFF7F2]";
  const cardBackground = isDark ? "bg-[#282121]" : "bg-white";
  const modalBackground = isDark ? "bg-[#211B1D]" : "bg-[#FFF7F2]";
  const inputBackground = isDark ? "bg-[#302828]" : "bg-white";
  const softPurple = isDark ? "bg-[#30283A]" : "bg-[#F0EAF8]";

  const primaryText = isDark ? "text-[#F8E9E5]" : "text-[#39304B]";

  const secondaryText = isDark ? "text-[#BBAEB5]" : "text-[#8B8195]";

  const mutedText = isDark ? "text-[#C4B8CE]" : "text-[#8B8195]";

  const borderColor = isDark ? "border-[#514044]" : "border-[#E8E0ED]";

  // Load notes from AsyncStorage.
  useEffect(() => {
    const loadNotes = async () => {
      try {
        const storedNotes = await AsyncStorage.getItem(NOTES_STORAGE_KEY);

        if (storedNotes !== null) {
          const parsedNotes: Note[] = JSON.parse(storedNotes);

          const notesWithTimestamps = parsedNotes.map((note, index) => ({
            ...note,
            createdAt:
              note.createdAt ??
              Date.now() - (parsedNotes.length - index) * 1000,
          }));

          setAllNotes(notesWithTimestamps);

          // Save the timestamps so they are retained.
          await AsyncStorage.setItem(
            NOTES_STORAGE_KEY,
            JSON.stringify(notesWithTimestamps),
          );
        } else {
          const initialNotes = INITIAL_NOTES.map((note, index) => ({
            ...note,
            createdAt: Date.now() - (INITIAL_NOTES.length - index) * 1000,
          }));

          await AsyncStorage.setItem(
            NOTES_STORAGE_KEY,
            JSON.stringify(initialNotes),
          );

          setAllNotes(initialNotes);
        }
      } catch (error) {
        console.error("Error loading notes:", error);

        Alert.alert(
          "Loading error",
          "We couldn't load your saved notes. Please try again.",
        );
      } finally {
        setIsNotesLoaded(true);
      }
    };

    loadNotes();
  }, []);

  const handleAddNote = () => {
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteCategory("njambi");
    setIsAddNoteVisible(true);
  };

  const handleCloseAddNote = () => {
    setIsAddNoteVisible(false);
  };

  const handleOpenNote = (note: Note) => {
    setSelectedNote(note);
    setIsNoteDetailsVisible(true);
  };

  const handleEditNote = () => {
    if (!selectedNote) return;

    setEditingNoteId(selectedNote.id);
    setNoteTitle(selectedNote.title);
    setNoteContent(selectedNote.content);
    setNoteCategory(selectedNote.category);

    setIsNoteDetailsVisible(false);
    setIsAddNoteVisible(true);
  };

  const handleCloseNoteDetails = () => {
    setIsNoteDetailsVisible(false);
    setSelectedNote(null);
  };

  const handleDeleteNote = () => {
    if (!selectedNote) return;

    Alert.alert(
      "Delete Note",
      `Are you sure you want to delete "${selectedNote.title}"? This action cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const updatedNotes = allNotes.filter(
              (note) => note.id !== selectedNote.id,
            );

            try {
              await AsyncStorage.setItem(
                NOTES_STORAGE_KEY,
                JSON.stringify(updatedNotes),
              );

              setAllNotes(updatedNotes);
              setIsNoteDetailsVisible(false);
              setSelectedNote(null);

              Alert.alert(
                "Note deleted",
                "Your note has been deleted successfully.",
              );
            } catch (error) {
              console.error("Error deleting note:", error);

              Alert.alert(
                "Delete failed",
                "We couldn't delete your note. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) {
      Alert.alert("Missing title", "Please enter a title for your note.");
      return;
    }

    if (!noteContent.trim()) {
      Alert.alert("Empty note", "Please write something in your note.");
      return;
    }

    if (!isNotesLoaded) {
      Alert.alert("Please wait", "Your notes are still loading.");
      return;
    }

    let updatedNotes: Note[];
    let successMessage: string;

    if (editingNoteId) {
      updatedNotes = allNotes.map((note) =>
        note.id === editingNoteId
          ? {
              ...note,
              title: noteTitle.trim(),
              content: noteContent.trim(),
              category: noteCategory,
              icon: noteCategory === "njambi" ? "heart" : "lock-closed",
              color: noteCategory === "njambi" ? "#F0EAF8" : "#E3F0E7",
            }
          : note,
      );

      successMessage = "Your note has been updated successfully!";
    } else {
      const newNote: Note = {
        id: Date.now().toString(),
        title: noteTitle.trim(),
        content: noteContent.trim(),
        date: "Just now",
        createdAt: Date.now(),
        category: noteCategory,
        icon: noteCategory === "njambi" ? "heart" : "lock-closed",
        color: noteCategory === "njambi" ? "#F0EAF8" : "#E3F0E7",
      };

      updatedNotes = [newNote, ...allNotes];

      successMessage =
        noteCategory === "njambi"
          ? "Your note for Njambi has been added!"
          : "Your private note has been saved!";
    }

    try {
      await AsyncStorage.setItem(
        NOTES_STORAGE_KEY,
        JSON.stringify(updatedNotes),
      );

      setAllNotes(updatedNotes);
      setSelectedCategory(noteCategory);

      setNoteTitle("");
      setNoteContent("");
      setNoteCategory("njambi");
      setEditingNoteId(null);

      setIsAddNoteVisible(false);

      Alert.alert(
        editingNoteId ? "Note updated 💜" : "Note saved 💜",
        successMessage,
      );
    } catch (error) {
      console.error("Error saving note:", error);

      Alert.alert(
        "Saving failed",
        "Your note couldn't be saved. Please try again.",
      );
    }
  };

  const matchingNotes = allNotes
    .filter((note) => note.category === selectedCategory)
    .filter((note) => {
      const query = searchQuery.trim().toLowerCase();

      if (!query) return true;

      return (
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
      );
    });

  const filteredNotes =
    noteFilter === "recent"
      ? [...matchingNotes]
          .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
          .slice(0, 3)
      : matchingNotes;

  return (
    <SafeAreaView className={`flex-1 ${background}`}>
      <View className="flex-1">
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: 8,
            paddingBottom: 130,
          }}
          showsVerticalScrollIndicator={false}
          bounces
          overScrollMode="never"
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between mx-5 mt-2">
            <View>
              <View className="flex-row items-center gap-1">
                <Text className={`text-3xl font-nunito-bold ${primaryText}`}>
                  Notes
                </Text>
                <Text className="text-xl">✿</Text>
              </View>

              <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
                Little thoughts, lovely memories
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleAddNote}
              activeOpacity={0.8}
              className="bg-[#51416D] w-11 h-11 rounded-full items-center justify-center"
            >
              <Ionicons name="add" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Category Selector */}
          <View className="mx-5 mt-7">
            <View className={`flex-row rounded-2xl p-1.5 ${softPurple}`}>
              <TouchableOpacity
                onPress={() => setSelectedCategory("njambi")}
                activeOpacity={0.8}
                className={`flex-1 flex-row items-center justify-center py-3 rounded-xl ${
                  selectedCategory === "njambi"
                    ? "bg-[#5F4A8B]"
                    : "bg-transparent"
                }`}
              >
                <Ionicons
                  name="heart"
                  size={16}
                  color={
                    selectedCategory === "njambi"
                      ? "#FFFFFF"
                      : isDark
                        ? "#C4B8CE"
                        : "#8B8195"
                  }
                />

                <Text
                  className={`ml-2 text-sm font-nunito-bold ${
                    selectedCategory === "njambi" ? "text-white" : mutedText
                  }`}
                >
                  For Njambi
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedCategory("private")}
                activeOpacity={0.8}
                className={`flex-1 flex-row items-center justify-center py-3 rounded-xl ${
                  selectedCategory === "private"
                    ? "bg-[#5F4A8B]"
                    : "bg-transparent"
                }`}
              >
                <Ionicons
                  name="lock-closed"
                  size={15}
                  color={
                    selectedCategory === "private"
                      ? "#FFFFFF"
                      : isDark
                        ? "#C4B8CE"
                        : "#8B8195"
                  }
                />

                <Text
                  className={`ml-2 text-sm font-nunito-bold ${
                    selectedCategory === "private" ? "text-white" : mutedText
                  }`}
                >
                  My Notes
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Bar */}
          <View className="mx-5 mt-5">
            <View
              className={`flex-row items-center rounded-2xl px-4 py-3.5 border ${inputBackground} ${borderColor}`}
            >
              <Ionicons name="search" size={20} color="#A69BAE" />

              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search your little memories..."
                placeholderTextColor="#A69BAE"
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

          {/* Note Filters */}
          <View className="flex-row mx-5 mt-4 gap-2">
            <TouchableOpacity
              onPress={() => setNoteFilter("all")}
              activeOpacity={0.8}
              className={`px-4 py-2 rounded-full ${
                noteFilter === "all" ? "bg-[#5F4A8B]" : softPurple
              }`}
            >
              <Text
                className={`text-xs font-nunito-bold ${
                  noteFilter === "all" ? "text-white" : mutedText
                }`}
              >
                All Notes
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setNoteFilter("recent")}
              activeOpacity={0.8}
              className={`px-4 py-2 rounded-full ${
                noteFilter === "recent" ? "bg-[#5F4A8B]" : softPurple
              }`}
            >
              <Text
                className={`text-xs font-nunito-bold ${
                  noteFilter === "recent" ? "text-white" : mutedText
                }`}
              >
                Recent
              </Text>
            </TouchableOpacity>
          </View>

          {/* Category Description */}
          <View className="mx-5 mt-5">
            <Text className={`text-xl font-nunito-bold ${primaryText}`}>
              {selectedCategory === "njambi"
                ? "Little notes for her 💌"
                : "My personal space 🔒"}
            </Text>

            <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
              {selectedCategory === "njambi"
                ? "Messages and memories I want Njambi to see."
                : "Thoughts and reminders just for myself."}
            </Text>
          </View>

          {/* Notes List */}
          <View className="mx-5 mt-5">
            {filteredNotes.length === 0 ? (
              <View className="items-center py-12">
                <Ionicons name="search-outline" size={42} color="#A69BAE" />

                <Text
                  className={`text-base font-nunito-bold mt-3 ${primaryText}`}
                >
                  No notes found
                </Text>

                <Text
                  className={`text-sm font-nunito mt-1 text-center ${secondaryText}`}
                >
                  Try another search or clear your filters.
                </Text>
              </View>
            ) : (
              filteredNotes.map((note) => (
                <TouchableOpacity
                  onPress={() => handleOpenNote(note)}
                  key={note.id}
                  activeOpacity={0.85}
                  className={`${cardBackground} rounded-3xl p-4 mb-4`}
                  style={{
                    shadowColor: "#39304B",
                    shadowOpacity: isDark ? 0.15 : 0.06,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: 2,
                  }}
                >
                  <View className="flex-row items-start">
                    <View
                      className="w-11 h-11 rounded-2xl items-center justify-center"
                      style={{ backgroundColor: note.color }}
                    >
                      <Ionicons
                        name={note.icon as any}
                        size={20}
                        color="#5F4A8B"
                      />
                    </View>

                    <View className="flex-1 ml-3">
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`flex-1 text-base font-nunito-bold ${primaryText}`}
                          numberOfLines={1}
                        >
                          {note.title}
                        </Text>

                        <Text className="text-xs font-nunito text-[#A69BAE] ml-2">
                          {note.date}
                        </Text>
                      </View>

                      <Text
                        className={`text-sm font-nunito mt-2 leading-5 ${secondaryText}`}
                        numberOfLines={3}
                      >
                        {note.content}
                      </Text>

                      <View className="flex-row items-center mt-3">
                        <Ionicons
                          name={
                            selectedCategory === "njambi"
                              ? "heart"
                              : "lock-closed"
                          }
                          size={13}
                          color="#C46C63"
                        />

                        <Text className="text-xs font-nunito text-[#C46C63] ml-1">
                          {selectedCategory === "njambi"
                            ? "Shared with Njambi"
                            : "Only visible to me"}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>

        {/* Note Details Modal */}
        <Modal
          visible={isNoteDetailsVisible}
          animationType="fade"
          transparent
          statusBarTranslucent
          onRequestClose={handleCloseNoteDetails}
        >
          <View className="flex-1 justify-center bg-black/40 px-5">
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleCloseNoteDetails}
              className="absolute inset-0"
            />

            {selectedNote && (
              <View className={`${modalBackground} rounded-[30px] p-5`}>
                {/* Header */}
                <View className="flex-row items-center justify-between">
                  <View
                    className="w-12 h-12 rounded-2xl items-center justify-center"
                    style={{
                      backgroundColor: selectedNote.color,
                    }}
                  >
                    <Ionicons
                      name={selectedNote.icon as any}
                      size={23}
                      color="#5F4A8B"
                    />
                  </View>

                  <TouchableOpacity
                    onPress={handleCloseNoteDetails}
                    className={`w-10 h-10 rounded-full ${softPurple} items-center justify-center`}
                  >
                    <Ionicons name="close" size={22} color="#5F4A8B" />
                  </TouchableOpacity>
                </View>

                {/* Note Title */}
                <Text
                  className={`text-2xl font-nunito-bold mt-5 ${primaryText}`}
                >
                  {selectedNote.title}
                </Text>

                {/* Date and Category */}
                <View className="flex-row items-center mt-3">
                  <Ionicons name="calendar-outline" size={14} color="#A69BAE" />

                  <Text className="text-xs font-nunito text-[#A69BAE] ml-1">
                    {selectedNote.date}
                  </Text>

                  <View className="w-1 h-1 rounded-full bg-[#C4B9CC] mx-3" />

                  <Ionicons
                    name={
                      selectedNote.category === "njambi"
                        ? "heart"
                        : "lock-closed"
                    }
                    size={13}
                    color="#C46C63"
                  />

                  <Text className="text-xs font-nunito text-[#C46C63] ml-1">
                    {selectedNote.category === "njambi"
                      ? "For Njambi"
                      : "Private note"}
                  </Text>
                </View>

                {/* Divider */}
                <View
                  className={`h-px my-5 ${
                    isDark ? "bg-[#514044]" : "bg-[#E8E0ED]"
                  }`}
                />

                {/* Full Note Content */}
                <ScrollView
                  style={{ maxHeight: 280 }}
                  showsVerticalScrollIndicator={false}
                >
                  <Text
                    className={`text-base font-nunito leading-7 ${
                      isDark ? "text-[#D8C9CE]" : "text-[#5C5368]"
                    }`}
                  >
                    {selectedNote.content}
                  </Text>
                </ScrollView>

                {/* Action Buttons */}
                <View className="flex-row gap-3 mt-7">
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleEditNote}
                    className={`flex-1 flex-row items-center justify-center rounded-2xl py-4 ${softPurple}`}
                  >
                    <Ionicons name="create-outline" size={19} color="#5F4A8B" />

                    <Text className="text-sm font-nunito-bold text-[#5F4A8B] ml-2">
                      Edit
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleDeleteNote}
                    className="flex-1 flex-row items-center justify-center bg-[#FBE5E2] rounded-2xl py-4"
                  >
                    <Ionicons name="trash-outline" size={19} color="#C46C63" />

                    <Text className="text-sm font-nunito-bold text-[#C46C63] ml-2">
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </Modal>

        {/* Add Note Modal */}
        <Modal
          visible={isAddNoteVisible}
          animationType="slide"
          transparent
          statusBarTranslucent
          onRequestClose={handleCloseAddNote}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1 justify-end"
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleCloseAddNote}
              className="absolute inset-0 bg-black/40"
            />

            <View
              className={`${modalBackground} rounded-t-[30px] overflow-hidden`}
              style={{
                maxHeight: "90%",
                minHeight: "55%",
              }}
            >
              {/* Modal Header */}
              <View
                className={`flex-row items-center justify-between px-5 pt-5 pb-4 border-b ${borderColor}`}
              >
                <View className="flex-1">
                  <Text className={`text-2xl font-nunito-bold ${primaryText}`}>
                    {editingNoteId ? "Edit Note" : "Write a Note"}
                  </Text>

                  <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
                    A little thought to keep close ✿
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={handleCloseAddNote}
                  activeOpacity={0.8}
                  className={`w-10 h-10 rounded-full ${softPurple} items-center justify-center ml-3`}
                >
                  <Ionicons name="close" size={22} color="#5F4A8B" />
                </TouchableOpacity>
              </View>

              {/* Scrollable Modal Content */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingTop: 20,
                  paddingBottom: 24,
                  flexGrow: 1,
                }}
              >
                <Text
                  className={`text-sm font-nunito-bold mb-2 ${primaryText}`}
                >
                  Note title
                </Text>

                <TextInput
                  value={noteTitle}
                  onChangeText={setNoteTitle}
                  placeholder="Give your note a title..."
                  placeholderTextColor="#A69BAE"
                  returnKeyType="next"
                  className={`${inputBackground} rounded-2xl px-4 py-4 ${primaryText} font-nunito mb-5`}
                />

                <Text
                  className={`text-sm font-nunito-bold mb-2 ${primaryText}`}
                >
                  Your note
                </Text>

                <TextInput
                  value={noteContent}
                  onChangeText={setNoteContent}
                  placeholder="Write something from your heart..."
                  placeholderTextColor="#A69BAE"
                  multiline
                  textAlignVertical="top"
                  className={`${inputBackground} rounded-2xl px-4 py-4 ${primaryText} font-nunito mb-5`}
                  style={{
                    minHeight: 130,
                    maxHeight: 200,
                  }}
                />

                <Text
                  className={`text-sm font-nunito-bold mb-3 ${primaryText}`}
                >
                  Who can see this note?
                </Text>

                <View className="flex-row gap-3 mb-6">
                  {/* For Njambi */}
                  <TouchableOpacity
                    onPress={() => setNoteCategory("njambi")}
                    activeOpacity={0.8}
                    className={`flex-1 rounded-2xl p-3 border ${
                      noteCategory === "njambi"
                        ? "bg-[#F0EAF8] border-[#5F4A8B]"
                        : `${cardBackground} ${borderColor}`
                    }`}
                  >
                    <Ionicons name="heart" size={22} color="#5F4A8B" />

                    <Text
                      className={`text-sm font-nunito-bold mt-2 ${primaryText}`}
                    >
                      For Njambi
                    </Text>

                    <Text
                      className={`text-xs font-nunito mt-1 ${secondaryText}`}
                    >
                      A note to share
                    </Text>

                    {noteCategory === "njambi" && (
                      <View className="absolute top-3 right-3">
                        <Ionicons
                          name="checkmark-circle"
                          size={17}
                          color="#5F4A8B"
                        />
                      </View>
                    )}
                  </TouchableOpacity>

                  {/* Private Note */}
                  <TouchableOpacity
                    onPress={() => setNoteCategory("private")}
                    activeOpacity={0.8}
                    className={`flex-1 rounded-2xl p-3 border ${
                      noteCategory === "private"
                        ? "bg-[#E3F0E7] border-[#5F8D37]"
                        : `${cardBackground} ${borderColor}`
                    }`}
                  >
                    <Ionicons name="lock-closed" size={22} color="#5F8D37" />

                    <Text
                      className={`text-sm font-nunito-bold mt-2 ${primaryText}`}
                    >
                      My Private Notes
                    </Text>

                    <Text
                      className={`text-xs font-nunito mt-1 ${secondaryText}`}
                    >
                      Only for me
                    </Text>

                    {noteCategory === "private" && (
                      <View className="absolute top-3 right-3">
                        <Ionicons
                          name="checkmark-circle"
                          size={17}
                          color="#5F8D37"
                        />
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  onPress={handleSaveNote}
                  activeOpacity={0.85}
                  className="bg-[#5F4A8B] rounded-2xl py-4 items-center"
                >
                  <Text className="text-white text-base font-nunito-bold">
                    {editingNoteId ? "Update Note" : "Save Note"}
                  </Text>
                </TouchableOpacity>

                <View className="h-3" />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Floating Add Button */}
        <TouchableOpacity
          onPress={handleAddNote}
          activeOpacity={0.85}
          className="absolute bottom-28 right-5 flex-row items-center bg-[#5F4A8B] rounded-full px-5 py-4"
          style={{
            shadowColor: "#39304B",
            shadowOpacity: 0.2,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}
        >
          <Ionicons name="add" size={23} color="#FFFFFF" />

          <Text className="text-white text-sm font-nunito-bold ml-2">
            Add Note
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Notes;
