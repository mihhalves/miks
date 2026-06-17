import React from 'react';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { Calendar, User, ChevronDown, Menu } from 'lucide-react';

interface TopBarProps {
  filter: string;
  setFilter: (filter: string) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const TopBar: React.FC<TopBarProps> = ({
  filter,
  setFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  setSidebarOpen,
  sidebarOpen,
}) => {
  const { clients, activeClient, selectClient } = useClients();
  const { user } = useAuth();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-dark-950/80 backdrop-blur-md border-b border-slate-800/40 h-16 px-4 md:px-8">
      {/* Mobile Toggle & Active Client Dropdown */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800/40 md:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Client Selection (Agency Multi-Tenant Toggle) */}
        {(user.role === 'AGENCY' || user.role === 'ADMIN') && clients.length > 0 ? (
          <div className="relative group">
            <label className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider mb-0.5">Cliente Selecionado</label>
            <div className="flex items-center gap-1.5 cursor-pointer bg-dark-900 border border-slate-800 px-3 py-1.5 rounded-lg text-sm text-slate-200 hover:border-brand-500/40 transition-colors">
              <span className="font-semibold">{activeClient?.name || 'Selecione um cliente'}</span>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </div>
            <select
              value={activeClient?.id || ''}
              onChange={(e) => selectClient(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.companyName})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider mb-0.5">Cliente</span>
            <span className="font-semibold text-sm text-slate-200">{activeClient?.name || 'Carregando...'}</span>
          </div>
        )}
      </div>

      {/* Date Filter Picker */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-dark-900 border border-slate-800 px-3 py-1.5 rounded-lg text-sm text-slate-200">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-transparent border-none focus:outline-none font-medium cursor-pointer text-slate-200"
          >
            <option value="today">Hoje</option>
            <option value="yesterday">Ontem</option>
            <option value="last7days">Últimos 7 dias</option>
            <option value="last30days">Últimos 30 dias</option>
            <option value="custom">Personalizado</option>
          </select>
        </div>

        {/* Custom date range inputs */}
        {filter === 'custom' && (
          <div className="flex items-center gap-1.5 bg-dark-900 border border-slate-800 px-2 py-1.5 rounded-lg text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none cursor-pointer border-none"
            />
            <span className="text-slate-500">até</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-slate-200 focus:outline-none cursor-pointer border-none"
            />
          </div>
        )}
      </div>
    </header>
  );
};

export default TopBar;
