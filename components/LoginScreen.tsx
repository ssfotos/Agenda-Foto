import React, { useState } from 'react';

interface LoginScreenProps {
  onLogin: (password: string) => Promise<void>;
  error: string;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, error }) => {
  const [key, setKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key || isLoading) return;
    setIsLoading(true);
    await onLogin(key);
    setIsLoading(false);
  };

  return (
    <div className="flex items-center justify-center h-screen bg-primary">
      <div className="w-full max-w-md p-8 space-y-8 bg-secondary rounded-lg shadow-lg">
        <div>
          <h1 className="text-3xl font-bold text-center text-accent">SSfotos</h1>
          <h2 className="mt-2 text-xl text-center text-text-primary">
            Gestor de Agenda
          </h2>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="rounded-md shadow-sm">
            <div>
              <label htmlFor="key-input" className="sr-only">Clave de Acceso</label>
              <input
                id="key-input"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-700 bg-primary placeholder-gray-500 text-text-primary focus:outline-none focus:ring-accent focus:border-accent focus:z-10 sm:text-sm"
                placeholder="Clave de Acceso"
                value={key}
                onChange={(e) => setKey(e.target.value)}
              />
            </div>
          </div>
          {error && <p className="text-danger text-center text-sm">{error}</p>}
          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-primary bg-accent hover:bg-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:opacity-50"
            >
              {isLoading ? 'Verificando...' : 'Entrar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;