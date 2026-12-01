import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StatusBar,
  Modal,
  Animated,
  PanResponder,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/app/context/ThemeContext";
import api from "@/services/api";
import { getAuthToken } from "@/services/auth.storage";

import {
  connectSocket,
  getSocketUserId,
  listenForNewMessages,
  listenForSentMessages,
  listenForUpdatedMessages,
  listenForDeletedMessages,
  listenForMessageErrors,
  listenForInitialPresence,
  listenForPresenceUpdates,
  sendMessage as sendSocketMessage,
  editMessage as editSocketMessage,
  deleteMessage as deleteSocketMessage,
  type ChatMessage,
  type UserPresence,
} from "@/services/socket.service";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type Message = {
  id: string;
  text: string;
  time: string;
  createdAt?: string;
  sender: "me" | "them";
  isDeleted?: boolean;
  editedAt?: string | null;
  replyTo?: {
    id: string;
    text: string;
    sender: "me" | "them";
  };
};

type ConversationPartner = {
  id: string;
  phone: string;
  fullName: string | null;
  username: string | null;
  profileImageUrl: string | null;
  bio: string | null;
};

type MessageBubbleProps = {
  item: Message;
  isDark: boolean;
  partnerName: string;
  onOptions: (item: Message) => void;
  onReply: (item: Message) => void;
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatMessageTime = (dateString: string) =>
  new Date(dateString).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const toChatMessage = (
  message: ChatMessage,
  currentUserId: string,
): Message => ({
  id: message.id,
  text: message.isDeleted ? "This message was deleted" : message.content,
  time: formatMessageTime(message.createdAt),
  createdAt: message.createdAt,
  sender: message.senderId === currentUserId ? "me" : "them",
  isDeleted: message.isDeleted ?? false,
  editedAt: message.editedAt ?? null,
});

const formatLastSeen = (dateString: string) => {
  const lastSeen = new Date(dateString);

  if (Number.isNaN(lastSeen.getTime())) {
    return "Offline";
  }

  const now = new Date();
  const difference = now.getTime() - lastSeen.getTime();
  const minutes = Math.floor(difference / 60000);

  if (minutes < 1) return "Last seen just now";

  if (minutes < 60) {
    return `Last seen ${minutes} min${minutes === 1 ? "" : "s"} ago`;
  }

  const isToday = lastSeen.toDateString() === now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const isYesterday = lastSeen.toDateString() === yesterday.toDateString();

  const time = lastSeen.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isToday) return `Last seen today at ${time}`;

  if (isYesterday) return `Last seen yesterday at ${time}`;

  return `Last seen ${lastSeen.toLocaleDateString([], {
    day: "numeric",
    month: "short",
  })} at ${time}`;
};

// --------------------------------------------------
// MESSAGE BUBBLE
// --------------------------------------------------

