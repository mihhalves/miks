import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Users, CreditCard, DollarSign, Activity } from 'lucide-react';

const Admin: React.FC = () => {
  const { user, accessToken } = useAuth();
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.role !== 'ADMIN' || !accessToken) return;

    setLoading(true);
    // Simulated fetch of agencies logs for admin panel
    setTimeout(() => {
      setAgencies([
        { id: '1', name: 'miks Digital Agency', company: 'miks Marketing Digital Ltda', plan: 'Professional Pro', status: 'ACTIVE', mrr: 249.0, clients: 1 },
        { id: '2', name: 'Vanguarda Analytics', company: 'Vanguarda Marketing', plan: 'Enterprise Agency', status: 'ACTIVE', mrr: 499.0, clients: 12 },
        { id: '3', name: 'Pixel Perfeito', company: 'Pixel Perfeito Ltda', plan: 'Starter', status: 'ACTIVE', mrr: 99.0, clients: 4 },
        { id: '4', name: 'Agência Alfa', company: 'Alfa Comércio e Serviços', plan: 'Starter', status: 'PAST_DUE', mrr: 99.0, clients: 5 },
      ]);
      setLoading(false);
    }, 400);
  }, [user, accessToken]);

  if (user?.role !== 'ADMIN') {
    return (
      <div className="glass-card p-12 text-center rounded-2xl border border-red-500/20 max-w-md mx-auto">
        <ShieldAlert className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Acesso Restrito</h3>
        <p className="text-slate-400 text-sm mt-2">
          Esta página está disponível apenas para administradores globais do **miks Analytics**.
        </p>
      </div>
    );
  }

  const mrr = agencies.reduce((acc, curr) => (curr.status === 'ACTIVE' ? acc + curr.mrr : acc), 0);
  const activeAgencies = agencies.filter((a) => a.status === 'ACTIVE').length;
  const totalClientsCount = agencies.reduce((acc, curr) => acc + curr.clients, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <span>Painel Administrativo</span>
          <span className="text-xs bg-red-550/20 text-red-400 font-semibold px-2.5 py-0.5 rounded-full border border-red-500/25 uppercase tracking-wide">
            Root Admin
          </span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">Estatísticas gerais de uso, controle de faturamento e planos do SaaS</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 rounded-xl">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Agências Ativas</span>
            <div className="p-1.5 bg-brand-500/10 rounded-lg text-brand-400"><Users className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-100 mt-3">{activeAgencies} / {agencies.length}</h3>
        </div>

        <div className="glass-card p-4 rounded-xl">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">MRR (Faturamento)</span>
            <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400"><DollarSign className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-100 mt-3">R$ {mrr.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
        </div>

        <div className="glass-card p-4 rounded-xl">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Clientes Monitorados</span>
            <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-400"><Activity className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-100 mt-3">{totalClientsCount}</h3>
        </div>

        <div className="glass-card p-4 rounded-xl">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assinaturas Ativas</span>
            <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400"><CreditCard className="w-4 h-4" /></div>
          </div>
          <h3 className="text-2xl font-bold text-slate-100 mt-3">{agencies.filter(a => a.status === 'ACTIVE').length}</h3>
        </div>
      </div>

      {/* Agencies details table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-800/60 bg-dark-900/20">
          <h3 className="text-sm font-semibold text-slate-200">Log de Agências Cadastradas</h3>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500 text-xs">Buscando registros...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-dark-950/40 text-[9px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800/80">
                  <th className="p-3.5">Nome Fantasia</th>
                  <th className="p-3.5">Razão Social</th>
                  <th className="p-3.5">Plano Contratado</th>
                  <th className="p-3.5">Assinatura</th>
                  <th className="p-3.5 text-right">Faturamento</th>
                  <th className="p-3.5 text-right">Clientes Ativos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-[11px]">
                {agencies.map((agency) => (
                  <tr key={agency.id} className="hover:bg-slate-800/10">
                    <td className="p-3.5 text-slate-200 font-semibold">{agency.name}</td>
                    <td className="p-3.5 text-slate-400">{agency.company}</td>
                    <td className="p-3.5">
                      <span className="bg-brand-500/10 border border-brand-500/25 text-brand-300 font-semibold px-2 py-0.5 rounded text-[10px]">
                        {agency.plan}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        agency.status === 'ACTIVE'
                          ? 'bg-green-950/40 text-green-400 border border-green-900/30'
                          : 'bg-red-950/40 text-red-400 border border-red-900/30'
                      }`}>
                        {agency.status === 'ACTIVE' ? 'Ativo' : 'Atrasada'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right text-slate-300">R$ {agency.mrr.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                    <td className="p-3.5 text-right text-slate-200 font-semibold">{agency.clients}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
