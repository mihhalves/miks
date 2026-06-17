import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  TrendingUp,
  Search,
  MessageSquare,
  Users,
  Link2,
  FileBarChart,
  Settings,
  LogOut,
  ShieldCheck,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  const getNavItems = () => {
    const defaultItems = [
      { to: '/', label: 'Painel Executivo', icon: LayoutDashboard },
      { to: '/traffic', label: 'Tráfego Pago', icon: TrendingUp },
      { to: '/seo', label: 'Performance SEO', icon: Search },
      { to: '/whatsapp', label: 'Leads WhatsApp', icon: MessageSquare },
      { to: '/reports', label: 'Relatórios', icon: FileBarChart },
    ];

    if (user.role === 'AGENCY' || user.role === 'ADMIN') {
      defaultItems.push(
        { to: '/clients', label: 'Clientes (Contas)', icon: Users },
        { to: '/integrations', label: 'Integrações APIs', icon: Link2 },
      );
    }

    if (user.role === 'ADMIN') {
      defaultItems.push({ to: '/admin', label: 'Administração', icon: ShieldCheck });
    }

    return defaultItems;
  };

  const navItems = getNavItems();

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-dark-900 border-r border-slate-800/60 pt-5 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="px-5">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 pb-6 border-b border-slate-800/40">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/20 text-white font-extrabold text-lg">
            M
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-100 leading-none">miks</h1>
            <span className="text-[11px] text-brand-400 tracking-widest font-semibold uppercase">Analytics</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="mt-8 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-550 text-white shadow-md shadow-brand-600/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`
              }
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Session profile / logout */}
      <div className="p-4 border-t border-slate-800/60 bg-dark-950/40 flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-semibold text-sm">
            {user.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <h4 className="font-semibold text-sm text-slate-200 truncate leading-tight">{user.name}</h4>
            <span className="text-[10px] text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded uppercase font-semibold">
              {user.role === 'AGENCY' ? 'Agência' : user.role === 'CLIENT' ? 'Cliente' : 'Admin'}
            </span>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-red-950/20 border border-red-900/30 text-red-400 text-xs font-semibold rounded-lg hover:bg-red-950/40 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sair da Conta</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
