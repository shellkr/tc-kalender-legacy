import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isHoliday, getHolidayName } from './HolidaysUtil';

const MonthView = ({
  events,
  visibleCalendars,
  currentDate,
  setCurrentDate,
  selectedDate,
  isDarkMode,
  swedishDays,
  swedishMonths,
  getEventClass,
  getEventColor,
  getEventTextColor,
  getWeekNumber,
  cardClasses,
  holidays
}) => {
  const safeEvents = events || [];
  const safeVisibleCalendars = visibleCalendars || [];
  const safeCurrentDate = currentDate || new Date();
  const safeSwedishDays = swedishDays || ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag'];
  const safeSwedishMonths = swedishMonths || ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];
  const safeHolidays = holidays || {};
  
  const filteredEvents = safeEvents.filter(event => {
    if (!event.calendarId) return true;
    return safeVisibleCalendars.includes(event.calendarId);
  });

  const getDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const isSpecialEvent = (eventSummary, keywords) => {
    const summary = eventSummary.toLowerCase();
    return keywords.some(keyword => summary.includes(keyword.toLowerCase()));
  };

  const getNextSunday = (fromDate) => {
    const date = new Date(fromDate);
    const dayOfWeek = date.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
    date.setDate(date.getDate() + daysUntilSunday);
    return date;
  };

  const getEventsForDate = (date) => {
    if (!date) return [];
    const targetDateStr = getDateString(date);
    return filteredEvents.filter(event => {
      const eventDateStr = getDateString(event.start);
      return eventDateStr === targetDateStr;
    }).sort((a, b) => a.start - b.start);
  };

  const navigateMonth = (direction) => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate);
      newDate.setMonth(newDate.getMonth() + direction);
      return newDate;
    });
  };

  const formatEventTime = (event) => {
    const isWholeDayEvent = (
      event.start.getHours() === 0 && 
      event.start.getMinutes() === 0 && 
      event.end && 
      event.end.getHours() === 0 && 
      event.end.getMinutes() === 0 &&
      event.end.getDate() !== event.start.getDate()
    );
    
    // Return empty string for whole-day events to save space
    if (isWholeDayEvent) {
      return '';
    }
    
    const startTime = event.start.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
    
    if (event.end && event.end.getTime() !== event.start.getTime()) {
      const endTime = event.end.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
      return `${startTime}-${endTime}`;
    }
    
    return startTime;
  };

  const isEventPast = (event) => {
    const now = new Date();
    const eventEnd = event.end || event.start;
    
    const isWholeDayEvent = (
      event.start.getHours() === 0 && 
      event.start.getMinutes() === 0 && 
      event.end && 
      event.end.getHours() === 0 && 
      event.end.getMinutes() === 0 &&
      event.end.getDate() !== event.start.getDate()
    );
    
    if (isWholeDayEvent) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDate = new Date(event.start);
      eventDate.setHours(0, 0, 0, 0);
      return eventDate < today;
    } else {
      return eventEnd < now;
    }
  };

  const buildCalendarGrid = () => {
    const date = safeCurrentDate;
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    
    const startDate = new Date(firstDayOfMonth);
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7;
    startDate.setDate(startDate.getDate() - dayOfWeek);
    
    const weeks = [];
    const currentGridDate = new Date(startDate);
    
    for (let week = 0; week < 6; week++) {
      const weekDays = [];
      for (let day = 0; day < 7; day++) {
        const isCurrentMonth = currentGridDate.getMonth() === month;
        weekDays.push({
          date: new Date(currentGridDate),
          isCurrentMonth: isCurrentMonth
        });
        currentGridDate.setDate(currentGridDate.getDate() + 1);
      }
      weeks.push(weekDays);
    }
    
    return weeks;
  };

  const buildArrowRanges = () => {
    const calendarWeeks = buildCalendarGrid();
    const allDates = calendarWeeks.flat().map(dayInfo => dayInfo.date);
    const arrowRanges = [];
    
    let bemanningStart = null;
    for (let idx = 0; idx < allDates.length; idx++) {
      const date = allDates[idx];
      const dateStr = getDateString(date);
      const dayEvents = filteredEvents.filter(e => getDateString(e.start) === dateStr);
      
      for (const event of dayEvents) {
        if (isSpecialEvent(event.summary, ['bemanning start'])) {
          bemanningStart = idx;
        } else if (isSpecialEvent(event.summary, ['bemanning klar']) && bemanningStart !== null) {
          arrowRanges.push({ start: bemanningStart, end: idx, type: 'bemanning' });
          bemanningStart = null;
        }
      }
    }
    
    for (let idx = 0; idx < allDates.length; idx++) {
      const date = allDates[idx];
      const dateStr = getDateString(date);
      const dayEvents = filteredEvents.filter(e => getDateString(e.start) === dateStr);
      
      for (const event of dayEvents) {
        if (isSpecialEvent(event.summary, ['TC schemaspik', 'schemaspik'])) {
          const nextSunday = getNextSunday(date);
          const nextSundayStr = getDateString(nextSunday);
          const endIdx = allDates.findIndex(d => getDateString(d) === nextSundayStr);
          if (endIdx !== -1 && endIdx > idx) {
            arrowRanges.push({ start: idx, end: endIdx, type: 'schemaspik' });
          }
        }
      }
    }
    
    return { arrowRanges, allDates };
  };

  const getGridPosition = (flatIndex) => {
    const weekIndex = Math.floor(flatIndex / 7);
    const dayIndex = flatIndex % 7;
    return { weekIndex, dayIndex };
  };

  const calendarWeeks = buildCalendarGrid();
  const { arrowRanges } = buildArrowRanges();

  const generateArrows = () => {
    const arrows = [];
    const cellWidth = 100 / 7;
    const cellHeight = 100 / 6;
    
    arrowRanges.forEach((range, rangeIdx) => {
      const startPos = getGridPosition(range.start);
      const endPos = getGridPosition(range.end);
      
      const startX = (startPos.dayIndex + 0.5) * cellWidth;
      const startY = (startPos.weekIndex + 0.5) * cellHeight;
      const endX = (endPos.dayIndex + 0.5) * cellWidth;
      const endY = (endPos.weekIndex + 0.5) * cellHeight;
      
      let pathD;
      if (startPos.weekIndex === endPos.weekIndex) {
        pathD = `M ${startX} ${startY} L ${endX} ${endY}`;
      } else {
        const endOfRowX = 100;
        const startOfRowX = 0;
        
        pathD = `M ${startX} ${startY} L ${endOfRowX} ${startY}`;
        
        for (let w = startPos.weekIndex + 1; w < endPos.weekIndex; w++) {
          const weekY = (w + 0.5) * cellHeight;
          pathD += ` M ${startOfRowX} ${weekY} L ${endOfRowX} ${weekY}`;
        }
        
        pathD += ` M ${startOfRowX} ${endY} L ${endX} ${endY}`;
      }
      
      arrows.push({
        id: rangeIdx,
        path: pathD,
        startX,
        startY,
        endX,
        endY
      });
    });
    
    return arrows;
  };

  const arrows = generateArrows();

  const getEventStyling = (eventCount) => {
    if (eventCount === 0) {
      return { fontSize: 'text-xs', padding: 'p-1', gap: 'space-y-1', showAll: true };
    } else if (eventCount === 1) {
      return { fontSize: 'text-xs', padding: 'p-1', gap: 'space-y-1', showAll: true, allowWrap: true };
    } else if (eventCount === 2) {
      return { fontSize: 'text-xs', padding: 'p-0.5', gap: 'space-y-0.5', showAll: true };
    } else if (eventCount <= 4) {
      return { fontSize: 'text-[10px]', padding: 'p-0.5', gap: 'space-y-0.5', showAll: true };
    } else {
      return { fontSize: 'text-[9px]', padding: 'p-0.5', gap: 'space-y-0.5', showAll: true };
    }
  };

  return (
    <div className="space-y-6">
      <div className={'rounded-lg shadow-sm border overflow-hidden ' + cardClasses}>
        <div className={'px-4 py-3 border-b flex items-center justify-between ' + (isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-200 bg-gray-50')}>
          <button
            onClick={() => navigateMonth(-1)}
            className={'p-2 rounded hover:bg-opacity-50 ' + (isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-200')}
          >
            <ChevronLeft size={20} />
          </button>
          <h3 className="text-lg font-semibold">
            {safeSwedishMonths[safeCurrentDate.getMonth()]} {safeCurrentDate.getFullYear()}
          </h3>
          <button
            onClick={() => navigateMonth(1)}
            className={'p-2 rounded hover:bg-opacity-50 ' + (isDarkMode ? 'hover:bg-gray-600' : 'hover:bg-gray-200')}
          >
            <ChevronRight size={20} />
          </button>
        </div>
        
        <div style={{ position: 'relative' }}>
          <svg 
            style={{ 
              position: 'absolute', 
              top: 0, 
              left: '32px',
              width: 'calc(100% - 32px)', 
              height: '100%',
              pointerEvents: 'none',
              zIndex: 10
            }}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {arrows.map(arrow => (
              <g key={arrow.id}>
                <path
                  d={arrow.path}
                  stroke="#dc2626"
                  strokeWidth="1"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={arrow.startX}
                  cy={arrow.startY}
                  r="0.2"
                  fill="#dc2626"
                />
                <polygon
                  points={`${arrow.endX},${arrow.endY} ${arrow.endX - 1},${arrow.endY - 0.8} ${arrow.endX - 1},${arrow.endY + 0.8}`}
                  fill="#dc2626"
                />
              </g>
            ))}
          </svg>

          <div className="grid" style={{ gridTemplateColumns: '32px repeat(7, 1fr)', gap: 0 }}>
            <div className={'px-1 py-2 text-center text-xs font-medium border-b border-r ' + (isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-200 bg-gray-50')}>
              V
            </div>
            {safeSwedishDays.map((day) => (
              <div key={day} className={'px-2 py-2 text-center text-sm font-medium border-b border-r ' + (isDarkMode ? 'border-gray-600 bg-gray-700' : 'border-gray-200 bg-gray-50')}>
                {day.substring(0, 3)}
              </div>
            ))}
            
            {calendarWeeks.map((week, weekIndex) => {
              const weekNumber = getWeekNumber(week[0].date);
              
              return (
                <React.Fragment key={weekIndex}>
                  <div className={'flex items-center justify-center text-xs font-medium border-b border-r ' + (isDarkMode ? 'border-gray-600 bg-gray-750 text-gray-400' : 'border-gray-200 bg-gray-100 text-gray-600')}>
                    {String(weekNumber).padStart(2, '0')}
                  </div>
                  
                  {week.map((dayInfo, dayIndex) => {
                    const { date, isCurrentMonth } = dayInfo;
                    const dayEvents = getEventsForDate(date);
                    const dateStr = getDateString(date);
                    const isDateHoliday = isHoliday(dateStr, safeHolidays);
                    const holidayName = getHolidayName(dateStr, safeHolidays);
                    
                    const isToday = (
                      date.getFullYear() === new Date().getFullYear() &&
                      date.getMonth() === new Date().getMonth() &&
                      date.getDate() === new Date().getDate()
                    );
                    
                    const styling = getEventStyling(dayEvents.length);
                    
                    return (
                      <div
                        key={`${weekIndex}-${dayIndex}`}
                        className={`min-h-24 p-2 border-b border-r flex flex-col ${isDarkMode ? 'border-gray-600' : 'border-gray-200'} ${
                          isToday ? (isDarkMode ? 'bg-blue-900' : 'bg-blue-50') : ''
                        } ${
                          !isCurrentMonth ? (isDarkMode ? 'bg-gray-800 text-gray-500' : 'bg-gray-50 text-gray-400') : ''
                        }`}
                        title={holidayName || ''}
                      >
                        <div className={`text-sm font-medium mb-1 flex-shrink-0 ${isToday ? 'text-blue-600 font-bold' : ''} ${isDateHoliday ? 'text-red-600 font-bold' : ''}`}>
                          {date.getDate()}
                        </div>
                        <div className={`flex-1 ${styling.gap}`}>
                          {dayEvents.map((event) => {
                            const eventType = getEventClass(event.summary);
                            const eventColor = getEventColor(eventType);
                            const eventTextColor = getEventTextColor(eventType);
                            const eventTimeString = formatEventTime(event);
                            const isPast = isEventPast(event);
                            
                            let displayColor = eventColor;
                            let displayTextColor = eventTextColor;
                            
                            if (isPast) {
                              const hexToRgba = (hex, alpha = 0.4) => {
                                const r = parseInt(hex.slice(1, 3), 16);
                                const g = parseInt(hex.slice(3, 5), 16);
                                const b = parseInt(hex.slice(5, 7), 16);
                                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                              };
                              
                              displayColor = hexToRgba(eventColor, 0.4);
                              displayTextColor = isDarkMode ? '#9ca3af' : '#6b7280';
                            }
                            
                            // Check if this is a whole-day event for tooltip
                            const isWholeDayEvent = eventTimeString === '';
                            const tooltipTime = isWholeDayEvent ? 'Heldag' : eventTimeString;
                            
                            return (
                              <div
                                key={event.id}
                                className={`${styling.fontSize} ${styling.padding} rounded overflow-hidden ${isPast ? 'opacity-60' : ''}`}
                                style={{ 
                                  backgroundColor: displayColor,
                                  color: displayTextColor,
                                  lineHeight: dayEvents.length === 1 ? '1.3' : '1.2'
                                }}
                                title={`${tooltipTime} - ${event.summary}${event.description ? '\n' + event.description : ''}${isPast ? ' (Avslutad)' : ''}`}
                              >
                                {eventTimeString && (
                                  <div className={`font-medium ${styling.allowWrap ? '' : 'truncate'}`}>
                                    {eventTimeString}
                                  </div>
                                )}
                                <div className={styling.allowWrap ? '' : 'truncate'}>
                                  {event.summary}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonthView;
