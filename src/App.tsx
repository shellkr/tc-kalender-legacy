import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, X, Calendar, Upload, Settings, Moon, Sun, List, Grid, ChevronDown } from 'lucide-react';
import ListView from './components/ListView';
import MonthView from './components/MonthView';
import ConvertView from './components/ConvertView';
import SettingsView from './components/SettingsView';
import { fetchSwedishHolidays } from './components/HolidaysUtil';

const CalendarApp = () => {
  const loadFromStorage = (key, defaultValue) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Failed to load ${key} from localStorage:`, error);
      return defaultValue;
    }
  };

  // Profile state
  const [profiles, setProfiles] = useState(() => 
    loadFromStorage('tcapp_profiles', [{ id: 'default', name: 'Standard Profil', calendarIds: [] }])
  );
  const [activeProfileId, setActiveProfileId] = useState(() => 
    loadFromStorage('tcapp_activeProfileId', 'default')
  );
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState(loadFromStorage('tcapp_activeView', 'calendar'));
  const [events, setEvents] = useState(() => {
    const saved = loadFromStorage('tcapp_events', []);
    return saved.map(event => ({
      ...event,
      start: new Date(event.start),
      end: new Date(event.end)
    }));
  });
  const [calendarUrls, setCalendarUrls] = useState(loadFromStorage('tcapp_calendarUrls', []));
  const [visibleCalendars, setVisibleCalendars] = useState(() => {
    const activeProfile = loadFromStorage('tcapp_profiles', [{ id: 'default', name: 'Standard Profil', calendarIds: [] }])
      .find(p => p.id === loadFromStorage('tcapp_activeProfileId', 'default'));
    
    if (activeProfile && activeProfile.calendarIds.length > 0) {
      return activeProfile.calendarIds;
    }
    
    const saved = loadFromStorage('tcapp_visibleCalendars', null);
    if (saved === null) {
      const urls = loadFromStorage('tcapp_calendarUrls', []);
      return urls.map(cal => cal.id);
    }
    return saved;
  });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(loadFromStorage('tcapp_selectedDate', new Date().toISOString().split('T')[0]));
  const [viewMode, setViewMode] = useState(loadFromStorage('tcapp_viewMode', 'list'));
  const [isDarkMode, setIsDarkMode] = useState(loadFromStorage('tcapp_darkMode', false));
  const [urlInput, setUrlInput] = useState('');
  const [isReloadingCalendars, setIsReloadingCalendars] = useState(false);
  const [holidays, setHolidays] = useState({});
  const [hiddenEvents, setHiddenEvents] = useState(loadFromStorage('tcapp_hiddenEvents', []));

  const hasAutoReloaded = useRef(false);

  const [keywordRules, setKeywordRules] = useState(loadFromStorage('tcapp_keywordRules', [
    { id: 'kti', keywords: ['kti'], color: '#ff6b35', textColor: '#ffffff', name: 'KTI' },
    { id: 'lga', keywords: ['lga'], color: '#22c55e', textColor: '#ffffff', name: 'LGA' },
    { id: 'veto', keywords: ['veto'], color: '#ffffff', textColor: '#000000', name: 'VETO' },
    { id: 'ry', keywords: ['ry'], color: '#bfdbfe', textColor: '#000000', name: 'RY' },
    { id: 'byte', keywords: ['turbyte', 'byte'], color: '#a855f7', textColor: '#ffffff', name: 'Turbyte' },
  ]));

  // Update visible calendars when active profile changes
  useEffect(() => {
    const activeProfile = profiles.find(p => p.id === activeProfileId);
    if (activeProfile && activeProfile.calendarIds.length > 0) {
      setVisibleCalendars(activeProfile.calendarIds);
    }
  }, [activeProfileId, profiles]);

  // Save profile data to localStorage
  useEffect(() => {
    localStorage.setItem('tcapp_profiles', JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem('tcapp_activeProfileId', JSON.stringify(activeProfileId));
  }, [activeProfileId]);

  useEffect(() => {
    localStorage.setItem('tcapp_activeView', JSON.stringify(activeView));
  }, [activeView]);

  useEffect(() => {
    localStorage.setItem('tcapp_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('tcapp_calendarUrls', JSON.stringify(calendarUrls));
  }, [calendarUrls]);

  useEffect(() => {
    localStorage.setItem('tcapp_visibleCalendars', JSON.stringify(visibleCalendars));
  }, [visibleCalendars]);

  useEffect(() => {
    localStorage.setItem('tcapp_selectedDate', JSON.stringify(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    localStorage.setItem('tcapp_viewMode', JSON.stringify(viewMode));
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem('tcapp_darkMode', JSON.stringify(isDarkMode));
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('tcapp_keywordRules', JSON.stringify(keywordRules));
  }, [keywordRules]);

  useEffect(() => {
    localStorage.setItem('tcapp_hiddenEvents', JSON.stringify(hiddenEvents));
  }, [hiddenEvents]);

  const parseICS = useCallback((icsContent, calendarId) => {
    const lines = icsContent.split(/\r\n|\n|\r/);
    const newEvents = [];
    let currentEvent = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line === 'BEGIN:VEVENT') {
        currentEvent = { calendarId };
      } else if (line === 'END:VEVENT' && currentEvent) {
        if (currentEvent.start && currentEvent.end && currentEvent.summary) {
          newEvents.push(currentEvent);
        }
        currentEvent = null;
      } else if (currentEvent) {
        if (line.startsWith('SUMMARY:')) {
          currentEvent.summary = line.substring(8);
        } else if (line.startsWith('DTSTART')) {
          const dateStr = line.split(':')[1];
          currentEvent.start = parseDateString(dateStr);
        } else if (line.startsWith('DTEND')) {
          const dateStr = line.split(':')[1];
          currentEvent.end = parseDateString(dateStr);
        } else if (line.startsWith('DESCRIPTION:')) {
          currentEvent.description = line.substring(12);
        } else if (line.startsWith('UID:')) {
          currentEvent.id = line.substring(4);
        }
      }
    }

    return newEvents;
  }, []);

  const parseDateString = (dateStr) => {
    const year = parseInt(dateStr.substring(0, 4));
    const month = parseInt(dateStr.substring(4, 6)) - 1;
    const day = parseInt(dateStr.substring(6, 8));
    
    if (dateStr.length > 8) {
      const hour = parseInt(dateStr.substring(9, 11));
      const minute = parseInt(dateStr.substring(11, 13));
      const second = parseInt(dateStr.substring(13, 15));
      return new Date(year, month, day, hour, minute, second);
    }
    
    return new Date(year, month, day);
  };

  const fetchCalendarContent = useCallback(async (url) => {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      console.error('Error fetching calendar:', error);
      throw error;
    }
  }, []);

  const reloadAllCalendars = useCallback(async () => {
    setIsReloadingCalendars(true);
    try {
      const allEvents = [];
      
      for (const calendar of calendarUrls) {
        try {
          const icsContent = await fetchCalendarContent(calendar.url);
          const calendarEvents = parseICS(icsContent, calendar.id);
          allEvents.push(...calendarEvents);
        } catch (error) {
          console.error(`Failed to load calendar ${calendar.name}:`, error);
        }
      }
      
      setEvents(allEvents);
    } catch (error) {
      console.error('Error reloading calendars:', error);
    } finally {
      setIsReloadingCalendars(false);
    }
  }, [calendarUrls, fetchCalendarContent, parseICS]);

  useEffect(() => {
    if (!hasAutoReloaded.current && calendarUrls.length > 0) {
      hasAutoReloaded.current = true;
      reloadAllCalendars();
    }
  }, [calendarUrls.length, reloadAllCalendars]);

  useEffect(() => {
    const currentYear = new Date().getFullYear();
    const fetchHolidays = async () => {
      const result = await fetchSwedishHolidays(currentYear);
      setHolidays(result);
    };
    fetchHolidays();
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  const swedishDays = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag'];
  const swedishMonths = ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];

  const getWeekNumber = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  };

  const generateDateRange = (startDate, days = 365) => {
    const dates = [];
    const current = new Date(startDate);
    
    for (let i = 0; i < days; i++) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return dates;
  };

  const getEventClass = (summary) => {
    const lowerSummary = summary.toLowerCase();
    for (const rule of keywordRules) {
      if (rule.keywords.some(keyword => lowerSummary.includes(keyword.toLowerCase()))) {
        return rule.id;
      }
    }
    return '';
  };

  const getEventColor = (summary) => {
    const lowerSummary = summary.toLowerCase();
    for (const rule of keywordRules) {
      if (rule.keywords.some(keyword => lowerSummary.includes(keyword.toLowerCase()))) {
        return rule.color;
      }
    }
    return '';
  };

  const getEventTextColor = (summary) => {
    const lowerSummary = summary.toLowerCase();
    for (const rule of keywordRules) {
      if (rule.keywords.some(keyword => lowerSummary.includes(keyword.toLowerCase()))) {
        return rule.textColor;
      }
    }
    return '';
  };

  const cardClasses = `${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`;

  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <header className={`sticky top-0 z-50 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Calendar className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold">Kalender</h1>
              
              {/* Profile Switcher Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                    isDarkMode 
                      ? 'border-gray-600 hover:bg-gray-700' 
                      : 'border-gray-300 hover:bg-gray-50'
                  } transition-colors`}
                >
                  <span className="font-medium">{activeProfile.name}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isProfileDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {isProfileDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setIsProfileDropdownOpen(false)}
                    />
                    <div className={`absolute left-0 mt-2 w-64 rounded-lg shadow-lg border z-20 ${
                      isDarkMode 
                        ? 'bg-gray-800 border-gray-700' 
                        : 'bg-white border-gray-200'
                    }`}>
                      <div className="p-2">
                        {profiles.map(profile => (
                          <button
                            key={profile.id}
                            onClick={() => {
                              setActiveProfileId(profile.id);
                              setIsProfileDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded ${
                              profile.id === activeProfileId
                                ? isDarkMode 
                                  ? 'bg-blue-900 text-white' 
                                  : 'bg-blue-50 text-blue-900'
                                : isDarkMode
                                  ? 'hover:bg-gray-700'
                                  : 'hover:bg-gray-50'
                            } transition-colors`}
                          >
                            <div className="font-medium">{profile.name}</div>
                            <div className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              {profile.calendarIds.length} kalendrar
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveView('calendar')}
                className={`px-4 py-2 rounded-lg ${
                  activeView === 'calendar'
                    ? 'bg-blue-600 text-white'
                    : isDarkMode
                    ? 'text-gray-300 hover:bg-gray-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                Kalender
              </button>
              <button
                onClick={() => setActiveView('convert')}
                className={`px-4 py-2 rounded-lg ${
                  activeView === 'convert'
                    ? 'bg-blue-600 text-white'
                    : isDarkMode
                    ? 'text-gray-300 hover:bg-gray-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Upload className="w-4 h-4 inline mr-2" />
                Konvertera
              </button>
              <button
                onClick={() => setActiveView('settings')}
                className={`px-4 py-2 rounded-lg ${
                  activeView === 'settings'
                    ? 'bg-blue-600 text-white'
                    : isDarkMode
                    ? 'text-gray-300 hover:bg-gray-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Settings className="w-4 h-4 inline mr-2" />
                Inställningar
              </button>
              <button
                onClick={toggleDarkMode}
                className={`p-2 rounded-lg ${
                  isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'calendar' && (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Mina händelser</h2>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                    viewMode === 'list'
                      ? 'bg-blue-600 text-white'
                      : isDarkMode
                      ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  <List className="w-4 h-4" />
                  Lista
                </button>
                <button
                  onClick={() => setViewMode('month')}
                  className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                    viewMode === 'month'
                      ? 'bg-blue-600 text-white'
                      : isDarkMode
                      ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  <Grid className="w-4 h-4" />
                  Månad
                </button>
              </div>
            </div>

            {viewMode === 'list' ? (
              <ListView
                events={events}
                setEvents={setEvents}
                visibleCalendars={visibleCalendars}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                isDarkMode={isDarkMode}
                keywordRules={keywordRules}
                swedishDays={swedishDays}
                getWeekNumber={getWeekNumber}
                generateDateRange={generateDateRange}
                getEventClass={getEventClass}
                getEventColor={getEventColor}
                getEventTextColor={getEventTextColor}
                cardClasses={cardClasses}
                holidays={holidays}
                hiddenEvents={hiddenEvents}
                setHiddenEvents={setHiddenEvents}
              />
            ) : (
              <MonthView
                events={events}
                visibleCalendars={visibleCalendars}
                currentDate={currentDate}
                setCurrentDate={setCurrentDate}
                selectedDate={selectedDate}
                isDarkMode={isDarkMode}
                swedishDays={swedishDays}
                swedishMonths={swedishMonths}
                getEventClass={getEventClass}
                getEventColor={getEventColor}
                getEventTextColor={getEventTextColor}
                getWeekNumber={getWeekNumber}
                cardClasses={cardClasses}
                holidays={holidays}
              />
            )}
          </div>
        )}

        {activeView === 'convert' && (
          <ConvertView
            events={events}
            setEvents={setEvents}
            calendarUrls={calendarUrls}
            setCalendarUrls={setCalendarUrls}
            isDarkMode={isDarkMode}
            parseICS={parseICS}
            cardClasses={cardClasses}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            isDarkMode={isDarkMode}
            toggleDarkMode={toggleDarkMode}
            keywordRules={keywordRules}
            setKeywordRules={setKeywordRules}
            calendarUrls={calendarUrls}
            setCalendarUrls={setCalendarUrls}
            visibleCalendars={visibleCalendars}
            setVisibleCalendars={setVisibleCalendars}
            events={events}
            setEvents={setEvents}
            urlInput={urlInput}
            setUrlInput={setUrlInput}
            parseICS={parseICS}
            fetchCalendarContent={fetchCalendarContent}
            cardClasses={cardClasses}
            hiddenEvents={hiddenEvents}
            setHiddenEvents={setHiddenEvents}
            reloadAllCalendars={reloadAllCalendars}
            profiles={profiles}
            setProfiles={setProfiles}
            activeProfileId={activeProfileId}
            setActiveProfileId={setActiveProfileId}
          />
        )}
      </main>
    </div>
  );
};

export default CalendarApp;
