import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "nativewind";

export type ThemePreference = "light" | "dark" | "system";

interface ThemeContextType {
  theme: ThemePreference;
  isDark: boolean;
  isReady: boolean;
  setTheme: (theme: ThemePreference) => Promise<void>;
}

const THEME_STORAGE_KEY = "mj_theme_preference";

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const { colorScheme, setColorScheme } = useColorScheme();

  const [theme, setThemePreference] = useState<ThemePreference>("system");

  const [isReady, setIsReady] = useState(false);

  // Restore the previously selected theme.
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);

        const validTheme: ThemePreference =
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
            ? savedTheme
            : "system";

        setThemePreference(validTheme);
        setColorScheme(validTheme);
      } catch (error) {
        console.error("Failed to load theme:", error);
        setColorScheme("system");
      } finally {
        setIsReady(true);
      }
    };

    loadTheme();
  }, [setColorScheme]);

  // Update and persist the selected theme.
  const setTheme = async (newTheme: ThemePreference) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);

      setThemePreference(newTheme);
      setColorScheme(newTheme);
    } catch (error) {
      console.error("Failed to save theme:", error);
      throw error;
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: colorScheme === "dark",
        isReady,
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

// Custom hook for accessing the theme.
export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
};
