import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { Plus, Trash2, Edit2, Check, X } from "lucide-react";
import { Profile, Calendar as CalendarType, KeywordRule } from "@/lib/types";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

const Settings = () => {
  const {
    profiles,
    setProfiles,
    activeProfileId,
    calendars,
    setCalendars,
    keywordRules,
    setKeywordRules,
  } = useApp();

  // Profile management
  const [newProfileName, setNewProfileName] = useState("");
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editingProfileName, setEditingProfileName] = useState("");

  const addProfile = () => {
    if (!newProfileName.trim()) return;
    
    const newProfile: Profile = {
      id: `profile_${Date.now()}`,
      name: newProfileName,
      calendarIds: [],
    };
    
    setProfiles([...profiles, newProfile]);
    setNewProfileName("");
    toast.success("Profil skapad!");
  };

  const deleteProfile = (id: string) => {
    if (profiles.length === 1) {
      toast.error("Du måste ha minst en profil");
      return;
    }
    setProfiles(profiles.filter(p => p.id !== id));
    toast.success("Profil borttagen!");
  };

  const startEditProfile = (profile: Profile) => {
    setEditingProfileId(profile.id);
    setEditingProfileName(profile.name);
  };

  const saveProfileEdit = () => {
    if (!editingProfileName.trim()) return;
    
    setProfiles(profiles.map(p => 
      p.id === editingProfileId 
        ? { ...p, name: editingProfileName }
        : p
    ));
    setEditingProfileId(null);
    setEditingProfileName("");
    toast.success("Profil uppdaterad!");
  };

  const toggleCalendarInProfile = (profileId: string, calendarId: string) => {
    setProfiles(profiles.map(p => {
      if (p.id !== profileId) return p;
      
      const hasCalendar = p.calendarIds.includes(calendarId);
      return {
        ...p,
        calendarIds: hasCalendar
          ? p.calendarIds.filter(id => id !== calendarId)
          : [...p.calendarIds, calendarId]
      };
    }));
  };

  // Calendar management
  const [newCalendarName, setNewCalendarName] = useState("");
  const [newCalendarUrl, setNewCalendarUrl] = useState("");
  const [newCalendarColor, setNewCalendarColor] = useState("#3b82f6");

  const addCalendar = () => {
    if (!newCalendarName.trim() || !newCalendarUrl.trim()) return;
    
    const newCalendar: CalendarType = {
      id: `cal_${Date.now()}`,
      name: newCalendarName,
      url: newCalendarUrl,
      color: newCalendarColor,
    };
    
    setCalendars([...calendars, newCalendar]);
    setNewCalendarName("");
    setNewCalendarUrl("");
    setNewCalendarColor("#3b82f6");
    toast.success("Kalender tillagd!");
  };

  const deleteCalendar = (id: string) => {
    setCalendars(calendars.filter(c => c.id !== id));
    // Also remove from all profiles
    setProfiles(profiles.map(p => ({
      ...p,
      calendarIds: p.calendarIds.filter(cid => cid !== id)
    })));
    toast.success("Kalender borttagen!");
  };

  // Keyword rules management
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleKeywords, setNewRuleKeywords] = useState("");
  const [newRuleColor, setNewRuleColor] = useState("#3b82f6");
  const [newRuleTextColor, setNewRuleTextColor] = useState("#ffffff");

  const addKeywordRule = () => {
    if (!newRuleName.trim() || !newRuleKeywords.trim()) return;
    
    const newRule: KeywordRule = {
      id: `rule_${Date.now()}`,
      name: newRuleName,
      keywords: newRuleKeywords.split(',').map(k => k.trim()).filter(Boolean),
      color: newRuleColor,
      textColor: newRuleTextColor,
    };
    
    setKeywordRules([...keywordRules, newRule]);
    setNewRuleName("");
    setNewRuleKeywords("");
    setNewRuleColor("#3b82f6");
    setNewRuleTextColor("#ffffff");
    toast.success("Nyckelordsregel skapad!");
  };

  const deleteKeywordRule = (id: string) => {
    setKeywordRules(keywordRules.filter(r => r.id !== id));
    toast.success("Nyckelordsregel borttagen!");
  };

  return (
    <div className="container mx-auto px-4 py-6">
      <h2 className="text-3xl font-bold mb-6">Inställningar</h2>

      <Tabs defaultValue="profiles" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="profiles">Profiler</TabsTrigger>
          <TabsTrigger value="calendars">Kalendrar</TabsTrigger>
          <TabsTrigger value="keywords">Nyckelord</TabsTrigger>
        </TabsList>

        <TabsContent value="profiles">
          <Card>
            <CardHeader>
              <CardTitle>Hantera profiler</CardTitle>
              <CardDescription>
                Skapa och hantera profiler för att organisera dina kalendrar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex gap-2">
                <Input
                  placeholder="Nytt profilnamn"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addProfile()}
                />
                <Button onClick={addProfile}>
                  <Plus className="h-4 w-4 mr-2" />
                  Lägg till
                </Button>
              </div>

              <div className="space-y-4">
                {profiles.map((profile) => (
                  <Card key={profile.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between mb-4">
                        {editingProfileId === profile.id ? (
                          <div className="flex gap-2 flex-1">
                            <Input
                              value={editingProfileName}
                              onChange={(e) => setEditingProfileName(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveProfileEdit()}
                            />
                            <Button size="icon" variant="ghost" onClick={saveProfileEdit}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setEditingProfileId(null)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div>
                              <h3 className="font-semibold text-lg">{profile.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                {profile.calendarIds.length} kalendrar
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => startEditProfile(profile)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              {profiles.length > 1 && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => deleteProfile(profile.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {calendars.length > 0 && (
                        <div className="space-y-2 pl-4 border-l-2 border-border">
                          <Label className="text-sm font-medium">Kalendrar i denna profil:</Label>
                          {calendars.map((calendar) => (
                            <div key={calendar.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`${profile.id}-${calendar.id}`}
                                checked={profile.calendarIds.includes(calendar.id)}
                                onCheckedChange={() => 
                                  toggleCalendarInProfile(profile.id, calendar.id)
                                }
                              />
                              <label
                                htmlFor={`${profile.id}-${calendar.id}`}
                                className="text-sm cursor-pointer"
                              >
                                {calendar.name}
                              </label>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendars">
          <Card>
            <CardHeader>
              <CardTitle>Hantera kalendrar</CardTitle>
              <CardDescription>
                Lägg till ICS-kalender-URL:er för att importera händelser
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="cal-name">Kalendernamn</Label>
                  <Input
                    id="cal-name"
                    placeholder="Mitt schema"
                    value={newCalendarName}
                    onChange={(e) => setNewCalendarName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="cal-url">ICS URL</Label>
                  <Input
                    id="cal-url"
                    placeholder="https://example.com/calendar.ics"
                    value={newCalendarUrl}
                    onChange={(e) => setNewCalendarUrl(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="cal-color">Färg</Label>
                  <Input
                    id="cal-color"
                    type="color"
                    value={newCalendarColor}
                    onChange={(e) => setNewCalendarColor(e.target.value)}
                    className="h-10 w-20"
                  />
                </div>
                <Button onClick={addCalendar} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Lägg till kalender
                </Button>
              </div>

              <div className="space-y-2">
                {calendars.map((calendar) => (
                  <Card key={calendar.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: calendar.color }}
                          />
                          <div>
                            <h4 className="font-semibold">{calendar.name}</h4>
                            <p className="text-sm text-muted-foreground truncate max-w-md">
                              {calendar.url}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteCalendar(calendar.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="keywords">
          <Card>
            <CardHeader>
              <CardTitle>Nyckelordsregler</CardTitle>
              <CardDescription>
                Definiera färgregler baserat på nyckelord i händelsetitlar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="rule-name">Regelnamn</Label>
                  <Input
                    id="rule-name"
                    placeholder="KTI"
                    value={newRuleName}
                    onChange={(e) => setNewRuleName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="rule-keywords">Nyckelord (kommaseparerade)</Label>
                  <Input
                    id="rule-keywords"
                    placeholder="kti, kompetens"
                    value={newRuleKeywords}
                    onChange={(e) => setNewRuleKeywords(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="rule-bg">Bakgrundsfärg</Label>
                    <Input
                      id="rule-bg"
                      type="color"
                      value={newRuleColor}
                      onChange={(e) => setNewRuleColor(e.target.value)}
                      className="h-10 w-full"
                    />
                  </div>
                  <div>
                    <Label htmlFor="rule-text">Textfärg</Label>
                    <Input
                      id="rule-text"
                      type="color"
                      value={newRuleTextColor}
                      onChange={(e) => setNewRuleTextColor(e.target.value)}
                      className="h-10 w-full"
                    />
                  </div>
                </div>
                <Button onClick={addKeywordRule} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Lägg till regel
                </Button>
              </div>

              <div className="space-y-2">
                {keywordRules.map((rule) => (
                  <Card key={rule.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="px-3 py-1 rounded text-sm font-medium"
                            style={{
                              backgroundColor: rule.color,
                              color: rule.textColor,
                            }}
                          >
                            {rule.name}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {rule.keywords.join(", ")}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteKeywordRule(rule.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Settings;
