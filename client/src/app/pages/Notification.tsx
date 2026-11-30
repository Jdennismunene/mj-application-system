import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { SpecialDay, useSpecialDays } from "@/app/context/SpecialDaysContext";

import { useTheme } from "@/app/context/ThemeContext";
import { scheduleTestNotification } from "@/services/notificationService";

const COLORS = {
  purple: "#5F4A8B",
  coral: "#C46C63",
};

// Convert YYYY-MM-DD into a local date.
const parseLocalDate = (dateString: string): Date => {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const getStartOfDay = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const getDateNumber = (date: Date): number => {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
};

// Calculate the next occurrence of a special day.
const getNextOccurrence = (event: SpecialDay, today: Date): Date => {
  const originalDate = parseLocalDate(event.date);

  if (!event.recurring) {
    return getStartOfDay(originalDate);
  }

  const month = originalDate.getMonth();
  const day = originalDate.getDate();

  let nextDate = new Date(today.getFullYear(), month, day);

  // Handle February 29 in non-leap years.
  if (nextDate.getMonth() !== month) {
    nextDate = new Date(today.getFullYear(), month + 1, 0);
  }

  if (nextDate < today) {
    nextDate = new Date(today.getFullYear() + 1, month, day);

    if (nextDate.getMonth() !== month) {
      nextDate = new Date(today.getFullYear() + 2, month + 1, 0);
    }
  }

  return getStartOfDay(nextDate);
};

const getDaysUntil = (date: Date, today: Date): number => {
  const difference = getDateNumber(date) - getDateNumber(today);

  return Math.round(difference / (1000 * 60 * 60 * 24));
};

const formatDate = (date: Date): string => {
  return date.toLocaleDateString("en-KE", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const getReminderMessage = (days: number): string => {
  if (days === 0) {
    return "Today is the special day!";
  }

  if (days === 1) {
    return "Your special day is tomorrow";
  }

  return `Coming up in ${days} days`;
};

const Notifications = () => {
  const router = useRouter();

  const { isDark } = useTheme();

  const { events } = useSpecialDays();

  const [isSendingTest, setIsSendingTest] = useState(false);

  const today = getStartOfDay(new Date());

  // Theme colors
  const backgroundColor = isDark ? "bg-[#171414]" : "bg-[#FFF7F2]";

  const cardColor = isDark ? "bg-[#282121]" : "bg-white";

  const primaryText = isDark ? "text-[#F8EFEB]" : "text-[#39304B]";

  const secondaryText = isDark ? "text-[#BCAAA5]" : "text-[#8B8195]";

  const softPurple = isDark ? "bg-[#382F45]" : "bg-[#F0EAF8]";

  const softCoral = isDark ? "bg-[#3A2929]" : "bg-[#FCEAE8]";

  // Build notification items from special days.
  const notifications = events
    .map((event) => {
      const nextDate = getNextOccurrence(event, today);

      const daysUntil = getDaysUntil(nextDate, today);

      return {
        ...event,
        nextDate,
        daysUntil,
      };
    })
    .filter((event) => event.daysUntil >= 0)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  const todayNotifications = notifications.filter(
    (event) => event.daysUntil === 0,
  );

  const upcomingNotifications = notifications.filter(
    (event) => event.daysUntil > 0,
  );

  const openCalendar = () => {
    router.push("/pages/Calendar");
  };

  // Schedule a test notification.
  const handleTestNotification = async () => {
    try {
      setIsSendingTest(true);

      const scheduled = await scheduleTestNotification();

      if (scheduled) {
        Alert.alert(
          "Test notification scheduled",
          "You should receive a notification in about 5 seconds.",
        );
      } else {
        Alert.alert(
          "Permission required",
          "Please allow notifications in your device settings to receive reminders.",
        );
      }
    } catch (error) {
      console.error("Failed to schedule test notification:", error);

      Alert.alert(
        "Something went wrong",
        "We couldn't schedule the test notification. Please try again.",
      );
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <SafeAreaView
      className={`flex-1 ${backgroundColor}`}
      edges={["top", "left", "right"]}
    >
      {/* Header */}
      <View className="mx-5 mt-3 flex-row items-center">
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className={`mr-4 h-11 w-11 items-center justify-center rounded-full ${cardColor}`}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={isDark ? "#D8C6F0" : COLORS.purple}
          />
        </TouchableOpacity>

        <View className="flex-1">
          <Text className={`font-poppins-bold text-2xl ${primaryText}`}>
            Notifications
          </Text>

          <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
            Don't miss our special moments
          </Text>
        </View>

        <View
          className={`h-11 w-11 items-center justify-center rounded-full ${softPurple}`}
        >
          <Ionicons
            name="notifications"
            size={23}
            color={isDark ? "#C6B4F2" : COLORS.purple}
          />
        </View>
      </View>

      <ScrollView
        className="mt-5"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Notification summary */}
        <View className={`rounded-3xl p-5 ${softPurple}`}>
          <View className="flex-row items-center">
            <View className="flex-1">
              <Text
                className={`font-poppins-semibold text-sm ${
                  isDark ? "text-[#C6B4F2]" : "text-[#5F4A8B]"
                }`}
              >
                Your special moments
              </Text>

              <Text
                className={`mt-2 font-poppins-bold text-3xl ${primaryText}`}
              >
                {notifications.length}
              </Text>

              <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
                Upcoming celebrations
              </Text>
            </View>

            <View
              className={`h-16 w-16 items-center justify-center rounded-full ${cardColor}`}
            >
              <Ionicons
                name="calendar-outline"
                size={32}
                color={COLORS.coral}
              />
            </View>
          </View>
        </View>

        {/* Test notification */}
        <TouchableOpacity
          onPress={handleTestNotification}
          disabled={isSendingTest}
          activeOpacity={0.85}
          className={`mt-5 flex-row items-center rounded-2xl p-4 ${cardColor}`}
          accessibilityRole="button"
          accessibilityLabel="Send test notification"
        >
          <View
            className={`mr-3 h-12 w-12 items-center justify-center rounded-full ${softCoral}`}
          >
            <Ionicons
              name="paper-plane-outline"
              size={23}
              color={COLORS.coral}
            />
          </View>

          <View className="flex-1">
            <Text className={`font-poppins-semibold text-sm ${primaryText}`}>
              Test notifications
            </Text>

            <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
              Send a test reminder to your device
            </Text>
          </View>

          {isSendingTest ? (
            <ActivityIndicator
              size="small"
              color={isDark ? "#C6B4F2" : COLORS.purple}
            />
          ) : (
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isDark ? "#BCAAA5" : "#A49BAF"}
            />
          )}
        </TouchableOpacity>

        {/* Today's notifications */}
        <View className="mt-7">
          <View className="mb-4 flex-row items-center">
            <Text className={`font-poppins-bold text-xl ${primaryText}`}>
              Today
            </Text>

            {todayNotifications.length > 0 && (
              <View className="ml-2 rounded-full bg-[#C46C63] px-2.5 py-1">
                <Text className="font-poppins-semibold text-xs text-white">
                  {todayNotifications.length}
                </Text>
              </View>
            )}
          </View>

          {todayNotifications.length > 0 ? (
            todayNotifications.map((event) => (
              <TouchableOpacity
                key={event.id}
                onPress={openCalendar}
                activeOpacity={0.85}
                className={`mb-3 flex-row items-center rounded-2xl p-4 ${cardColor}`}
              >
                <View
                  className="mr-3 h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `${event.color}20`,
                  }}
                >
                  <Ionicons
                    name={event.icon as any}
                    size={24}
                    color={event.color}
                  />
                </View>

                <View className="flex-1">
                  <Text
                    className={`font-poppins-semibold text-sm ${primaryText}`}
                  >
                    {event.title}
                  </Text>

                  <Text
                    className={`mt-1 font-poppins text-xs ${secondaryText}`}
                  >
                    {getReminderMessage(event.daysUntil)}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={isDark ? "#BCAAA5" : "#A49BAF"}
                />
              </TouchableOpacity>
            ))
          ) : (
            <View className={`items-center rounded-2xl p-5 ${cardColor}`}>
              <View
                className={`h-12 w-12 items-center justify-center rounded-full ${softCoral}`}
              >
                <Ionicons name="sunny-outline" size={25} color={COLORS.coral} />
              </View>

              <Text
                className={`mt-3 font-poppins-semibold text-sm ${primaryText}`}
              >
                Nothing special today
              </Text>

              <Text
                className={`mt-1 text-center font-poppins text-xs ${secondaryText}`}
              >
                Enjoy the little moments together.
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming notifications */}
        <View className="mt-7">
          <Text className={`mb-4 font-poppins-bold text-xl ${primaryText}`}>
            Coming up
          </Text>

          {upcomingNotifications.length > 0 ? (
            upcomingNotifications.map((event) => (
              <TouchableOpacity
                key={event.id}
                onPress={openCalendar}
                activeOpacity={0.85}
                className={`mb-3 flex-row items-center rounded-2xl p-4 ${cardColor}`}
                style={{
                  elevation: 1,
                  shadowColor: COLORS.purple,
                  shadowOffset: {
                    width: 0,
                    height: 1,
                  },
                  shadowOpacity: 0.05,
                  shadowRadius: 3,
                }}
              >
                {/* Event icon */}
                <View
                  className="mr-3 h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `${event.color}20`,
                  }}
                >
                  <Ionicons
                    name={event.icon as any}
                    size={24}
                    color={event.color}
                  />
                </View>

                {/* Event details */}
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className={`font-poppins-semibold text-sm ${primaryText}`}
                  >
                    {event.title}
                  </Text>

                  <Text
                    className={`mt-1 font-poppins text-xs ${secondaryText}`}
                  >
                    {formatDate(event.nextDate)}
                  </Text>

                  <Text
                    className="mt-1 font-poppins text-xs"
                    style={{ color: event.color }}
                  >
                    {getReminderMessage(event.daysUntil)}
                  </Text>
                </View>

                {/* Countdown */}
                <View
                  className="ml-2 rounded-full px-3 py-2"
                  style={{
                    backgroundColor: `${event.color}18`,
                  }}
                >
                  <Text
                    className="font-poppins-semibold text-xs"
                    style={{ color: event.color }}
                  >
                    {event.daysUntil === 1
                      ? "1 day"
                      : `${event.daysUntil} days`}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View className={`items-center rounded-2xl p-5 ${cardColor}`}>
              <Ionicons
                name="calendar-outline"
                size={30}
                color={isDark ? "#C6B4F2" : COLORS.purple}
              />

              <Text
                className={`mt-3 font-poppins-semibold text-sm ${primaryText}`}
              >
                No upcoming reminders
              </Text>

              <Text
                className={`mt-1 text-center font-poppins text-xs ${secondaryText}`}
              >
                Add a special day to create a reminder.
              </Text>
            </View>
          )}
        </View>

        {/* Calendar button */}
        <TouchableOpacity
          onPress={openCalendar}
          activeOpacity={0.85}
          className="mt-6 flex-row items-center justify-center rounded-2xl bg-[#5F4A8B] py-4"
        >
          <Ionicons name="calendar-outline" size={20} color="#FFFFFF" />

          <Text className="ml-2 font-poppins-semibold text-sm text-white">
            Open Calendar
          </Text>
        </TouchableOpacity>

        {/* Footer */}
        <View className="mt-6 items-center">
          <Text className={`font-poppins text-xs ${secondaryText}`}>
            Every moment is worth remembering
          </Text>

          <Ionicons
            name="heart"
            size={15}
            color={COLORS.coral}
            style={{ marginTop: 5 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Notifications;
