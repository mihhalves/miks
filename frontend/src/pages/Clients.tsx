import React, { useState } from 'react';
import { useClients } from '../context/ClientContext';
import { useAuth } from '../context/AuthContext';
import { Users, PlusCircle, Globe, Phone, Mail, User, Trash2, Edit2, ShieldAlert } from 'lucide-react';

const Clients: React.FC = () => {
  const { clients, refreshClients } = useClients();
  const { accessToken } = useAuth();

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [website, setWebsite] = useState('');
  const [responsibleName, setResponsibleName] = useState('');

  // Final Client User Login Fields (only for creation)
  const [clientUserEmail, setClientUserEmail] = useState('');
  const [clientUserPassword, setClientUserPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingId(null);
    setName('');
    setCompanyName('');
    setWhatsapp('');
    setEmail('');
    setLogoUrl('');
    setWebsite('');
    setResponsibleName('');
    setClientUserEmail('');
    setClientUserPassword('');
    setError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (client: any) => {
    setEditingId(client.id);
    setName(client.name);
    setCompanyName(client.companyName);
    setWhatsapp(client.whatsapp || '');
    setEmail(client.email || '');
    setLogoUrl(client.logoUrl || '');
    setWebsite(client.website || '');
    setResponsibleName(client.responsibleName || '');
    setError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setLoading(true);
    setError(null);

    const isEdit = !!editingId;
    const url = isEdit ? `/api/clients/${editingId}` : '/api/clients';
    const method = isEdit ? 'PATCH' : 'POST';

    const payload = isEdit
      ? { name, companyName, whatsapp, email, logoUrl, website, responsibleName }
      : {
          name,
          companyName,
          whatsapp,
          email,
          logoUrl,
          website,
          responsibleName,
          clientUserEmail: clientUserEmail || undefined,
          clientUserPassword: clientUserPassword || undefined,
        };

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        setShowModal(false);
        refreshClients();
      } else {
        const err = await response.json();
        setError(err.message || 'Erro ao salvar informações do cliente.');
      }
    } catch (err) {
      setError('Erro de rede ao salvar cliente.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, clientName: string) => {
    if (!accessToken || !confirm(`Tem certeza que deseja excluir o cliente "${clientName}"? Todos os relatórios, integrações e métricas vinculadas a este cliente serão excluídos permanentemente.`)) return;

    try {
      const response = await fetch(`/api/clients/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        refreshClients();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <span>Gestão de Clientes</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Cadastre, edite e configure as contas de anúncios e acessos de seus clientes</p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="self-start sm:self-center flex items-center gap-2 px-4 py-2 bg-brand-550 hover:bg-brand-600 text-xs font-semibold rounded-lg text-white shadow-md active:scale-95 transition-all"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Cadastrar Cliente</span>
        </button>
      </div>

      {/* Clients Cards Grid */}
      {clients.length === 0 ? (
        <div className="glass-card p-12 text-center rounded-2xl border border-slate-800/40">
          <Users className="w-10 h-10 text-slate-500 mx-auto mb-4" />
          <h4 className="font-semibold text-slate-200 text-sm">Nenhum cliente cadastrado</h4>
          <p className="text-xs text-slate-400 mt-1">Adicione sua primeira conta de cliente para sincronizar métricas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clients.map((client) => (
            <div key={client.id} className="glass-card p-5 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-colors">
              <div>
                <div className="flex items-center gap-3 border-b border-slate-800/40 pb-3 mb-4">
                  {client.logoUrl ? (
                    <img
                      src={client.logoUrl}
                      alt={client.name}
                      className="w-10 h-10 rounded-lg object-contain bg-white p-1"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-brand-500/10 border border-brand-500/20 flex items-center justify-center text-brand-400 font-bold text-sm">
                      {client.name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm truncate">{client.name}</h3>
                    <span className="text-[10px] text-slate-500 block truncate">{client.companyName}</span>
                  </div>
                </div>

                <div className="space-y-2 text-[11px] text-slate-400">
                  {client.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.whatsapp && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{client.whatsapp}</span>
                    </div>
                  )}
                  {client.website && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-slate-500" />
                      <a href={client.website} target="_blank" rel="noreferrer" className="text-brand-400 hover:underline truncate">
                        {client.website.replace(/(^\w+:|^)\/\//, '')}
                      </a>
                    </div>
                  )}
                  {client.responsibleName && (
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      <span>Resp: {client.responsibleName}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Edit / Delete Buttons */}
              <div className="flex gap-2 pt-4 border-t border-slate-800/40 mt-5">
                <button
                  onClick={() => handleOpenEdit(client)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-dark-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => handleDelete(client.id, client.name)}
                  className="p-1.5 bg-red-950/10 hover:bg-red-950/30 border border-red-900/30 hover:border-red-900/50 text-red-400 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Creation/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-card max-w-lg w-full p-6 rounded-2xl border border-slate-800 relative my-8">
            <h3 className="text-base font-bold text-slate-200 mb-4">
              {editingId ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}
            </h3>

            {error && (
              <div className="mb-4 bg-red-950/20 border border-red-500/20 text-red-300 p-2.5 rounded-lg flex items-center gap-2 text-xs">
                <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Nome Fantasia</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Acme Corp"
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Razão Social</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: Acme Alimentos S.A."
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">WhatsApp de Contato</label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Ex: +5511999998888"
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">E-mail Comercial</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@acme.com"
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">URL da Logotipo</label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://exemplo.com/logo.png"
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Site Institucional</label>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://acme.com"
                    className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Nome do Gestor/Responsável</label>
                <input
                  type="text"
                  value={responsibleName}
                  onChange={(e) => setResponsibleName(e.target.value)}
                  placeholder="Ex: Juliana Silva"
                  className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                />
              </div>

              {/* Client User Login Creation Panel (only on new client) */}
              {!editingId && (
                <div className="border-t border-slate-800/60 pt-4 mt-6">
                  <span className="text-xs font-semibold text-brand-400 block mb-2">Conta de Acesso para o Cliente (Opcional)</span>
                  <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">
                    Crie credenciais de login exclusivas para que o gestor deste cliente acesse seus dashboards dedicados.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">E-mail do Cliente</label>
                      <input
                        type="email"
                        value={clientUserEmail}
                        onChange={(e) => setClientUserEmail(e.target.value)}
                        placeholder="cliente@acme.com"
                        className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">Senha Temporária</label>
                      <input
                        type="password"
                        value={clientUserPassword}
                        onChange={(e) => setClientUserPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 bg-brand-550 hover:bg-brand-600 text-white text-xs font-semibold rounded-lg shadow-md transition-colors"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : (
                    <span>Salvar Cliente</span>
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

export default Clients;
