import { Calendar, Settings as SettingsIcon, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileSwitcher } from "./ProfileSwitcher";
import { useApp } from "@/contexts/AppContext";
import { Link, useLocation } from "react-router-dom";

export const Header = () => {
  const { isDarkMode, toggleDarkMode } = useApp();
  const location = useLocation();

  return (
    <header className="border-b border-border bg-card">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <Calendar className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">Kalender</h1>
            </Link>
            
            <ProfileSwitcher />
          </div>

          <nav className="flex items-center gap-2">
            <Link to="/">
              <Button 
                variant={location.pathname === "/" ? "default" : "ghost"}
                size="sm"
              >
                Kalender
              </Button>
            </Link>
            <Link to="/settings">
              <Button 
                variant={location.pathname === "/settings" ? "default" : "ghost"}
                size="sm"
              >
                <SettingsIcon className="h-4 w-4 mr-2" />
                Inställningar
              </Button>
            </Link>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              className="ml-2"
            >
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
};
