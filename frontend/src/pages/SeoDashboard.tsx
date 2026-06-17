import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { DateFilterContext } from '../components/Layout';
import { Search, RefreshCw, BarChart2, MousePointer, Eye, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from 'recharts';

interface SeoSummary {
  totalClicks: number;
  totalImpressions: number;
  ctr: number;
  avgPosition: number;
}

const SeoDashboard: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();
  const { filter, startDate, endDate } = useOutletContext<DateFilterContext>();

  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<SeoSummary | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);

  const fetchSeoData = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/metrics/${activeClient.id}/seo?filter=${filter}&startDate=${startDate}&endDate=${endDate}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } },
      );

      if (response.ok) {
        const data = await response.json();
        setSummary(data.summary);
        setChartData(data.timeline);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeoData();
  }, [activeClient, filter, startDate, endDate]);

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl">
        <Search className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Performance SEO</span>
            <span className="text-xs bg-brand-550/20 text-brand-300 font-semibold px-2 py-0.5 rounded-full border border-brand-500/20">
              Google Search Console
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Tráfego orgânico, impressões e posicionamento médio de palavras-chave</p>
        </div>

        <button
          onClick={fetchSeoData}
          disabled={loading}
          className="self-start sm:self-center flex items-center gap-2 px-3 py-1.5 bg-dark-900 border border-slate-800 text-xs font-semibold rounded-lg text-slate-300 hover:border-slate-700 active:scale-95 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {loading && !summary ? (
        <div className="h-96 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-3"></div>
          <span className="text-sm text-slate-500">Lendo Search Console...</span>
        </div>
      ) : (
        <>
          {/* SEO Cards Grid */}
          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Cliques Orgânicos</span>
                  <div className="p-1.5 bg-brand-500/10 rounded-lg text-brand-400"><MousePointer className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{summary.totalClicks.toLocaleString()}</h3>
              </div>

              <div className="glass-card p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Impressões Orgânicas</span>
                  <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400"><Eye className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{summary.totalImpressions.toLocaleString()}</h3>
              </div>

              <div className="glass-card p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">CTR Orgânico Médio</span>
                  <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400"><TrendingUp className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{summary.ctr}%</h3>
              </div>

              <div className="glass-card p-4 rounded-xl">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Posição Média</span>
                  <div className="p-1.5 bg-amber-500/10 rounded-lg text-amber-400"><BarChart2 className="w-4 h-4" /></div>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-100 mt-3">{summary.avgPosition}º</h3>
              </div>
            </div>
          )}

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Clicks and Impressions Area */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Cliques vs Impressões Orgânicas</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorSeoClicks" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Area type="monotone" dataKey="clicks" name="Cliques" stroke="#3b82f6" fillOpacity={1} fill="url(#colorSeoClicks)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Average Position (Reversed Y-Axis) */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Evolução do Posicionamento Médio (Ranking)</h3>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
                    {/* Reversed Y Axis because 1st position is best! */}
                    <YAxis reversed stroke="#64748b" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    <Line type="monotone" dataKey="avgPosition" name="Posição no Google" stroke="#f59e0b" strokeWidth={2} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SeoDashboard;
