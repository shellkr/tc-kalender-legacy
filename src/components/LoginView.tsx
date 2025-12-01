import React, { useState } from 'react';
import { LogIn, UserPlus } from 'lucide-react';

interface LoginViewProps {
  isDarkMode: boolean;
  onLogin: (username: string, token: string) => void;
}

const LoginView: React.FC<LoginViewProps> = ({ isDarkMode, onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:3001/api';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = isRegistering ? '/register' : '/login';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (data.success) {
        if (isRegistering) {
          setIsRegistering(false);
          setError('');
          alert('Registrering lyckades! Logga in nu.');
        } else {
          onLogin(username, data.token);
        }
      } else {
        setError(data.error || 'Ett fel uppstod');
      }
    } catch (error) {
      setError('Kunde inte ansluta till servern. Kontrollera att backend körs på port 3001.');
    } finally {
      setLoading(false);
    }
  };

  const cardClasses = `${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`;
  const inputClasses = `w-full px-4 py-2 border rounded-lg ${
    isDarkMode 
      ? 'bg-gray-700 border-gray-600 text-white' 
      : 'bg-white border-gray-300 text-gray-900'
  }`;

  return (
    <div className="max-w-md mx-auto mt-16">
      <div className={`${cardClasses} border rounded-lg p-8 shadow-lg`}>
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold mb-2">
            {isRegistering ? 'Skapa konto' : 'Logga in'}
          </h2>
          <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            {isRegistering 
              ? 'Skapa ett konto för att synka inställningar' 
              : 'Logga in för att synka dina inställningar'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={`block mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Användarnamn
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClasses}
              required
              autoComplete="username"
            />
          </div>

          <div>
            <label className={`block mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
              Lösenord
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClasses}
              required
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-500 px-4 py-2 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              'Laddar...'
            ) : isRegistering ? (
              <>
                <UserPlus size={20} />
                Skapa konto
              </>
            ) : (
              <>
                <LogIn size={20} />
                Logga in
              </>
            )}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError('');
            }}
            className={`${isDarkMode ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}
          >
            {isRegistering 
              ? 'Har du redan ett konto? Logga in' 
              : 'Inget konto? Skapa ett'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginView;
