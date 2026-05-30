import AsyncStorage from "@react-native-async-storage/async-storage";
import * as React from "react";

export interface UserPreferences {
  currency: string;
  currencySymbol: string;
  language: string;
  defaultView: "list" | "grid";
  notificationsEnabled: boolean;
  budgetAlerts: boolean;
  goalReminders: boolean;
  weeklyReports: boolean;
}

interface PreferencesContextType {
  preferences: UserPreferences;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  currency: "GHS",
  currencySymbol: "GH₵",
  language: "English",
  defaultView: "list",
  notificationsEnabled: true,
  budgetAlerts: true,
  goalReminders: true,
  weeklyReports: false,
};

const STORAGE_KEY = "userPreferences";

const PreferencesContext = React.createContext<
  PreferencesContextType | undefined
>(undefined);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [preferences, setPreferences] =
    React.useState<UserPreferences>(DEFAULT_PREFERENCES);
  const hasHydrated = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (cancelled) return;
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<UserPreferences>;
          setPreferences((prev) => ({ ...prev, ...parsed }));
        }
      } catch (error) {
        console.error("Failed to load preferences:", error);
      } finally {
        if (!cancelled) {
          hasHydrated.current = true;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    if (!hasHydrated.current) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)).catch(
      (error) => {
        console.error("Failed to save preferences:", error);
      },
    );
  }, [preferences]);

  const updatePreferences = React.useCallback(
    (updates: Partial<UserPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...updates }));
    },
    [],
  );

  const resetPreferences = React.useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        updatePreferences,
        resetPreferences,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export const usePreferences = () => {
  const context = React.useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return context;
};
