import React from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import FriendshipCard from "@/app/components/FriendshipCard";
import { SpecialDay, useSpecialDays } from "@/app/context/SpecialDaysContext";
import { useTheme } from "@/app/context/ThemeContext";

const COLORS = {
  purple: "#5F4A8B",
  coral: "#C46C63",
  white: "#FFFFFF",
};

// Convert YYYY-MM-DD into a local date.
// This avoids timezone shifts caused by new Date("YYYY-MM-DD").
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

// Returns the next occurrence of an event.
// Non-recurring events keep their original date.
// Recurring events move to this year or next year.
const getNextOccurrence = (event: SpecialDay, today: Date): Date => {
  const originalDate = parseLocalDate(event.date);

  if (!event.recurring) {
    return getStartOfDay(originalDate);
  }

  const month = originalDate.getMonth();
  const day = originalDate.getDate();

  let nextDate = new Date(today.getFullYear(), month, day);

  // Handle dates such as February 29 in non-leap years.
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

const getEventStatus = (date: Date, today: Date): string => {
  const days = getDaysUntil(date, today);

  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";

  return `In ${days} days`;
};

const formatEventDate = (date: Date): string => {
  return date.toLocaleDateString("en-KE", {
    month: "short",
    day: "numeric",
  });
};

const Home = () => {
  const router = useRouter();

  const { isDark } = useTheme();

  const { events } = useSpecialDays();

  const today = getStartOfDay(new Date());

  // Theme colors
  const backgroundColor = isDark ? "bg-[#171414]" : "bg-[#FFF7F2]";

  const cardColor = isDark ? "bg-[#282121]" : "bg-white";

  const primaryText = isDark ? "text-[#F8EFEB]" : "text-[#39304B]";

  const secondaryText = isDark ? "text-[#BCAAA5]" : "text-[#8B8195]";

  const mutedText = isDark ? "text-[#A99BAF]" : "text-[#A49BAF]";

  const softPurple = isDark ? "bg-[#382F45]" : "bg-[#F0EAF8]";

  const softCoral = isDark ? "bg-[#3A2929]" : "bg-[#FCEAE8]";

  const softGreen = isDark ? "bg-[#243532]" : "bg-[#E7F3F0]";

  const friendshipMessage = isDark ? "bg-[#352B38]" : "bg-[#EBD7EA]";

  // Prepare upcoming events for the Home page.
  const upcomingDays = events
    .map((event) => {
      const nextDate = getNextOccurrence(event, today);

      return {
        ...event,
        nextDate,
        status: getEventStatus(nextDate, today),
      };
    })
    .filter((event) => event.nextDate >= today)
    .sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime())
    .slice(0, 3);

  // Count special days happening within the next 7 days.
  // This temporarily powers the notification badge.
  const reminderCount = events
    .map((event) => getNextOccurrence(event, today))
    .filter((date) => {
      const daysUntil = getDaysUntil(date, today);

      return daysUntil >= 0 && daysUntil <= 7;
    }).length;

  // Past one-time events can be shown in Past Moments.
  // Recurring events are not treated as permanently past.
  const pastDays = events.filter((event) => {
    if (event.recurring) {
      return false;
    }

    return parseLocalDate(event.date) < today;
  });

  return (
    <SafeAreaView
      className={`flex-1 ${backgroundColor}`}
      edges={["top", "left", "right"]}
    >
      {/* Main scroll container */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: 8,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
        bounces
        overScrollMode="never"
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="mx-5 mt-3 flex-row items-center justify-between">
          <View className="flex-1">
            <Text className={`font-poppins-medium text-sm ${secondaryText}`}>
              Welcome to
            </Text>

            <Text className={`mt-1 font-poppins-bold text-2xl ${primaryText}`}>
              Our Little World
            </Text>
          </View>

          {/* Header actions */}
          <View className="flex-row items-center">
            {/* Notifications */}
            <TouchableOpacity
              onPress={() => router.push("/pages/Notification")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={
                reminderCount > 0
                  ? `Notifications, ${reminderCount} upcoming special days`
                  : "Notifications"
              }
              className={`mr-3 h-11 w-11 items-center justify-center rounded-full ${cardColor}`}
              style={{
                elevation: 2,
                shadowColor: COLORS.purple,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 5,
              }}
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color={isDark ? "#D8C6F0" : COLORS.purple}
              />

              {/* Upcoming reminder badge */}
              {reminderCount > 0 && (
                <View
                  className="absolute right-0 top-0 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2"
                  style={{
                    backgroundColor: COLORS.coral,
                    borderColor: isDark ? "#282121" : "#FFFFFF",
                  }}
                >
                  <Text className="px-1 font-poppins-bold text-[9px] text-white">
                    {reminderCount > 9 ? "9+" : reminderCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Settings */}
            <TouchableOpacity
              onPress={() => router.push("/pages/Settings")}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              className={`h-11 w-11 items-center justify-center rounded-full ${cardColor}`}
              style={{
                elevation: 2,
                shadowColor: COLORS.purple,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 5,
              }}
            >
              <Ionicons
                name="settings-outline"
                size={22}
                color={isDark ? "#D8C6F0" : COLORS.purple}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Friendship photo card */}
        <View className="mx-5 mt-5">
          <FriendshipCard />
        </View>

        {/* Friendship message */}
        <View className={`mx-5 mt-5 rounded-3xl p-5 ${friendshipMessage}`}>
          <View className="flex-row items-center">
            <View className="flex-1">
              <Text className={`font-poppins-bold text-xl ${primaryText}`}>
                Better together
              </Text>

              <Text
                className={`mt-2 font-poppins text-sm leading-6 ${
                  isDark ? "text-[#D2C1D5]" : "text-[#6F627C]"
                }`}
              >
                Two souls, one story. Every little moment with you is something
                worth keeping.
              </Text>
            </View>

            <Ionicons name="heart" size={35} color={COLORS.coral} />
          </View>
        </View>

        {/* Friendship shortcuts */}
        <View className="mx-5 mt-5 flex-row">
          {/* Notes */}
          <TouchableOpacity
            onPress={() => router.push("/Dashboard/(tabs)/Notes")}
            activeOpacity={0.8}
            className={`mr-2 flex-1 rounded-2xl p-4 ${cardColor}`}
          >
            <View
              className={`h-10 w-10 items-center justify-center rounded-full ${softCoral}`}
            >
              <Ionicons
                name="document-text-outline"
                size={22}
                color={COLORS.coral}
              />
            </View>

            <Text
              className={`mt-3 font-poppins-semibold text-sm ${primaryText}`}
            >
              Notes
            </Text>

            <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
              Little reminders
            </Text>
          </TouchableOpacity>

          {/* Memories */}
          <TouchableOpacity
            onPress={() => router.push("/Dashboard/(tabs)/Memories")}
            activeOpacity={0.8}
            className={`mx-1 flex-1 rounded-2xl p-4 ${cardColor}`}
          >
            <View
              className={`h-10 w-10 items-center justify-center rounded-full ${softPurple}`}
            >
              <Ionicons
                name="images-outline"
                size={22}
                color={isDark ? "#C6B4F2" : COLORS.purple}
              />
            </View>

            <Text
              className={`mt-3 font-poppins-semibold text-sm ${primaryText}`}
            >
              Memories
            </Text>

            <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
              Our moments
            </Text>
          </TouchableOpacity>

          {/* Chat */}
          <TouchableOpacity
            onPress={() => router.push("/Dashboard/(tabs)/Chat")}
            activeOpacity={0.8}
            className={`ml-2 flex-1 rounded-2xl p-4 ${cardColor}`}
          >
            <View
              className={`h-10 w-10 items-center justify-center rounded-full ${softGreen}`}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={22}
                color="#5C968B"
              />
            </View>

            <Text
              className={`mt-3 font-poppins-semibold text-sm ${primaryText}`}
            >
              Chat
            </Text>

            <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
              Stay connected
            </Text>
          </TouchableOpacity>
        </View>

        {/* Special Days */}
        <View className="mx-5 mt-7">
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className={`font-poppins-bold text-xl ${primaryText}`}>
                Special Days
              </Text>

              <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
                Moments worth celebrating
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => router.push("/pages/Calendar")}
              activeOpacity={0.75}
              className={`flex-row items-center rounded-full px-3 py-2 ${softPurple}`}
            >
              <Text
                className={`font-poppins-semibold text-xs ${
                  isDark ? "text-[#C6B4F2]" : "text-[#5F4A8B]"
                }`}
              >
                See all
              </Text>

              <Ionicons
                name="chevron-forward"
                size={15}
                color={isDark ? "#C6B4F2" : COLORS.purple}
                style={{ marginLeft: 3 }}
              />
            </TouchableOpacity>
          </View>

          {upcomingDays.length > 0 ? (
            upcomingDays.map((event) => (
              <TouchableOpacity
                key={event.id}
                onPress={() => router.push("/pages/Calendar")}
                activeOpacity={0.85}
                className={`mb-3 flex-row items-center rounded-2xl p-4 ${cardColor}`}
                style={{
                  elevation: 1,
                  shadowColor: COLORS.purple,
                  shadowOffset: { width: 0, height: 1 },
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
                    {formatEventDate(event.nextDate)} · {event.status}
                  </Text>
                </View>

                {/* Countdown pill */}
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
                    {getDaysUntil(event.nextDate, today) === 0
                      ? "Today"
                      : getDaysUntil(event.nextDate, today) === 1
                        ? "1 day"
                        : `${getDaysUntil(event.nextDate, today)} days`}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View className={`items-center rounded-2xl px-5 py-7 ${cardColor}`}>
              <View
                className={`h-14 w-14 items-center justify-center rounded-full ${softPurple}`}
              >
                <Ionicons
                  name="calendar-outline"
                  size={28}
                  color={isDark ? "#C6B4F2" : COLORS.purple}
                />
              </View>

              <Text
                className={`mt-3 font-poppins-semibold text-base ${primaryText}`}
              >
                No upcoming special days
              </Text>

              <Text
                className={`mt-1 text-center font-poppins text-sm leading-5 ${secondaryText}`}
              >
                Add a birthday or a special memory to your calendar.
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/pages/Calendar")}
                activeOpacity={0.8}
                className="mt-4 flex-row items-center rounded-full bg-[#5F4A8B] px-5 py-3"
              >
                <Ionicons name="add" size={19} color="#FFFFFF" />

                <Text className="ml-1 font-poppins-semibold text-sm text-white">
                  Add a special day
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Past Moments */}
        <TouchableOpacity
          onPress={() => router.push("/Dashboard/(tabs)/Memories")}
          activeOpacity={0.8}
          className={`mx-5 mt-4 flex-row items-center rounded-2xl p-4 ${softPurple}`}
        >
          <View
            className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${cardColor}`}
          >
            <Ionicons
              name="time-outline"
              size={22}
              color={isDark ? "#C6B4F2" : COLORS.purple}
            />
          </View>

          <View className="flex-1">
            <Text className={`font-poppins-semibold text-sm ${primaryText}`}>
              Past Moments
            </Text>

            <Text className={`mt-1 font-poppins text-xs ${secondaryText}`}>
              Revisit memories we have made
            </Text>
          </View>

          <View className={`mr-2 rounded-full px-3 py-1.5 ${cardColor}`}>
            <Text
              className={`font-poppins-semibold text-xs ${
                isDark ? "text-[#C6B4F2]" : "text-[#5F4A8B]"
              }`}
            >
              {pastDays.length}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={isDark ? "#C6B4F2" : COLORS.purple}
          />
        </TouchableOpacity>

        {/* Bottom message */}
        <View className="mx-5 mb-5 mt-6 items-center">
          <Text className={`font-poppins text-xs ${mutedText}`}>
            Made with love, just for us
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

export default Home;
