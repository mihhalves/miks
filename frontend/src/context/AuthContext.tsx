import React, { createContext, useContext, useState, useEffect } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'AGENCY' | 'CLIENT';
  agencyId?: string;
  clientId?: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, passwordHash: string) => Promise<any>;
  register: (name: string, email: string, passwordHash: string, agencyName: string) => Promise<any>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Try to load auth data on mount
    const savedUser = localStorage.getItem('miks_user');
    const savedToken = localStorage.getItem('miks_token');

    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
      setAccessToken(savedToken);
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, passwordHash: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passwordHash }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Falha ao efetuar login');
      }

      const data = await response.json();
      const loggedUser = data.user;
      const token = data.tokens.accessToken;

      setUser(loggedUser);
      setAccessToken(token);

      localStorage.setItem('miks_user', JSON.stringify(loggedUser));
      localStorage.setItem('miks_token', token);
      localStorage.setItem('miks_refresh', data.tokens.refreshToken);

      return loggedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, passwordHash: string, agencyName: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, passwordHash, agencyName }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Falha ao efetuar cadastro');
      }

      const data = await response.json();
      const loggedUser = data.user;
      const token = data.tokens.accessToken;

      setUser(loggedUser);
      setAccessToken(token);

      localStorage.setItem('miks_user', JSON.stringify(loggedUser));
      localStorage.setItem('miks_token', token);
      localStorage.setItem('miks_refresh', data.tokens.refreshToken);

      return loggedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    if (user && accessToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      }).catch((e) => console.error('Erro ao deslogar no backend:', e));
    }

    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('miks_user');
    localStorage.removeItem('miks_token');
    localStorage.removeItem('miks_refresh');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
