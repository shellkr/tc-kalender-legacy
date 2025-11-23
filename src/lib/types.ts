export interface Profile {
  id: string;
  name: string;
  calendarIds: string[];
}

export interface Calendar {
  id: string;
  name: string;
  url: string;
  color: string;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  summary: string;
  start: Date;
  end: Date;
  description?: string;
}

export interface KeywordRule {
  id: string;
  name: string;
  keywords: string[];
  color: string;
  textColor: string;
}
