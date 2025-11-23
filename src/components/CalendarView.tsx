import { useState } from "react";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/button";
import { Calendar, List } from "lucide-react";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";
import { sv } from "date-fns/locale";

export const CalendarView = () => {
  const { events, calendars, profiles, activeProfileId, keywordRules } = useApp();
  const [viewMode, setViewMode] = useState<"list" | "month">("list");
  const [selectedDate, setSelectedDate] = useState(new Date());

  const activeProfile = profiles.find(p => p.id === activeProfileId);
  const visibleCalendarIds = activeProfile?.calendarIds || [];
  
  const filteredEvents = events.filter(event => 
    visibleCalendarIds.includes(event.calendarId)
  );

  const getEventColor = (summary: string) => {
    const lowerSummary = summary.toLowerCase();
    for (const rule of keywordRules) {
      if (rule.keywords.some(keyword => lowerSummary.includes(keyword.toLowerCase()))) {
        return { bg: rule.color, text: rule.textColor };
      }
    }
    return { bg: 'hsl(var(--primary))', text: 'hsl(var(--primary-foreground))' };
  };

  const formatDate = (date: Date) => {
    return format(date, "d MMMM yyyy", { locale: sv });
  };

  const formatTime = (date: Date) => {
    return format(date, "HH:mm");
  };

  // Group events by date
  const eventsByDate = filteredEvents.reduce((acc, event) => {
    const dateKey = format(event.start, "yyyy-MM-dd");
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(event);
    return acc;
  }, {} as Record<string, typeof filteredEvents>);

  const sortedDates = Object.keys(eventsByDate).sort();

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-3xl font-bold">Mina händelser</h2>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("list")}
          >
            <List className="h-4 w-4 mr-2" />
            Lista
          </Button>
          <Button
            variant={viewMode === "month" ? "default" : "outline"}
            size="sm"
            onClick={() => setViewMode("month")}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Månad
          </Button>
        </div>
      </div>

      {filteredEvents.length === 0 ? (
        <Card className="p-12 text-center">
          <Calendar className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">Inga händelser</h3>
          <p className="text-muted-foreground">
            Lägg till kalendrar i inställningarna för att se dina händelser här.
          </p>
        </Card>
      ) : (
        <div className="space-y-8">
          {sortedDates.map(dateKey => {
            const date = new Date(dateKey);
            const dayEvents = eventsByDate[dateKey].sort((a, b) => 
              a.start.getTime() - b.start.getTime()
            );

            return (
              <div key={dateKey}>
                <h3 className="text-lg font-semibold mb-3 text-muted-foreground">
                  {formatDate(date)}
                </h3>
                <div className="space-y-2">
                  {dayEvents.map((event, idx) => {
                    const colors = getEventColor(event.summary);
                    const calendar = calendars.find(c => c.id === event.calendarId);
                    
                    return (
                      <Card
                        key={`${event.id}-${idx}`}
                        className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className="w-1 h-full rounded-full"
                            style={{ backgroundColor: colors.bg }}
                          />
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-semibold text-lg">{event.summary}</h4>
                                {calendar && (
                                  <p className="text-sm text-muted-foreground">{calendar.name}</p>
                                )}
                              </div>
                              <div className="text-right text-sm text-muted-foreground">
                                {formatTime(event.start)} - {formatTime(event.end)}
                              </div>
                            </div>
                            {event.description && (
                              <p className="mt-2 text-sm text-muted-foreground">
                                {event.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
