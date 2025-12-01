import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, X, Calendar, Upload, Settings, Moon, Sun, List, Grid, User, LogOut } from 'lucide-react';
import ListView from './components/ListView';
import MonthView from './components/MonthView';
import ConvertView from './components/ConvertView';
import SettingsView from './components/SettingsView';
import LoginView from './components/LoginView';
import { fetchSwedishHolidays } from './components/HolidaysUtil';

const CalendarApp = () => {
  const API_URL = 'http://localhost:3001/api';
  
  const loadFromStorage = (key, defaultValue) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Failed to load ${key} from localStorage:`, error);
      return defaultValue;
    }
  };

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(() => !!localStorage.getItem('tcapp_auth_token'));
  const [username, setUsername] = useState(() => localStorage.getItem('tcapp_username') || '');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('tcapp_auth_token') || '');

  // Profile state
  const [profiles, setProfiles] = useState(() => 
    loadFromStorage('tcapp_profiles', [{ id: 'default', name: 'Standard', calendarIds: [] }])
  );
  const [activeProfileId, setActiveProfileId] = useState(() => 
    loadFromStorage('tcapp_activeProfileId', 'default')
  );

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

  // Sync settings to backend when logged in
  useEffect(() => {
    if (!isLoggedIn || !username) return;

    const syncSettings = async () => {
      try {
        const settings = {
          profiles,
          activeProfileId,
          activeView,
          calendarUrls,
          visibleCalendars,
          selectedDate,
          viewMode,
          isDarkMode,
          keywordRules,
          hiddenEvents
        };

        await fetch(`${API_URL}/settings/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, settings })
        });
      } catch (error) {
        console.error('Failed to sync settings:', error);
      }
    };

    const timeoutId = setTimeout(syncSettings, 1000);
    return () => clearTimeout(timeoutId);
  }, [isLoggedIn, username, profiles, activeProfileId, activeView, calendarUrls, visibleCalendars, selectedDate, viewMode, isDarkMode, keywordRules, hiddenEvents]);

  // Login handler
  const handleLogin = async (loginUsername: string, token: string) => {
    setUsername(loginUsername);
    setAuthToken(token);
    setIsLoggedIn(true);
    
    localStorage.setItem('tcapp_username', loginUsername);
    localStorage.setItem('tcapp_auth_token', token);

    // Load settings from backend
    try {
      const response = await fetch(`${API_URL}/settings/get`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername })
      });

      const data = await response.json();
      
      if (data.success && data.settings) {
        const s = data.settings;
        if (s.profiles) setProfiles(s.profiles);
        if (s.activeProfileId) setActiveProfileId(s.activeProfileId);
        if (s.activeView) setActiveView(s.activeView);
        if (s.calendarUrls) setCalendarUrls(s.calendarUrls);
        if (s.visibleCalendars) setVisibleCalendars(s.visibleCalendars);
        if (s.selectedDate) setSelectedDate(s.selectedDate);
        if (s.viewMode) setViewMode(s.viewMode);
        if (s.isDarkMode !== undefined) setIsDarkMode(s.isDarkMode);
        if (s.keywordRules) setKeywordRules(s.keywordRules);
        if (s.hiddenEvents) setHiddenEvents(s.hiddenEvents);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  // Logout handler
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername('');
    setAuthToken('');
    localStorage.removeItem('tcapp_username');
    localStorage.removeItem('tcapp_auth_token');
  };

  const parseICS = useCallback((icsContent, calendarId) => {
    const lines = icsContent.split(/\r\n|\n|\r/);
    const newEvents = [];
    let currentEvent = null;
    let calendarName = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Extract calendar name
      if (line.startsWith('X-WR-CALNAME:')) {
        calendarName = line.substring(13).trim();
      }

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

    return { events: newEvents, calendarName };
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
      // Try direct fetch first
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.text();
    } catch (error) {
      // If direct fetch fails (likely CORS), try with CORS proxy
      console.warn('Direct fetch failed, trying with CORS proxy:', error);
      try {
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`;
        const proxyResponse = await fetch(proxyUrl);
        if (!proxyResponse.ok) {
          throw new Error(`Proxy fetch failed! status: ${proxyResponse.status}`);
        }
        return await proxyResponse.text();
      } catch (proxyError) {
        console.error('Both direct and proxy fetch failed:', proxyError);
        throw new Error('Kunde inte hämta kalender. Kontrollera att URL:en är korrekt och tillgänglig.');
      }
    }
  }, []);

  const reloadAllCalendars = useCallback(async () => {
    setIsReloadingCalendars(true);
    try {
      const allEvents = [];
      
      for (const calendar of calendarUrls) {
        try {
          const icsContent = await fetchCalendarContent(calendar.url);
          const parseResult = parseICS(icsContent, calendar.id);
          allEvents.push(...parseResult.events);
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

  const menuItems = [
    { id: 'calendar', icon: Calendar, label: 'Kalendervy' },
    { id: 'convert', icon: Upload, label: 'CSV till ICS' },
    { id: 'settings', icon: Settings, label: 'Inställningar' }
  ];

  const cardClasses = `${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`;
  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  // Show login view if not logged in
  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
        <LoginView isDarkMode={isDarkMode} onLogin={handleLogin} />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <header className={`sticky top-0 z-50 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b shadow-sm`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode 
                    ? 'text-gray-300 hover:bg-gray-700' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                aria-label="Toggle menu"
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <div className="flex items-center gap-2">
                <Calendar className="text-blue-600" size={28} />
                <h1 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                  Kalendervyn
                </h1>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-lg text-sm ${isDarkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                {username}
              </span>
              
              <div className="relative">
                <User className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`} size={16} />
                <select
                  value={activeProfileId}
                  onChange={(e) => setActiveProfileId(e.target.value)}
                  className={`pl-9 pr-3 py-2 rounded-lg border ${
                    isDarkMode 
                      ? 'bg-gray-700 border-gray-600 text-white' 
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                >
                  {profiles.map(profile => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <button
                onClick={toggleDarkMode}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode 
                    ? 'text-gray-300 hover:bg-gray-700' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                aria-label="Toggle dark mode"
              >
                {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              <button
                onClick={handleLogout}
                className={`p-2 rounded-lg transition-colors ${
                  isDarkMode 
                    ? 'text-gray-300 hover:bg-gray-700' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                aria-label="Logout"
                title="Logga ut"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar Menu */}
      {isMenuOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setIsMenuOpen(false)}
          />
          <div className={`fixed left-0 top-0 h-full w-64 ${isDarkMode ? 'bg-gray-800' : 'bg-white'} shadow-lg z-50 transform transition-transform`}>
            <div className="p-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Meny</h2>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className={`p-2 rounded-lg ${isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                >
                  <X size={20} />
                </button>
              </div>
              
              <nav className="space-y-1">
                {menuItems.map(item => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveView(item.id);
                        setIsMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : isDarkMode
                          ? 'text-gray-300 hover:bg-gray-700'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <Icon size={20} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </>
      )}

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
