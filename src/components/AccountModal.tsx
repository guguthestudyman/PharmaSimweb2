import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  type AdminUserMetrics,
  fetchAdminUserMetrics,
  formatFirebaseAuthError,
  getGoogleProviderInfo,
  hasPasswordProvider,
  isAdminUser,
  linkGoogleToCurrentAccount,
  reloadCurrentUser,
  resendVerificationEmail,
  signInWithGoogle,
  signOutAccount,
} from '../services/firebaseUserDrugs';

interface AccountModalProps {
  open: boolean;
  user: User;
  userDrugsCount: number;
  onClose: () => void;
  onUserUpdated: (user: User | null) => void;
}

function formatShortDate(millis: number): string {
  if (!millis) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(millis));
  } catch {
    return '—';
  }
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  user,
  userDrugsCount,
  onClose,
  onUserUpdated,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const isAdmin = isAdminUser(user);
  const [adminMetrics, setAdminMetrics] = useState<AdminUserMetrics | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const loadAdminMetrics = useCallback(async () => {
    if (!isAdminUser(user)) return;
    setAdminLoading(true);
    setAdminError(null);
    try {
      const data = await fetchAdminUserMetrics(user);
      setAdminMetrics(data);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      let friendly = raw;
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        if (parsed.error) friendly = parsed.error;
      } catch {
        // plain string
      }
      setAdminError(friendly);
    } finally {
      setAdminLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (open && isAdmin) {
      void loadAdminMetrics();
    }
  }, [open, isAdmin, loadAdminMetrics]);

  if (!open) return null;

  const { googleLinked, googleEmail } = getGoogleProviderInfo(user);
  const passwordEnabled = hasPasswordProvider(user);

  const handleLinkGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      const updated = await linkGoogleToCurrentAccount();
      onUserUpdated(updated);
      if (updated.emailVerified) {
        setInfoMsg('Conta do Google vinculada e verificada! Seus fármacos agora sincronizam na nuvem.');
      } else {
        setInfoMsg(
          `Google vinculado, mas o e-mail principal (${updated.email}) ainda precisa ser confirmado no link enviado ao seu e-mail para liberar a nuvem.`
        );
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      await resendVerificationEmail();
      setInfoMsg(`E-mail de confirmação reenviado para ${user.email}.`);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      const refreshed = await reloadCurrentUser();
      onUserUpdated(refreshed);
      if (refreshed?.emailVerified) {
        setInfoMsg('Verificação confirmada! Seus fármacos estão sincronizados com sua conta.');
      } else {
        setInfoMsg('Aguardando confirmação do e-mail ou vínculo com o Google.');
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await signOutAccount();
      onUserUpdated(null);
      onClose();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchToGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);
    try {
      const googleUser = await signInWithGoogle();
      onUserUpdated(googleUser);
      setInfoMsg('Conectado diretamente com sua conta Google verificada! Sincronização em nuvem liberada.');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-outline bg-surface text-ink shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h2 id="account-modal-title" className="font-display text-base font-bold">
              Conta &amp; Segurança
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-variant cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* User Identity Card */}
          <div className="rounded-xl border border-outline bg-surface-variant/50 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink truncate">
                  {user.displayName || 'Usuário PharmaSim'}
                </div>
                <div className="text-xs text-ink-muted truncate">{user.email}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isAdmin && (
                  <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-primary/15 text-primary border border-primary/40">
                    Admin
                  </span>
                )}
                <span
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    user.emailVerified
                      ? 'bg-secondary/15 text-secondary border border-secondary/40'
                      : 'bg-amber/15 text-amber border border-amber/40'
                  }`}
                >
                  {user.emailVerified ? 'Verificada' : 'Pendente'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
              {passwordEnabled && (
                <span className="px-2 py-0.5 rounded-md bg-bg border border-outline text-ink-muted font-medium">
                  Login com Senha
                </span>
              )}
              {googleLinked && (
                <span className="px-2 py-0.5 rounded-md bg-secondary/12 border border-secondary/35 text-secondary font-semibold">
                  Google: {googleEmail || user.email}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-primary/12 border border-primary/35 text-primary font-semibold">
                {userDrugsCount} fármaco(s) salvo(s)
              </span>
            </div>
          </div>

          {/* Admin-Only User Metrics Panel */}
          {isAdmin && (
            <div className="rounded-xl border border-primary/40 bg-primary/8 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Users className="w-4 h-4" />
                  <span>Usuários Conectados (Admin)</span>
                </div>
                <button
                  type="button"
                  disabled={adminLoading}
                  onClick={() => void loadAdminMetrics()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-primary/35 bg-surface text-[11px] font-semibold text-primary hover:bg-primary/10 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${adminLoading ? 'animate-spin' : ''}`} />
                  <span>Atualizar</span>
                </button>
              </div>

              {adminLoading && !adminMetrics ? (
                <div className="flex items-center gap-2 text-xs text-ink-muted py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Consultando contagem no banco...</span>
                </div>
              ) : adminError ? (
                <p className="text-xs text-danger">{adminError}</p>
              ) : adminMetrics ? (
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between rounded-lg bg-surface border border-outline px-3 py-2">
                    <span className="text-xs font-medium text-ink-muted">
                      Total de usuários logados (verificados)
                    </span>
                    <span className="font-mono-num text-xl font-bold text-primary">
                      {adminMetrics.totalUsers}
                    </span>
                  </div>

                  {adminMetrics.recentUsers.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-ink-muted">
                        Últimos acessos ({adminMetrics.recentUsers.length} mais recentes)
                      </div>
                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                        {adminMetrics.recentUsers.map((u) => (
                          <div
                            key={u.uid}
                            className="flex items-center justify-between gap-2 rounded-lg bg-surface/90 border border-outline/70 px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-ink truncate">
                                {u.displayName || 'Sem nome'}
                              </div>
                              <div className="text-ink-muted truncate">{u.email}</div>
                            </div>
                            <div className="text-right shrink-0">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  u.googleLinked
                                    ? 'bg-secondary/15 text-secondary'
                                    : 'bg-surface-variant text-ink-muted'
                                }`}
                              >
                                {u.googleLinked ? 'Google' : 'E-mail'}
                              </span>
                              <div className="text-[10px] text-ink-muted font-mono-num mt-0.5">
                                {formatShortDate(u.updatedAtMillis || u.createdAtMillis)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Google Linking Section */}
          <div className="rounded-xl border border-outline p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              <Link2 className="w-4 h-4 text-primary" />
              <span>Vínculo com E-mail do Google</span>
            </div>

            {googleLinked ? (
              <div className="flex items-start gap-2 text-xs text-secondary">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Sua conta está vinculada com segurança ao Google ({googleEmail || user.email}).
                  Seus fármacos ficam salvos exclusivamente na sua conta.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-ink-muted leading-relaxed">
                  Vincule seu e-mail do Google a esta conta para verificar sua identidade e salvar
                  seus fármacos personalizados com segurança na nuvem.
                </p>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleLinkGoogle()}
                  className="w-full h-10 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Link2 className="w-4 h-4" />
                  )}
                  <span>Vincular ao E-mail do Google</span>
                </button>
              </div>
            )}
          </div>

          {/* Email Verification Helper (if password account and not yet verified) */}
          {!user.emailVerified && (
            <div className="rounded-xl border border-amber/40 bg-amber/10 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber font-medium">
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Confirme seu e-mail ou vincule o Google acima para liberar a sincronização em
                  nuvem dos seus fármacos.
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleResendVerification()}
                  className="h-9 rounded-lg border border-outline bg-bg text-xs font-semibold text-ink hover:bg-surface-variant cursor-pointer"
                >
                  Reenviar e-mail
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleRefresh()}
                  className="h-9 rounded-lg bg-secondary text-on-secondary text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Já confirmei</span>
                </button>
              </div>
              {googleLinked && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSwitchToGoogle()}
                  className="w-full h-9 rounded-lg border border-primary/40 bg-primary/12 text-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-primary/20 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Entrar direto com Google ({googleEmail || 'verificado'})</span>
                </button>
              )}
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
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-outline bg-surface-variant/30 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-danger hover:bg-danger/12 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-variant cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
