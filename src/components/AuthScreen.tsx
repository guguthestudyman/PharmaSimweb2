import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import {
  formatFirebaseAuthError,
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../services/firebaseUserDrugs';

interface AuthScreenProps {
  onAuthenticated: () => void;
  onContinueAsGuest?: () => void;
  modalMode?: boolean;
  onCloseModal?: () => void;
}

type AuthTab = 'login' | 'register';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
  onContinueAsGuest,
  modalMode = false,
  onCloseModal,
}) => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Preencha seu e-mail e sua senha.');
      return;
    }

    if (tab === 'register') {
      if (password.length < 6) {
        setErrorMsg('A senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('As senhas digitadas não coincidem.');
        return;
      }
    }

    setIsLoading(true);
    try {
      if (tab === 'login') {
        await signInWithEmail(trimmedEmail, password);
      } else {
        await registerWithEmail(name, trimmedEmail, password);
      }
      onAuthenticated();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      await signInWithGoogle();
      onAuthenticated();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Digite seu e-mail no campo acima para receber o link de redefinição de senha.');
      return;
    }
    setIsLoading(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Link de redefinição enviado para ${email.trim()}. Verifique sua caixa de entrada.`);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const card = (
    <div className="w-full max-w-md rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
      {/* Brand Header */}
      <div className="relative p-6 pb-5 border-b border-outline bg-surface-variant/40">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="PharmaSim"
              className="w-11 h-11 rounded-xl border border-primary/40 object-cover"
            />
            <div>
              <h1 className="font-display text-lg font-bold text-ink">PharmaSim</h1>
              <p className="text-xs text-ink-muted">
                Conta pessoal segura para seus fármacos
              </p>
            </div>
          </div>
          {modalMode && onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-variant cursor-pointer"
            >
              Fechar
            </button>
          )}
        </div>

        {/* Mode Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-bg p-1 border border-outline/70">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'login'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tab === 'register'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Criar Conta
          </button>
        </div>
      </div>

      <div className="p-6 space-y-4">
        {/* Google Login CTA */}
        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleGoogleSignIn()}
          className="w-full h-11 px-4 rounded-xl border border-outline bg-bg hover:bg-surface-variant/60 text-sm font-semibold text-ink inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continuar com Google</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-outline/70" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            ou com e-mail e senha
          </span>
          <div className="h-px flex-1 bg-outline/70" />
        </div>

        {/* Email + Password Form */}
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {tab === 'register' && (
            <div className="space-y-1">
              <label htmlFor="auth-name" className="block text-xs font-semibold text-ink-muted">
                Nome completo
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2.5 focus-within:border-primary">
                <UserIcon className="w-4 h-4 text-ink-muted shrink-0" />
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  disabled={isLoading}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Dra. Ana Souza"
                  className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-ink-muted">
              E-mail
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2.5 focus-within:border-primary">
              <Mail className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                disabled={isLoading}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-ink-muted">
              Senha
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2.5 focus-within:border-primary">
              <Lock className="w-4 h-4 text-ink-muted shrink-0" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                required
                value={password}
                disabled={isLoading}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="p-1 text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {tab === 'register' && (
            <div className="space-y-1">
              <label htmlFor="auth-confirm" className="block text-xs font-semibold text-ink-muted">
                Confirmar senha
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-outline bg-bg px-3 py-2.5 focus-within:border-primary">
                <KeyRound className="w-4 h-4 text-ink-muted shrink-0" />
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  disabled={isLoading}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
                  className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none"
                />
              </div>
            </div>
          )}

          {tab === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void handlePasswordReset()}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                Esqueci minha senha
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-danger/12 border border-danger/40 p-3 text-danger">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs leading-relaxed">{errorMsg}</p>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-secondary/15 border border-secondary/40 p-3 text-secondary">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs leading-relaxed">{infoMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-xl bg-primary text-on-primary text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{tab === 'login' ? 'Entrar na Minha Conta' : 'Criar Conta Segura'}</span>
          </button>
        </form>

        <div className="rounded-xl bg-surface-variant/50 border border-outline/60 p-3 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Ao criar uma conta com senha, você poderá vincular seu <strong className="text-ink">e-mail do Google</strong> nas configurações da conta para proteger e sincronizar seus fármacos na nuvem.
          </p>
        </div>

        {onContinueAsGuest && (
          <button
            type="button"
            disabled={isLoading}
            onClick={onContinueAsGuest}
            className="w-full py-2 text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            Explorar catálogo padrão sem conta (não salva fármacos)
          </button>
        )}
      </div>
    </div>
  );

  if (modalMode) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
      >
        {card}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink flex items-center justify-center p-4">
      {card}
    </div>
  );
};
