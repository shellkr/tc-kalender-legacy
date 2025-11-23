import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Profile, Calendar, CalendarEvent, KeywordRule } from '@/lib/types';
import { loadFromStorage, saveToStorage } from '@/lib/storage';

interface AppContextType {
  profiles: Profile[];
  setProfiles: (profiles: Profile[]) => void;
  activeProfileId: string | null;
  setActiveProfileId: (id: string | null) => void;
  calendars: Calendar[];
  setCalendars: (calendars: Calendar[]) => void;
  events: CalendarEvent[];
  setEvents: (events: CalendarEvent[]) => void;
  keywordRules: KeywordRule[];
  setKeywordRules: (rules: KeywordRule[]) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [profiles, setProfilesState] = useState<Profile[]>(() =>
    loadFromStorage('cal_profiles', [{ id: 'default', name: 'Standard', calendarIds: [] }])
  );
  
  const [activeProfileId, setActiveProfileIdState] = useState<string | null>(() =>
    loadFromStorage('cal_activeProfile', 'default')
  );
  
  const [calendars, setCalendarsState] = useState<Calendar[]>(() =>
    loadFromStorage('cal_calendars', [])
  );
  
  const [events, setEventsState] = useState<CalendarEvent[]>(() => {
    const saved = loadFromStorage<any[]>('cal_events', []);
    return saved.map(event => ({
      ...event,
      start: new Date(event.start),
      end: new Date(event.end)
    }));
  });
  
  const [keywordRules, setKeywordRulesState] = useState<KeywordRule[]>(() =>
    loadFromStorage('cal_keywordRules', [
      { id: 'kti', keywords: ['kti'], color: '#ef4444', textColor: '#ffffff', name: 'KTI' },
      { id: 'lga', keywords: ['lga'], color: '#22c55e', textColor: '#ffffff', name: 'LGA' },
      { id: 'veto', keywords: ['veto'], color: '#ffffff', textColor: '#000000', name: 'VETO' },
    ])
  );
  
  const [selectedDate, setSelectedDateState] = useState(() =>
    loadFromStorage('cal_selectedDate', new Date().toISOString().split('T')[0])
  );
  
  const [isDarkMode, setIsDarkMode] = useState(() =>
    loadFromStorage('cal_darkMode', false)
  );

  // Save to storage whenever state changes
  useEffect(() => {
    saveToStorage('cal_profiles', profiles);
  }, [profiles]);

  useEffect(() => {
    saveToStorage('cal_activeProfile', activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    saveToStorage('cal_calendars', calendars);
  }, [calendars]);

  useEffect(() => {
    saveToStorage('cal_events', events);
  }, [events]);

  useEffect(() => {
    saveToStorage('cal_keywordRules', keywordRules);
  }, [keywordRules]);

  useEffect(() => {
    saveToStorage('cal_selectedDate', selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    saveToStorage('cal_darkMode', isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const setProfiles = (newProfiles: Profile[]) => {
    setProfilesState(newProfiles);
  };

  const setActiveProfileId = (id: string | null) => {
    setActiveProfileIdState(id);
  };

  const setCalendars = (newCalendars: Calendar[]) => {
    setCalendarsState(newCalendars);
  };

  const setEvents = (newEvents: CalendarEvent[]) => {
    setEventsState(newEvents);
  };

  const setKeywordRules = (newRules: KeywordRule[]) => {
    setKeywordRulesState(newRules);
  };

  const setSelectedDate = (date: string) => {
    setSelectedDateState(date);
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  return (
    <AppContext.Provider
      value={{
        profiles,
        setProfiles,
        activeProfileId,
        setActiveProfileId,
        calendars,
        setCalendars,
        events,
        setEvents,
        keywordRules,
        setKeywordRules,
        selectedDate,
        setSelectedDate,
        isDarkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
