import React, { createContext, useContext, useState, ReactNode } from "react";

export type SpecialDay = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  recurring: boolean;
  description?: string;
  icon: string;
  color: string;
};

type SpecialDaysContextType = {
  events: SpecialDay[];
  addEvent: (event: Omit<SpecialDay, "id">) => void;
  deleteEvent: (eventId: string) => void;
  clearEvents: () => void;
};

const initialEvents: SpecialDay[] = [
  {
    id: "1",
    title: "Dennis's Birthday",
    date: "2026-11-11",
    recurring: true,
    icon: "gift-outline",
    color: "#C46C63",
  },
  {
    id: "2",
    title: "Our Friendship Anniversary",
    date: "2026-10-13",
    recurring: true,
    icon: "heart-outline",
    color: "#5F4A8B",
  },
  {
    id: "3",
    title: "Our First Meeting",
    date: "2026-08-10",
    recurring: false,
    icon: "calendar-outline",
    color: "#5C968B",
  },
];

const SpecialDaysContext = createContext<SpecialDaysContextType | undefined>(
  undefined,
);

export const SpecialDaysProvider = ({ children }: { children: ReactNode }) => {
  const [events, setEvents] = useState<SpecialDay[]>(initialEvents);

  // Add a new event
  const addEvent = (event: Omit<SpecialDay, "id">) => {
    const newEvent: SpecialDay = {
      ...event,
      id: `${Date.now()}`,
    };

    setEvents((previousEvents) => [...previousEvents, newEvent]);
  };

  // Delete one event using its ID
  const deleteEvent = (eventId: string) => {
    setEvents((previousEvents) =>
      previousEvents.filter((event) => event.id !== eventId),
    );
  };

  // Clear all events
  const clearEvents = () => {
    setEvents([]);
  };

  return (
    <SpecialDaysContext.Provider
      value={{
        events,
        addEvent,
        deleteEvent,
        clearEvents,
      }}
    >
      {children}
    </SpecialDaysContext.Provider>
  );
};

export const useSpecialDays = () => {
  const context = useContext(SpecialDaysContext);

  if (!context) {
    throw new Error("useSpecialDays must be used inside SpecialDaysProvider");
  }

  return context;
};
