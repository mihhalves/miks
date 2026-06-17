import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

export interface Client {
  id: string;
  name: string;
  companyName: string;
  logoUrl?: string;
  email?: string;
  whatsapp?: string;
  website?: string;
  responsibleName?: string;
}

interface ClientContextType {
  clients: Client[];
  activeClient: Client | null;
  isLoadingClients: boolean;
  refreshClients: () => Promise<void>;
  selectClient: (clientId: string) => void;
}

const ClientContext = createContext<ClientContextType | null>(null);

export const ClientProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, accessToken, isAuthenticated } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [activeClient, setActiveClient] = useState<Client | null>(null);
  const [isLoadingClients, setIsLoadingClients] = useState(false);

  const refreshClients = async () => {
    if (!isAuthenticated || !accessToken) {
      setClients([]);
      setActiveClient(null);
      return;
    }

    setIsLoadingClients(true);
    try {
      const response = await fetch('/api/clients', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const list: Client[] = await response.json();
        setClients(list);

        // Check if there is a saved active client in localStorage
        const savedClientId = localStorage.getItem('miks_active_client_id');
        const matched = list.find((c) => c.id === savedClientId);

        if (matched) {
          setActiveClient(matched);
        } else if (list.length > 0) {
          setActiveClient(list[0]);
          localStorage.setItem('miks_active_client_id', list[0].id);
        } else {
          setActiveClient(null);
        }
      }
    } catch (e) {
      console.error('Erro ao buscar clientes:', e);
    } finally {
      setIsLoadingClients(false);
    }
  };

  useEffect(() => {
    refreshClients();
  }, [user, accessToken, isAuthenticated]);

  const selectClient = (clientId: string) => {
    const matched = clients.find((c) => c.id === clientId);
    if (matched) {
      setActiveClient(matched);
      localStorage.setItem('miks_active_client_id', clientId);
    }
  };

  return (
    <ClientContext.Provider
      value={{
        clients,
        activeClient,
        isLoadingClients,
        refreshClients,
        selectClient,
      }}
    >
      {children}
    </ClientContext.Provider>
  );
};

export const useClients = () => {
  const context = useContext(ClientContext);
  if (!context) {
    throw new Error('useClients deve ser usado dentro de um ClientProvider');
  }
  return context;
};
