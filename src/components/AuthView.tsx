import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, LogIn, UserPlus, QrCode, Moon, Sun, Download, Upload } from 'lucide-react';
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
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showQR, setShowQR] = useState(false);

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
    setSuccess('');
    setIsLoading(true);

    try {
      const userHash = await hashUsername(username);
      const localKey = `tcapp_${userHash}`;
      const localData = localStorage.getItem(localKey);
      
      if (localData) {
        // Existing user - try to decrypt
        try {
          const settingsData = await decryptData(localData, password);
          
          // Save session
          localStorage.setItem('tcapp_auth_session', JSON.stringify({
            username,
            userHash,
            timestamp: Date.now()
          }));
          
          onLogin(username, password, settingsData);
        } catch (decryptError) {
          setError('Fel lösenord för befintligt konto');
        }
      } else {
        // New user - create account
        const encrypted = await encryptData(defaultSettings, password);
        localStorage.setItem(localKey, encrypted);
        
        // Save session
        localStorage.setItem('tcapp_auth_session', JSON.stringify({
          username,
          userHash,
          timestamp: Date.now()
        }));
        
        setSuccess('Nytt konto skapat!');
        
        // Small delay to show success message
        setTimeout(() => {
          onLogin(username, password, defaultSettings);
        }, 500);
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Ett fel uppstod vid inloggning');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !password.trim()) {
      setError('Ange lösenord först innan du importerar');
      return;
    }

    try {
      const text = await file.text();
      const settingsData = await decryptData(text, password);
      
      // Save to localStorage
      const userHash = await hashUsername(username || 'imported');
      const localKey = `tcapp_${userHash}`;
      localStorage.setItem(localKey, text);
      
      setSuccess('Inställningar importerade! Logga in nu.');
      
      // Clear file input
      event.target.value = '';
    } catch (error) {
      setError('Kunde inte importera - fel lösenord eller korrupt fil');
    }
  };

  const generateQRData = () => {
    const qrInfo = {
      u: username,
      p: password,
      app: 'tcapp'
    };
    return JSON.stringify(qrInfo);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <button
          onClick={toggleDarkMode}
          className={`p-2 rounded-lg transition-colors ${
            isDarkMode 
              ? 'text-gray-300 hover:bg-gray-700' 
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      <div className={`w-full max-w-md p-8 rounded-lg shadow-xl ${
        isDarkMode ? 'bg-gray-800 border border-gray-700' : 'bg-white'
      }`}>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
            <User className="text-blue-600 dark:text-blue-400" size={32} />
          </div>
          <h1 className="text-3xl font-bold mb-2 dark:text-white">Kalendervyn</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Hantera dina kalendrar och inställningar
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 rounded-lg">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-200 rounded-lg">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 dark:text-white">
              Användarnamn
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300'
                }`}
                placeholder="ditt-användarnamn"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 dark:text-white">
              Lösenord
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-10 pr-12 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  isDarkMode 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300'
                }`}
                placeholder="ditt-lösenord"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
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

        <div className="mt-4 space-y-2">
          {username && password && (
            <button
              onClick={() => setShowQR(!showQR)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
            >
              <QrCode size={18} />
              {showQR ? 'Dölj QR-data' : 'Visa QR-data'}
            </button>
          )}

          <label className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer text-sm">
            <Upload size={18} />
            Importera inställningar
            <input
              type="file"
              accept=".txt,.json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>

        {showQR && username && password && (
          <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              QR-kod data (använd en QR-generator):
            </p>
            <code className="block p-2 bg-white dark:bg-gray-800 rounded text-xs break-all font-mono">
              {generateQRData()}
            </code>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Skanna denna QR-kod på en annan enhet för att dela inloggningsuppgifter
            </p>
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="text-center text-sm text-gray-600 dark:text-gray-400 space-y-2">
            <div className="flex items-center justify-center gap-2">
              <UserPlus size={16} />
              <p>Inget konto? Ett konto skapas automatiskt vid första inloggningen.</p>
            </div>
            <p className="text-xs">Dina inställningar krypteras och sparas lokalt i webbläsaren.</p>
          </div>
        </div>

        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900 dark:bg-opacity-30 rounded-lg">
          <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-2 text-sm">
            ℹ️ Så här fungerar det
          </h4>
          <ul className="text-xs text-blue-800 dark:text-blue-300 space-y-1">
            <li>• Data krypteras med AES-256-GCM i din webbläsare</li>
            <li>• Inställningar sparas lokalt (localStorage)</li>
            <li>• Synka mellan enheter via Export/Import</li>
            <li>• Använd QR-kod för att enkelt överföra inloggning</li>
            <li>• Helt säkert - ingen data lämnar din enhet okrypterad</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AuthView;
