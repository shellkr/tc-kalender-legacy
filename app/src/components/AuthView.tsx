import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, LogIn, Moon, Sun } from 'lucide-react';
import { encryptData, decryptData, hashUsername } from '../utils/crypto';

interface AuthViewProps {
  onLogin: (username: string, password: string, settingsData: any) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const AuthView: React.FC<AuthViewProps> = ({ onLogin, isDarkMode, toggleDarkMode }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const defaultSettings = {
    calendarUrls: [],
    keywordRules: [
      { id: 'kti', keywords: ['kti'], color: '#ff6b35', textColor: '#ffffff', name: 'KTI' },
      { id: 'lga', keywords: ['lga'], color: '#22c55e', textColor: '#ffffff', name: 'LGA' },
      { id: 'veto', keywords: ['veto'], color: '#ffffff', textColor: '#000000', name: 'VETO' },
      { id: 'ry', keywords: ['ry'], color: '#bfdbfe', textColor: '#000000', name: 'RY' },
      { id: 'byte', keywords: ['turbyte', 'byte'], color: '#a855f7', textColor: '#ffffff', name: 'Turbyte' },
    ],
    profiles: [{ id: 'default', name: 'Standard', calendarIds: [] }],
    activeProfileId: 'default',
    visibleCalendars: [],
    darkMode: false
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      setError('Användarnamn och lösenord krävs');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const userHash = await hashUsername(username);
      const filename = `${userHash}.json`;
      
      // Try to load from server
      const response = await fetch(`/api/storage?file=${filename}`);
      
      if (response.ok) {
        // File exists - decrypt and login
        const encryptedData = await response.text();
        const settingsData = await decryptData(encryptedData, password);
        
        localStorage.setItem('tcapp_auth_session', JSON.stringify({
          username,
          userHash,
          timestamp: Date.now()
        }));
        
        onLogin(username, password, settingsData);
      } else if (response.status === 404) {
        // New user - create account with default settings
        const encrypted = await encryptData(defaultSettings, password);
        
        await fetch('/api/storage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename, data: encrypted })
        });
        
        localStorage.setItem('tcapp_auth_session', JSON.stringify({
          username,
          userHash,
          timestamp: Date.now()
        }));
        
        onLogin(username, password, defaultSettings);
      } else {
        setError('Serverfel');
      }
    } catch (error: any) {
      if (error.message.includes('lösenord')) {
        setError('Fel lösenord');
      } else {
        setError('Kunde inte ansluta till servern');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <button onClick={toggleDarkMode} className={`p-2 rounded-lg ${isDarkMode ? 'text-gray-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}>
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      <div className={`w-full max-w-md p-8 rounded-lg shadow-xl ${isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white'}`}>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
            <User className="text-blue-600 dark:text-blue-400" size={32} />
          </div>
          <h1 className="text-3xl font-bold mb-2 dark:text-white">Kalendervyn</h1>
          <p className="text-gray-600 dark:text-gray-400">Logga in för att synka mellan enheter</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-200 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 dark:text-white">Användarnamn</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                placeholder="ditt-användarnamn"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-white">Lösenord</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                placeholder="ditt-lösenord"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Laddar...
              </>
            ) : (
              <>
                <LogIn size={20} />
                Logga in
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>Inget konto? Ett konto skapas automatiskt.</p>
        </div>
      </div>
    </div>
  );
};

export default AuthView;
