import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import { MASTER_PASSWORD, AUTH_STORAGE_KEY } from '../utils/leadCsv';
import { loginCrmApi } from '../utils/crmApi';
import { isFirebaseAuthConfigured } from '../lib/firebaseConfig';
import {
  getRememberedAuthEmail,
  mapFirebaseAuthError,
  refreshEmailVerificationStatus,
  registerWithEmailPassword,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signOutFirebaseEmail,
  subscribeAuthState
} from '../utils/authService';

interface LeadAuthModalProps {
  onSuccess: () => void;
}

type AuthTab = 'register' | 'signin' | 'reset';

export default function LeadAuthModal({ onSuccess }: LeadAuthModalProps) {
  const authEnabled = isFirebaseAuthConfigured();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!authEnabled);

  // Stage 1: Email Register / Sign-In / Verify
  const [tab, setTab] = useState<AuthTab>(() =>
    getRememberedAuthEmail() ? 'signin' : 'register'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(() => getRememberedAuthEmail());
  const [accountPassword, setAccountPassword] = useState('');
  const [showAccountPassword, setShowAccountPassword] = useState(false);

  // Stage 2: Executive Passkey
  const [passkey, setPasskey] = useState('');
  const [showPasskey, setShowPasskey] = useState(false);

  // Feedback & loading
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [shake, setShake] = useState(false);
  const [loading, setLoading] = useState(false);

  const clearFeedback = () => {
    setError(false);
    setErrorMessage('');
    setInfoMessage('');
  };

  const triggerShake = (msg: string) => {
    setError(true);
    setErrorMessage(msg);
    setInfoMessage('');
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  useEffect(() => {
    if (!authEnabled) return;
    const unsubscribe = subscribeAuthState(
      (user) => {
        setFirebaseUser(user);
      },
      () => setAuthReady(true)
    );
    return unsubscribe;
  }, [authEnabled]);

  const needsVerification = Boolean(
    authEnabled && firebaseUser && !firebaseUser.emailVerified
  );
  const isEmailStepComplete = !authEnabled || Boolean(firebaseUser?.emailVerified);

  // Auto-check email verification when user returns to browser tab after clicking link
  useEffect(() => {
    if (!needsVerification) return;

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      void refreshEmailVerificationStatus()
        .then(({ verified, user }) => {
          if (user) setFirebaseUser(user);
          if (verified) {
            clearFeedback();
            setInfoMessage('Email verified! Enter your executive passkey to continue.');
          }
        })
        .catch(() => {});
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [needsVerification]);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim() || !accountPassword) {
      triggerShake('Enter both your email address and a password.');
      return;
    }
    if (accountPassword.length < 6) {
      triggerShake('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const user = await registerWithEmailPassword({
        name: fullName,
        email,
        password: accountPassword
      });
      setFirebaseUser(user);
      setAccountPassword('');
      setInfoMessage(`Verification link sent to ${user.email || email.trim()}.`);
    } catch (err) {
      triggerShake(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim() || !accountPassword) {
      triggerShake('Enter your registered email and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await signInWithEmail(email, accountPassword);
      setFirebaseUser(user);
      setAccountPassword('');
      if (!user.emailVerified) {
        await resendVerificationEmail(user).catch(() => {});
        setInfoMessage('Email not verified yet — verification link sent to your inbox.');
      }
    } catch (err) {
      triggerShake(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.trim()) {
      triggerShake('Enter your registered email to receive a reset link.');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordReset(email);
      setInfoMessage(`Password reset email sent to ${email.trim()}.`);
      setTab('signin');
    } catch (err) {
      triggerShake(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    clearFeedback();
    setLoading(true);
    try {
      const { verified, user } = await refreshEmailVerificationStatus();
      if (user) setFirebaseUser(user);
      if (verified) {
        setInfoMessage('Email verified! Now enter the executive passkey.');
      } else {
        triggerShake('Email not verified yet. Open the link in your inbox, then click again.');
      }
    } catch (err) {
      triggerShake(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    clearFeedback();
    setLoading(true);
    try {
      await resendVerificationEmail(firebaseUser);
      setInfoMessage(`Fresh verification email sent to ${firebaseUser?.email}.`);
    } catch (err) {
      triggerShake(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchEmail = async () => {
    clearFeedback();
    setPasskey('');
    await signOutFirebaseEmail();
    setFirebaseUser(null);
    setTab('signin');
  };

  const handlePasskeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const trimmed = passkey.trim();
    if (!trimmed) {
      triggerShake('Please enter the executive access passkey.');
      return;
    }

    setLoading(true);
    const result = await loginCrmApi(trimmed);

    if (result.status === 'ok') {
      setLoading(false);
      onSuccess();
      return;
    }

    if (result.status === 'invalid') {
      setLoading(false);
      triggerShake(result.error || 'Invalid passkey. Access denied to Executive Portal.');
      return;
    }

    // Backend offline fallback so CRM still operates on static/Firebase Hosting
    if (trimmed === MASTER_PASSWORD) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'authorized');
      setLoading(false);
      onSuccess();
    } else {
      setLoading(false);
      triggerShake('Invalid passkey. Access denied to Executive Portal.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080808] overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full max-w-md rounded-2xl p-7 md:p-8 overflow-hidden shadow-2xl bg-[#111111] border border-[#262626] text-[#F5F5F5] my-auto ${
          shake ? 'animate-shake' : ''
        }`}
      >
        {/* Subtle dot grid inside card */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }}
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative mb-5">
            <div className="w-14 h-14 rounded-xl bg-[#161616] border border-[#262626] flex items-center justify-center">
              {needsVerification ? (
                <MailCheck className="w-6 h-6 text-[#00D6A0]" />
              ) : isEmailStepComplete ? (
                <KeyRound className="w-6 h-6 text-[#00D6A0]" />
              ) : (
                <Lock className="w-6 h-6 text-[#00D6A0]" />
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#00D6A0]/15 border border-[#00D6A0]/40 flex items-center justify-center text-[#00D6A0]">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161616] border border-[#262626] text-[10px] font-mono uppercase tracking-[0.2em] text-[#929292] mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00D6A0]" />
            Executive Security Gate
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-[#F5F5F5] mb-1.5">
            Executive Leads CRM
          </h2>

          {/* Two-step progress bar */}
          {authEnabled && (
            <div className="w-full flex items-center justify-center gap-2 my-3 text-[10px] font-mono uppercase tracking-wider">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                  isEmailStepComplete
                    ? 'bg-[#00D6A0]/15 border-[#00D6A0]/40 text-[#00D6A0]'
                    : 'bg-[#161616] border-[#00D6A0]/40 text-[#F5F5F5]'
                }`}
              >
                {isEmailStepComplete ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#00D6A0] text-[#080808] font-bold flex items-center justify-center text-[9px]">
                    1
                  </span>
                )}
                Email Verify
              </span>
              <span className="w-5 h-px bg-[#262626]" />
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${
                  isEmailStepComplete
                    ? 'bg-[#161616] border-[#00D6A0]/40 text-[#F5F5F5]'
                    : 'bg-[#161616] border-[#262626] text-[#929292]'
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full font-bold flex items-center justify-center text-[9px] ${
                    isEmailStepComplete
                      ? 'bg-[#00D6A0] text-[#080808]'
                      : 'bg-[#262626] text-[#929292]'
                  }`}
                >
                  2
                </span>
                Passkey
              </span>
            </div>
          )}

          {!authReady ? (
            <div className="py-10 flex flex-col items-center gap-3 text-xs text-[#929292] font-mono">
              <span className="w-6 h-6 border-2 border-[#00D6A0]/30 border-t-[#00D6A0] rounded-full animate-spin" />
              Checking Firebase Auth session...
            </div>
          ) : needsVerification ? (
            /* ── STAGE 1B: EMAIL VERIFICATION PENDING ─────────────────────── */
            <div className="w-full mt-2 flex flex-col gap-3.5 text-left">
              <div className="rounded-xl bg-[#161616] border border-[#262626] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#00D6A0] mb-1">
                  Verify Your Email Address
                </p>
                <p className="font-body text-xs text-[#D4D4D4] leading-relaxed">
                  We sent a confirmation link to{' '}
                  <strong className="text-white">{firebaseUser?.email}</strong>. Open the email and
                  click the verification link before entering your executive passkey.
                </p>
              </div>

              <AnimatePresence>
                {infoMessage && (
                  <div className="rounded-xl bg-[#00D6A0]/10 border border-[#00D6A0]/30 px-3.5 py-2 text-xs font-body text-[#9EF5DB]">
                    {infoMessage}
                  </div>
                )}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-center gap-2 text-red-400 text-xs font-body font-medium"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 flex-none" />
                    <span>{errorMessage}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                disabled={loading}
                onClick={handleCheckVerification}
                className="w-full py-3 rounded-xl bg-[#00D6A0] hover:brightness-110 text-[#080808] font-body text-xs uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <span className="w-4 h-4 border-2 border-[#080808]/30 border-t-[#080808] rounded-full animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>I&apos;ve Verified — Continue to Passkey</span>
              </button>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendVerification}
                  className="text-xs font-mono text-[#00D6A0] hover:underline cursor-pointer"
                >
                  Resend verification email
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSwitchEmail}
                  className="inline-flex items-center gap-1 text-xs font-mono text-[#929292] hover:text-white cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  Use another email
                </button>
              </div>
            </div>
          ) : isEmailStepComplete ? (
            /* ── STAGE 2: EXECUTIVE PASSKEY GATE ─────────────────────────── */
            <div className="w-full mt-1">
              {authEnabled && firebaseUser && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#161616] border border-[#00D6A0]/30 flex items-center justify-between gap-2 text-left">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#00D6A0]">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      Email Verified
                    </div>
                    <p className="font-mono text-xs text-[#F5F5F5] truncate mt-0.5">
                      {firebaseUser.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSwitchEmail}
                    className="px-2.5 py-1 rounded-lg bg-[#0c0c0c] border border-[#262626] hover:border-[#3a3a3a] font-mono text-[10px] text-[#929292] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    Switch
                  </button>
                </div>
              )}

              <p className="font-body text-xs text-[#929292] mb-5 leading-relaxed">
                Step 2 complete: enter the executive passkey to unlock your CRM workspace.
              </p>

              <form onSubmit={handlePasskeySubmit} className="w-full flex flex-col gap-4">
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type={showPasskey ? 'text' : 'password'}
                    value={passkey}
                    onChange={(e) => {
                      setPasskey(e.target.value);
                      if (error) clearFeedback();
                    }}
                    placeholder="Enter executive passkey..."
                    autoFocus
                    className={`w-full pl-10 pr-10 py-3 rounded-xl bg-[#161616] border text-sm font-mono text-[#F5F5F5] placeholder-[#929292]/60 outline-none transition-colors ${
                      error
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-[#262626] focus:border-[#00D6A0]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasskey(!showPasskey)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#929292] hover:text-[#F5F5F5] transition-colors cursor-pointer"
                    aria-label="Toggle passkey visibility"
                  >
                    {showPasskey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {infoMessage && !error && (
                  <div className="rounded-xl bg-[#00D6A0]/10 border border-[#00D6A0]/30 px-3.5 py-2 text-xs font-body text-[#9EF5DB]">
                    {infoMessage}
                  </div>
                )}

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-center justify-center gap-2 text-red-400 text-xs font-body font-medium"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 flex-none" />
                      <span>{errorMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full py-3 rounded-xl bg-[#00D6A0] hover:brightness-110 text-[#080808] font-body text-xs uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-[#080808]/30 border-t-[#080808] rounded-full animate-spin" />
                      Unlocking Portal...
                    </span>
                  ) : (
                    <>
                      <span>Unlock Executive Portal</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            /* ── STAGE 1A: REGISTER EMAIL / SIGN IN / PASSWORD RESET ─────── */
            <div className="w-full mt-1">
              <p className="font-body text-xs text-[#929292] mb-4 leading-relaxed">
                Step 1: register and verify your email address. Step 2 will ask for the executive passkey.
              </p>

              {tab !== 'reset' ? (
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#161616] border border-[#262626] mb-4 text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('register');
                      clearFeedback();
                    }}
                    className={`py-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                      tab === 'register'
                        ? 'bg-[#00D6A0] text-[#080808]'
                        : 'text-[#929292] hover:text-white'
                    }`}
                  >
                    Register Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('signin');
                      clearFeedback();
                    }}
                    className={`py-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                      tab === 'signin'
                        ? 'bg-[#00D6A0] text-[#080808]'
                        : 'text-[#929292] hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('signin');
                      clearFeedback();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#929292] hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Sign In
                  </button>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#00D6A0]">
                    Reset Password
                  </span>
                </div>
              )}

              <form
                onSubmit={
                  tab === 'register'
                    ? handleRegisterSubmit
                    : tab === 'signin'
                    ? handleSignInSubmit
                    : handleResetSubmit
                }
                className="w-full flex flex-col gap-3"
              >
                {tab === 'register' && (
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]">
                      <UserIcon className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Full Name (optional)"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-sm font-body text-[#F5F5F5] placeholder-[#929292]/60 outline-none transition-colors"
                    />
                  </div>
                )}

                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) clearFeedback();
                    }}
                    placeholder="Work email address..."
                    autoFocus={tab !== 'register'}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-sm font-body text-[#F5F5F5] placeholder-[#929292]/60 outline-none transition-colors"
                  />
                </div>

                {tab !== 'reset' && (
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      required
                      type={showAccountPassword ? 'text' : 'password'}
                      value={accountPassword}
                      onChange={(e) => {
                        setAccountPassword(e.target.value);
                        if (error) clearFeedback();
                      }}
                      placeholder={
                        tab === 'register'
                          ? 'Create account password (6+ chars)...'
                          : 'Account password...'
                      }
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#161616] border border-[#262626] focus:border-[#00D6A0] text-sm font-body text-[#F5F5F5] placeholder-[#929292]/60 outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAccountPassword(!showAccountPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#929292] hover:text-[#F5F5F5] transition-colors cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showAccountPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}

                {tab === 'signin' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setTab('reset');
                        clearFeedback();
                      }}
                      className="text-[11px] font-mono text-[#929292] hover:text-[#00D6A0] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {infoMessage && (
                  <div className="rounded-xl bg-[#00D6A0]/10 border border-[#00D6A0]/30 px-3.5 py-2 text-xs font-body text-[#9EF5DB] text-left">
                    {infoMessage}
                  </div>
                )}

                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="flex items-start gap-2 text-red-400 text-xs font-body font-medium text-left"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 flex-none mt-0.5" />
                      <span>{errorMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full py-3 mt-1 rounded-xl bg-[#00D6A0] hover:brightness-110 text-[#080808] font-body text-xs uppercase tracking-wider font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-[#080808]/30 border-t-[#080808] rounded-full animate-spin" />
                      {tab === 'register' ? 'Sending Verification...' : 'Authenticating...'}
                    </span>
                  ) : (
                    <>
                      <span>
                        {tab === 'register'
                          ? 'Register & Send Verification Email'
                          : tab === 'signin'
                          ? 'Continue to Passkey'
                          : 'Send Reset Link'}
                      </span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#262626] w-full flex items-center justify-between text-[11px] text-[#929292] font-mono">
            <span>Executive Plans CRM</span>
            <span className="text-[#00D6A0] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00D6A0]" />
              {authEnabled ? '2FA Email + Key' : 'Secured'}
            </span>
          </div>
        </div>
      </motion.div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-8px); }
          40%, 80% { transform: translateX(8px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  );
}
