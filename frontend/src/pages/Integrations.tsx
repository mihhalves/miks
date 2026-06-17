import React, { useState, useEffect } from 'react';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { Link2, Check, AlertTriangle, RefreshCw, Trash2, Power } from 'lucide-react';

interface Integration {
  id: string;
  type: 'META_ADS' | 'GOOGLE_ADS' | 'GA4' | 'SEARCH_CONSOLE';
  status: string;
  updatedAt: string;
}

const Integrations: React.FC = () => {
  const { activeClient } = useClients();
  const { accessToken } = useAuth();

  const [loading, setLoading] = useState(false);
  const [connections, setConnections] = useState<Integration[]>([]);
  const [syncingType, setSyncingType] = useState<string | null>(null);

  // Connection selector helper modal/states
  const [showConnectModal, setShowConnectModal] = useState<string | null>(null);
  const [accountId, setAccountId] = useState('');

  const fetchConnections = async () => {
    if (!activeClient || !accessToken) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/integrations/${activeClient.id}`, {
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (res.ok) {
        const list = await res.json();
        setConnections(list);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, [activeClient]);

  const handleConnect = async (type: string) => {
    if (!activeClient || !accessToken) return;
    try {
      const res = await fetch(`/api/integrations/${activeClient.id}/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          type,
          credentials: { accountId, token: 'mock-oauth-token-12345' },
        }),
      });

      if (res.ok) {
        setShowConnectModal(null);
        setAccountId('');
        fetchConnections();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDisconnect = async (type: string) => {
    if (!activeClient || !accessToken || !confirm(`Tem certeza que deseja desconectar a integração com ${type}? Todos os dados locais sincronizados deste canal serão removidos.`)) return;
    try {
      const res = await fetch(`/api/integrations/${activeClient.id}/${type}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${accessToken}` },
      });
      if (res.ok) {
        fetchConnections();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSync = async (type: string) => {
    if (!activeClient || !accessToken) return;
    setSyncingType(type);
    try {
      const res = await fetch(`/api/integrations/${activeClient.id}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ type }),
      });
      if (res.ok) {
        alert(`Integração ${type} sincronizada com sucesso.`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSyncingType(null);
    }
  };

  if (!activeClient) {
    return (
      <div className="glass-card p-12 text-center rounded-2xl">
        <Link2 className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-200">Nenhum cliente selecionado</h3>
      </div>
    );
  }

  const integrationList = [
    {
      type: 'META_ADS',
      name: 'Meta Ads',
      desc: 'Sincronize campanhas, conjuntos de anúncios e criativos do Facebook e Instagram Ads.',
      color: 'bg-blue-600',
    },
    {
      type: 'GOOGLE_ADS',
      name: 'Google Ads',
      desc: 'Acompanhe cliques, impressões, custos de pesquisa e conversões de palavras-chave.',
      color: 'bg-indigo-500',
    },
    {
      type: 'GA4',
      name: 'Google Analytics 4',
      desc: 'Meça sessões de usuários, canais de tráfego de engajamento e receita de transações.',
      color: 'bg-yellow-500',
    },
    {
      type: 'SEARCH_CONSOLE',
      name: 'Google Search Console',
      desc: 'Monitore cliques orgânicos, posições de ranqueamento e CTRs de busca do Google.',
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
          <span>Integrações APIs</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Conecte os canais de anúncios de <strong className="text-slate-300">{activeClient.name}</strong> para alimentar os painéis.
        </p>
      </div>

      {loading && connections.length === 0 ? (
        <div className="h-96 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-brand-500 border-t-transparent animate-spin mb-3"></div>
          <span className="text-sm text-slate-500">Listando conexões de canais...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {integrationList.map((item) => {
            const conn = connections.find((c) => c.type === item.type);
            const isConnected = !!conn;

            return (
              <div key={item.type} className="glass-card p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-colors">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center text-white font-extrabold text-sm shadow-md`}>
                        {item.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-200">{item.name}</h3>
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">API Oficial</span>
                      </div>
                    </div>

                    {isConnected ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-green-400 bg-green-950/20 border border-green-900/30 px-2.5 py-0.5 rounded-full">
                        <Check className="w-3 h-3" />
                        <span>Conectado</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full">
                        <Power className="w-3 h-3" />
                        <span>Desconectado</span>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed mb-6">{item.desc}</p>
                </div>

                <div className="flex gap-2 pt-4 border-t border-slate-800/40">
                  {isConnected ? (
                    <>
                      <button
                        onClick={() => handleSync(item.type)}
                        disabled={syncingType !== null}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-dark-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-all"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncingType === item.type ? 'animate-spin' : ''}`} />
                        <span>Sincronizar</span>
                      </button>

                      <button
                        onClick={() => handleDisconnect(item.type)}
                        className="p-2 bg-red-950/10 hover:bg-red-950/30 border border-red-900/30 hover:border-red-900/50 text-red-400 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setShowConnectModal(item.type)}
                      className="w-full py-2 bg-brand-550 hover:bg-brand-600 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
                    >
                      Conectar Conta
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Account Picker Drawer Modal Overlay */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card max-w-sm w-full p-6 rounded-2xl border border-slate-800 relative">
            <h3 className="text-base font-bold text-slate-200 mb-2">Conectar ao {showConnectModal}</h3>
            <p className="text-xs text-slate-400 mb-4">Escolha a conta de anúncios ou informe o ID do pixel a conectar.</p>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">ID da Conta/Anunciante</label>
                <input
                  type="text"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  placeholder="Ex: act_1020304050"
                  className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowConnectModal(null)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleConnect(showConnectModal)}
                  className="flex-1 py-2 bg-brand-550 hover:bg-brand-600 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  Confirmar OAuth
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Integrations;
