import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Settings, X } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (token: string, expiresAt: number) => void;
}

export function AdminLoginModal({ isOpen, onClose, onSuccess }: AdminLoginModalProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConfigError, setIsConfigError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsConfigError(false);

    if (!passcode.trim()) {
      setErrorMsg('Please enter the admin passcode.');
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
          setIsConfigError(true);
          setErrorMsg(
            data.message ||
              'Server configuration required: ADMIN_PASSCODE secret is missing. Configure ADMIN_PASSCODE in Google AI Studio Settings → Secrets.',
          );
        } else {
          setErrorMsg(data.message || 'Authentication failed. Please check your passcode.');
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
          className="glass-card rounded-3xl max-w-md w-full p-6 sm:p-8 border border-[#F6C177]/25 relative space-y-6"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Login"
            className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#A99886] hover:text-[#FAF5EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center space-y-3 pt-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F58220]/18 border border-[#F58220]/40 flex items-center justify-center text-[#F58220]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-wide text-[#FAF5EE]">
                ADMIN LOGIN
              </h2>
              <p className="text-xs sm:text-sm text-[#C7B8A6]">
                A&amp;S Foods Store Management Portal
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-passcode-input" className="block text-xs font-medium text-[#EDE5DA]">
                Admin Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter store passcode"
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
                  <span>Verifying Passcode...</span>
                </>
              ) : (
                <span>Unlock Store Portal</span>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
