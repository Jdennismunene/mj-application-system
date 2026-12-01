import React, { useCallback, useEffect, useState } from "react";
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
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/app/context/ThemeContext";

import api from "@/services/api";
import { getAuthToken } from "@/services/auth.storage";
import { subscribeToNoteEvents } from "@/services/socket.service";

// ==================================================
// TYPES
// ==================================================

type NoteCategory = "shared" | "private";
type NoteFilter = "all" | "recent";

type Note = {
  id: string;
  title: string;
  content: string;
  visibility: "SHARED" | "PRIVATE";
  authorId: string;
  recipientId: string | null;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    fullName: string;
    profileImageUrl?: string | null;
  };
  recipient?: {
    id: string;
    fullName: string;
  } | null;
};

type NotesResponse = {
  success: boolean;
  notes: Note[];
};

type NoteResponse = {
  success: boolean;
  note: Note;
  message?: string;
};

type CurrentUserResponse = {
  success?: boolean;
  user?: {
    id: string;
    fullName: string;
  };
  id?: string;
  fullName?: string;
};

// ==================================================
// HELPERS
// ==================================================

const getNoteCategory = (note: Note): NoteCategory =>
  note.visibility === "SHARED" ? "shared" : "private";

const formatNoteDate = (date: string) => {
  const noteDate = new Date(date);

  if (Number.isNaN(noteDate.getTime())) return "";

  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (noteDate.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (noteDate.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return noteDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
};

// ==================================================
// COMPONENT
// ==================================================

const Notes = () => {
  const { isDark } = useTheme();

  const [selectedCategory, setSelectedCategory] =
    useState<NoteCategory>("shared");

  const [searchQuery, setSearchQuery] = useState("");
  const [noteFilter, setNoteFilter] = useState<NoteFilter>("all");

  const [isAddNoteVisible, setIsAddNoteVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isNoteDetailsVisible, setIsNoteDetailsVisible] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteCategory, setNoteCategory] = useState<NoteCategory>("shared");

  const [allNotes, setAllNotes] = useState<Note[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [isNotesLoaded, setIsNotesLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // ==================================================
  // THEME
  // ==================================================

  const background = isDark ? "bg-[#171414]" : "bg-[#FFF7F2]";
  const cardBackground = isDark ? "bg-[#282121]" : "bg-white";
  const modalBackground = isDark ? "bg-[#211B1D]" : "bg-[#FFF7F2]";
  const inputBackground = isDark ? "bg-[#302828]" : "bg-white";
  const softPurple = isDark ? "bg-[#30283A]" : "bg-[#F0EAF8]";

  const primaryText = isDark ? "text-[#F8E9E5]" : "text-[#39304B]";
  const secondaryText = isDark ? "text-[#BBAEB5]" : "text-[#8B8195]";
  const mutedText = isDark ? "text-[#C4B8CE]" : "text-[#8B8195]";
  const borderColor = isDark ? "border-[#514044]" : "border-[#E8E0ED]";

  // ==================================================
  // AUTHENTICATED API HEADERS
  // ==================================================

  const getHeaders = useCallback(async () => {
    const token = await getAuthToken();

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }, []);

  // ==================================================
  // LOAD NOTES
  // ==================================================

  const loadNotes = useCallback(
    async (showLoader = false) => {
      if (showLoader) {
        setIsNotesLoaded(false);
      }

      try {
        const headers = await getHeaders();

        const response = await api.get<NotesResponse>("/notes", {
          headers,
        });

        if (response.data.success) {
          setAllNotes(response.data.notes ?? []);
          setLoadError(false);
        }
      } catch (error: any) {
        console.error("Load notes error:", error?.response?.data ?? error);

        setLoadError(true);

        if (showLoader) {
          Alert.alert(
            "Loading error",
            error?.response?.data?.message ??
              error?.message ??
              "We couldn't load your notes. Please try again.",
          );
        }
      } finally {
        setIsNotesLoaded(true);
      }
    },
    [getHeaders],
  );

  // ==================================================
  // LOAD CURRENT USER
  // ==================================================

  const loadCurrentUser = useCallback(async () => {
    try {
      const headers = await getHeaders();

      const response = await api.get<CurrentUserResponse>("/auth/me", {
        headers,
      });

      const userId = response.data.user?.id ?? response.data.id ?? null;

      if (userId) {
        setCurrentUserId(userId);
      }
    } catch (error) {
      console.error("Unable to retrieve current user:", error);
    }
  }, [getHeaders]);

  // ==================================================
  // INITIAL LOAD + REAL-TIME EVENTS
  // ==================================================

  useEffect(() => {
    loadNotes(true);
    loadCurrentUser();

    const unsubscribeCreated = subscribeToNoteEvents("notes:created", () => {
      loadNotes();
    });

    const unsubscribeUpdated = subscribeToNoteEvents("notes:updated", () => {
      loadNotes();
    });

    const unsubscribeDeleted = subscribeToNoteEvents("notes:deleted", () => {
      loadNotes();
    });

    return () => {
      unsubscribeCreated();
      unsubscribeUpdated();
      unsubscribeDeleted();
    };
  }, [loadNotes, loadCurrentUser]);

  // ==================================================
  // NOTE ACTIONS
  // ==================================================

  const handleAddNote = () => {
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteCategory("shared");
    setIsAddNoteVisible(true);
  };

  const handleCloseAddNote = () => {
    if (isSaving) return;
    setIsAddNoteVisible(false);
  };

  const handleOpenNote = (note: Note) => {
    setSelectedNote(note);
    setIsNoteDetailsVisible(true);
  };

  const handleEditNote = () => {
    if (!selectedNote) return;

    if (currentUserId && selectedNote.authorId !== currentUserId) {
      Alert.alert(
        "Read-only note",
        "Only the person who created this note can edit it.",
      );
      return;
    }

    setEditingNoteId(selectedNote.id);
    setNoteTitle(selectedNote.title);
    setNoteContent(selectedNote.content);
    setNoteCategory(getNoteCategory(selectedNote));

    setIsNoteDetailsVisible(false);
    setIsAddNoteVisible(true);
  };

  const handleCloseNoteDetails = () => {
    setIsNoteDetailsVisible(false);
    setSelectedNote(null);
  };

  // ==================================================
  // DELETE NOTE
  // ==================================================

  const handleDeleteNote = () => {
    if (!selectedNote) return;

    if (currentUserId && selectedNote.authorId !== currentUserId) {
      Alert.alert(
        "Read-only note",
        "Only the person who created this note can delete it.",
      );
      return;
    }

    Alert.alert(
      "Delete Note",
      `Are you sure you want to delete "${selectedNote.title}"? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const headers = await getHeaders();

              await api.delete(`/notes/${selectedNote.id}`, {
                headers,
              });

              setAllNotes((previous) =>
                previous.filter((note) => note.id !== selectedNote.id),
              );

              setIsNoteDetailsVisible(false);
              setSelectedNote(null);

              Alert.alert(
                "Note deleted",
                "Your note has been deleted successfully.",
              );
            } catch (error: any) {
              console.error("Delete note error:", error);

              Alert.alert(
                "Delete failed",
                error?.response?.data?.message ??
                  "We couldn't delete your note. Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  // ==================================================
  // SAVE / UPDATE NOTE
  // ==================================================

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) {
      Alert.alert("Missing title", "Please enter a title for your note.");
      return;
    }

    if (!noteContent.trim()) {
      Alert.alert("Empty note", "Please write something in your note.");
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const headers = await getHeaders();

      const payload = {
        title: noteTitle.trim(),
        content: noteContent.trim(),
        visibility: noteCategory === "shared" ? "SHARED" : "PRIVATE",
      };

      if (editingNoteId) {
        const response = await api.patch<NoteResponse>(
          `/notes/${editingNoteId}`,
          {
            title: payload.title,
            content: payload.content,
          },
          { headers },
        );

        const updatedNote = response.data.note;

        setAllNotes((previous) =>
          previous.map((note) =>
            note.id === editingNoteId ? updatedNote : note,
          ),
        );

        setSelectedCategory(getNoteCategory(updatedNote));

        Alert.alert(
          "Note updated 💜",
          "Your note has been updated successfully!",
        );
      } else {
        const response = await api.post<NoteResponse>("/notes", payload, {
          headers,
        });

        const newNote = response.data.note;

        setAllNotes((previous) => [
          newNote,
          ...previous.filter((note) => note.id !== newNote.id),
        ]);

        setSelectedCategory(getNoteCategory(newNote));

        Alert.alert(
          "Note saved 💜",
          newNote.visibility === "SHARED"
            ? "Your shared note has been added!"
            : "Your private note has been saved!",
        );
      }

      setNoteTitle("");
      setNoteContent("");
      setNoteCategory("shared");
      setEditingNoteId(null);
      setIsAddNoteVisible(false);
    } catch (error: any) {
      console.error("Save note error:", error?.response?.data ?? error);

      Alert.alert(
        "Saving failed",
        error?.response?.data?.message ??
          error?.message ??
          "Your note couldn't be saved. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ==================================================
  // FILTER NOTES
  // ==================================================

  const matchingNotes = allNotes
    .filter((note) => getNoteCategory(note) === selectedCategory)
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
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
          )
          .slice(0, 3)
      : matchingNotes;

  const canEditSelectedNote =
    !!selectedNote &&
    (!currentUserId || selectedNote.authorId === currentUserId);

  // ==================================================
  // UI
  // ==================================================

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
                onPress={() => setSelectedCategory("shared")}
                activeOpacity={0.8}
                className={`flex-1 flex-row items-center justify-center py-3 rounded-xl ${
                  selectedCategory === "shared"
                    ? "bg-[#5F4A8B]"
                    : "bg-transparent"
                }`}
              >
                <Ionicons
                  name="heart"
                  size={16}
                  color={
                    selectedCategory === "shared"
                      ? "#FFFFFF"
                      : isDark
                        ? "#C4B8CE"
                        : "#8B8195"
                  }
                />

                <Text
                  className={`ml-2 text-sm font-nunito-bold ${
                    selectedCategory === "shared" ? "text-white" : mutedText
                  }`}
                >
                  Shared Notes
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

          {/* Search */}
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

          {/* Filters */}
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

          {/* Description */}
          <View className="mx-5 mt-5">
            <Text className={`text-xl font-nunito-bold ${primaryText}`}>
              {selectedCategory === "shared"
                ? "Little notes for both of you 💌"
                : "My personal space 🔒"}
            </Text>

            <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
              {selectedCategory === "shared"
                ? "Messages and memories shared between you."
                : "Thoughts and reminders just for yourself."}
            </Text>
          </View>

          {/* Notes List */}
          <View className="mx-5 mt-5">
            {!isNotesLoaded ? (
              <View className="items-center py-14">
                <ActivityIndicator size="large" color="#5F4A8B" />
                <Text className={`text-sm font-nunito mt-3 ${secondaryText}`}>
                  Loading your notes...
                </Text>
              </View>
            ) : loadError && allNotes.length === 0 ? (
              <View className="items-center py-12">
                <Ionicons
                  name="cloud-offline-outline"
                  size={42}
                  color="#A69BAE"
                />

                <Text
                  className={`text-base font-nunito-bold mt-3 ${primaryText}`}
                >
                  Couldn't load your notes
                </Text>

                <Text
                  className={`text-sm font-nunito mt-1 text-center ${secondaryText}`}
                >
                  Check your connection and try again.
                </Text>

                <TouchableOpacity
                  onPress={() => loadNotes(true)}
                  className="bg-[#5F4A8B] rounded-full px-6 py-3 mt-4"
                >
                  <Text className="text-white font-nunito-bold">Try again</Text>
                </TouchableOpacity>
              </View>
            ) : filteredNotes.length === 0 ? (
              <View className="items-center py-12">
                <Ionicons
                  name="document-text-outline"
                  size={42}
                  color="#A69BAE"
                />

                <Text
                  className={`text-base font-nunito-bold mt-3 ${primaryText}`}
                >
                  {searchQuery ? "No notes found" : "No notes yet"}
                </Text>

                <Text
                  className={`text-sm font-nunito mt-1 text-center ${secondaryText}`}
                >
                  {searchQuery
                    ? "Try another search or clear your filters."
                    : selectedCategory === "shared"
                      ? "Create a shared note to get started."
                      : "Your private thoughts will appear here."}
                </Text>
              </View>
            ) : (
              filteredNotes.map((note) => {
                const isShared = note.visibility === "SHARED";
                const isMine =
                  !currentUserId || note.authorId === currentUserId;

                const icon = isShared ? "heart" : "lock-closed";
                const color = isShared ? "#F0EAF8" : "#E3F0E7";

                return (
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
                        style={{ backgroundColor: color }}
                      >
                        <Ionicons name={icon} size={20} color="#5F4A8B" />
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
                            {formatNoteDate(note.updatedAt)}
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
                            name={isShared ? "heart" : "lock-closed"}
                            size={13}
                            color="#C46C63"
                          />

                          <Text className="text-xs font-nunito text-[#C46C63] ml-1">
                            {isShared
                              ? isMine
                                ? "Shared with your friend"
                                : `From ${note.author?.fullName ?? "your friend"}`
                              : "Only visible to me"}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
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
                <View className="flex-row items-center justify-between">
                  <View
                    className="w-12 h-12 rounded-2xl items-center justify-center"
                    style={{
                      backgroundColor:
                        getNoteCategory(selectedNote) === "shared"
                          ? "#F0EAF8"
                          : "#E3F0E7",
                    }}
                  >
                    <Ionicons
                      name={
                        getNoteCategory(selectedNote) === "shared"
                          ? "heart"
                          : "lock-closed"
                      }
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

                <Text
                  className={`text-2xl font-nunito-bold mt-5 ${primaryText}`}
                >
                  {selectedNote.title}
                </Text>

                <View className="flex-row items-center mt-3">
                  <Ionicons name="calendar-outline" size={14} color="#A69BAE" />

                  <Text className="text-xs font-nunito text-[#A69BAE] ml-1">
                    {formatNoteDate(selectedNote.createdAt)}
                  </Text>

                  <View className="w-1 h-1 rounded-full bg-[#C4B9CC] mx-3" />

                  <Ionicons
                    name={
                      getNoteCategory(selectedNote) === "shared"
                        ? "heart"
                        : "lock-closed"
                    }
                    size={13}
                    color="#C46C63"
                  />

                  <Text className="text-xs font-nunito text-[#C46C63] ml-1">
                    {getNoteCategory(selectedNote) === "shared"
                      ? "Shared note"
                      : "Private note"}
                  </Text>
                </View>

                <View
                  className={`h-px my-5 ${
                    isDark ? "bg-[#514044]" : "bg-[#E8E0ED]"
                  }`}
                />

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

                {canEditSelectedNote ? (
                  <View className="flex-row gap-3 mt-7">
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleEditNote}
                      className={`flex-1 flex-row items-center justify-center rounded-2xl py-4 ${softPurple}`}
                    >
                      <Ionicons
                        name="create-outline"
                        size={19}
                        color="#5F4A8B"
                      />

                      <Text className="text-sm font-nunito-bold text-[#5F4A8B] ml-2">
                        Edit
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleDeleteNote}
                      className="flex-1 flex-row items-center justify-center bg-[#FBE5E2] rounded-2xl py-4"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={19}
                        color="#C46C63"
                      />

                      <Text className="text-sm font-nunito-bold text-[#C46C63] ml-2">
                        Delete
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text
                    className={`text-center text-xs font-nunito mt-6 ${secondaryText}`}
                  >
                    This note was shared with you. Only its author can edit or
                    delete it.
                  </Text>
                )}
              </View>
            )}
          </View>
        </Modal>

        {/* Add / Edit Note Modal */}
        <Modal
          visible={isAddNoteVisible}
          animationType="slide"
          transparent
          statusBarTranslucent
          onRequestClose={handleCloseAddNote}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
          >
            <View className="flex-1 justify-end">
              <TouchableOpacity
                activeOpacity={1}
                onPress={handleCloseAddNote}
                className="absolute inset-0 bg-black/40"
              />

              <View
                className={`${modalBackground} rounded-t-[30px] overflow-hidden`}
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
                      {editingNoteId ? "Edit Note" : "Write a Note"}
                    </Text>

                    <Text
                      className={`text-sm font-nunito mt-1 ${secondaryText}`}
                    >
                      A little thought to keep close ✿
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={handleCloseAddNote}
                    disabled={isSaving}
                    className={`w-10 h-10 rounded-full ${softPurple} items-center justify-center ml-3`}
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
                  {/* Title */}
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
                    blurOnSubmit={false}
                    onSubmitEditing={() => {
                      // Move focus to the note content field.
                    }}
                    className={`${inputBackground} rounded-2xl px-4 py-4 ${primaryText} font-nunito mb-5`}
                  />

                  {/* Content */}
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

                  {/* Visibility */}
                  <Text
                    className={`text-sm font-nunito-bold mb-3 ${primaryText}`}
                  >
                    Who can see this note?
                  </Text>

                  <View className="flex-row gap-3 mb-6">
                    <TouchableOpacity
                      onPress={() => setNoteCategory("shared")}
                      activeOpacity={0.8}
                      className={`flex-1 rounded-2xl p-3 border ${
                        noteCategory === "shared"
                          ? "bg-[#F0EAF8] border-[#5F4A8B]"
                          : `${cardBackground} ${borderColor}`
                      }`}
                    >
                      <Ionicons name="heart" size={22} color="#5F4A8B" />

                      <Text className="text-sm font-nunito-bold mt-2 text-[#39304B]">
                        Shared Note
                      </Text>

                      <Text className="text-xs font-nunito mt-1 text-[#8B8195]">
                        Visible to both of you
                      </Text>

                      {noteCategory === "shared" && (
                        <View className="absolute top-3 right-3">
                          <Ionicons
                            name="checkmark-circle"
                            size={17}
                            color="#5F4A8B"
                          />
                        </View>
                      )}
                    </TouchableOpacity>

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

                      <Text className="text-sm font-nunito-bold mt-2 text-[#39304B]">
                        My Private Notes
                      </Text>

                      <Text className="text-xs font-nunito mt-1 text-[#8B8195]">
                        Only visible to me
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

                  {/* Save */}
                  <TouchableOpacity
                    onPress={handleSaveNote}
                    disabled={isSaving}
                    activeOpacity={0.85}
                    className={`bg-[#5F4A8B] rounded-2xl py-4 items-center ${
                      isSaving ? "opacity-70" : ""
                    }`}
                  >
                    {isSaving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="text-white text-base font-nunito-bold">
                        {editingNoteId ? "Update Note" : "Save Note"}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <View className="h-8" />
                </ScrollView>
              </View>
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
