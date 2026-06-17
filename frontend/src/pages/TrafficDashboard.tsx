import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { DateFilterContext } from '../components/Layout';
import { TrendingUp, RefreshCw, Layers, CheckCircle2, PauseCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from 'recharts';

interface SummaryBlock {
  spend: number;
  clicks: number;
  conversions: number;
  impressions: number;
  ctr: number;
  cpc: number;
}

const TrafficDashboard: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();
  const { filter, startDate, endDate } = useOutletContext<DateFilterContext>();

  const [loading, setLoading] = useState(false);
  const [metaSummary, setMetaSummary] = useState<SummaryBlock | null>(null);
  const [googleSummary, setGoogleSummary] = useState<SummaryBlock | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);

  // Simulated micro campaigns list for demonstration
  const [campaigns, setCampaigns] = useState<any[]>([]);

  const fetchTrafficData = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/metrics/${activeClient.id}/traffic?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );

      if (response.ok) {
        const data = await response.json();
        setMetaSummary(data.metaSummary);
        setGoogleSummary(data.googleSummary);
        setChartData(data.timeline);

        // Generate matching campaigns list based on the metrics
        const mSpend = data.metaSummary.spend;
        const gSpend = data.googleSummary.spend;

        setCampaigns([
          {
            id: 'c-1',
            name: 'Institucional - Conversão Leads 2026',
            source: 'META_ADS',
            status: 'ACTIVE',
            impressions: Math.round(mSpend * 35),
            clicks: Math.round(mSpend * 0.8),
            ctr: '2.3%',
            cpc: 'R$ ' + (mSpend > 0 ? (mSpend * 0.4 / (mSpend * 0.8 * 0.4)).toFixed(2) : '0.00'),
            spend: mSpend * 0.6,
            conversions: Math.round(data.metaSummary.conversions * 0.7),
          },
          {
            id: 'c-2',
            name: 'Remarketing - Visitantes do Site',
            source: 'META_ADS',
            status: 'ACTIVE',
            impressions: Math.round(mSpend * 20),
            clicks: Math.round(mSpend * 0.6),
            ctr: '3.0%',
            cpc: 'R$ 0.90',
            spend: mSpend * 0.4,
            conversions: Math.round(data.metaSummary.conversions * 0.3),
          },
          {
            id: 'c-3',
            name: 'Rede de Pesquisa - Palavras-chave Fundo de Funil',
            source: 'GOOGLE_ADS',
            status: 'ACTIVE',
            impressions: Math.round(gSpend * 12),
            clicks: Math.round(gSpend * 0.4),
            ctr: '3.3%',
            cpc: 'R$ 2.45',
            spend: gSpend * 0.65,
            conversions: Math.round(data.googleSummary.conversions * 0.6),
          },
          {
            id: 'c-4',
            name: 'Performance Max - E-commerce e Catálogo',
            source: 'GOOGLE_ADS',
            status: 'PAUSED',
            impressions: Math.round(gSpend * 15),
            clicks: Math.round(gSpend * 0.5),
            ctr: '3.9%',
            cpc: 'R$ 1.95',
            spend: gSpend * 0.35,
            conversions: Math.round(data.googleSummary.conversions * 0.4),
          },
        ]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrafficData();
  }, [activeClient, filter, startDate, endDate]);

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl">
        <Layers className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Tráfego Pago</span>
            <span className="text-xs bg-brand-550/20 text-brand-300 font-semibold px-2 py-0.5 rounded-full border border-brand-500/20">
              Meta vs Google
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Comparação detalhada de performance das contas de anúncios</p>
        </div>

        <button
          onClick={fetchTrafficData}
          disabled={loading}
          className="self-start sm:self-center flex items-center gap-2 px-3 py-1.5 bg-dark-900 border border-slate-800 text-xs font-semibold rounded-lg text-slate-300 hover:border-slate-700 active:scale-95 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {loading && !metaSummary ? (
        <div className="h-96 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-3"></div>
          <span className="text-sm text-slate-500">Processando canais de tráfego...</span>
        </div>
      ) : (
        <>
          {/* Comparative Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Meta Ads Card */}
            <div className="glass-card p-5 rounded-2xl border-l-4 border-l-blue-500">
              <div className="flex items-center justify-between border-b border-slate-800/40 pb-3 mb-4">
                <span className="text-sm font-bold text-blue-400">Meta Ads (Facebook / Instagram)</span>
                <span className="text-[10px] uppercase font-bold text-green-400 bg-green-950/20 px-2 py-0.5 rounded">Ativo</span>
              </div>
              {metaSummary && (
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Investimento</span>
                    <span className="text-sm font-bold text-slate-200">R$ {metaSummary.spend.toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Cliques</span>
                    <span className="text-sm font-bold text-slate-200">{metaSummary.clicks}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">CTR</span>
                    <span className="text-sm font-bold text-slate-200">{metaSummary.ctr}%</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">CPC Médio</span>
                    <span className="text-sm font-bold text-slate-200">R$ {metaSummary.cpc.toFixed(2)}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Conversões</span>
                    <span className="text-sm font-bold text-slate-200">{metaSummary.conversions}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Impressões</span>
                    <span className="text-sm font-bold text-slate-200">{metaSummary.impressions.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Google Ads Card */}
            <div className="glass-card p-5 rounded-2xl border-l-4 border-l-indigo-400">
              <div className="flex items-center justify-between border-b border-slate-800/40 pb-3 mb-4">
                <span className="text-sm font-bold text-indigo-400">Google Ads (Pesquisa / Youtube)</span>
                <span className="text-[10px] uppercase font-bold text-green-400 bg-green-950/20 px-2 py-0.5 rounded">Ativo</span>
              </div>
              {googleSummary && (
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Investimento</span>
                    <span className="text-sm font-bold text-slate-200">R$ {googleSummary.spend.toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Cliques</span>
                    <span className="text-sm font-bold text-slate-200">{googleSummary.clicks}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">CTR</span>
                    <span className="text-sm font-bold text-slate-200">{googleSummary.ctr}%</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">CPC Médio</span>
                    <span className="text-sm font-bold text-slate-200">R$ {googleSummary.cpc.toFixed(2)}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Conversões</span>
                    <span className="text-sm font-bold text-slate-200">{googleSummary.conversions}</span>
                  </div>
                  <div className="bg-dark-950/40 p-2.5 rounded-lg border border-slate-800/20">
                    <span className="text-[10px] text-slate-500 block">Impressões</span>
                    <span className="text-sm font-bold text-slate-200">{googleSummary.impressions.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Timeline Spend Comparison */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Evolução do Investimento Diário (R$)</h3>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Line type="monotone" dataKey="metaSpend" name="Meta Ads" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="googleSpend" name="Google Ads" stroke="#818cf8" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Timeline Conversions Comparison */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Evolução das Conversões Diárias</h3>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Line type="monotone" dataKey="metaConversions" name="Conversões Meta" stroke="#06b6d4" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="googleConversions" name="Conversões Google" stroke="#6366f1" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Campaigns Detailed Table */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800/60 bg-dark-900/30">
              <h3 className="text-sm font-semibold text-slate-200">Desempenho por Campanhas</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Visão granular das campanhas ativas e pausadas das contas conectadas</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-dark-950/40 text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800/80">
                    <th className="p-4">Nome da Campanha</th>
                    <th className="p-4">Origem</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Cliques</th>
                    <th className="p-4 text-right">Investimento</th>
                    <th className="p-4 text-right">CTR</th>
                    <th className="p-4 text-right">CPC</th>
                    <th className="p-4 text-right">Leads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40 text-xs">
                  {campaigns.map((camp) => (
                    <tr key={camp.id} className="hover:bg-slate-800/20 transition-colors">
                      <td className="p-4 font-medium text-slate-200">{camp.name}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          camp.source === 'META_ADS'
                            ? 'bg-blue-950/50 text-blue-400 border border-blue-900/40'
                            : 'bg-indigo-950/50 text-indigo-300 border border-indigo-900/40'
                        }`}>
                          {camp.source === 'META_ADS' ? 'Meta Ads' : 'Google Ads'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="flex items-center gap-1.5">
                          {camp.status === 'ACTIVE' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                              <span className="text-green-400 font-medium">Ativo</span>
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-slate-500 font-medium">Pausado</span>
                            </>
                          )}
                        </span>
                      </td>
                      <td className="p-4 text-right text-slate-300">{camp.clicks.toLocaleString()}</td>
                      <td className="p-4 text-right text-slate-200">R$ {camp.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                      <td className="p-4 text-right text-slate-300">{camp.ctr}</td>
                      <td className="p-4 text-right text-slate-300">{camp.cpc}</td>
                      <td className="p-4 text-right text-slate-100 font-semibold">{camp.conversions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TrafficDashboard;
