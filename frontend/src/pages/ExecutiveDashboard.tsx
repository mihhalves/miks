import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { DateFilterContext } from '../components/Layout';
import {
  DollarSign,
  Users,
  Target,
  Sparkles,
  TrendingUp,
  Percent,
  Coins,
  ArrowRight,
  RefreshCw,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

interface MetricCards {
  investimentoTotal: number;
  leadsGerados: number;
  cpl: number;
  cpc: number;
  ctr: number;
  conversions: number;
  cpa: number;
  roas: number;
  receita: number;
}

interface AiInsights {
  performanceSummary: string;
  insights: string[];
  recommendations: string[];
}

const ExecutiveDashboard: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();
  const { filter, startDate, endDate } = useOutletContext<DateFilterContext>();

  const [metrics, setMetrics] = useState<MetricCards | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiData, setAiData] = useState<AiInsights | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchDashboardData = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      // 1. Fetch Executive metrics cards
      const metricsRes = await fetch(
        `/api/metrics/${activeClient.id}/executive?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );
      if (metricsRes.ok) {
        const res = await metricsRes.json();
        setMetrics(res.cards);
      }

      // 2. Fetch traffic timeline for charts
      const trafficRes = await fetch(
        `/api/metrics/${activeClient.id}/traffic?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );
      if (trafficRes.ok) {
        const res = await trafficRes.json();
        setChartData(res.timeline);
      }
    } catch (e) {
      console.error('Erro ao buscar dados do dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    setAiData(null); // Reset AI insights when date or client changes
  }, [activeClient, filter, startDate, endDate]);

  const generateAiInsights = async () => {
    if (!activeClient || !accessToken) return;
    setAiLoading(true);
    try {
      const res = await fetch(
        `/api/ai/${activeClient.id}/insights?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );
      if (res.ok) {
        const data = await res.json();
        setAiData(data);
      }
    } catch (e) {
      console.error('Erro ao gerar insights com IA:', e);
    } finally {
      setAiLoading(false);
    }
  };

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl border border-slate-800">
        <Users className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
        <p className="text-slate-400 text-sm mt-2 max-w-md mx-auto">
          Para visualizar as métricas do dashboard, primeiro cadastre ou conecte um cliente nas configurações da agência.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Dashboard Executivo</span>
            <span className="text-xs bg-brand-550/20 text-brand-300 font-semibold px-2 py-0.5 rounded-full border border-brand-500/20">
              Consolidado
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Resultados consolidados de Meta Ads, Google Ads e Google Analytics para {activeClient.name}
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="self-start sm:self-center flex items-center gap-2 px-3 py-1.5 bg-dark-900 border border-slate-800 text-xs font-semibold rounded-lg text-slate-300 hover:border-slate-700 active:scale-95 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sincronizar Dados</span>
        </button>
      </div>

      {loading && !metrics ? (
        <div className="h-96 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-3"></div>
          <span className="text-sm text-slate-500">Buscando métricas agregadas...</span>
        </div>
      ) : (
        <>
          {/* Metrics Card Grid */}
          {metrics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Investimento */}
              <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-550/5 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Investimento Total</span>
                  <div className="p-1.5 bg-brand-500/10 rounded-lg text-brand-400"><DollarSign className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">
                  R$ {metrics.investimentoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
              </div>

              {/* Leads */}
              <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Leads Gerados</span>
                  <div className="p-1.5 bg-green-500/10 rounded-lg text-green-400"><Users className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{metrics.leadsGerados}</h3>
              </div>

              {/* CPL */}
              <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Custo por Lead (CPL)</span>
                  <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400"><Target className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">
                  R$ {metrics.cpl.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
              </div>

              {/* ROAS */}
              <div className="glass-card glass-card-hover p-4 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full -mr-8 -mt-8 pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Retorno (ROAS)</span>
                  <div className="p-1.5 bg-blue-500/10 rounded-lg text-blue-400"><TrendingUp className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{metrics.roas}x</h3>
              </div>

              {/* CTR */}
              <div className="glass-card glass-card-hover p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">CTR Médio</span>
                  <div className="p-1.5 bg-purple-500/10 rounded-lg text-purple-400"><Percent className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{metrics.ctr}%</h3>
              </div>

              {/* Conversões */}
              <div className="glass-card glass-card-hover p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Conversões Ads</span>
                  <div className="p-1.5 bg-cyan-500/10 rounded-lg text-cyan-400"><Zap className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{metrics.conversions}</h3>
              </div>

              {/* CPA */}
              <div className="glass-card glass-card-hover p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Custo por Conversão (CPA)</span>
                  <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-400"><Target className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">
                  R$ {metrics.cpa.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
              </div>

              {/* Receita */}
              <div className="glass-card glass-card-hover p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Receita Gerada</span>
                  <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400"><Coins className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">
                  R$ {metrics.receita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </h3>
              </div>
            </div>
          )}

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Timeline Area Chart */}
            <div className="glass-card p-5 rounded-2xl lg:col-span-2">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Histórico de Investimento Consolidado (R$)</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="totalSpend" name="Investimento (R$)" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorSpend)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Platform Comparison */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Investimento por Canal</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData.slice(-7)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Bar dataKey="metaSpend" name="Meta Ads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="googleSpend" name="Google Ads" fill="#818cf8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* AI Marketing Insights Panel */}
          <div className="glass-card p-6 rounded-2xl border border-brand-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-800/40 pb-4 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white">
                  <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-200">Análise de Performance IA</h3>
                  <p className="text-[11px] text-slate-400">Insights gerados automaticamente por Inteligência Artificial</p>
                </div>
              </div>

              {!aiData && (
                <button
                  onClick={generateAiInsights}
                  disabled={aiLoading}
                  className="flex items-center gap-2 py-1.5 px-4 bg-brand-550 hover:bg-brand-600 active:scale-95 text-white text-xs font-semibold rounded-lg shadow-md transition-all disabled:opacity-50"
                >
                  {aiLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Processando dados...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Gerar Insights com IA</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {aiLoading && (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-4"></div>
                <h4 className="text-sm font-semibold text-slate-300">O GPT está analisando sua conta de anúncios...</h4>
                <p className="text-xs text-slate-500 max-w-sm mt-1">Lendo métricas diárias, CTRs, CPAs e calculando recomendações de lances.</p>
              </div>
            )}

            {aiData && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs uppercase font-bold text-brand-400 tracking-wider mb-2">Resumo Geral</h4>
                  <p className="text-sm text-slate-300 leading-relaxed bg-dark-900/40 border border-slate-800/40 p-4 rounded-xl">{aiData.performanceSummary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Observation Insights */}
                  <div className="bg-dark-900/30 border border-slate-800/50 p-4 rounded-xl">
                    <h4 className="text-xs uppercase font-bold text-indigo-400 tracking-wider mb-3">Observações Encontradas</h4>
                    <ul className="space-y-2.5">
                      {aiData.insights.map((ins, i) => (
                        <li key={i} className="flex gap-2.5 text-xs text-slate-300 leading-relaxed items-start">
                          <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0"></div>
                          <span>{ins}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommendation Actions */}
                  <div className="bg-dark-900/30 border border-slate-800/50 p-4 rounded-xl">
                    <h4 className="text-xs uppercase font-bold text-emerald-400 tracking-wider mb-3">Recomendações Práticas</h4>
                    <ul className="space-y-2.5">
                      {aiData.recommendations.map((rec, i) => (
                        <li key={i} className="flex gap-2.5 text-xs text-slate-300 leading-relaxed items-start">
                          <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {!aiData && !aiLoading && (
              <div className="py-8 text-center text-xs text-slate-500">
                Pressione o botão acima para analisar a performance deste período com inteligência artificial.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ExecutiveDashboard;
