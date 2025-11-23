import React, { useState } from 'react';
import { Filter } from 'lucide-react';

const CalendarFilter = ({ 
  calendarUrls, 
  visibleCalendars, 
  setVisibleCalendars, 
  isDarkMode, 
  cardClasses 
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleCalendar = (calendarId) => {
    setVisibleCalendars(prev => {
      if (prev.includes(calendarId)) {
        return prev.filter(id => id !== calendarId);
      } else {
        return [...prev, calendarId];
      }
    });
  };

  const toggleAll = () => {
    if (visibleCalendars.length === calendarUrls.length) {
      setVisibleCalendars([]);
    } else {
      setVisibleCalendars(calendarUrls.map(cal => cal.id));
    }
  };

  if (calendarUrls.length === 0) {
    return null;
  }

  return (
    <div className={'rounded-lg shadow-sm border p-4 mb-6 ' + cardClasses}>
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={'flex items-center gap-2 font-medium hover:opacity-80 transition-opacity ' + (isDarkMode ? 'text-white' : 'text-gray-900')}
        >
          <Filter size={18} />
          <span>Filtrera kalendrar ({visibleCalendars.length}/{calendarUrls.length})</span>
        </button>
        <button
          onClick={toggleAll}
          className="text-sm text-blue-600 hover:text-blue-700 transition-colors"
        >
          {visibleCalendars.length === calendarUrls.length ? 'Avmarkera alla' : 'Markera alla'}
        </button>
      </div>
      
      {isExpanded && (
        <div className={'space-y-2 mt-3 pt-3 border-t ' + (isDarkMode ? 'border-gray-600' : 'border-gray-200')}>
          {calendarUrls.map(calendar => (
            <label
              key={calendar.id}
              className={'flex items-start gap-3 p-2 rounded hover:bg-opacity-50 cursor-pointer transition-colors ' + (isDarkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100')}
            >
              <input
                type="checkbox"
                checked={visibleCalendars.includes(calendar.id)}
                onChange={() => toggleCalendar(calendar.id)}
                className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex-1 min-w-0">
                <div className={'font-medium truncate ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
                  {calendar.name}
                </div>
                <div className={'text-xs truncate ' + (isDarkMode ? 'text-gray-400' : 'text-gray-600')}>
                  {calendar.url}
                </div>
              </div>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

export default CalendarFilter;