const MessageBubble = ({
  item,
  isDark,
  partnerName,
  onOptions,
  onReply,
}: MessageBubbleProps) => {
  const isMe = item.sender === "me";
  const isDeleted = item.isDeleted ?? false;

  const translateX = useRef(new Animated.Value(0)).current;

  const otherMessageBackground = isDark ? "bg-[#30283A]" : "bg-white";

  const otherMessageText = isDark ? "text-[#F8F0FF]" : "text-[#39304B]";

  const otherMessageTime = isDark ? "text-[#A99DB8]" : "text-[#A69BAE]";

  const quotedMessageBackground = isDark ? "bg-[#39304B]" : "bg-[#F0EAF8]";

  const quotedMessageText = isDark ? "text-[#F0EAF8]" : "text-[#39304B]";

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,

      onMoveShouldSetPanResponder: (_, gestureState) =>
        gestureState.dx > 10 &&
        Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.2,

      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(Math.max(0, Math.min(gestureState.dx, 85)));
      },

      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 55 && !isDeleted) {
          onReply(item);
        }

        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          friction: 7,
          tension: 60,
        }).start();
      },

      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  const replyIconOpacity = translateX.interpolate({
    inputRange: [0, 55, 85],
    outputRange: [0, 0.7, 1],
    extrapolate: "clamp",
  });

  return (
    <View className="w-full mb-4">
      {/* Swipe reply indicator */}
      {!isDeleted && (
        <Animated.View
          pointerEvents="none"
          style={{ opacity: replyIconOpacity }}
          className="absolute left-2 top-1 w-9 h-9 rounded-full bg-[#F0EAF8] items-center justify-center"
        >
          <Ionicons name="return-up-forward" size={19} color="#5F4A8B" />
        </Animated.View>
      )}

      {/* Message bubble */}
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          transform: [{ translateX }],
          width: "100%",
        }}
        className={`rounded-2xl px-5 py-5 ${
          isMe ? "bg-[#5F4A8B]" : otherMessageBackground
        }`}
      >
        {/* Quoted message */}
        {item.replyTo && (
          <View
            className={`px-4 py-3 mb-4 rounded-xl border-l-4 ${
              isMe
                ? "bg-white/15 border-[#D8C8F4]"
                : `${quotedMessageBackground} border-[#5F4A8B]`
            }`}
          >
            <Text
              className={`text-sm font-nunito-bold ${
                isMe ? "text-[#E6D9FA]" : "text-[#5F4A8B]"
              }`}
            >
              {item.replyTo.sender === "me" ? "You" : partnerName}
            </Text>

            <Text
              numberOfLines={2}
              className={`text-sm font-nunito mt-1 ${
                isMe ? "text-white/85" : quotedMessageText
              }`}
            >
              {item.replyTo.text}
            </Text>
          </View>
        )}

        {/* Message text */}
        <Text
          className={`text-base font-nunito leading-7 ${
            isDeleted ? "italic opacity-70" : ""
          } ${isMe ? "text-white" : otherMessageText}`}
        >
          {item.text}
        </Text>

        {/* Time, edited label and options */}
        <View className="flex-row items-center justify-between mt-4">
          <View className="flex-row items-center flex-wrap">
            <Text
              className={`text-xs font-nunito ${
                isMe ? "text-white/70" : otherMessageTime
              }`}
            >
              {item.time}
            </Text>

            {item.editedAt && !isDeleted && (
              <Text
                className={`text-xs font-nunito italic ml-2 ${
                  isMe ? "text-white/60" : otherMessageTime
                }`}
              >
                Edited
              </Text>
            )}

            {isMe && !isDeleted && (
              <Ionicons
                name="checkmark-done"
                size={15}
                color="#D8C8F4"
                style={{ marginLeft: 5 }}
              />
            )}
          </View>

          {!isDeleted && (
            <TouchableOpacity
              onPress={() => onOptions(item)}
              activeOpacity={0.7}
              className="w-9 h-8 items-center justify-center"
              hitSlop={8}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={20}
                color={isMe ? "#E6D9FA" : isDark ? "#B9AEC7" : "#8B8195"}
              />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

// --------------------------------------------------
// MAIN CHAT SCREEN
// --------------------------------------------------

const Chat = () => {
  const router = useRouter();

  const flatListRef = useRef<FlatList<Message>>(null);
  const currentUserIdRef = useRef<string | null>(null);

  const { isDark } = useTheme();

  // Message states
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);

  // User states
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [partner, setPartner] = useState<ConversationPartner | null>(null);

  const [isLoadingPartner, setIsLoadingPartner] = useState(true);

  // Presence states
  const [presenceByUser, setPresenceByUser] = useState<
    Record<string, UserPresence>
  >({});

  // Composer states
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);

  const editingMessageIdRef = useRef<string | null>(null);

  // Message options states
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  const [showMessageOptions, setShowMessageOptions] = useState(false);

  // --------------------------------------------------
  // SOCKET CONNECTION AND REAL-TIME EVENTS
  // --------------------------------------------------

  useEffect(() => {
    let isActive = true;

    let removeNewMessageListener = () => {};
    let removeSentMessageListener = () => {};
    let removeUpdatedMessageListener = () => {};
    let removeDeletedMessageListener = () => {};
    let removeErrorListener = () => {};
    let removeInitialPresenceListener = () => {};
    let removePresenceUpdateListener = () => {};

    let connectedSocket: Awaited<ReturnType<typeof connectSocket>> = null;

    const initializeChat = async () => {
      connectedSocket = await connectSocket();

      if (!isActive || !connectedSocket) return;

      // Authenticated user
      const handleSocketReady = (data: { userId: string }) => {
        if (isActive && data?.userId) {
          currentUserIdRef.current = data.userId;
          setCurrentUserId(data.userId);
        }
      };

      connectedSocket.on("socket:ready", handleSocketReady);

      // Recover the authenticated ID if socket:ready fired earlier.
      const existingUserId = getSocketUserId();

      if (existingUserId) {
        currentUserIdRef.current = existingUserId;
        setCurrentUserId(existingUserId);
      }

      // Initial presence of all users
      removeInitialPresenceListener = listenForInitialPresence(({ users }) => {
        if (!isActive) return;

        const presenceRecord: Record<string, UserPresence> = {};

        users.forEach((user) => {
          presenceRecord[user.userId] = user;
        });

        setPresenceByUser(presenceRecord);
      });

      // Live presence changes
      removePresenceUpdateListener = listenForPresenceUpdates((presence) => {
        if (!isActive) return;

        setPresenceByUser((previous) => ({
          ...previous,
          [presence.userId]: presence,
        }));
      });

      // Incoming messages
      removeNewMessageListener = listenForNewMessages((incomingMessage) => {
        if (!isActive) return;

        setMessages((previous) => {
          if (previous.some((item) => item.id === incomingMessage.id)) {
            return previous;
          }

          const userId = currentUserIdRef.current;

          if (!userId) return previous;

          return [...previous, toChatMessage(incomingMessage, userId)];
        });
      });

      // Messages sent by this user
      removeSentMessageListener = listenForSentMessages((sentMessage) => {
        const userId = currentUserIdRef.current;

        if (!isActive || !userId) return;

        setMessages((previous) => {
          if (previous.some((item) => item.id === sentMessage.id)) {
            return previous;
          }

          return [...previous, toChatMessage(sentMessage, userId)];
        });
      });

      // Edited messages
      removeUpdatedMessageListener = listenForUpdatedMessages(
        (updatedMessage) => {
          if (!isActive) return;

          const userId = currentUserIdRef.current;

          if (!userId) return;

          setMessages((previous) =>
            previous.map((item) =>
              item.id === updatedMessage.id
                ? toChatMessage(updatedMessage, userId)
                : item,
            ),
          );

          // Clear the composer only if this user was editing
          // the message that has just been updated.
          if (editingMessageIdRef.current === updatedMessage.id) {
            editingMessageIdRef.current = null;
            setEditingMessageId(null);
            setMessage("");
            setReplyTo(null);
          }
        },
      );

      // Deleted messages
      // Deleted messages
      removeDeletedMessageListener = listenForDeletedMessages(
        (deletedMessage) => {
          if (!isActive) return;

          // Completely remove the deleted message from the chat.
          setMessages((previous) =>
            previous.filter((item) => item.id !== deletedMessage.messageId),
          );

          // Remove the reply preview if the replied-to message
          // has been deleted.
          setReplyTo((previous) =>
            previous?.id === deletedMessage.messageId ? null : previous,
          );

          // Cancel editing if the message being edited was deleted.
          if (editingMessageIdRef.current === deletedMessage.messageId) {
            editingMessageIdRef.current = null;
            setEditingMessageId(null);
            setMessage("");
          }
        },
      );

      // Socket errors
      removeErrorListener = listenForMessageErrors((error) => {
        if (isActive) {
          Alert.alert("Message not sent", error.message || "Please try again.");
        }
      });

      return () => connectedSocket?.off("socket:ready", handleSocketReady);
    };

    let removeReadyListener = () => {};

    initializeChat().then((cleanup) => {
      if (cleanup) {
        removeReadyListener = cleanup;
      }
    });

    return () => {
      isActive = false;

      removeReadyListener();
      removeNewMessageListener();
      removeSentMessageListener();
      removeUpdatedMessageListener();
      removeDeletedMessageListener();
      removeErrorListener();
      removeInitialPresenceListener();
      removePresenceUpdateListener();
    };
  }, []);

  // --------------------------------------------------
  // LOAD CONVERSATION PARTNER
  // --------------------------------------------------

  useEffect(() => {
    if (!currentUserId) return;

    let isActive = true;

    const loadConversationPartner = async () => {
      try {
        setIsLoadingPartner(true);

        const token = await getAuthToken();

        if (!token) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        const response = await api.get("/auth/conversation-partner", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (isActive && response.data?.user) {
          setPartner(response.data.user);
        }
      } catch (error: any) {
        console.error(
          "Conversation partner error:",
          error?.response?.data ?? error,
        );

        if (isActive) {
          Alert.alert(
            "Unable to load chat profile",
            error?.response?.data?.message ||
              error.message ||
              "Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoadingPartner(false);
        }
      }
    };

    loadConversationPartner();

    return () => {
      isActive = false;
    };
  }, [currentUserId]);

  // --------------------------------------------------
  // LOAD SAVED MESSAGES
  // --------------------------------------------------

  useEffect(() => {
    if (!currentUserId || !partner?.id) return;

    let isActive = true;

    const loadConversation = async () => {
      setIsLoadingMessages(true);

      try {
        const token = await getAuthToken();

        if (!token) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        const response = await api.get(`/messages/${partner.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!isActive) return;

        const savedMessages: ChatMessage[] = response.data?.messages ?? [];

        const convertedMessages = savedMessages.map((item) =>
          toChatMessage(item, currentUserId),
        );

        setMessages((previous) => {
          const combined = [...convertedMessages];

          previous.forEach((item) => {
            if (!combined.some((saved) => saved.id === item.id)) {
              combined.push(item);
            }
          });

          return combined.sort(
            (a, b) =>
              new Date(a.createdAt ?? 0).getTime() -
              new Date(b.createdAt ?? 0).getTime(),
          );
        });
      } catch (error: any) {
        if (isActive) {
          console.error(
            "Conversation history error:",
            error?.response?.data ?? error,
          );

          Alert.alert(
            "Unable to load messages",
            error?.response?.data?.message ||
              error.message ||
              "Please try again.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoadingMessages(false);
        }
      }
    };

    loadConversation();

    return () => {
      isActive = false;
    };
  }, [currentUserId, partner?.id]);

  // --------------------------------------------------
  // PRESENCE DISPLAY
  // --------------------------------------------------

  const partnerPresence = partner ? presenceByUser[partner.id] : undefined;

  const isPartnerOnline = partnerPresence?.isOnline ?? false;

  const partnerStatus = isPartnerOnline
    ? "Online"
    : partnerPresence?.lastSeenAt
      ? formatLastSeen(partnerPresence.lastSeenAt)
      : "Offline";

  // --------------------------------------------------
  // THEME COLORS
  // --------------------------------------------------

  const pageBackground = isDark ? "bg-[#211D2A]" : "bg-[#FFF7F2]";

  const cardBackground = isDark ? "bg-[#30283A]" : "bg-white";

  const borderColor = isDark ? "border-[#4A4057]" : "border-[#EEE5EF]";

  const primaryText = isDark ? "text-[#F8F0FF]" : "text-[#39304B]";

  const secondaryText = isDark ? "text-[#B9AEC7]" : "text-[#8B8195]";

  const inputBackground = isDark ? "bg-[#30283A]" : "bg-white";

  const placeholderColor = isDark ? "#A99DB8" : "#A69BAF";

  // --------------------------------------------------
  // SEND OR EDIT MESSAGE
  // --------------------------------------------------

  const handleSendMessage = () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage) return;

    const messageBeingEdited = editingMessageIdRef.current ?? editingMessageId;

    // Edit existing message
    if (messageBeingEdited) {
      const updated = editSocketMessage(messageBeingEdited, trimmedMessage);

      if (!updated) {
        Alert.alert(
          "Unable to edit",
          "The chat connection is not ready. Please try again.",
        );
      }

      // Wait for message:updated before clearing the composer.
      return;
    }

    // Send a new message
    if (!partner?.id) {
      Alert.alert(
        "Chat unavailable",
        "Your conversation partner hasn't loaded yet.",
      );
      return;
    }

    const sent = sendSocketMessage(partner.id, trimmedMessage);

    if (!sent) {
      Alert.alert(
        "Not connected",
        "The chat connection is not ready. Please wait a moment and try again.",
      );
      return;
    }

    setMessage("");
    setReplyTo(null);
    setShowEmojiPicker(false);
  };

  // --------------------------------------------------
  // EMOJI
  // --------------------------------------------------

  const handleEmojiSelect = (emoji: string) => {
    setMessage((previousMessage) => previousMessage + emoji);
    setShowEmojiPicker(false);
  };

  const emojis = [
    "😀",
    "😂",
    "😍",
    "🥰",
    "😘",
    "😊",
    "❤️",
    "💕",
    "🔥",
    "👍",
    "🙏",
    "😭",
    "🥺",
    "🎉",
    "😎",
    "🤗",
    "👏",
    "💯",
    "😉",
    "🙌",
  ];

  // --------------------------------------------------
  // MESSAGE OPTIONS
  // --------------------------------------------------

  const handleMessageOptions = (item: Message) => {
    if (item.isDeleted) return;

    setSelectedMessage(item);
    setShowMessageOptions(true);
  };

  const closeMessageOptions = () => {
    setShowMessageOptions(false);
    setSelectedMessage(null);
  };

  const handleReply = (item: Message) => {
    if (item.isDeleted) return;

    editingMessageIdRef.current = null;
    setEditingMessageId(null);

    setReplyTo(item);
    setMessage("");
    setShowEmojiPicker(false);
    setShowMessageOptions(false);
    setSelectedMessage(null);
  };

  const handleDropdownReply = () => {
    if (!selectedMessage) return;

    handleReply(selectedMessage);
  };

  const handleCopy = async () => {
    if (!selectedMessage || selectedMessage.isDeleted) return;

    try {
      await Clipboard.setStringAsync(selectedMessage.text);

      setShowMessageOptions(false);
      setSelectedMessage(null);

      Alert.alert("Copied", "Message copied to clipboard.");
    } catch {
      Alert.alert("Error", "Unable to copy this message.");
    }
  };

  // --------------------------------------------------
  // DELETE MESSAGE
  // --------------------------------------------------

  const handleDelete = () => {
    if (!selectedMessage) return;

    if (selectedMessage.sender !== "me" || selectedMessage.isDeleted) {
      setShowMessageOptions(false);
      setSelectedMessage(null);

      Alert.alert("Unable to delete", "You can only delete your own messages.");

      return;
    }

    const messageToDelete = selectedMessage;

    setShowMessageOptions(false);
    setSelectedMessage(null);

    Alert.alert("Delete message?", "This message will be deleted..", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const deleted = deleteSocketMessage(messageToDelete.id);

          if (!deleted) {
            Alert.alert(
              "Unable to delete",
              "The chat connection is not ready. Please try again.",
            );
          }
        },
      },
    ]);
  };

  // --------------------------------------------------
  // EDIT MESSAGE
  // --------------------------------------------------

  const handleEdit = () => {
    if (!selectedMessage) return;

    if (selectedMessage.sender !== "me" || selectedMessage.isDeleted) {
      setShowMessageOptions(false);
      setSelectedMessage(null);

      Alert.alert("Unable to edit", "You can only edit your own messages.");

      return;
    }

    const messageToEdit = selectedMessage;

    editingMessageIdRef.current = messageToEdit.id;
    setEditingMessageId(messageToEdit.id);

    setMessage(messageToEdit.text);
    setReplyTo(null);
    setShowEmojiPicker(false);

    setShowMessageOptions(false);
    setSelectedMessage(null);
  };

  // --------------------------------------------------
  // CANCEL REPLY / EDIT
  // --------------------------------------------------

  const cancelComposerAction = () => {
    editingMessageIdRef.current = null;

    setReplyTo(null);
    setEditingMessageId(null);
    setMessage("");
  };

  // --------------------------------------------------
  // HEADER OPTIONS
  // --------------------------------------------------

  const handleMoreOptions = () => {
    Alert.alert("Chat options", "Choose an option", [
      {
        text: "View profile",
        onPress: () => Alert.alert("Profile", "Profile details coming soon."),
      },
      {
        text: "Clear conversation",
        style: "destructive",
        onPress: () => {
          Alert.alert(
            "Clear conversation?",
            "This action is not available yet because messages are stored on the server.",
            [
              {
                text: "Cancel",
                style: "cancel",
              },
              {
                text: "Clear",
                style: "destructive",
                onPress: () =>
                  Alert.alert(
                    "Clear unavailable",
                    "Clearing a conversation requires a server-side delete feature, which has not been added yet.",
                  ),
              },
            ],
          );
        },
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  // --------------------------------------------------
  // RENDER MESSAGE
  // --------------------------------------------------

  const renderMessage = ({ item }: { item: Message }) => (
    <MessageBubble
      item={item}
      isDark={isDark}
      partnerName={partner?.fullName || "Unknown user"}
      onOptions={handleMessageOptions}
      onReply={handleReply}
    />
  );

  // --------------------------------------------------
  // KEYBOARD HANDLING
  // --------------------------------------------------

  const handleInputFocus = () => {
    setShowEmojiPicker(false);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({
        animated: true,
      });
    }, 150);
  };

  const handleVoiceCall = () => {
    if (isLoadingPartner || !partner?.id) {
      Alert.alert(
        "Call unavailable",
        "Please wait for your conversation partner to load.",
      );
      return;
    }

    router.push({
      pathname: "/pages/VoiceCall",
      params: {
        receiverId: partner.id,
        receiverName: partner.fullName ?? "Njambi",
        receiverImage: partner.profileImageUrl ?? "",
      },
    });
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <SafeAreaView
      className={`flex-1 ${pageBackground}`}
      edges={["top", "left", "right"]}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <KeyboardAvoidingView
        className="flex-1"
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        {/* CHAT HEADER */}
        <View
          className={`flex-row items-center px-4 py-3 ${pageBackground} border-b ${borderColor}`}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            className="w-9 h-9 items-center justify-center mr-2"
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={isDark ? "#F8F0FF" : "#39304B"}
            />
          </TouchableOpacity>

          {partner?.profileImageUrl ? (
            <Image
              source={{ uri: partner.profileImageUrl }}
              className="w-11 h-11 rounded-full"
              resizeMode="cover"
            />
          ) : (
            <View className="w-11 h-11 rounded-full bg-[#5F4A8B] items-center justify-center">
              <Text className="text-white text-lg font-nunito-bold">
                {partner?.fullName?.charAt(0)?.toUpperCase() || "?"}
              </Text>
            </View>
          )}

          <View className="flex-1 ml-3">
            <Text
              className={`text-base font-nunito-bold ${primaryText}`}
              numberOfLines={1}
            >
              {isLoadingPartner
                ? "Loading..."
                : partner?.fullName || "Unknown user"}
            </Text>

            <View className="flex-row items-center mt-0.5">
              <View
                className={`w-2 h-2 rounded-full mr-1.5 ${
                  isPartnerOnline ? "bg-[#79B98B]" : "bg-[#A69BAE]"
                }`}
              />

              <Text
                className={`text-xs font-nunito ${secondaryText}`}
                numberOfLines={1}
              >
                {partnerStatus}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleVoiceCall}
            activeOpacity={0.8}
            disabled={isLoadingPartner || !partner?.id}
            className="w-9 h-9 items-center justify-center"
          >
            <Ionicons
              name="call-outline"
              size={22}
              color={isLoadingPartner || !partner?.id ? "#A69BAE" : "#5F4A8B"}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              if (isLoadingPartner || !partner?.id) {
                Alert.alert(
                  "Call unavailable",
                  "Please wait for your conversation partner to load.",
                );
                return;
              }

              router.push({
                pathname: "/pages/VideoCall",
                params: {
                  receiverId: partner.id,
                  receiverName: partner.fullName ?? "Njambi",
                  receiverImage: partner.profileImageUrl ?? "",
                },
              });
            }}
            activeOpacity={0.8}
            disabled={isLoadingPartner || !partner?.id}
            className="w-9 h-9 items-center justify-center ml-2"
          >
            <Ionicons
              name="videocam-outline"
              size={24}
              color={isLoadingPartner || !partner?.id ? "#A69BAE" : "#5F4A8B"}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleMoreOptions}
            activeOpacity={0.8}
            className="w-8 h-9 items-center justify-center ml-1"
          >
            <Ionicons name="ellipsis-vertical" size={22} color="#5F4A8B" />
          </TouchableOpacity>
        </View>

        {/* CONVERSATION */}
        <View className="flex-1 px-3">
          <View className="items-center my-5">
            <View
              className={`rounded-full px-4 py-2 ${
                isDark ? "bg-[#39304B]" : "bg-[#F0EAF8]"
              }`}
            >
              <Text className={`text-[11px] font-nunito-bold ${secondaryText}`}>
                TODAY
              </Text>
            </View>
          </View>

          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios" ? "interactive" : "on-drag"
            }
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingBottom: 15,
              flexGrow: 1,
            }}
            onContentSizeChange={() => {
              flatListRef.current?.scrollToEnd({
                animated: true,
              });
            }}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center">
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={45}
                  color="#C7B9D9"
                />

                <Text
                  className={`text-base font-nunito-bold mt-3 ${primaryText}`}
                >
                  {isLoadingMessages
                    ? "Loading your conversation..."
                    : "Start a conversation 💜"}
                </Text>

                <Text className={`text-sm font-nunito mt-1 ${secondaryText}`}>
                  {isLoadingMessages
                    ? "Please wait a moment."
                    : "Send your first message."}
                </Text>
              </View>
            }
          />
        </View>

        {/* MESSAGE OPTIONS MODAL */}
        <Modal
          visible={showMessageOptions}
          transparent
          animationType="fade"
          onRequestClose={closeMessageOptions}
        >
          <View className="flex-1 justify-center items-center px-8">
            <TouchableOpacity
              activeOpacity={1}
              onPress={closeMessageOptions}
              className="absolute inset-0 bg-black/40"
            />

            <View
              className={`w-full rounded-2xl overflow-hidden ${cardBackground}`}
            >
              <View className={`px-5 py-4 border-b ${borderColor}`}>
                <Text className={`text-xs font-nunito-bold ${secondaryText}`}>
                  MESSAGE OPTIONS
                </Text>

                <Text
                  className={`text-base font-nunito mt-2 ${primaryText}`}
                  numberOfLines={2}
                >
                  {selectedMessage?.text}
                </Text>
              </View>

              {!selectedMessage?.isDeleted && (
                <>
                  <TouchableOpacity
                    onPress={handleDropdownReply}
                    className="flex-row items-center px-5 py-4"
                  >
                    <Ionicons
                      name="return-up-back-outline"
                      size={21}
                      color="#5F4A8B"
                    />
                    <Text
                      className={`ml-4 text-base font-nunito ${primaryText}`}
                    >
                      Reply
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleCopy}
                    className="flex-row items-center px-5 py-4"
                  >
                    <Ionicons name="copy-outline" size={21} color="#5F4A8B" />
                    <Text
                      className={`ml-4 text-base font-nunito ${primaryText}`}
                    >
                      Copy
                    </Text>
                  </TouchableOpacity>

                  {selectedMessage?.sender === "me" && (
                    <>
                      <TouchableOpacity
                        onPress={handleEdit}
                        className="flex-row items-center px-5 py-4"
                      >
                        <Ionicons
                          name="create-outline"
                          size={21}
                          color="#5F4A8B"
                        />
                        <Text
                          className={`ml-4 text-base font-nunito ${primaryText}`}
                        >
                          Edit
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleDelete}
                        className="flex-row items-center px-5 py-4"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={21}
                          color="#C46C63"
                        />
                        <Text className="ml-4 text-base font-nunito text-[#C46C63]">
                          Delete
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                </>
              )}

              <TouchableOpacity
                onPress={closeMessageOptions}
                className={`flex-row items-center px-5 py-4 border-t ${borderColor}`}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={21}
                  color="#8B8195"
                />
                <Text className={`ml-4 text-base font-nunito ${secondaryText}`}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* EMOJI PICKER */}
        {showEmojiPicker && (
          <View
            className={`${cardBackground} px-4 py-3 border-t ${borderColor}`}
          >
            <View className="flex-row flex-wrap">
              {emojis.map((emoji, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleEmojiSelect(emoji)}
                  className="w-[12.5%] items-center py-2"
                >
                  <Text className="text-2xl">{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* MESSAGE COMPOSER */}
        <View
          className={`px-3 pt-3 pb-3 ${pageBackground} border-t ${borderColor}`}
          style={{
            flexShrink: 0,
          }}
        >
          {/* Reply / Edit preview */}
          {(replyTo || editingMessageId) && (
            <View
              className={`flex-row items-center rounded-xl px-3 py-3 mb-3 ${
                isDark ? "bg-[#39304B]" : "bg-[#F0EAF8]"
              }`}
            >
              <View className="w-1 h-10 bg-[#5F4A8B] rounded-full mr-3" />

              <View className="flex-1">
                <Text className="text-xs font-nunito-bold text-[#5F4A8B]">
                  {editingMessageId
                    ? "Editing message"
                    : `Replying to ${
                        replyTo?.sender === "me"
                          ? "yourself"
                          : partner?.fullName || "Unknown user"
                      }`}
                </Text>

                <Text
                  numberOfLines={1}
                  className={`text-sm font-nunito mt-1 ${primaryText}`}
                >
                  {editingMessageId
                    ? messages.find((item) => item.id === editingMessageId)
                        ?.text
                    : replyTo?.text}
                </Text>
              </View>

              <TouchableOpacity
                onPress={cancelComposerAction}
                className="w-8 h-8 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#8B8195" />
              </TouchableOpacity>
            </View>
          )}

          {/* Input row */}
          <View className="flex-row items-end">
            {/* Emoji button */}
            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                setShowEmojiPicker(!showEmojiPicker);
              }}
              activeOpacity={0.8}
              className="w-11 h-12 items-center justify-center"
            >
              <Ionicons
                name="happy-outline"
                size={25}
                color={isDark ? "#B9AEC7" : "#8B8195"}
              />
            </TouchableOpacity>

            {/* Text input */}
            <View
              className={`flex-1 flex-row items-end rounded-3xl px-3 min-h-[48px] border ${inputBackground} ${
                isDark ? "border-[#4A4057]" : "border-[#E8E0ED]"
              }`}
            >
              <TextInput
                value={message}
                onChangeText={setMessage}
                onFocus={handleInputFocus}
                placeholder={
                  editingMessageId
                    ? "Edit your message..."
                    : "Type a message..."
                }
                placeholderTextColor={placeholderColor}
                multiline
                maxLength={1000}
                textAlignVertical="top"
                scrollEnabled
                blurOnSubmit={false}
                className={`flex-1 text-[15px] ${primaryText}`}
                style={{
                  minHeight: 48,
                  maxHeight: 120,
                  paddingTop: 13,
                  paddingBottom: 13,
                  paddingHorizontal: 4,
                  textAlignVertical: "top",
                  includeFontPadding: false,
                }}
              />
            </View>

            {/* Send / Save edit button */}
            <TouchableOpacity
              onPress={handleSendMessage}
              disabled={!message.trim()}
              activeOpacity={0.8}
              className={`w-12 h-12 rounded-full items-center justify-center ml-2 ${
                message.trim()
                  ? "bg-[#5F4A8B]"
                  : isDark
                    ? "bg-[#4A4057]"
                    : "bg-[#C9C1D2]"
              }`}
            >
              <Ionicons
                name={editingMessageId ? "checkmark" : "send"}
                size={20}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Chat;
