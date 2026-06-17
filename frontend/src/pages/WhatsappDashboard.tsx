import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { DateFilterContext } from '../components/Layout';
import { MessageSquare, RefreshCw, Send, PlusCircle, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

interface Lead {
  id: string;
  name?: string;
  whatsapp: string;
  origin: string;
  notes?: string;
  createdAt: string;
}

const COLORS = ['#3b82f6', '#818cf8', '#06b6d4', '#f59e0b', '#10b981', '#ec4899'];

const WhatsappDashboard: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();
  const { filter, startDate, endDate } = useOutletContext<DateFilterContext>();

  const [loading, setLoading] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [distribution, setDistribution] = useState<any[]>([]);

  // Form State
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [origin, setOrigin] = useState('Instagram');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchWhatsappLeads = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/metrics/${activeClient.id}/whatsapp?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );

      if (response.ok) {
        const data = await response.json();
        setLeads(data.leads);
        setDistribution(data.originDistribution);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWhatsappLeads();
  }, [activeClient, filter, startDate, endDate]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !accessToken) return;
    setFormError(null);
    setFormSuccess(false);
    setSubmitting(true);

    try {
      const response = await fetch(`/api/metrics/${activeClient.id}/whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ name, whatsapp, origin, notes }),
      });

      if (response.ok) {
        setFormSuccess(true);
        setName('');
        setWhatsapp('');
        setNotes('');
        fetchWhatsappLeads(); // Refresh data
      } else {
        const err = await response.json();
        setFormError(err.message || 'Erro ao cadastrar lead.');
      }
    } catch (e) {
      setFormError('Erro ao conectar ao servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl">
        <MessageSquare className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Gestão de Leads WhatsApp</span>
            <span className="text-xs bg-brand-550/20 text-brand-300 font-semibold px-2 py-0.5 rounded-full border border-brand-500/20">
              Registros Manuais
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Insira contatos recebidos por WhatsApp e rastreie sua origem de tráfego</p>
        </div>

        <button
          onClick={fetchWhatsappLeads}
          disabled={loading}
          className="self-start sm:self-center flex items-center gap-2 px-3 py-1.5 bg-dark-900 border border-slate-800 text-xs font-semibold rounded-lg text-slate-300 hover:border-slate-700 active:scale-95 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form to insert lead */}
        <div className="glass-card p-5 rounded-2xl h-fit">
          <div className="flex items-center gap-2 border-b border-slate-800/40 pb-3 mb-4">
            <PlusCircle className="w-5 h-5 text-brand-400" />
            <h3 className="text-sm font-semibold text-slate-200">Adicionar Lead</h3>
          </div>

          {formError && (
            <div className="mb-4 bg-red-950/20 border border-red-500/20 text-red-300 p-2.5 rounded-lg flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{formError}</span>
            </div>
          )}

          {formSuccess && (
            <div className="mb-4 bg-green-950/20 border border-green-500/20 text-green-300 p-2.5 rounded-lg text-xs">
              Lead cadastrado com sucesso!
            </div>
          )}

          <form onSubmit={handleAddLead} className="space-y-4">
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Nome do Contato</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: João Silva"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">WhatsApp / Telefone</label>
              <input
                type="text"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ex: +5511999998888"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Origem do Lead</label>
              <select
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none cursor-pointer"
              >
                <option value="Instagram">Instagram (Direct/Bio)</option>
                <option value="Facebook">Facebook (Messenger/Anúncio)</option>
                <option value="Google">Google (Ficha/Pesquisa)</option>
                <option value="Site">Site (Formulário/Botão)</option>
                <option value="Indicação">Indicação</option>
                <option value="Outros">Outros</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Observações / Notas</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Detalhes sobre o interesse do lead..."
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-brand-550 hover:bg-brand-600 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Cadastrar Contato</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Lead Distribution (PieChart) & Leads Table */}
        <div className="lg:col-span-2 space-y-6">
          {/* Origin distribution */}
          <div className="glass-card p-5 rounded-2xl">
            <h3 className="text-sm font-semibold text-slate-300 mb-2">Origem dos Contatos</h3>
            <div className="h-[220px] flex items-center justify-center">
              {distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <span className="text-slate-500 text-xs">Nenhum dado cadastrado para este período.</span>
              )}
            </div>
          </div>

          {/* Leads Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800/60 bg-dark-900/20">
              <h3 className="text-sm font-semibold text-slate-200">Contatos Recebidos ({leads.length})</h3>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {loading && leads.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">Carregando contatos...</div>
              ) : leads.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">Nenhum lead cadastrado neste período.</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-dark-950/40 text-[9px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800/80">
                      <th className="p-3">Data</th>
                      <th className="p-3">Nome</th>
                      <th className="p-3">WhatsApp</th>
                      <th className="p-3">Origem</th>
                      <th className="p-3">Notas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-[11px]">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-800/10">
                        <td className="p-3 text-slate-400">{new Date(lead.createdAt).toLocaleDateString('pt-BR')}</td>
                        <td className="p-3 text-slate-200 font-semibold">{lead.name || 'Sem Nome'}</td>
                        <td className="p-3 text-slate-300">{lead.whatsapp}</td>
                        <td className="p-3">
                          <span className="bg-slate-800 text-slate-200 px-2 py-0.5 rounded-full font-medium">
                            {lead.origin}
                          </span>
                        </td>
                        <td className="p-3 text-slate-400 truncate max-w-[150px]">{lead.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsappDashboard;
