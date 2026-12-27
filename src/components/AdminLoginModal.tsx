import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Settings, ShieldCheck, X } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string, expiresAt: number) => void;
}

export function AdminLoginModal({ isOpen, onClose, onSuccess }: AdminLoginModalProps) {
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Login state
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);

  // First-run setup state
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [showSetupPassword, setShowSetupPassword] = useState(false);
  const [showSetupConfirm, setShowSetupConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isConfigError, setIsConfigError] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg('');
    setSuccessMsg('');
    setIsConfigError(false);
    setCheckingStatus(true);

    fetch('/api/admin/status')
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        if (!active) return;
        setNeedsSetup(Boolean(data?.needsSetup));
      })
      .catch(() => {
        if (!active) return;
        setIsConfigError(true);
        setErrorMsg('Could not reach the backend verification server.');
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsConfigError(false);

    if (!passcode.trim()) {
      setErrorMsg('Please enter the admin password.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok || !data.token) {
        if (response.status === 503 || data.errorCode === 'SECRET_NOT_CONFIGURED') {
          if (data.needsSetup) {
            setNeedsSetup(true);
          }
          setIsConfigError(true);
          setErrorMsg(
            data.message ||
              'No admin password is configured yet. Set an initial admin password below or configure ADMIN_PASSCODE in Google AI Studio Settings → Secrets.',
          );
        } else {
          setErrorMsg(data.message || 'Authentication failed. Please check your password.');
        }
        return;
      }

      setPasscode('');
      onSuccess(data.token, data.expiresAt);
    } catch {
      setIsConfigError(true);
      setErrorMsg(
        'Could not reach the backend verification server. Please ensure the server is running.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsConfigError(false);

    const newPwd = setupPassword.trim();
    const confirmPwd = setupConfirm.trim();

    if (newPwd.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: newPwd, confirmPassword: confirmPwd }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok || !data.token) {
        if (response.status === 409) {
          setNeedsSetup(false);
        }
        setErrorMsg(data.message || 'Could not save the initial admin password.');
        return;
      }

      setSetupPassword('');
      setSetupConfirm('');
      setNeedsSetup(false);
      setSuccessMsg('Initial admin password saved securely. Opening portal...');
      window.setTimeout(() => {
        onSuccess(data.token, data.expiresAt);
      }, 350);
    } catch {
      setIsConfigError(true);
      setErrorMsg('Could not reach the backend server to save the password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="glass-card rounded-3xl max-w-md w-full max-h-[92dvh] overflow-y-auto p-6 sm:p-8 border border-[#F6C177]/25 relative space-y-6"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Login"
            className="absolute top-5 right-5 w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center space-y-3 pt-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F58220]/18 border border-[#F58220]/40 flex items-center justify-center text-[#F58220]">
              {needsSetup ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#FAF5EE]">
                {needsSetup ? 'ADMIN SETUP' : 'ADMIN LOGIN'}
              </h2>
              <p className="text-xs sm:text-sm text-[#C7B8A6]">
                {needsSetup
                  ? 'Set your initial store management password'
                  : 'A&S Foods Store Management Portal'}
              </p>
            </div>
          </div>

          {checkingStatus ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-xs text-[#C7B8A6]">
              <Loader2 className="w-6 h-6 animate-spin text-[#F58220]" />
              <span>Checking secure portal status...</span>
            </div>
          ) : needsSetup ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#F58220]/10 border border-[#F58220]/30 text-xs text-[#EDE5DA] leading-relaxed">
                No admin password is configured yet. Create your initial admin password below (it is hashed securely on the server), or set <code className="font-mono-num text-[#F6C177]">ADMIN_PASSCODE</code> in Google AI Studio Settings → Secrets.
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-setup-password" className="block text-xs font-medium text-[#EDE5DA]">
                  Initial Admin Password
                </label>
                <div className="relative">
                  <input
                    id="admin-setup-password"
                    type={showSetupPassword ? 'text' : 'password'}
                    value={setupPassword}
                    onChange={(e) => setSetupPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    autoFocus
                    autoComplete="new-password"
                    className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupPassword((prev) => !prev)}
                    aria-label={showSetupPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                  >
                    {showSetupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-setup-confirm" className="block text-xs font-medium text-[#EDE5DA]">
                  Confirm Admin Password
                </label>
                <div className="relative">
                  <input
                    id="admin-setup-confirm"
                    type={showSetupConfirm ? 'text' : 'password'}
                    value={setupConfirm}
                    onChange={(e) => setSetupConfirm(e.target.value)}
                    placeholder="Re-enter initial password"
                    autoComplete="new-password"
                    className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSetupConfirm((prev) => !prev)}
                    aria-label={showSetupConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                  >
                    {showSetupConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-2xl border bg-red-950/50 border-red-400/40 text-red-200 flex items-start gap-2.5 text-xs leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3.5 rounded-2xl border bg-[#F58220]/15 border-[#F58220]/40 text-[#FAF5EE] flex items-start gap-2.5 text-xs leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#F6C177] shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F58220]/20 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Password...</span>
                  </>
                ) : (
                  <span>Set Password &amp; Unlock Portal</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-passcode-input" className="block text-xs font-medium text-[#EDE5DA]">
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode-input"
                    type={showPasscode ? 'text' : 'password'}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter admin password"
                    autoFocus
                    autoComplete="current-password"
                    className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-[#16100D] border border-white/15 text-sm text-[#FAF5EE] placeholder:text-[#7D6E60] focus:outline-none focus:border-[#F58220]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
                  >
                    {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-start gap-2.5 text-xs leading-relaxed ${
                    isConfigError
                      ? 'bg-amber-950/50 border-amber-400/40 text-amber-200'
                      : 'bg-red-950/50 border-red-400/40 text-red-200'
                  }`}
                >
                  {isConfigError ? (
                    <Settings className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#F58220] to-[#D97706] text-[#0B0908] font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#F58220]/20 hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Password...</span>
                  </>
                ) : (
                  <span>Unlock Store Portal</span>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
