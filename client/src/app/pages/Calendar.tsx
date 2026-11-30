import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Switch,
  Alert,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { SpecialDay, useSpecialDays } from "@/app/context/SpecialDaysContext";

const COLORS = {
  background: "#FFF7F2",
  purple: "#5F4A8B",
  dark: "#39304B",
  muted: "#8B8195",
  coral: "#C46C63",
  lilac: "#F0EAF8",
  pink: "#FCEAE8",
  sage: "#E7F3F0",
  white: "#FFFFFF",
};

const eventColors = ["#C46C63", "#5F4A8B", "#5C968B", "#E89B5A", "#6A9FD8"];

const parseLocalDate = (dateString: string) => {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getStartOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const getNextOccurrence = (
  event: SpecialDay,
  today = getStartOfDay(new Date()),
) => {
  const originalDate = parseLocalDate(event.date);

  if (!event.recurring) {
    return originalDate;
  }

  let nextDate = new Date(
    today.getFullYear(),
    originalDate.getMonth(),
    originalDate.getDate(),
  );

  if (nextDate < today) {
    nextDate = new Date(
      today.getFullYear() + 1,
      originalDate.getMonth(),
      originalDate.getDate(),
    );
  }

  return nextDate;
};

const getCountdown = (date: Date) => {
  const today = getStartOfDay(new Date());
  const eventDate = getStartOfDay(date);

  const days = Math.round(
    (eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 0) return "Past";

  return `In ${days} days`;
};

const Calendar = () => {
  const router = useRouter();
  const { events, addEvent, deleteEvent, clearEvents } = useSpecialDays();

  const [currentMonth, setCurrentMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );

  const [selectedDate, setSelectedDate] = useState(getStartOfDay(new Date()));

  const [modalVisible, setModalVisible] = useState(false);

  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [eventDate, setEventDate] = useState(formatDate(new Date()));
  const [recurring, setRecurring] = useState(false);
  const [selectedColor, setSelectedColor] = useState(eventColors[0]);

  const monthName = currentMonth.toLocaleDateString("en-KE", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0,
  ).getDate();

  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1,
  ).getDay();

  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(day);
    }

    return cells;
  }, [firstDayOfMonth, daysInMonth]);

  const goToPreviousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  };

  const goToNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );
  };

  const isEventOnDate = (day: number) => {
    return events.some((event) => {
      const eventDateValue = parseLocalDate(event.date);

      if (event.recurring) {
        return (
          eventDateValue.getMonth() === currentMonth.getMonth() &&
          eventDateValue.getDate() === day
        );
      }

      return (
        eventDateValue.getFullYear() === currentMonth.getFullYear() &&
        eventDateValue.getMonth() === currentMonth.getMonth() &&
        eventDateValue.getDate() === day
      );
    });
  };

  const isSelectedDate = (day: number) => {
    return (
      selectedDate.getFullYear() === currentMonth.getFullYear() &&
      selectedDate.getMonth() === currentMonth.getMonth() &&
      selectedDate.getDate() === day
    );
  };

  const isToday = (day: number) => {
    const today = new Date();

    return (
      today.getFullYear() === currentMonth.getFullYear() &&
      today.getMonth() === currentMonth.getMonth() &&
      today.getDate() === day
    );
  };

  const upcomingEvents = useMemo(() => {
    const today = getStartOfDay(new Date());

    return events
      .map((event) => ({
        ...event,
        nextDate: getNextOccurrence(event, today),
      }))
      .filter((event) => event.nextDate >= today)
      .sort((a, b) => a.nextDate.getTime() - b.nextDate.getTime());
  }, [events]);

  const selectedDateEvents = events.filter((event) => {
    const originalDate = parseLocalDate(event.date);

    if (event.recurring) {
      return (
        originalDate.getMonth() === selectedDate.getMonth() &&
        originalDate.getDate() === selectedDate.getDate()
      );
    }

    return formatDate(originalDate) === formatDate(selectedDate);
  });

  const openAddEvent = () => {
    setEventTitle("");
    setEventDescription("");
    setEventDate(formatDate(selectedDate));
    setRecurring(false);
    setSelectedColor(eventColors[0]);
    setModalVisible(true);
  };

  const saveEvent = () => {
    const trimmedTitle = eventTitle.trim();

    if (!trimmedTitle) {
      Alert.alert("Event title required", "Please enter an event title.");
      return;
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(eventDate)) {
      Alert.alert(
        "Invalid date",
        "Please enter the date in YYYY-MM-DD format.",
      );
      return;
    }

    const parsedDate = parseLocalDate(eventDate);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      formatDate(parsedDate) !== eventDate
    ) {
      Alert.alert("Invalid date", "Please enter a valid calendar date.");
      return;
    }

    const newEvent = {
      title: trimmedTitle,
      date: eventDate,
      recurring,
      description: eventDescription.trim(),
      icon: recurring ? "heart-outline" : "calendar-outline",
      color: selectedColor,
    };

    addEvent(newEvent);

    setSelectedDate(parsedDate);
    setCurrentMonth(
      new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1),
    );

    setModalVisible(false);

    Alert.alert("Event saved", "Your special day has been added.");
  };

  const confirmDeleteEvent = (event: SpecialDay) => {
    Alert.alert(
      "Delete event?",
      `Are you sure you want to delete "${event.title}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteEvent(event.id);
          },
        },
      ],
    );
  };

  const confirmClearAllEvents = () => {
    if (events.length === 0) {
      Alert.alert("No events", "There are no events to clear.");
      return;
    }

    Alert.alert(
      "Clear all events?",
      "This will permanently remove all special days from your calendar.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            clearEvents();
            Alert.alert(
              "Events cleared",
              "All special events have been removed.",
            );
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FFF7F2]">
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="mx-5 mt-2 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.8}
            className="h-11 w-11 items-center justify-center rounded-full bg-white"
            style={{
              shadowColor: COLORS.purple,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 5,
              elevation: 3,
            }}
          >
            <Ionicons name="chevron-back" size={25} color={COLORS.dark} />
          </TouchableOpacity>

          <Text className="font-poppins-bold text-2xl text-[#39304B]">
            Calendar
          </Text>

          <TouchableOpacity
            onPress={() => {
              const now = new Date();
              setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(getStartOfDay(now));
            }}
            className="h-11 w-11 items-center justify-center rounded-full bg-white"
          >
            <Ionicons name="calendar-outline" size={23} color={COLORS.purple} />
          </TouchableOpacity>
        </View>

        <Text className="mx-5 mt-4 text-center font-poppins text-sm text-[#8B8195]">
          Our special moments, all in one place 💜
        </Text>

        {/* Month navigation */}
        <View className="mx-5 mt-6 flex-row items-center justify-between rounded-full bg-[#EBD7EA] px-5 py-3">
          <TouchableOpacity onPress={goToPreviousMonth}>
            <Ionicons name="chevron-back" size={23} color={COLORS.dark} />
          </TouchableOpacity>

          <Text className="font-poppins-semibold text-lg text-[#39304B]">
            {monthName}
          </Text>

          <TouchableOpacity onPress={goToNextMonth}>
            <Ionicons name="chevron-forward" size={23} color={COLORS.dark} />
          </TouchableOpacity>
        </View>

        {/* Weekdays */}
        <View className="mx-5 mt-5 flex-row">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <View key={day} className="flex-1 items-center">
              <Text className="font-poppins-medium text-xs text-[#6F627C]">
                {day}
              </Text>
            </View>
          ))}
        </View>

        {/* Calendar grid */}
        <View className="mx-5 mt-3 flex-row flex-wrap">
          {calendarCells.map((day, index) => {
            if (day === null) {
              return (
                <View key={`empty-${index}`} className="w-[14.2857%] p-1">
                  <View className="h-11" />
                </View>
              );
            }

            const selected = isSelectedDate(day);
            const today = isToday(day);
            const hasEvent = isEventOnDate(day);

            return (
              <View key={day} className="w-[14.2857%] p-1">
                <TouchableOpacity
                  onPress={() =>
                    setSelectedDate(
                      new Date(
                        currentMonth.getFullYear(),
                        currentMonth.getMonth(),
                        day,
                      ),
                    )
                  }
                  activeOpacity={0.75}
                  className={`h-11 items-center justify-center rounded-xl ${
                    selected
                      ? "bg-[#5F4A8B]"
                      : today
                        ? "border border-[#C46C63] bg-[#FCEAE8]"
                        : "bg-white"
                  }`}
                >
                  <Text
                    className={`font-poppins-medium text-sm ${
                      selected
                        ? "text-white"
                        : today
                          ? "text-[#C46C63]"
                          : "text-[#39304B]"
                    }`}
                  >
                    {day}
                  </Text>

                  {hasEvent && (
                    <View
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        selected ? "bg-white" : "bg-[#C46C63]"
                      }`}
                    />
                  )}
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {/* Selected date */}
        <View className="mx-5 mt-5 rounded-2xl bg-white p-4">
          <Text className="font-poppins-semibold text-[#39304B]">
            {selectedDate.toLocaleDateString("en-KE", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </Text>

          {selectedDateEvents.length > 0 ? (
            selectedDateEvents.map((event) => (
              <View key={event.id} className="mt-3 flex-row items-center">
                <View
                  className="mr-3 h-9 w-9 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `${event.color}20`,
                  }}
                >
                  <Ionicons
                    name={event.icon as any}
                    size={19}
                    color={event.color}
                  />
                </View>

                <View className="flex-1">
                  <Text className="font-poppins-medium text-sm text-[#39304B]">
                    {event.title}
                  </Text>

                  {event.description ? (
                    <Text className="mt-1 font-poppins text-xs text-[#8B8195]">
                      {event.description}
                    </Text>
                  ) : null}
                </View>

                {/* Delete selected date event */}
                <TouchableOpacity
                  onPress={() => confirmDeleteEvent(event)}
                  activeOpacity={0.7}
                  className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-[#FCEAE8]"
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color={COLORS.coral}
                  />
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <Text className="mt-2 font-poppins text-sm text-[#A49BAF]">
              No special events on this date.
            </Text>
          )}
        </View>

        {/* Upcoming events */}
        <View className="mx-5 mt-7">
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text className="font-poppins-bold text-xl text-[#39304B]">
                Upcoming Events
              </Text>

              <Text className="mt-1 font-poppins text-xs text-[#8B8195]">
                {events.length} total events
              </Text>
            </View>

            {/* Clear all events */}
            {events.length > 0 && (
              <TouchableOpacity
                onPress={confirmClearAllEvents}
                activeOpacity={0.75}
                className="flex-row items-center rounded-full bg-[#FCEAE8] px-3 py-2"
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.coral} />

                <Text className="ml-1 font-poppins-semibold text-xs text-[#C46C63]">
                  Clear All
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {upcomingEvents.length > 0 ? (
            upcomingEvents.map((event) => (
              <View
                key={event.id}
                className="mb-3 flex-row items-center rounded-2xl p-4"
                style={{
                  backgroundColor: `${event.color}18`,
                }}
              >
                <View className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-white">
                  <Ionicons
                    name={event.icon as any}
                    size={24}
                    color={event.color}
                  />
                </View>

                <View className="flex-1">
                  <Text className="font-poppins-semibold text-sm text-[#39304B]">
                    {event.title}
                  </Text>

                  <Text className="mt-1 font-poppins text-xs text-[#8B8195]">
                    {getCountdown(event.nextDate)} •{" "}
                    {event.nextDate.toLocaleDateString("en-KE", {
                      month: "short",
                      day: "numeric",
                    })}
                  </Text>
                </View>

                <View className="flex-row items-center">
                  <View className="rounded-full bg-white px-3 py-2">
                    <Text
                      className="font-poppins-semibold text-xs"
                      style={{ color: event.color }}
                    >
                      {getCountdown(event.nextDate)}
                    </Text>
                  </View>

                  {/* Delete upcoming event */}
                  <TouchableOpacity
                    onPress={() => confirmDeleteEvent(event)}
                    activeOpacity={0.7}
                    className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-white"
                  >
                    <Ionicons
                      name="trash-outline"
                      size={17}
                      color={COLORS.coral}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View className="items-center rounded-2xl bg-white p-6">
              <Ionicons name="calendar-outline" size={32} color="#B9AFC5" />

              <Text className="mt-3 font-poppins-semibold text-[#39304B]">
                No upcoming events
              </Text>

              <Text className="mt-1 text-center font-poppins text-sm text-[#8B8195]">
                Add a special moment to your calendar.
              </Text>
            </View>
          )}
        </View>

        {/* Add event button */}
        <TouchableOpacity
          onPress={openAddEvent}
          activeOpacity={0.85}
          className="mx-5 mt-4 flex-row items-center justify-center rounded-2xl bg-[#5F4A8B] py-4"
          style={{
            shadowColor: COLORS.purple,
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.2,
            shadowRadius: 6,
            elevation: 4,
          }}
        >
          <Ionicons name="add" size={24} color="#FFFFFF" />
          <Text className="ml-2 font-poppins-semibold text-base text-white">
            Add Event
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Event Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/30"
        >
          <View className="max-h-[90%] rounded-t-3xl bg-[#FFF7F2] px-5 pb-8 pt-5">
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Modal header */}
              <View className="mb-5 flex-row items-center justify-between">
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  className="h-10 w-10 items-center justify-center rounded-full bg-white"
                >
                  <Ionicons name="chevron-back" size={22} color={COLORS.dark} />
                </TouchableOpacity>

                <Text className="font-poppins-bold text-xl text-[#39304B]">
                  Add Event
                </Text>

                <TouchableOpacity onPress={saveEvent}>
                  <Text className="font-poppins-semibold text-[#5F4A8B]">
                    Save
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Illustration */}
              <View className="mb-5 items-center">
                <View className="h-28 w-28 items-center justify-center rounded-full bg-[#F0EAF8]">
                  <Ionicons name="calendar" size={58} color={COLORS.purple} />
                  <Ionicons
                    name="heart"
                    size={23}
                    color={COLORS.coral}
                    style={{
                      position: "absolute",
                      top: 44,
                    }}
                  />
                </View>
              </View>

              <Text className="mb-3 font-poppins-bold text-lg text-[#39304B]">
                Event Details
              </Text>

              {/* Title */}
              <View className="mb-3 flex-row items-center rounded-2xl border border-[#F0DDE6] bg-white px-4">
                <Ionicons
                  name="create-outline"
                  size={21}
                  color={COLORS.purple}
                />
                <TextInput
                  value={eventTitle}
                  onChangeText={setEventTitle}
                  placeholder="Event title"
                  placeholderTextColor="#A49BAF"
                  className="ml-3 flex-1 py-4 font-poppins text-sm text-[#39304B]"
                  maxLength={60}
                />
              </View>

              {/* Description */}
              <View className="mb-3 rounded-2xl border border-[#F0DDE6] bg-white px-4">
                <TextInput
                  value={eventDescription}
                  onChangeText={setEventDescription}
                  placeholder="Add a description (optional)"
                  placeholderTextColor="#A49BAF"
                  multiline
                  textAlignVertical="top"
                  className="min-h-[85px] py-4 font-poppins text-sm text-[#39304B]"
                  maxLength={250}
                />
              </View>

              {/* Date */}
              <View className="mb-3 flex-row items-center rounded-2xl border border-[#F0DDE6] bg-white px-4">
                <Ionicons
                  name="calendar-outline"
                  size={21}
                  color={COLORS.purple}
                />
                <Text className="ml-3 font-poppins-semibold text-sm text-[#39304B]">
                  Date
                </Text>

                <TextInput
                  value={eventDate}
                  onChangeText={setEventDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A49BAF"
                  className="ml-auto flex-1 py-4 text-right font-poppins text-sm text-[#6F627C]"
                  autoCapitalize="none"
                />
              </View>

              {/* Repeat */}
              <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-[#F0DDE6] bg-white px-4 py-3">
                <View className="flex-row items-center">
                  <Ionicons
                    name="repeat-outline"
                    size={22}
                    color={COLORS.purple}
                  />
                  <Text className="ml-3 font-poppins-medium text-sm text-[#39304B]">
                    Repeat every year
                  </Text>
                </View>

                <Switch
                  value={recurring}
                  onValueChange={setRecurring}
                  trackColor={{
                    false: "#D8CDD9",
                    true: "#B99AD5",
                  }}
                  thumbColor={recurring ? COLORS.purple : "#FFFFFF"}
                />
              </View>

              {/* Color */}
              <Text className="mb-3 font-poppins-semibold text-base text-[#39304B]">
                Event Color
              </Text>

              <View className="mb-5 flex-row justify-between">
                {eventColors.map((color) => {
                  const selected = selectedColor === color;

                  return (
                    <Pressable
                      key={color}
                      onPress={() => setSelectedColor(color)}
                      className="h-10 w-10 items-center justify-center rounded-full"
                      style={{
                        borderWidth: selected ? 2 : 0,
                        borderColor: color,
                      }}
                    >
                      <View
                        className="h-7 w-7 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                    </Pressable>
                  );
                })}
              </View>

              {/* Save */}
              <TouchableOpacity
                onPress={saveEvent}
                activeOpacity={0.85}
                className="items-center rounded-2xl bg-[#5F4A8B] py-4"
              >
                <Text className="font-poppins-semibold text-base text-white">
                  Save Event
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                className="mt-3 items-center py-3"
              >
                <Text className="font-poppins-medium text-sm text-[#8B8195]">
                  Cancel
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

export default Calendar;
