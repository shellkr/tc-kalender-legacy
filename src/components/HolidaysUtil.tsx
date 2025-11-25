// HolidaysUtil.tsx - Utility for fetching Swedish holidays

const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

/**
 * Fetch Swedish holidays from an API
 */
export const fetchSwedishHolidays = async (year) => {
  try {
    const cached = getHolidaysFromCache(year);
    if (cached) {
      console.log('Using cached holidays for', year);
      return cached;
    }

    console.log('Fetching Swedish holidays for year:', year);
    
    const url = `https://sholiday.faboul.se/dagar/v2.1/${year}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    const holidays = {};
    
    if (data.dagar && Array.isArray(data.dagar)) {
      data.dagar.forEach(day => {
        if (day['röd dag'] === 'Ja' || day.helgdag) {
          const dateStr = day.datum;
          const name = day.helgdag || day.veckodag;
          holidays[dateStr] = name;
        }
      });
    }
    
    saveHolidaysToCache(year, holidays);
    
    console.log(`Fetched ${Object.keys(holidays).length} holidays for ${year}`);
    return holidays;
    
  } catch (error) {
    console.error('Error fetching holidays:', error);
    return getCalculatedHolidays(year);
  }
};

const getHolidaysFromCache = (year) => {
  try {
    if (typeof (window as any)._holidaysCache === 'undefined') {
      (window as any)._holidaysCache = {};
    }
    
    const cache = (window as any)._holidaysCache;
    
    if (cache[year] && cache[year].timestamp) {
      const age = Date.now() - cache[year].timestamp;
      if (age < CACHE_DURATION) {
        return cache[year].holidays;
      }
    }
    
    return null;
  } catch (error) {
    console.warn('Error reading holidays cache:', error);
    return null;
  }
};

const saveHolidaysToCache = (year, holidays) => {
  try {
    if (typeof (window as any)._holidaysCache === 'undefined') {
      (window as any)._holidaysCache = {};
    }
    
    (window as any)._holidaysCache[year] = {
      holidays: holidays,
      timestamp: Date.now()
    };
  } catch (error) {
    console.warn('Error saving holidays cache:', error);
  }
};

const getCalculatedHolidays = (year) => {
  const holidays = {};
  
  holidays[`${year}-01-01`] = 'Nyårsdagen';
  holidays[`${year}-01-06`] = 'Trettondedag jul';
  holidays[`${year}-05-01`] = 'Första maj';
  holidays[`${year}-06-06`] = 'Sveriges nationaldag';
  holidays[`${year}-12-24`] = 'Julafton';
  holidays[`${year}-12-25`] = 'Juldagen';
  holidays[`${year}-12-26`] = 'Annandag jul';
  holidays[`${year}-12-31`] = 'Nyårsafton';
  
  const easterDate = calculateEaster(year);
  
  holidays[formatDate(addDays(easterDate, -2))] = 'Långfredagen';
  holidays[formatDate(addDays(easterDate, -1))] = 'Påskafton';
  holidays[formatDate(easterDate)] = 'Påskdagen';
  holidays[formatDate(addDays(easterDate, 1))] = 'Annandag påsk';
  holidays[formatDate(addDays(easterDate, 39))] = 'Kristi himmelsfärdsdag';
  holidays[formatDate(addDays(easterDate, 49))] = 'Pingstdagen';
  
  const midsummerEve = getMidsummerEve(year);
  holidays[formatDate(midsummerEve)] = 'Midsommarafton';
  holidays[formatDate(addDays(midsummerEve, 1))] = 'Midsommardagen';
  
  const allSaintsDay = getAllSaintsDay(year);
  holidays[formatDate(allSaintsDay)] = 'Alla helgons dag';
  
  return holidays;
};

const calculateEaster = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  
  return new Date(year, month - 1, day);
};

const getMidsummerEve = (year) => {
  const june19 = new Date(year, 5, 19);
  const dayOfWeek = june19.getDay();
  const daysToFriday = dayOfWeek === 0 ? 5 : (5 - dayOfWeek + 7) % 7;
  return addDays(june19, daysToFriday);
};

const getAllSaintsDay = (year) => {
  const oct31 = new Date(year, 9, 31);
  const dayOfWeek = oct31.getDay();
  const daysToSaturday = dayOfWeek === 6 ? 0 : (6 - dayOfWeek + 7) % 7;
  return addDays(oct31, daysToSaturday);
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const formatDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const isHoliday = (dateStr, holidays) => {
  return holidays && holidays[dateStr] !== undefined;
};

export const getHolidayName = (dateStr, holidays) => {
  return holidays ? holidays[dateStr] : null;
};

export const prefetchHolidays = async (years) => {
  const promises = years.map(year => fetchSwedishHolidays(year));
  return Promise.all(promises);
};
