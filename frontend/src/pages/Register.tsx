import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, AlertCircle } from 'lucide-react';

const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await register(name, email, password, agencyName);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Erro ao registrar sua agência.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background visual glows */}
      <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-brand-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[250px] h-[250px] bg-blue-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md">
        {/* Logo Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-xl bg-gradient-to-tr from-brand-600 to-brand-400 items-center justify-center shadow-lg shadow-brand-500/20 text-white font-extrabold text-2xl mb-3">
            M
          </div>
          <h2 className="text-3xl font-extrabold text-slate-100">miks Analytics</h2>
          <p className="text-sm text-slate-400 mt-1.5">A plataforma definitiva para relatórios de marketing</p>
        </div>

        {/* Register Card */}
        <div className="glass-card p-8 rounded-2xl shadow-xl">
          <h3 className="text-xl font-bold text-slate-200 mb-2">Cadastre sua Agência</h3>
          <p className="text-xs text-slate-400 mb-6">Crie sua conta corporativa e ganhe 30 dias grátis de Plano Pro</p>

          {error && (
            <div className="mb-4 bg-red-950/30 border border-red-500/30 text-red-300 p-3 rounded-lg flex items-start gap-2.5 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome do Responsável</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Carlos Silva"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Nome da Agência</label>
              <input
                type="text"
                required
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="Ex: Vanguarda Digital"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">E-mail Corporativo</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@agencia.com.br"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Senha de Acesso</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full bg-dark-950 border border-slate-800 focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 rounded-lg px-3 py-2.5 text-sm text-slate-200 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-brand-550 hover:bg-brand-600 active:bg-brand-700 text-white font-semibold rounded-lg transition-colors shadow-lg shadow-brand-500/15 disabled:opacity-50 disabled:cursor-not-allowed text-sm mt-6"
            >
              {loading ? (
                <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Cadastrar Agência</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-400 mt-6">
          Já possui uma conta ativa?{' '}
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-semibold transition-colors">
            Faça login aqui
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
