import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, X, Calendar, Upload, Settings, Moon, Sun, List, Grid, User, Save } from 'lucide-react';
import ListView from './components/ListView';
import MonthView from './components/MonthView';
import ConvertView from './components/ConvertView';
import SettingsView from './components/SettingsView';
import AuthView from './components/AuthView';
import { fetchSwedishHolidays } from './components/HolidaysUtil';
import { encryptData, decryptData, hashUsername } from './utils/crypto';

const CalendarApp = () => {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userPassword, setUserPassword] = useState('');
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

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
  
  // Initialize visible calendars from active profile
  const [visibleCalendars, setVisibleCalendars] = useState(() => {
    const savedProfiles = loadFromStorage('tcapp_profiles', [{ id: 'default', name: 'Standard', calendarIds: [] }]);
    const savedActiveId = loadFromStorage('tcapp_activeProfileId', 'default');
    const activeProfile = savedProfiles.find(p => p.id === savedActiveId);
    
    if (activeProfile && activeProfile.calendarIds && activeProfile.calendarIds.length > 0) {
      return activeProfile.calendarIds;
    }
    
    // Fallback to all calendars if profile has no selection
    const urls = loadFromStorage('tcapp_calendarUrls', []);
    return urls.map(cal => cal.id);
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
  // Track if we're currently switching profiles to prevent sync loops
  const isProfileSwitching = useRef(false);
  const saveTimeoutRef = useRef(null);

  const [keywordRules, setKeywordRules] = useState(loadFromStorage('tcapp_keywordRules', [
    { id: 'kti', keywords: ['kti'], color: '#ff6b35', textColor: '#ffffff', name: 'KTI' },
    { id: 'lga', keywords: ['lga'], color: '#22c55e', textColor: '#ffffff', name: 'LGA' },
    { id: 'veto', keywords: ['veto'], color: '#ffffff', textColor: '#000000', name: 'VETO' },
    { id: 'ry', keywords: ['ry'], color: '#bfdbfe', textColor: '#000000', name: 'RY' },
    { id: 'byte', keywords: ['turbyte', 'byte'], color: '#a855f7', textColor: '#ffffff', name: 'Turbyte' },
  ]));

  // Check authentication on mount
  useEffect(() => {
    const session = localStorage.getItem('tcapp_auth_session');
    if (session) {
      try {
        const sessionData = JSON.parse(session);
        const storedPassword = sessionStorage.getItem('tcapp_temp_password');
        
        if (storedPassword) {
          // We have the password, can fully restore session
          setCurrentUser(sessionData.username);
          setUserPassword(storedPassword);
          setIsAuthenticated(true);
          loadSettingsFromServer(sessionData.username, storedPassword);
        } else {
          // No password - need to re-authenticate
          console.log('Session expired, password not available');
          localStorage.removeItem('tcapp_auth_session');
        }
      } catch (error) {
        console.error('Invalid session:', error);
        localStorage.removeItem('tcapp_auth_session');
      }
    }
  }, []);

  // Load settings from server
  const loadSettingsFromServer = async (username, password) => {
    try {
      const userHash = await hashUsername(username);
      const filename = `${userHash}.json`;
      
      const response = await fetch(`/api/storage?file=${filename}`);
      if (response.ok) {
        const encryptedData = await response.text();
        console.log('Settings file found on server, decrypting...');
        
        try {
          const settingsData = await decryptData(encryptedData, password);
          console.log('Settings decrypted successfully');
          
          // Apply loaded settings
          if (settingsData.calendarUrls) setCalendarUrls(settingsData.calendarUrls);
          if (settingsData.keywordRules) setKeywordRules(settingsData.keywordRules);
          if (settingsData.profiles) setProfiles(settingsData.profiles);
          if (settingsData.activeProfileId) setActiveProfileId(settingsData.activeProfileId);
          if (settingsData.darkMode !== undefined) setIsDarkMode(settingsData.darkMode);
          
          // Set visible calendars from active profile
          const activeProfile = (settingsData.profiles || []).find(
            p => p.id === (settingsData.activeProfileId || 'default')
          );
          if (activeProfile && activeProfile.calendarIds) {
            setVisibleCalendars(activeProfile.calendarIds);
          }
        } catch (decryptError) {
          console.error('Failed to decrypt settings:', decryptError);
          // Keep local settings if decryption fails
        }
      } else {
        console.log('No settings file on server, using local settings');
      }
    } catch (error) {
      console.log('Using local settings (server not available)');
    }
  };

  // Save settings to server
  const saveSettingsToServer = useCallback(async () => {
    if (!isAuthenticated || !currentUser || !userPassword) {
      console.log('Not authenticated, skipping save');
      return;
    }

    setIsSaving(true);
    console.log('Starting save to server...');

    try {
      const userHash = await hashUsername(currentUser);
      const filename = `${userHash}.json`;

      const settingsData = {
        calendarUrls,
        keywordRules,
        profiles,
        activeProfileId,
        visibleCalendars,
        darkMode: isDarkMode
      };

      console.log('Saving settings:', {
        calendars: calendarUrls.length,
        rules: keywordRules.length,
        profiles: profiles.length,
        activeProfile: activeProfileId
      });

      const encrypted = await encryptData(settingsData, userPassword);

      const localKey = `tcapp_${userHash}`;
      localStorage.setItem(localKey, encrypted);

      try {
        const response = await fetch('/api/storage', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filename: filename,
            data: encrypted
          })
        });

        if (response.ok) {
          console.log('✅ Settings synced to server successfully');
          setLastSaveTime(new Date());
        } else {
          console.warn('⚠️ Server sync failed, using localStorage only');
          setLastSaveTime(new Date());
        }
      } catch (fetchError) {
        console.warn('⚠️ Server not available, using localStorage only');
        setLastSaveTime(new Date());
      }
    } catch (error) {
      console.error('❌ Failed to save settings:', error);
    } finally {
      setIsSaving(false);
    }
  }, [isAuthenticated, currentUser, userPassword, calendarUrls, keywordRules, profiles, activeProfileId, visibleCalendars, isDarkMode]);

  // Auto-save with debounce - triggers on any settings change
  useEffect(() => {
    if (!isAuthenticated) return;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout for 2 seconds after last change
    console.log('Settings changed, scheduling auto-save...');
    saveTimeoutRef.current = setTimeout(() => {
      console.log('Auto-save triggered');
      saveSettingsToServer();
    }, 2000);

    // Cleanup
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [calendarUrls, keywordRules, profiles, activeProfileId, visibleCalendars, isDarkMode, saveSettingsToServer, isAuthenticated]);

  // Manual save function
  const handleManualSave = () => {
    console.log('Manual save triggered');
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveSettingsToServer();
  };

  // Handle login
  const handleLogin = (username, password, settingsData) => {
    setCurrentUser(username);
    setUserPassword(password);
    setIsAuthenticated(true);
    
    // Store password in sessionStorage (cleared when browser closes)
    sessionStorage.setItem('tcapp_temp_password', password);

    if (settingsData) {
      setCalendarUrls(settingsData.calendarUrls || []);
      setKeywordRules(settingsData.keywordRules || []);
      setProfiles(settingsData.profiles || [{ id: 'default', name: 'Standard', calendarIds: [] }]);
      setActiveProfileId(settingsData.activeProfileId || 'default');
      
      // Set visible calendars from the active profile
      const activeProfile = (settingsData.profiles || []).find(p => p.id === (settingsData.activeProfileId || 'default'));
      if (activeProfile && activeProfile.calendarIds && activeProfile.calendarIds.length > 0) {
        setVisibleCalendars(activeProfile.calendarIds);
      } else {
        setVisibleCalendars((settingsData.calendarUrls || []).map(cal => cal.id));
      }
      
      setIsDarkMode(settingsData.darkMode || false);
    }
  };

  // Handle logout
  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setUserPassword('');
    localStorage.removeItem('tcapp_auth_session');
    sessionStorage.removeItem('tcapp_temp_password');
  };

  // Handle profile switching - load calendars from the selected profile
  useEffect(() => {
    console.log('[Profile Switch] Active profile changed to:', activeProfileId);
    isProfileSwitching.current = true;
    
    const activeProfile = profiles.find(p => p.id === activeProfileId);
    
    if (activeProfile) {
      // Always use the profile's calendarIds array, even if it's empty
      const profileCalendarIds = activeProfile.calendarIds || [];
      console.log('[Profile Switch] Loading calendar IDs from profile:', profileCalendarIds);
      setVisibleCalendars(profileCalendarIds);
    }
    
    // Small delay to prevent race conditions
    setTimeout(() => {
      isProfileSwitching.current = false;
    }, 100);
  }, [activeProfileId, profiles.length]);

  // Update profile's calendar selection when visibleCalendars changes
  useEffect(() => {
    if (isProfileSwitching.current) {
      console.log('[Calendar Update] Skipping update - profile switch in progress');
      return;
    }
    
    console.log('[Calendar Update] Updating profile calendars:', visibleCalendars);
    
    setProfiles(prevProfiles => {
      const updated = prevProfiles.map(profile => {
        if (profile.id === activeProfileId) {
          return { ...profile, calendarIds: visibleCalendars };
        }
        return profile;
      });
      
      console.log('[Calendar Update] Updated profiles:', updated);
      return updated;
    });
  }, [visibleCalendars, activeProfileId]);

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
    let calendarName = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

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
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.text();
    } catch (error) {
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
    return 'default';
  };

  const getEventColor = (eventType) => {
    const rule = keywordRules.find(rule => rule.id === eventType);
    return rule ? rule.color : 'rgb(183, 183, 183)';
  };

  const getEventTextColor = (eventType) => {
    const rule = keywordRules.find(rule => rule.id === eventType);
    return rule ? (rule.textColor || '#ffffff') : '#ffffff';
  };

  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
        <AuthView 
          onLogin={handleLogin}
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
        />
      </div>
    );
  }

  const menuItems = [
    { id: 'calendar', icon: Calendar, label: 'Kalendervy' },
    { id: 'convert', icon: Upload, label: 'CSV till ICS' },
    { id: 'settings', icon: Settings, label: 'Inställningar' }
  ];

  const cardClasses = `${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`;
  const activeProfile = profiles.find(p => p.id === activeProfileId) || profiles[0];

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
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

              {/* Save indicator */}
              {activeView === 'settings' && (
                <button
                  onClick={handleManualSave}
                  disabled={isSaving}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                    isSaving
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-green-600 hover:bg-green-700'
                  } text-white`}
                  title={lastSaveTime ? `Senast sparad: ${lastSaveTime.toLocaleTimeString('sv-SE')}` : 'Spara ändringar'}
                >
                  <Save size={18} className={isSaving ? 'animate-pulse' : ''} />
                  {isSaving ? 'Sparar...' : 'Spara'}
                </button>
              )}
              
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
                    ? 'text-red-400 hover:bg-gray-700' 
                    : 'text-red-600 hover:bg-gray-100'
                }`}
                title={`Inloggad som ${currentUser}`}
              >
                <User size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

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
