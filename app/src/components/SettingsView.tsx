import React, { useState } from 'react';
import { Moon, Sun, Plus, Save, Edit3, Trash2, X, Upload, RotateCcw, Eye, ChevronDown, ChevronUp } from 'lucide-react';

const SettingsView = ({
  isDarkMode,
  toggleDarkMode,
  keywordRules,
  setKeywordRules,
  calendarUrls,
  setCalendarUrls,
  visibleCalendars,
  setVisibleCalendars,
  events,
  setEvents,
  urlInput,
  setUrlInput,
  parseICS,
  fetchCalendarContent,
  cardClasses,
  hiddenEvents,
  setHiddenEvents,
  reloadAllCalendars,
  profiles,
  setProfiles,
  activeProfileId,
  setActiveProfileId
}) => {
  const [newKeyword, setNewKeyword] = useState('');
  const [newColor, setNewColor] = useState('#3b82f6');
  const [newTextColor, setNewTextColor] = useState('#ffffff');
  const [newRuleName, setNewRuleName] = useState('');
  const [editingRule, setEditingRule] = useState(null);
  const [isCalendarListExpanded, setIsCalendarListExpanded] = useState(false);
  const [isHiddenEventsExpanded, setIsHiddenEventsExpanded] = useState(false);
  const [isProfilesExpanded, setIsProfilesExpanded] = useState(true);
  
  // Profile management state
  const [newProfileName, setNewProfileName] = useState('');
  const [editingProfileId, setEditingProfileId] = useState(null);
  const [editingProfileName, setEditingProfileName] = useState('');

  const colorPresets = [
    { name: 'Blå', bg: '#3b82f6', text: '#ffffff' },
    { name: 'Röd', bg: '#ef4444', text: '#ffffff' },
    { name: 'Grön', bg: '#22c55e', text: '#ffffff' },
    { name: 'Gul', bg: '#eab308', text: '#000000' },
    { name: 'Orange', bg: '#f97316', text: '#ffffff' },
    { name: 'Lila', bg: '#a855f7', text: '#ffffff' },
    { name: 'Rosa', bg: '#ec4899', text: '#ffffff' },
    { name: 'Cyan', bg: '#06b6d4', text: '#ffffff' },
    { name: 'Indigo', bg: '#6366f1', text: '#ffffff' },
    { name: 'Lime', bg: '#84cc16', text: '#000000' },
    { name: 'Teal', bg: '#14b8a6', text: '#ffffff' },
    { name: 'Amber', bg: '#f59e0b', text: '#000000' },
    { name: 'Fuchsia', bg: '#d946ef', text: '#ffffff' },
    { name: 'Emerald', bg: '#10b981', text: '#ffffff' },
    { name: 'Violet', bg: '#8b5cf6', text: '#ffffff' },
    { name: 'Sky', bg: '#0ea5e9', text: '#ffffff' },
    { name: 'Mörkblå', bg: '#1e40af', text: '#ffffff' },
    { name: 'Mörkgrön', bg: '#065f46', text: '#ffffff' },
    { name: 'Mörkröd', bg: '#991b1b', text: '#ffffff' },
    { name: 'Ljusblå', bg: '#bfdbfe', text: '#000000' },
    { name: 'Ljusgrön', bg: '#bbf7d0', text: '#000000' },
    { name: 'Ljusrosa', bg: '#fbcfe8', text: '#000000' },
    { name: 'Grå', bg: '#6b7280', text: '#ffffff' },
    { name: 'Vit', bg: '#ffffff', text: '#000000' },
  ];

  const isLightColor = (hexColor) => {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5;
  };

  const handleBackgroundColorChange = (color, isEditing = false) => {
    const textColor = isLightColor(color) ? '#000000' : '#ffffff';
    
    if (isEditing && editingRule) {
      setEditingRule({ ...editingRule, color, textColor });
    } else {
      setNewColor(color);
      setNewTextColor(textColor);
    }
  };

  const addKeywordRule = () => {
    if (!newRuleName.trim() || !newKeyword.trim()) return;
    
    const newRule = {
      id: Math.random().toString(36).substr(2, 9),
      keywords: [newKeyword.trim().toLowerCase()],
      color: newColor,
      textColor: newTextColor,
      name: newRuleName.trim()
    };
    
    setKeywordRules([...(keywordRules || []), newRule]);
    setNewRuleName('');
    setNewKeyword('');
    setNewColor('#3b82f6');
    setNewTextColor('#ffffff');
  };

  const deleteKeywordRule = (id) => {
    setKeywordRules((keywordRules || []).filter(rule => rule.id !== id));
  };

  const startEditingRule = (rule) => {
    setEditingRule({
      ...rule,
      textColor: rule.textColor || (isLightColor(rule.color) ? '#000000' : '#ffffff'),
      keywordsText: rule.keywords.join(', ')
    });
  };

  const saveEditingRule = () => {
    if (!editingRule) return;
    
    const keywords = editingRule.keywordsText
      .split(',')
      .map(k => k.trim().toLowerCase())
      .filter(k => k.length > 0);
    
    if (keywords.length === 0 || !editingRule.name.trim()) return;
    
    setKeywordRules((keywordRules || []).map(rule => 
      rule.id === editingRule.id 
        ? { ...editingRule, keywords }
        : rule
    ));
    
    setEditingRule(null);
  };

  const cancelEditingRule = () => {
    setEditingRule(null);
  };

  const addCalendarUrl = async (url) => {
    if (!url || !url.trim || !calendarUrls || calendarUrls.find(item => item.url === url)) {
      if (calendarUrls && calendarUrls.find(item => item.url === url)) {
        alert('Denna URL är redan tillagd');
      }
      return;
    }
    
    try {
      const content = await fetchCalendarContent(url);
      const parseResult = parseICS(content);
      
      if (parseResult.events.length === 0) {
        alert('Inga händelser hittades i kalendern.');
        return;
      }
      
      const calendarName = parseResult.calendarName || 'Kalender från ' + new URL(url).hostname;
      
      const newCalendar = {
        id: Math.random().toString(36).substr(2, 9),
        url: url,
        name: calendarName
      };
      
      setCalendarUrls([...(calendarUrls || []), newCalendar]);
      setEvents([...(events || []), ...parseResult.events.map(e => ({ ...e, calendarId: newCalendar.id }))]);
      
      // Automatically add calendar to active profile
      setProfiles((profiles || []).map(p => 
        p.id === activeProfileId 
          ? { ...p, calendarIds: [...(p.calendarIds || []), newCalendar.id] }
          : p
      ));
      
      alert(parseResult.events.length + ' händelser laddade från ' + calendarName);
      setUrlInput('');
    } catch (error) {
      alert('Fel vid tillägg av kalender:\n\n' + error.message);
    }
  };

  const handleICSUpload = async (file) => {
    try {
      const content = await file.text();
      const parseResult = parseICS(content);
      
      if (parseResult.events.length === 0) {
        alert('Inga händelser hittades i filen');
        return;
      }
      
      const calendarId = Math.random().toString(36).substr(2, 9);
      const calendarName = parseResult.calendarName || file.name.replace('.ics', '');
      
      const newCalendar = {
        id: calendarId,
        url: file.name,
        name: calendarName
      };
      
      setCalendarUrls([...(calendarUrls || []), newCalendar]);
      setEvents([...(events || []), ...parseResult.events.map(e => ({ ...e, calendarId }))]);
      
      // Automatically add calendar to active profile
      setProfiles((profiles || []).map(p => 
        p.id === activeProfileId 
          ? { ...p, calendarIds: [...(p.calendarIds || []), calendarId] }
          : p
      ));
      
      alert(parseResult.events.length + ' händelser laddade från ' + calendarName);
    } catch (error) {
      alert('Fel vid uppladdning av fil:\n\n' + error.message);
    }
  };

  const removeCalendarUrl = (id) => {
    if (window.confirm('Är du säker på att du vill ta bort denna kalender? Den kommer att tas bort från alla profiler.')) {
      setCalendarUrls((calendarUrls || []).filter(cal => cal.id !== id));
      setEvents((events || []).filter(event => event.calendarId !== id));
      
      // Remove from all profiles
      setProfiles((profiles || []).map(p => ({
        ...p,
        calendarIds: (p.calendarIds || []).filter(calId => calId !== id)
      })));
    }
  };

  const parseHiddenEventKey = (key) => {
    try {
      const parts = key.split('_');
      if (parts.length < 3) return { summary: key, date: '', calendarId: '' };
      
      const calendarId = parts[0];
      const dateStr = parts[parts.length - 1];
      const summary = parts.slice(1, -1).join('_');
      
      const date = new Date(dateStr);
      const formattedDate = date.toLocaleDateString('sv-SE', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const calendar = calendarUrls?.find(cal => cal.id === calendarId);
      const calendarName = calendar ? calendar.name : 'Okänd kalender';
      
      return { summary, date: formattedDate, calendarName, calendarId };
    } catch (error) {
      return { summary: key, date: '', calendarName: '' };
    }
  };

  const restoreHiddenEvent = (eventKey) => {
    const updatedHiddenEvents = (hiddenEvents || []).filter(key => key !== eventKey);
    setHiddenEvents(updatedHiddenEvents);
    
    if (reloadAllCalendars) {
      reloadAllCalendars();
    }
  };

  const restoreAllHiddenEvents = () => {
    if (window.confirm('Är du säker på att du vill återställa alla dolda händelser?')) {
      setHiddenEvents([]);
      
      if (reloadAllCalendars) {
        reloadAllCalendars();
      }
    }
  };

  // Profile management functions
  const addProfile = () => {
    if (!newProfileName.trim()) return;
    
    const newProfile = {
      id: 'profile_' + Date.now(),
      name: newProfileName.trim(),
      calendarIds: []
    };
    
    setProfiles([...(profiles || []), newProfile]);
    setNewProfileName('');
  };

  const deleteProfile = (profileId) => {
    if ((profiles || []).length <= 1) {
      alert('Du måste ha minst en profil');
      return;
    }
    
    if (window.confirm('Är du säker på att du vill ta bort denna profil?')) {
      setProfiles((profiles || []).filter(p => p.id !== profileId));
      
      if (activeProfileId === profileId) {
        const remainingProfiles = (profiles || []).filter(p => p.id !== profileId);
        if (remainingProfiles.length > 0) {
          setActiveProfileId(remainingProfiles[0].id);
        }
      }
    }
  };

  const startEditProfile = (profile) => {
    setEditingProfileId(profile.id);
    setEditingProfileName(profile.name);
  };

  const saveProfileEdit = () => {
    if (!editingProfileName.trim()) return;
    
    setProfiles((profiles || []).map(p => 
      p.id === editingProfileId 
        ? { ...p, name: editingProfileName.trim() }
        : p
    ));
    
    setEditingProfileId(null);
    setEditingProfileName('');
  };

  const cancelEditProfile = () => {
    setEditingProfileId(null);
    setEditingProfileName('');
  };

  const toggleCalendarInProfile = (profileId, calendarId) => {
    setProfiles((profiles || []).map(p => {
      if (p.id !== profileId) return p;
      
      const calendarIds = p.calendarIds || [];
      const hasCalendar = calendarIds.includes(calendarId);
      
      const newCalendarIds = hasCalendar
        ? calendarIds.filter(id => id !== calendarId)
        : [...calendarIds, calendarId];
      
      // If this is the active profile, update visibleCalendars immediately
      if (profileId === activeProfileId) {
        setVisibleCalendars(newCalendarIds);
      }
      
      return {
        ...p,
        calendarIds: newCalendarIds
      };
    }));
  };

  const activeProfile = profiles?.find(p => p.id === activeProfileId);

  return (
    <div className="space-y-6">
      <h2 className={'text-2xl font-bold ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Inställningar</h2>
      
      <div className={'rounded-lg shadow-sm border p-4 sm:p-6 space-y-4 ' + cardClasses}>
        <h3 className={'text-lg font-medium mb-4 ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Utseende</h3>
        <button
          onClick={toggleDarkMode}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-opacity-50 transition-colors w-full sm:w-auto justify-center sm:justify-start"
        >
          {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          {isDarkMode ? 'Ljust läge' : 'Mörkt läge'}
        </button>
      </div>

      {/* Profile Management Section - COLLAPSIBLE WITH TWO COLUMNS */}
      {profiles && (
        <div className={'rounded-lg shadow-sm border p-4 sm:p-6 space-y-4 ' + cardClasses}>
          <button
            onClick={() => setIsProfilesExpanded(!isProfilesExpanded)}
            className={'w-full flex items-center justify-between transition-colors rounded-lg p-2 ' + (isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50')}
          >
            <div className="flex items-center gap-2">
              <h3 className={'text-lg font-medium ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                Profiler ({profiles.length})
              </h3>
            </div>
            {isProfilesExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          
          {isProfilesExpanded && (
            <>
              <p className={'text-sm mb-4 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600')}>
                Skapa profiler för att organisera dina kalendrar. Varje profil kan ha sina egna kalendrar.
                <span className="block mt-2 font-medium text-blue-600 dark:text-blue-400">
                  ⚠️ Kalendersynlighet hanteras här - kryssa i de kalendrar du vill se i varje profil.
                </span>
              </p>

              <div className="space-y-4">
                {/* Add new profile */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nytt profilnamn"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && newProfileName.trim()) {
                        addProfile();
                      }
                    }}
                    className={'flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm ' + (isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300')}
                  />
                  <button
                    onClick={addProfile}
                    disabled={!newProfileName.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Plus size={16} />
                    Lägg till profil
                  </button>
                </div>

                {/* List of profiles in two columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {profiles.map((profile) => (
                    <div key={profile.id} className={'rounded-lg border p-4 ' + (isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200')}>
                      <div className="flex items-center justify-between mb-3">
                        {editingProfileId === profile.id ? (
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              value={editingProfileName}
                              onChange={(e) => setEditingProfileName(e.target.value)}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  saveProfileEdit();
                                }
                              }}
                              className={'flex-1 px-3 py-2 border rounded-lg text-sm ' + (isDarkMode ? 'bg-gray-800 border-gray-600 text-white' : 'border-gray-300')}
                              autoFocus
                            />
                            <button
                              onClick={saveProfileEdit}
                              className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                            >
                              <Save size={16} />
                            </button>
                            <button
                              onClick={cancelEditProfile}
                              className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex-1 min-w-0">
                              <h4 className={'font-medium truncate ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                                {profile.name}
                                {profile.id === activeProfileId && (
                                  <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-1 rounded">Aktiv</span>
                                )}
                              </h4>
                              <p className={'text-sm ' + (isDarkMode ? 'text-gray-400' : 'text-gray-600')}>
                                {profile.calendarIds?.length || 0} av {calendarUrls?.length || 0} kalendrar
                              </p>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                              <button
                                onClick={() => startEditProfile(profile)}
                                className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                              >
                                <Edit3 size={16} />
                              </button>
                              {profiles.length > 1 && (
                                <button
                                  onClick={() => deleteProfile(profile.id)}
                                  className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {/* Calendar assignments for this profile */}
                      {calendarUrls && calendarUrls.length > 0 && (
                        <div className={'border-t pt-3 mt-3 space-y-2 ' + (isDarkMode ? 'border-gray-600' : 'border-gray-300')}>
                          <p className={'text-xs font-medium mb-2 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                            Kalendrar i profilen:
                          </p>
                          <div className="max-h-48 overflow-y-auto space-y-1">
                            {calendarUrls.map((calendar) => {
                              const isSelected = (profile.calendarIds || []).includes(calendar.id);
                              return (
                                <label
                                  key={calendar.id}
                                  className={'flex items-center gap-2 p-1.5 rounded cursor-pointer transition-colors ' + (isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-100')}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleCalendarInProfile(profile.id, calendar.id)}
                                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 flex-shrink-0"
                                  />
                                  <span className={'text-xs truncate ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                                    {calendar.name}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <div className={'rounded-lg shadow-sm border p-4 sm:p-6 space-y-4 ' + cardClasses}>
        <h3 className={'text-lg font-medium mb-4 ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Kalenderkällor</h3>
        <p className={'text-sm mb-4 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600')}>
          Lägg till eller ta bort kalenderkällor (URL:er och uppladdade filer). För att välja vilka kalendrar som ska visas, använd profilhantering ovan.
        </p>
        
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <input
              type="file"
              accept=".ics"
              className="hidden"
              id="ics-upload-settings"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  handleICSUpload(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              onClick={() => document.getElementById('ics-upload-settings').click()}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors w-full"
            >
              <Upload size={16} />
              Ladda upp ICS-fil
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <input
              type="url"
              placeholder="Lägg till kalender-URL"
              value={urlInput || ''}
              onChange={(e) => setUrlInput(e.target.value)}
              className={'w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm ' + (isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300')}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && urlInput && urlInput.trim()) {
                  addCalendarUrl(urlInput.trim());
                }
              }}
            />
            <button
              onClick={() => urlInput && urlInput.trim() && addCalendarUrl(urlInput.trim())}
              disabled={!urlInput || !urlInput.trim()}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 w-full"
            >
              <Plus size={16} />
              Lägg till URL
            </button>
          </div>

          {calendarUrls && calendarUrls.length > 0 && (
            <div className="space-y-2 mt-4">
              <div
                className={'w-full flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer ' + (isDarkMode ? 'border-gray-600 hover:bg-gray-700' : 'border-gray-300 hover:bg-gray-50')}
                onClick={() => setIsCalendarListExpanded(!isCalendarListExpanded)}
              >
                <div className="flex items-center gap-2">
                  <h4 className={'font-medium text-sm ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                    Tillagda kalendrar ({calendarUrls.length})
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  {isCalendarListExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
              </div>
              
              {isCalendarListExpanded && (
                <div className="space-y-2 pl-2">
                  {calendarUrls.map((calendar) => {
                    const isInActiveProfile = (activeProfile?.calendarIds || []).includes(calendar.id);
                    
                    return (
                      <div key={calendar.id} className={'flex items-start gap-2 p-3 rounded border ' + (isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200')}>
                        <div className="flex-1 min-w-0">
                          <div className={'font-medium text-sm break-words flex items-center gap-2 ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                            {calendar.name}
                            {isInActiveProfile && (
                              <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded">Synlig</span>
                            )}
                          </div>
                          <div className={'text-xs break-all ' + (isDarkMode ? 'text-gray-400' : 'text-gray-600')}>
                            {calendar.url}
                          </div>
                        </div>
                        <button
                          onClick={() => removeCalendarUrl(calendar.id)}
                          className="flex-shrink-0 p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                          title="Ta bort kalender"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={'rounded-lg shadow-sm border p-4 sm:p-6 space-y-4 ' + cardClasses}>
        <h3 className={'text-lg font-medium mb-4 ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Nyckelord och färger</h3>
        <p className={'text-sm mb-4 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600')}>
          Anpassa färger för olika typer av händelser.
        </p>
        
        <div className={'rounded-lg p-4 mb-6 ' + (isDarkMode ? 'bg-gray-700' : 'bg-gray-50')}>
          <h4 className={'font-medium mb-3 text-sm ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Lägg till ny regel</h4>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Regelnamn (t.ex. KTI)"
              value={newRuleName}
              onChange={(e) => setNewRuleName(e.target.value)}
              className={'w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ' + (isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-300')}
            />
            <input
              type="text"
              placeholder="Nyckelord (t.ex. kti)"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              className={'w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ' + (isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-300')}
            />
            
            <div>
              <label className={'block text-xs font-medium mb-2 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                Välj färg:
              </label>
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 mb-3">
                {colorPresets.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => handleBackgroundColorChange(preset.bg)}
                    className={'w-full h-8 sm:h-10 rounded border-2 transition-all ' + (newColor === preset.bg ? 'border-blue-500 scale-105' : 'border-gray-300')}
                    style={{ backgroundColor: preset.bg }}
                    title={preset.name}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                    Bakgrundsfärg
                  </label>
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => handleBackgroundColorChange(e.target.value)}
                    className="w-full h-10 rounded border border-gray-300"
                  />
                </div>
                <div>
                  <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                    Textfärg
                  </label>
                  <input
                    type="color"
                    value={newTextColor}
                    onChange={(e) => setNewTextColor(e.target.value)}
                    className="w-full h-10 rounded border border-gray-300"
                  />
                </div>
              </div>
              
              <div>
                <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                  Förhandsgranskning
                </label>
                <div 
                  className="h-10 rounded border border-gray-300 flex items-center justify-center text-xs font-medium"
                  style={{ 
                    backgroundColor: newColor,
                    color: newTextColor
                  }}
                >
                  Exempel
                </div>
              </div>
            </div>

            <button
              onClick={addKeywordRule}
              disabled={!newRuleName.trim() || !newKeyword.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              <Plus size={16} />
              Lägg till regel
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className={'font-medium text-sm ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>Befintliga regler</h4>
          {(keywordRules || []).map((rule) => (
            <div key={rule.id} className={'border rounded-lg p-3 ' + (isDarkMode ? 'border-gray-600' : 'border-gray-200')}>
              {editingRule && editingRule.id === rule.id ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editingRule.name}
                    onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
                    placeholder="Regelnamn"
                    className={'w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ' + (isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-300')}
                  />
                  <input
                    type="text"
                    value={editingRule.keywordsText}
                    onChange={(e) => setEditingRule({ ...editingRule, keywordsText: e.target.value })}
                    placeholder="Nyckelord (kommaseparerade)"
                    className={'w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ' + (isDarkMode ? 'bg-gray-600 border-gray-500 text-white' : 'border-gray-300')}
                  />
                  
                  <div>
                    <label className={'block text-xs font-medium mb-2 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                      Välj färg:
                    </label>
                    <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 mb-3">
                      {colorPresets.map((preset) => (
                        <button
                          key={preset.name}
                          onClick={() => handleBackgroundColorChange(preset.bg, true)}
                          className={'w-full h-8 rounded border-2 transition-all ' + (editingRule.color === preset.bg ? 'border-blue-500 scale-105' : 'border-gray-300')}
                          style={{ backgroundColor: preset.bg }}
                          title={preset.name}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                          Bakgrundsfärg
                        </label>
                        <input
                          type="color"
                          value={editingRule.color}
                          onChange={(e) => handleBackgroundColorChange(e.target.value, true)}
                          className="w-full h-10 rounded border border-gray-300"
                        />
                      </div>
                      <div>
                        <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                          Textfärg
                        </label>
                        <input
                          type="color"
                          value={editingRule.textColor || '#ffffff'}
                          onChange={(e) => setEditingRule({ ...editingRule, textColor: e.target.value })}
                          className="w-full h-10 rounded border border-gray-300"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className={'block text-xs font-medium mb-1 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-700')}>
                        Förhandsgranskning
                      </label>
                      <div 
                        className="h-10 rounded border border-gray-300 flex items-center justify-center text-xs font-medium"
                        style={{ 
                          backgroundColor: editingRule.color,
                          color: editingRule.textColor || '#ffffff'
                        }}
                      >
                        {editingRule.name}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={saveEditingRule}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm"
                    >
                      <Save size={14} />
                      Spara
                    </button>
                    <button
                      onClick={cancelEditingRule}
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors text-sm"
                    >
                      <X size={14} />
                      Avbryt
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-6 h-6 rounded border border-gray-300 flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ 
                        backgroundColor: rule.color,
                        color: rule.textColor || (isLightColor(rule.color) ? '#000000' : '#ffffff')
                      }}
                    >
                      A
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={'font-medium text-sm truncate ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                        {rule.name}
                      </div>
                      <div className={'text-xs truncate ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600')}>
                        {rule.keywords.join(', ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => startEditingRule(rule)}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                    >
                      <Edit3 size={16} />
                    </button>
                    <button
                      onClick={() => deleteKeywordRule(rule.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {(!keywordRules || keywordRules.length === 0) && (
            <div className={'text-center py-8 text-sm ' + (isDarkMode ? 'text-gray-400' : 'text-gray-500')}>
              Inga regler tillagda ännu.
            </div>
          )}
        </div>
      </div>

      {hiddenEvents && hiddenEvents.length > 0 && (
        <div className={'rounded-lg shadow-sm border p-4 sm:p-6 space-y-4 ' + cardClasses}>
          <button
            onClick={() => setIsHiddenEventsExpanded(!isHiddenEventsExpanded)}
            className={'w-full flex items-center justify-between transition-colors rounded-lg p-2 ' + (isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-50')}
          >
            <div className="flex items-center gap-2">
              <h3 className={'text-lg font-medium ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                Dolda händelser ({hiddenEvents.length})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {isHiddenEventsExpanded && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    restoreAllHiddenEvents();
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <RotateCcw size={16} />
                  Återställ alla
                </button>
              )}
              {isHiddenEventsExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </button>
          
          {isHiddenEventsExpanded && (
            <>
              <p className={'text-sm mb-4 ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600')}>
                Här kan du återställa händelser som du har tagit bort.
              </p>
              
              <div className="space-y-2">
                {hiddenEvents.map((eventKey, index) => {
                  const parsed = parseHiddenEventKey(eventKey);
                  return (
                    <div 
                      key={index}
                      className={'flex items-start justify-between gap-3 p-3 rounded border ' + (isDarkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200')}
                    >
                      <div className="flex-1 min-w-0">
                        <div className={'font-medium text-sm break-words ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                          {parsed.summary}
                        </div>
                        <div className={'text-xs mt-1 ' + (isDarkMode ? 'text-gray-400' : 'text-gray-600')}>
                          {parsed.date}
                        </div>
                        <div className={'text-xs ' + (isDarkMode ? 'text-gray-500' : 'text-gray-500')}>
                          {parsed.calendarName}
                        </div>
                      </div>
                      <button
                        onClick={() => restoreHiddenEvent(eventKey)}
                        className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                        title="Återställ händelse"
                      >
                        <Eye size={14} />
                        Återställ
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SettingsView;
