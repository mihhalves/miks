import React, { useState, useEffect } from 'react';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { FileBarChart, PlusCircle, Download, Mail, Send, Calendar, Clock } from 'lucide-react';

interface ReportConfig {
  id: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  scheduleType: string;
  pdfUrl?: string;
  lastSentAt?: string;
  createdAt: string;
}

const Reports: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();

  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<ReportConfig[]>([]);

  // Create Report States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reportName, setReportName] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [scheduleType, setScheduleType] = useState('MANUAL');
  const [submitting, setSubmitting] = useState(false);

  // PDF Loading Status Indicator
  const [pdfGeneratingId, setPdfGeneratingId] = useState<string | null>(null);

  const fetchReports = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/client/${activeClient.id}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const list = await res.json();
        setReports(list);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
    // Default dates for new report builder
    const today = new Date();
    const past = new Date();
    past.setDate(past.getDate() - 30);
    setPeriodStart(past.toISOString().split('T')[0]);
    setPeriodEnd(today.toISOString().split('T')[0]);
  }, [activeClient]);

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !accessToken) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          clientId: activeClient.id,
          name: reportName,
          periodStart,
          periodEnd,
          scheduleType,
          layoutConfig: { widgets: ['executive', 'traffic', 'seo'] },
        }),
      });

      if (res.ok) {
        setShowCreateModal(false);
        setReportName('');
        fetchReports();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async (reportId: string, name: string) => {
    if (!accessToken) return;
    setPdfGeneratingId(reportId);
    try {
      const response = await fetch(`/api/reports/${reportId}/pdf`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        throw new Error('Falha ao gerar o PDF');
      }

      // Read binary buffer stream and trigger client download file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${name.replace(/\s+/g, '_')}_Relatorio.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      alert('Houve um erro ao gerar o relatório PDF. Verifique se o Puppeteer está instalado no backend.');
    } finally {
      setPdfGeneratingId(null);
    }
  };

  const handleSendReport = async (reportId: string) => {
    if (!accessToken) return;
    try {
      const response = await fetch(`/api/reports/${reportId}/send`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });

      if (response.ok) {
        alert('Relatório colocado na fila de disparos via Email e WhatsApp com sucesso!');
        fetchReports();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl">
        <FileBarChart className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Relatórios PDF</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Gere PDFs White Label profissionais e agende envios automáticos para <strong className="text-slate-300">{activeClient.name}</strong>.
          </p>
        </div>

        <button
          onClick={() => {
            setReportName(`Relatório Executivo - ${activeClient.name}`);
            setShowCreateModal(true);
          }}
          className="self-start sm:self-center flex items-center gap-2 px-4 py-2 bg-brand-550 hover:bg-brand-600 text-xs font-semibold rounded-lg text-white shadow-md active:scale-95 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Configurar Relatório</span>
        </button>
      </div>

      {/* Reports List */}
      {loading && reports.length === 0 ? (
        <div className="h-96 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-3"></div>
          <span className="text-sm text-slate-500">Buscando lista de relatórios...</span>
        </div>
      ) : reports.length === 0 ? (
        <div className="glass-card p-12 text-center rounded-2xl border border-slate-800/40">
          <FileBarChart className="w-10 h-10 text-slate-500 mx-auto mb-4" />
          <h4 className="font-semibold text-slate-200 text-sm">Nenhum relatório configurado</h4>
          <p className="text-xs text-slate-400 mt-1">Clique em "Configurar Relatório" acima para montar seu primeiro PDF.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reports.map((report) => (
            <div key={report.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-colors">
              <div>
                <h3 className="font-bold text-slate-200 text-sm truncate">{report.name}</h3>
                <div className="flex items-center gap-1.5 text-slate-400 text-[10px] mt-1">
                  <Calendar className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                  <span>
                    Período: {new Date(report.periodStart).toLocaleDateString('pt-BR')} até{' '}
                    {new Date(report.periodEnd).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      Envio:{' '}
                      <strong className="text-brand-400">
                        {report.scheduleType === 'MANUAL'
                          ? 'Apenas Manual'
                          : report.scheduleType === 'DAILY'
                          ? 'Diário'
                          : report.scheduleType === 'WEEKLY'
                          ? 'Semanal'
                          : 'Mensal'}
                      </strong>
                    </span>
                  </div>
                  {report.lastSentAt && (
                    <div className="flex items-center gap-1.5 text-green-400">
                      <Send className="w-3.5 h-3.5" />
                      <span>Disparado em: {new Date(report.lastSentAt).toLocaleString('pt-BR')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-4 border-t border-slate-800/40 mt-5">
                <button
                  onClick={() => handleDownloadPdf(report.id, report.name)}
                  disabled={pdfGeneratingId !== null}
                  className="flex-1 flex items-center justify-center gap-2 py-2 bg-brand-550 hover:bg-brand-600 disabled:bg-brand-550/40 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
                >
                  {pdfGeneratingId === report.id ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Carregando Puppeteer...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar PDF</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleSendReport(report.id)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 bg-dark-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Enviar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Report Config Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card max-w-md w-full p-6 rounded-2xl border border-slate-800 relative">
            <h3 className="text-base font-bold text-slate-200 mb-4">Configurar Novo Relatório</h3>

            <form onSubmit={handleCreateReport} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Título do Relatório</label>
                <input
                  type="text"
                  required
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  placeholder="Ex: Performance Mensal - Acme"
                  className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Início do Período</label>
                  <input
                    type="date"
                    required
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Fim do Período</label>
                  <input
                    type="date"
                    required
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Agendamento Automático</label>
                <select
                  value={scheduleType}
                  onChange={(e) => setScheduleType(e.target.value)}
                  className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none cursor-pointer"
                >
                  <option value="MANUAL">Apenas sob demanda (Manual)</option>
                  <option value="DAILY">Diário</option>
                  <option value="WEEKLY">Semanal</option>
                  <option value="MONTHLY">Mensal</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 bg-brand-550 hover:bg-brand-600 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : (
                    <span>Salvar Configuração</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
