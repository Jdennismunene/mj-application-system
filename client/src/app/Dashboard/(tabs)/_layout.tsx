import { Tabs } from "expo-router";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useTheme } from "@/app/context/ThemeContext";

type TabIconProps = {
  name: keyof typeof Ionicons.glyphMap;
  label: string;
  focused: boolean;
  isDark: boolean;
};

const TabIcon = ({ name, label, focused, isDark }: TabIconProps) => {
  return (
    <View className="flex-1 items-center justify-center gap-1">
      {/* Icon container */}
      <View
        className={`h-9 w-9 items-center justify-center rounded-full ${
          focused
            ? isDark
              ? "bg-white/15 border border-white/20"
              : "bg-white/20 border border-white/30"
            : "bg-transparent"
        }`}
      >
        <Ionicons
          name={name}
          size={22}
          color={
            focused
              ? "#FFFFFF"
              : isDark
                ? "rgba(255,255,255,0.65)"
                : "rgba(255,255,255,0.8)"
          }
        />
      </View>

      {/* Tab label */}
      <Text
        className={`text-[10px] ${
          focused ? "text-white font-bold" : "text-white/70 font-medium"
        }`}
      >
        {label}
      </Text>
    </View>
  );
};

const TabsLayout = () => {
  const { isDark } = useTheme();

  const tabBackground = isDark ? "#30283A" : "#FF786B";

  const tabBorder = isDark
    ? "rgba(255,255,255,0.12)"
    : "rgba(255,255,255,0.25)";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,

        tabBarStyle: {
          position: "absolute",
          bottom: 15,
          left: 14,
          right: 14,
          height: 68,
          backgroundColor: "transparent",
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: tabBorder,
          borderRadius: 40,
          elevation: 12,
          shadowColor: isDark ? "#000000" : "#003F48",
          shadowOffset: {
            width: 0,
            height: 6,
          },
          shadowOpacity: isDark ? 0.4 : 0.25,
          shadowRadius: 12,
          paddingTop: 12,
          paddingBottom: 5,
        },

        tabBarBackground: () => (
          <View className="flex-1 overflow-hidden rounded-full">
            <BlurView
              intensity={isDark ? 85 : 65}
              tint="dark"
              className="absolute inset-0"
            />

            <View
              className="absolute inset-0 rounded-full"
              style={{
                backgroundColor: isDark
                  ? "rgba(48,40,58,0.90)"
                  : "rgba(255,120,107,0.65)",
              }}
            />
          </View>
        ),

        tabBarItemStyle: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        },
      }}
    >
      {/* HOME */}
      <Tabs.Screen
        name="Home"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "home" : "home-outline"}
              label="Home"
              focused={focused}
              isDark={isDark}
            />
          ),
        }}
      />

      {/* NOTES */}
      <Tabs.Screen
        name="Notes"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "document-text" : "document-text-outline"}
              label="Notes"
              focused={focused}
              isDark={isDark}
            />
          ),
        }}
      />

      {/* MEMORIES */}
      <Tabs.Screen
        name="Memories"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "image" : "image-outline"}
              label="Memories"
              focused={focused}
              isDark={isDark}
            />
          ),
        }}
      />

      {/* CHAT */}
      <Tabs.Screen
        name="Chat"
        options={{
          tabBarStyle: { display: "none" },
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "chatbubbles" : "chatbubbles-outline"}
              label="Chat"
              focused={focused}
              isDark={isDark}
            />
          ),
        }}
      />

      {/* PROFILE */}
      <Tabs.Screen
        name="Profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              name={focused ? "person" : "person-outline"}
              label="Profile"
              focused={focused}
              isDark={isDark}
            />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
