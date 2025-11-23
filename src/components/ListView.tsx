import React, { useState } from 'react';
import { Printer, RotateCcw, Edit3, Trash2, X } from 'lucide-react';

const isHoliday = (dateStr, holidays) => {
  return holidays && holidays[dateStr] !== undefined;
};

const getHolidayName = (dateStr, holidays) => {
  return holidays && holidays[dateStr] ? holidays[dateStr] : '';
};

function ListView(props) {
  const events = props.events || [];
  const setEvents = props.setEvents;
  const visibleCalendars = props.visibleCalendars || [];
  const selectedDate = props.selectedDate;
  const setSelectedDate = props.setSelectedDate;
  const isDarkMode = props.isDarkMode;
  const keywordRules = props.keywordRules || [];
  const swedishDays = props.swedishDays || ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag'];
  const getWeekNumber = props.getWeekNumber;
  const generateDateRange = props.generateDateRange;
  const getEventClass = props.getEventClass;
  const getEventColor = props.getEventColor;
  const getEventTextColor = props.getEventTextColor;
  const cardClasses = props.cardClasses;
  const holidays = props.holidays || {};
  const hiddenEvents = props.hiddenEvents || [];
  const setHiddenEvents = props.setHiddenEvents;

  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedEvents, setSelectedEvents] = useState([]);

  // Filter out hidden events
  const nonHiddenEvents = events.filter(event => {
    const eventKey = `${event.calendarId}_${event.summary}_${event.start.toISOString()}`;
    return !hiddenEvents.includes(eventKey);
  });

  const filteredEvents = nonHiddenEvents.filter(event => {
    if (!event.calendarId) return true;
    return visibleCalendars.includes(event.calendarId);
  });

  const internalGenerateDateRange = function(startDate, days) {
    if (typeof days === 'undefined') days = 365;
    if (generateDateRange) return generateDateRange(startDate, days);
    
    const dates = [];
    const current = new Date(startDate);
    
    for (let i = 0; i < days; i++) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return dates;
  };

  const internalGetWeekNumber = function(date) {
    if (getWeekNumber) return getWeekNumber(date);
    
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  };

  const internalGetEventClass = function(summary) {
    if (getEventClass) return getEventClass(summary);
    
    const summaryLower = summary.toLowerCase();
    
    for (let i = 0; i < keywordRules.length; i++) {
      const rule = keywordRules[i];
      for (let j = 0; j < rule.keywords.length; j++) {
        const keyword = rule.keywords[j];
        if (summaryLower.includes(keyword.toLowerCase())) {
          return rule.id;
        }
      }
    }
    
    return 'default';
  };

  const internalGetEventColor = function(eventType) {
    if (getEventColor) return getEventColor(eventType);
    
    const rule = keywordRules.find(function(r) { return r.id === eventType; });
    return rule ? rule.color : 'rgb(183, 183, 183)';
  };

  const internalGetEventTextColor = function(eventType) {
    if (getEventTextColor) return getEventTextColor(eventType);
    
    const rule = keywordRules.find(function(r) { return r.id === eventType; });
    return rule ? (rule.textColor || '#ffffff') : '#ffffff';
  };

  const getDateString = function(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  };

  const isWholeDayEvent = function(event) {
    return (
      event.start.getHours() === 0 && 
      event.start.getMinutes() === 0 && 
      event.end && 
      event.end.getHours() === 0 && 
      event.end.getMinutes() === 0 &&
      event.end.getDate() !== event.start.getDate()
    );
  };

  const resetToToday = function() {
    const today = new Date();
    const formattedDate = today.toLocaleDateString('sv-SE');
    setSelectedDate(formattedDate);
  };

  const isSpecialEvent = function(eventSummary, keywords) {
    const summary = eventSummary.toLowerCase();
    return keywords.some(function(keyword) {
      return summary.includes(keyword.toLowerCase());
    });
  };

  const getNextSunday = function(fromDate) {
    const date = new Date(fromDate);
    const dayOfWeek = date.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
    date.setDate(date.getDate() + daysUntilSunday);
    return date;
  };

  const toggleEditMode = function() {
    setIsEditMode(!isEditMode);
    setSelectedEvents([]);
  };

  const toggleEventSelection = function(eventId) {
    setSelectedEvents(prev => {
      if (prev.includes(eventId)) {
        return prev.filter(id => id !== eventId);
      } else {
        return [...prev, eventId];
      }
    });
  };

  const selectAllVisibleEvents = function() {
    const allVisibleEventIds = filteredEvents.map(e => e.id);
    if (selectedEvents.length === allVisibleEventIds.length) {
      setSelectedEvents([]);
    } else {
      setSelectedEvents(allVisibleEventIds);
    }
  };

  const deleteSelectedEvents = function() {
    if (selectedEvents.length === 0) return;
    
    if (window.confirm(`Är du säker på att du vill ta bort ${selectedEvents.length} händelse(r)? De kommer att döljas permanent även efter uppdatering.`)) {
      const eventsToHide = events.filter(event => selectedEvents.includes(event.id));
      const newHiddenKeys = eventsToHide.map(event => {
        const key = `${event.calendarId}_${event.summary}_${event.start.toISOString()}`;
        console.log('Hiding event with key:', key);
        return key;
      });
      
      console.log('Current hidden events:', hiddenEvents);
      console.log('Adding new hidden keys:', newHiddenKeys);
      
      const updatedHiddenEvents = [...(hiddenEvents || []), ...newHiddenKeys];
      console.log('Updated hidden events:', updatedHiddenEvents);
      
      setHiddenEvents(updatedHiddenEvents);
      
      const updatedEvents = events.filter(event => !selectedEvents.includes(event.id));
      setEvents(updatedEvents);
      setSelectedEvents([]);
    }
  };

  const deleteSingleEvent = function(eventId) {
    if (window.confirm('Är du säker på att du vill ta bort denna händelse? Den kommer att döljas permanent även efter uppdatering.')) {
      const eventToHide = events.find(event => event.id === eventId);
      if (eventToHide) {
        const eventKey = `${eventToHide.calendarId}_${eventToHide.summary}_${eventToHide.start.toISOString()}`;
        console.log('Hiding single event with key:', eventKey);
        console.log('Current hidden events:', hiddenEvents);
        
        const updatedHiddenEvents = [...(hiddenEvents || []), eventKey];
        console.log('Updated hidden events:', updatedHiddenEvents);
        
        setHiddenEvents(updatedHiddenEvents);
      }
      
      const updatedEvents = events.filter(event => event.id !== eventId);
      setEvents(updatedEvents);
      setSelectedEvents(prev => prev.filter(id => id !== eventId));
    }
  };

  const printCalendar = function() {
    const startDate = new Date(selectedDate);
    const dateRange = internalGenerateDateRange(startDate, 365);
    
    const arrowRanges = [];
    const allDates = dateRange.map(function(d) { return getDateString(d); });
    
    let bemanningStart = null;
    for (let idx = 0; idx < dateRange.length; idx++) {
      const date = dateRange[idx];
      const dateStr = getDateString(date);
      const dayEvents = filteredEvents.filter(function(e) {
        return getDateString(e.start) === dateStr;
      });
      
      for (let i = 0; i < dayEvents.length; i++) {
        const event = dayEvents[i];
        if (isSpecialEvent(event.summary, ['bemanning start'])) {
          bemanningStart = idx;
        } else if (isSpecialEvent(event.summary, ['bemanning klar']) && bemanningStart !== null) {
          arrowRanges.push({ start: bemanningStart, end: idx, type: 'bemanning' });
          bemanningStart = null;
        }
      }
    }
    
    for (let idx = 0; idx < dateRange.length; idx++) {
      const date = dateRange[idx];
      const dateStr = getDateString(date);
      const dayEvents = filteredEvents.filter(function(e) {
        return getDateString(e.start) === dateStr;
      });
      
      for (let i = 0; i < dayEvents.length; i++) {
        const event = dayEvents[i];
        if (isSpecialEvent(event.summary, ['TC schemaspik', 'schemaspik'])) {
          const nextSunday = getNextSunday(date);
          const nextSundayStr = getDateString(nextSunday);
          const endIdx = allDates.indexOf(nextSundayStr);
          if (endIdx !== -1 && endIdx > idx) {
            arrowRanges.push({ start: idx, end: endIdx, type: 'schemaspik' });
          }
        }
      }
    }

    const getArrowState = function(idx) {
      for (let i = 0; i < arrowRanges.length; i++) {
        const range = arrowRanges[i];
        if (idx === range.start) return 'start';
        if (idx === range.end) return 'end';
        if (idx > range.start && idx < range.end) return 'middle';
      }
      return 'none';
    };
    
    let printHTML = '<!DOCTYPE html><html><head><title>Kalender - ' + startDate.toLocaleDateString('sv-SE') + '</title><style>';
    printHTML += 'body { font-family: Arial, sans-serif; margin: 20px; font-size: 12px; color: #000; }';
    printHTML += 'h1 { text-align: center; margin-bottom: 20px; font-size: 18px; }';
    printHTML += 'table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }';
    printHTML += 'th { background-color: #f5f5f5; padding: 8px 4px; text-align: left; font-weight: bold; font-size: 11px; text-transform: uppercase; border: 1px solid #ddd; }';
    printHTML += 'td { padding: 6px 4px; border: 0px solid #ddd; vertical-align: top; font-size: 11px; }';
    printHTML += '.day-holiday { color: #dc2626 !important; font-weight: bold; }';
    printHTML += '.event-badge { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 10px; font-weight: bold; margin-right: 4px; margin-bottom: 2px; -webkit-print-color-adjust: exact; color-adjust: exact; print-color-adjust: exact; }';
    printHTML += '.arrow-cell { background-color: #fff; border-left: 1px solid #d1d5db; border-right: 0px solid #d1d5db; border-top: transparent !important; border-bottom: transparent !important; width: 1px; min-width: 10px; max-width: 10px; padding: 0 !important; margin: 0 !important; position: relative; }';
    printHTML += '.arrow-cell.week-separator { border-top: 2px solid #6b7280 !important; }';
    printHTML += '.arrow-line { position: absolute; left: 56%; top: 0; bottom: 0; width: 0; border-left: 2px solid #dc2626; transform: translateX(-60%); }';
    printHTML += '.arrow-line.arrow-end::before { content: ""; position: absolute; bottom: -1px; left: 50%; transform: translateX(-60%); width: 0; height: 0; border-left: 5px solid transparent; border-right: 5px solid transparent; border-top: 6px solid #dc2626; }';
    printHTML += '.arrow-line.arrow-start::after { content: ""; position: absolute; top: -1px; left: 50%; transform: translateX(-60%); width: 6px; height: 6px; background-color: #dc2626; border-radius: 50%; }';
    printHTML += '.week-cell-print { border-right: 2px solid #6b7280 !important; border-top: transparent !important; border-bottom: transparent !important; border-left: transparent !important; text-align: center !important; }';
    printHTML += '.week-cell-print.week-separator { border-top: 2px solid #6b7280 !important; }';
    printHTML += '.other-cells-border-top { border-top: 1px solid #e5e7eb !important; }';
    printHTML += '.other-cells-border-top-thick { border-top: 2px solid #6b7280 !important; }';
  
    keywordRules.forEach(function(rule) {
      printHTML += '.event-' + rule.id + ' { background-color: ' + rule.color + ' !important; ';
      printHTML += 'color: ' + (rule.textColor || '#ffffff') + ' !important; ';
      if (rule.color === '#ffffff') {
        printHTML += 'border: 1px solid #ccc !important; ';
      }
      printHTML += '}';
    });
    
    printHTML += '.event-default { background-color: rgb(183, 183, 183) !important; color: #ffffff !important; }';
    printHTML += '@page { margin: 15mm; size: A4; }';
    printHTML += '</style></head><body>';
    printHTML += '<h1>Kalender från ' + startDate.toLocaleDateString('sv-SE') + '</h1>';
    printHTML += '<table><thead><tr>';
    printHTML += '<th style="width: 24px;">V</th>';
    printHTML += '<th style="width: 80px;">Datum</th>';
    printHTML += '<th style="width: 70px;">Dag</th>';
    printHTML += '<th style="width: 1px; min-width: 10px; max-width: 10px; padding: 0.375rem 0;"></th>';
    printHTML += '<th>Händelser</th>';
    printHTML += '</tr></thead><tbody>';
    
    const weekGroups = [];
    let currentWeekGroup = [];
    let currentWeekNumber = null;
    
    for (let i = 0; i < dateRange.length; i++) {
      const date = dateRange[i];
      const weekNumber = internalGetWeekNumber(date);
      
      if (currentWeekNumber !== weekNumber) {
        if (currentWeekGroup.length > 0) {
          weekGroups.push({ weekNumber: currentWeekNumber, dates: currentWeekGroup });
        }
        currentWeekGroup = [date];
        currentWeekNumber = weekNumber;
      } else {
        currentWeekGroup.push(date);
      }
    }
    
    if (currentWeekGroup.length > 0) {
      weekGroups.push({ weekNumber: currentWeekNumber, dates: currentWeekGroup });
    }
    
    weekGroups.forEach(function(weekGroup, weekIndex) {
      const weekNumber = weekGroup.weekNumber;
      const dates = weekGroup.dates;
      
      let weekNumberRowIndex = 0;
      for (let i = 0; i < dates.length; i++) {
        const dayOfWeek = dates[i].getDay();
        if (dayOfWeek === 4) {
          weekNumberRowIndex = i;
          break;
        }
      }
      
      dates.forEach(function(date, dateIndexInWeek) {
        const dateStr = getDateString(date);
        const globalIdx = allDates.indexOf(dateStr);
        const arrowState = getArrowState(globalIdx);
        const isDateHoliday = isHoliday(dateStr, holidays);
        const holidayName = getHolidayName(dateStr, holidays);
        
        const dayEvents = filteredEvents.filter(function(event) {
          const eventDateStr = getDateString(event.start);
          return eventDateStr === dateStr;
        }).sort(function(a, b) { return a.start - b.start; });
        
        const dayName = swedishDays[date.getDay() === 0 ? 6 : date.getDay() - 1];
        
        let weekCellClass = 'week-cell-print';
        let otherCellsBorderClass = '';
        let arrowCellClass = 'arrow-cell';
        
        if (weekIndex > 0 && dateIndexInWeek === 0) {
          weekCellClass += ' week-separator';
          otherCellsBorderClass = ' other-cells-border-top-thick';
          arrowCellClass += ' week-separator';
        } else if (dateIndexInWeek > 0 || weekIndex > 0) {
          otherCellsBorderClass = ' other-cells-border-top';
        }
        
        printHTML += '<tr>';
        printHTML += '<td class="' + weekCellClass + '">' + (dateIndexInWeek === weekNumberRowIndex ? String(weekNumber).padStart(2, '0') : '') + '</td>';
        printHTML += '<td class="' + otherCellsBorderClass.trim() + '">' + date.toLocaleDateString('sv-SE') + '</td>';
        printHTML += '<td class="' + otherCellsBorderClass.trim() + (isDateHoliday ? ' day-holiday' : '') + '" title="' + (holidayName || '') + '">' + dayName + '</td>';
        printHTML += '<td class="' + arrowCellClass + '">' + (arrowState !== 'none' ? '<div class="arrow-line' + (arrowState === 'start' ? ' arrow-start' : '') + (arrowState === 'end' ? ' arrow-end' : '') + '"></div>' : '') + '</td>';
        printHTML += '<td class="' + otherCellsBorderClass.trim() + '">';
        
        if (dayEvents.length === 0) {
          printHTML += '-';
        } else {
          dayEvents.forEach(function(event) {
            const eventType = internalGetEventClass(event.summary);
            
            let eventTimeString;
            if (isWholeDayEvent(event)) {
              eventTimeString = '(Heldag)';
            } else {
              const startTime = event.start.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
              const endTime = event.end && event.end.getTime() !== event.start.getTime() 
                ? event.end.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
                : '';
              eventTimeString = endTime ? '(' + startTime + '-' + endTime + ')' : '(' + startTime + ')';
            }
            
            printHTML += '<span class="event-badge event-' + eventType + '">';
            printHTML += event.summary + ' ' + eventTimeString;
            printHTML += '</span>';
            if (event.description && event.description.trim()) {
              printHTML += ' <small>(' + event.description.trim() + ')</small>';
            }
          });
        }
        
        printHTML += '</td>';
        printHTML += '</tr>';
      });
    });
    
    printHTML += '</tbody></table>';
    printHTML += '<div style="text-align: center; font-size: 10px; color: #666; margin-top: 20px;">';
    printHTML += 'Utskriven: ' + new Date().toLocaleDateString('sv-SE') + ' ' + new Date().toLocaleTimeString('sv-SE');
    printHTML += '</div></body></html>';
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printHTML);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const startDate = new Date(selectedDate);
  const dateRange = internalGenerateDateRange(startDate, 365);
  const rows = [];
  
  const weekGroups = [];
  let currentWeekGroup = [];
  let currentWeekNumber = null;
  
  for (let i = 0; i < dateRange.length; i++) {
    const date = dateRange[i];
    const weekNumber = internalGetWeekNumber(date);
    
    if (currentWeekNumber !== weekNumber) {
      if (currentWeekGroup.length > 0) {
        weekGroups.push({ weekNumber: currentWeekNumber, dates: currentWeekGroup });
      }
      currentWeekGroup = [date];
      currentWeekNumber = weekNumber;
    } else {
      currentWeekGroup.push(date);
    }
  }
  
  if (currentWeekGroup.length > 0) {
    weekGroups.push({ weekNumber: currentWeekNumber, dates: currentWeekGroup });
  }

  const arrowRanges = [];
  const allDates = dateRange.map(function(d) { return getDateString(d); });
  
  let bemanningStart = null;
  for (let idx = 0; idx < dateRange.length; idx++) {
    const date = dateRange[idx];
    const dateStr = getDateString(date);
    const dayEvents = filteredEvents.filter(function(e) {
      return getDateString(e.start) === dateStr;
    });
    
    for (let i = 0; i < dayEvents.length; i++) {
      const event = dayEvents[i];
      if (isSpecialEvent(event.summary, ['bemanning start'])) {
        bemanningStart = idx;
      } else if (isSpecialEvent(event.summary, ['bemanning klar']) && bemanningStart !== null) {
        arrowRanges.push({ start: bemanningStart, end: idx, type: 'bemanning' });
        bemanningStart = null;
      }
    }
  }
  
  for (let idx = 0; idx < dateRange.length; idx++) {
    const date = dateRange[idx];
    const dateStr = getDateString(date);
    const dayEvents = filteredEvents.filter(function(e) {
      return getDateString(e.start) === dateStr;
    });
    
    for (let i = 0; i < dayEvents.length; i++) {
      const event = dayEvents[i];
      if (isSpecialEvent(event.summary, ['TC schemaspik', 'schemaspik'])) {
        const nextSunday = getNextSunday(date);
        const nextSundayStr = getDateString(nextSunday);
        const endIdx = allDates.indexOf(nextSundayStr);
        if (endIdx !== -1 && endIdx > idx) {
          arrowRanges.push({ start: idx, end: endIdx, type: 'schemaspik' });
        }
      }
    }
  }

  const getArrowState = function(idx) {
    for (let i = 0; i < arrowRanges.length; i++) {
      const range = arrowRanges[i];
      if (idx === range.start) return 'start';
      if (idx === range.end) return 'end';
      if (idx > range.start && idx < range.end) return 'middle';
    }
    return 'none';
  };
  
  weekGroups.forEach(function(weekGroup, weekIndex) {
    const weekNumber = weekGroup.weekNumber;
    const dates = weekGroup.dates;
    
    let weekNumberRowIndex = 0;
    for (let i = 0; i < dates.length; i++) {
      const dayOfWeek = dates[i].getDay();
      if (dayOfWeek === 4) {
        weekNumberRowIndex = i;
        break;
      }
    }
    
    dates.forEach(function(date, dateIndexInWeek) {
      const dateStr = getDateString(date);
      const globalIdx = allDates.indexOf(dateStr);
      const arrowState = getArrowState(globalIdx);
      const isDateHoliday = isHoliday(dateStr, holidays);
      const holidayName = getHolidayName(dateStr, holidays);
      
      const dayEvents = filteredEvents.filter(function(event) {
        const eventDateStr = getDateString(event.start);
        return eventDateStr === dateStr;
      }).sort(function(a, b) { return a.start - b.start; });
      
      const dayName = swedishDays[date.getDay() === 0 ? 6 : date.getDay() - 1];
      
      let weekCellClass = 'px-1 py-1 text-center whitespace-nowrap week-cell-clean';
      let otherCellsBorderClass = '';
      
      if (weekIndex > 0 && dateIndexInWeek === 0) {
        weekCellClass += ' week-separator';
        otherCellsBorderClass = 'other-cells-border-top-thick';
      } else if (dateIndexInWeek > 0 || weekIndex > 0) {
        otherCellsBorderClass = 'other-cells-border-top';
      }
      
      let arrowCellClass = 'arrow-cell';
      if (weekIndex > 0 && dateIndexInWeek === 0) {
        arrowCellClass += ' week-separator';
      }
      
      if (dayEvents.length === 0) {
        rows.push(
          React.createElement('tr', { key: dateStr },
            isEditMode && React.createElement('td', { className: 'px-2 py-1 text-center ' + otherCellsBorderClass }),
            React.createElement('td', { className: weekCellClass, style: { fontSize: '11px' } },
              dateIndexInWeek === weekNumberRowIndex ? String(weekNumber).padStart(2, '0') : ''
            ),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + otherCellsBorderClass },
              date.toLocaleDateString('sv-SE')
            ),
            React.createElement('td', { 
              className: 'px-2 py-1 whitespace-nowrap text-xs ' + otherCellsBorderClass + (isDateHoliday ? ' text-red-600 font-bold' : ''),
              title: holidayName || ''
            },
              dayName
            ),
            React.createElement('td', { className: arrowCellClass, rowSpan: 1 },
              arrowState !== 'none' && React.createElement('div', { className: 'arrow-line' + (arrowState === 'start' ? ' arrow-start' : '') + (arrowState === 'end' ? ' arrow-end' : '') })
            ),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs text-gray-400 ' + otherCellsBorderClass }, '-'),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + otherCellsBorderClass }, '-'),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + otherCellsBorderClass }, '-'),
            React.createElement('td', { className: 'px-2 py-1 text-xs ' + otherCellsBorderClass }, '-')
          )
        );
      } else {
        dayEvents.forEach(function(event, eventIndex) {
          const eventType = internalGetEventClass(event.summary);
          const eventColor = internalGetEventColor(eventType);
          const eventTextColor = internalGetEventTextColor(eventType);
          const isFirstEventOfDay = eventIndex === 0;
          const isSelected = selectedEvents.includes(event.id);
          
          let eventWeekCellClass = 'px-1 py-1 text-center whitespace-nowrap week-cell-clean';
          let eventOtherCellsBorderClass = '';
          let eventArrowCellClass = 'arrow-cell';
          
          if (isFirstEventOfDay) {
            if (weekIndex > 0 && dateIndexInWeek === 0) {
              eventWeekCellClass += ' week-separator';
              eventOtherCellsBorderClass = 'other-cells-border-top-thick';
              eventArrowCellClass += ' week-separator';
            } else if (dateIndexInWeek > 0 || weekIndex > 0) {
              eventOtherCellsBorderClass = 'other-cells-border-top';
            }
          }
          
          const rowData = [];
          
          if (isEditMode) {
            rowData.push(
              React.createElement('td', { className: 'px-2 py-1 text-center ' + eventOtherCellsBorderClass },
                React.createElement('input', {
                  type: 'checkbox',
                  checked: isSelected,
                  onChange: () => toggleEventSelection(event.id),
                  className: 'w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500'
                })
              )
            );
          }
          
          rowData.push(
            React.createElement('td', { className: eventWeekCellClass, style: { fontSize: '11px' } },
              isFirstEventOfDay && dateIndexInWeek === weekNumberRowIndex ? String(weekNumber).padStart(2, '0') : ''
            ),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + eventOtherCellsBorderClass },
              isFirstEventOfDay ? date.toLocaleDateString('sv-SE') : ''
            ),
            React.createElement('td', { 
              className: 'px-2 py-1 whitespace-nowrap text-xs ' + eventOtherCellsBorderClass + (isDateHoliday ? ' text-red-600 font-bold' : ''),
              title: holidayName || ''
            },
              isFirstEventOfDay ? dayName : ''
            )
          );
          
          if (isFirstEventOfDay) {
            rowData.push(
              React.createElement('td', { className: eventArrowCellClass, rowSpan: dayEvents.length },
                arrowState !== 'none' && React.createElement('div', { className: 'arrow-line' + (arrowState === 'start' ? ' arrow-start' : '') + (arrowState === 'end' ? ' arrow-end' : '') })
              )
            );
          }
          
          rowData.push(
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap ' + eventOtherCellsBorderClass },
              React.createElement('div', { className: 'flex items-center gap-2' },
                React.createElement('span', {
                  className: 'px-2 py-0.5 rounded text-xs font-medium',
                  style: { backgroundColor: eventColor, color: eventTextColor }
                }, event.summary),
                isEditMode && React.createElement('button', {
                  onClick: () => deleteSingleEvent(event.id),
                  className: 'p-1 text-red-600 hover:bg-red-100 rounded transition-colors',
                  title: 'Ta bort händelse'
                }, React.createElement(X, { size: 14 }))
              )
            ),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + eventOtherCellsBorderClass },
              isWholeDayEvent(event) ? 'Heldag' : event.start.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
            ),
            React.createElement('td', { className: 'px-2 py-1 whitespace-nowrap text-xs ' + eventOtherCellsBorderClass },
              isWholeDayEvent(event) ? 'Heldag' : (event.end && event.end.getTime() !== event.start.getTime() 
                ? event.end.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
                : '-'
              )
            ),
            React.createElement('td', { className: 'px-2 py-1 text-xs ' + eventOtherCellsBorderClass },
              event.description || '-'
            )
          );
          
          rows.push(
            React.createElement('tr', { 
              key: dateStr + '-' + event.id,
              className: isSelected ? (isDarkMode ? 'bg-blue-900 bg-opacity-30' : 'bg-blue-50') : ''
            }, rowData)
          );
        });
      }
    });
  });  

  return React.createElement('div', { className: 'space-y-6' },
    React.createElement('div', { className: 'rounded-lg shadow-sm border p-4 ' + cardClasses },
      React.createElement('div', { className: 'flex flex-wrap gap-4 items-center justify-between' },
        React.createElement('div', { className: 'flex flex-wrap gap-4 items-center' },
          React.createElement('div', { className: 'flex items-center gap-2' },
            React.createElement('label', { className: 'text-sm font-medium ' + (isDarkMode ? 'text-white' : 'text-gray-700') }, 'Från datum:'),
            React.createElement('input', {
              type: 'date',
              value: selectedDate,
              onChange: function(e) { setSelectedDate(e.target.value); },
              className: 'px-3 py-1 border rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent ' + (isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300')
            })
          ),
          React.createElement('button', {
            onClick: resetToToday,
            className: 'flex items-center gap-2 px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors'
          },
            React.createElement(RotateCcw, { size: 16 }),
            'Idag'
          )
        ),
        React.createElement('div', { className: 'flex gap-2' },
          React.createElement('button', {
            onClick: toggleEditMode,
            className: 'flex items-center gap-2 px-4 py-2 text-white rounded-lg transition-colors ' + (isEditMode ? 'bg-gray-600 hover:bg-gray-700' : 'bg-orange-600 hover:bg-orange-700')
          },
            isEditMode ? React.createElement(X, { size: 18 }) : React.createElement(Edit3, { size: 18 }),
            isEditMode ? 'Avsluta redigering' : 'Redigera'
          ),
          React.createElement('button', {
            onClick: printCalendar,
            disabled: isEditMode,
            className: 'flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          },
            React.createElement(Printer, { size: 18 }),
            'Skriv ut'
          )
        )
      ),
      isEditMode && React.createElement('div', { className: 'mt-4 pt-4 border-t flex flex-wrap gap-2 items-center justify-between ' + (isDarkMode ? 'border-gray-600' : 'border-gray-200') },
        React.createElement('div', { className: 'flex items-center gap-2' },
          React.createElement('span', { className: 'text-sm ' + (isDarkMode ? 'text-gray-300' : 'text-gray-600') },
            selectedEvents.length + ' händelse(r) markerade'
          )
        ),
        React.createElement('div', { className: 'flex gap-2' },
          React.createElement('button', {
            onClick: selectAllVisibleEvents,
            className: 'px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors'
          },
            selectedEvents.length === filteredEvents.length ? 'Avmarkera alla' : 'Markera alla'
          ),
          React.createElement('button', {
            onClick: deleteSelectedEvents,
            disabled: selectedEvents.length === 0,
            className: 'flex items-center gap-2 px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          },
            React.createElement(Trash2, { size: 16 }),
            'Ta bort markerade'
          )
        )
      )
    ),
    
    React.createElement('div', { className: 'rounded-lg shadow-sm border overflow-hidden ' + cardClasses },
      React.createElement('div', { className: 'overflow-x-auto' },
        React.createElement('style', null, `
          .week-cell-clean {
            border-top: transparent !important;
            border-bottom: transparent !important;
            border-left: transparent !important;
            border-right: 2px solid ${isDarkMode ? '#9ca3af' : '#6b7280'} !important;
          }
          .week-cell-clean.week-separator {
            border-top: 2px solid ${isDarkMode ? '#9ca3af' : '#6b7280'} !important;
          }
          .arrow-cell {
            width: 1px;
            min-width: 10px;
            max-width: 10px;
            padding: 0 !important;
            margin: 0 !important;
            border-top: transparent !important;
            border-bottom: transparent !important;
            border-left: 1px solid ${isDarkMode ? '#6b7280' : '#d1d5db'} !important;
            border-right: 0px solid ${isDarkMode ? '#6b7280' : '#d1d5db'} !important;
            background-color: ${isDarkMode ? '#1f2937' : '#fff'} !important;
            position: relative;
          }
          .arrow-cell.week-separator {
            border-top: 2px solid ${isDarkMode ? '#9ca3af' : '#6b7280'} !important;
          }
          .arrow-line {
            position: absolute;
            left: 56%;
            top: 0;
            bottom: 0;
            width: 0;
            border-left: 2px solid #dc2626;
            transform: translateX(-60%);
          }
          .arrow-line.arrow-end::before {
            content: '';
            position: absolute;
            bottom: -1px;
            left: 50%;
            transform: translateX(-60%);
            width: 0;
            height: 0;
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-top: 6px solid #dc2626;
          }
          .arrow-line.arrow-start::after {
            content: '';
            position: absolute;
            top: -1px;
            left: 50%;
            transform: translateX(-60%);
            width: 6px;
            height: 6px;
            background-color: #dc2626;
            border-radius: 50%;
          }
          .other-cells-border-top {
            border-top: 1px solid ${isDarkMode ? '#4b5563' : '#e5e7eb'} !important;
          }
          .other-cells-border-top-thick {
            border-top: 2px solid ${isDarkMode ? '#9ca3af' : '#6b7280'} !important;
          }
        `),
        React.createElement('table', { className: 'w-full text-sm' },
          React.createElement('thead', { className: isDarkMode ? 'bg-gray-700' : 'bg-gray-50' },
            React.createElement('tr', null,
              isEditMode && React.createElement('th', { className: 'px-2 py-1.5 text-center text-xs font-medium uppercase tracking-wider w-12 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') },
                React.createElement('input', {
                  type: 'checkbox',
                  checked: selectedEvents.length === filteredEvents.length && filteredEvents.length > 0,
                  onChange: selectAllVisibleEvents,
                  className: 'w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500'
                })
              ),
              React.createElement('th', { className: 'px-1 py-1.5 text-center text-xs font-medium uppercase tracking-wider w-8 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'V'),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider w-20 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Datum'),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider w-16 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Dag'),
              React.createElement('th', { className: 'px-0 py-1.5 text-center text-xs font-medium uppercase tracking-wider border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300'), style: {width: '1px', minWidth: '10px', maxWidth: '10px'} }),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider w-28 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Händelse'),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider w-12 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Börjar'),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider w-12 border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Slutar'),
              React.createElement('th', { className: 'px-2 py-1.5 text-left text-xs font-medium uppercase tracking-wider border-b ' + (isDarkMode ? 'border-gray-400' : 'border-gray-300') }, 'Beskrivning')
            )
          ),
          React.createElement('tbody', null, rows)
        )
      )
    )
  );
}

export default ListView;
