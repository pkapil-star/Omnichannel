'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Lock, 
  Mail, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  EyeOff,
  MessageSquare,
  Instagram,
  Layers
} from 'lucide-react';
import { InstagramIcon } from '../../components/InstagramIcon';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth, configured, isOwner } from '../../lib/firebase';

const BAD_LOGIN = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'];

function loginError(err) {
  if (err.message === 'not-owner') return 'This account is not allowed. Sign in with the owner email.';
  if (BAD_LOGIN.includes(err.code)) return 'Wrong email or password.';
  if (err.code === 'auth/too-many-requests') return 'Too many attempts. Please wait and try again.';
  if (err.code === 'auth/popup-closed-by-user') return 'Google sign-in was closed.';
  return 'Sign-in failed. Please try again.';
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('credentials'); // 'credentials' | 'google'

  const handleLogin = (e) => {
    e?.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    signIn(() => signInWithEmailAndPassword(auth, email.trim(), password));
  };

  const handleGoogleSignIn = () => {
    setError('');
    signIn(() => signInWithPopup(auth, new GoogleAuthProvider()));
  };

  // Firebase checks the password; only the owner email may stay signed in.
  const signIn = async (method) => {
    if (!configured) {
      setError('Login is not set up yet: fill in dashboard/.env.local with the Firebase config.');
      return;
    }
    setLoading(true);
    try {
      const { user } = await method();
      if (!isOwner(user)) {
        await signOut(auth);
        throw new Error('not-owner');
      }
      router.replace('/inbox');
    } catch (err) {
      setError(loginError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex flex-col md:flex-row bg-app-cream text-app-text-main font-sans selection:bg-app-blue selection:text-app-brown overflow-x-hidden">
      {/* 1. Left Feature & Aesthetic Branding Showcase (Deep Rich Brown) */}
      <section className="relative w-full md:w-5/12 lg:w-1/2 bg-app-brown text-app-cream p-8 md:p-14 lg:p-16 flex flex-col justify-between overflow-hidden shadow-2xl border-r border-app-brown-dark">
        {/* Subtle Decorative Ambient Glows */}
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-app-blue/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -right-20 w-96 h-96 rounded-full bg-app-cream-muted/10 blur-3xl pointer-events-none" />

        {/* Top Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-app-blue flex items-center justify-center shadow-lg shadow-app-blue/25">
            <Sparkles size={20} className="text-app-brown fill-app-brown" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-app-cream-light block leading-none">
              OmniDesk
            </span>
            <span className="text-[10px] text-app-blue tracking-widest uppercase font-semibold mt-0.5 block">
              AI Support Orchestrator
            </span>
          </div>
        </div>

        {/* Center Editorial Hero Presentation */}
        <div className="relative z-10 my-10 md:my-auto space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-app-brown-light/60 border border-app-brown-light text-xs text-app-cream-light font-medium">
            <span className="w-2 h-2 rounded-full bg-app-blue animate-pulse" />
            Connected across WhatsApp, Instagram & Gmail
          </div>

          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-app-cream-light leading-[1.2]">
            Never miss a customer inquiry, booking, or review again.
          </h1>

          <p className="text-xs md:text-sm text-app-cream/80 leading-relaxed font-normal">
            An intelligent unified inbox built specifically for high-end salons, studios, and local boutiques. Autonomous Gemini FAQ auto-replies, smart sentiment gating, and real-time push escalation.
          </p>

          {/* Micro-Features Checklist */}
          <div className="pt-2 space-y-2.5 text-xs text-app-cream-light/90">
            <div className="flex items-center gap-2.5">
              <div className="w-5 h-5 rounded-full bg-app-blue/20 text-app-blue flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </div>
              <span>Instant AI Answers grounded strictly on your verified price list & hours</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-5 h-5 rounded-full bg-app-blue/20 text-app-blue flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </div>
              <span>Negative sentiment & urgent complaints instantly routed to owner device</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-5 h-5 rounded-full bg-app-blue/20 text-app-blue flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </div>
              <span>$0 infrastructure footprint backed by serverless cloud & DynamoDB</span>
            </div>
          </div>
        </div>

        {/* Bottom Platform Pills Showcase */}
        <div className="relative z-10 pt-6 border-t border-app-brown-light/40 flex items-center gap-4 text-xs text-app-cream-muted">
          <span>Active Channels:</span>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-app-brown-light text-app-cream-light font-semibold text-[11px] flex items-center gap-1.5">
              <span className="text-[#25D366]">●</span> WhatsApp
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-app-brown-light text-app-cream-light font-semibold text-[11px] flex items-center gap-1.5">
              <span className="text-[#E1306C]">●</span> Instagram
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-app-brown-light text-app-cream-light font-semibold text-[11px] flex items-center gap-1.5">
              <span className="text-[#EA4335]">●</span> Gmail
            </span>
          </div>
        </div>
      </section>

      {/* 2. Right Interactive Authentication Form (Warm Cream & Baby Blue) */}
      <section className="flex-1 flex items-center justify-center p-6 md:p-12 lg:p-16 bg-app-cream">
        <div className="w-full max-w-md bg-app-cream-light border border-app-cream-muted/70 rounded-3xl p-8 md:p-10 shadow-xl shadow-app-brown/5 space-y-6">
          {/* Header */}
          <div className="space-y-1.5">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-app-brown">
              Welcome back, Owner
            </h2>
            <p className="text-xs text-app-text-muted">
              Sign in to monitor customer conversations and your live AI gate.
            </p>
          </div>

          {/* Quick One-Click Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 bg-app-cream hover:bg-white border border-app-cream-muted rounded-2xl py-3 px-4 text-xs font-bold text-app-brown transition-all shadow-sm hover:shadow active:scale-[0.99] disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google Workspace</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-app-cream-muted/60" />
            <span className="absolute bg-app-cream-light px-3 text-[11px] uppercase tracking-wider text-app-text-subtle font-semibold">
              or continue with email
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-xl bg-status-danger-bg text-status-danger border border-status-danger/30 text-xs flex items-center gap-2 font-medium"
              >
                <AlertCircle size={15} />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-app-brown block">
                Business Owner Email
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@yourbusiness.com"
                  className="w-full bg-app-cream/80 border border-app-cream-muted rounded-2xl pl-10 pr-4 py-2.5 text-xs text-app-text-main placeholder:text-app-text-subtle focus:outline-none focus:border-app-blue focus:bg-white transition-all shadow-inner"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-app-brown block">
                  Password
                </label>
                <span className="text-[11px] text-app-text-muted hover:text-app-brown cursor-pointer">
                  Forgot?
                </span>
              </div>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-text-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-app-cream/80 border border-app-cream-muted rounded-2xl pl-10 pr-10 py-2.5 text-xs text-app-text-main placeholder:text-app-text-subtle focus:outline-none focus:border-app-blue focus:bg-white transition-all shadow-inner"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-app-text-muted hover:text-app-brown"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Submit Action Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-app-brown hover:bg-app-brown-dark text-app-cream-light font-bold py-3 px-4 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-app-brown/15 active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-app-cream-light border-t-transparent rounded-full animate-spin" />
                  Verifying Credentials...
                </span>
              ) : (
                <>
                  <span>Sign In to OmniDesk</span>
                  <ArrowRight size={14} className="text-app-blue" />
                </>
              )}
            </button>
          </form>

          {/* Footer Security Badging */}
          <div className="pt-2 text-center text-[11px] text-app-text-subtle flex items-center justify-center gap-1.5 font-medium">
            <ShieldCheck size={13} className="text-status-success" />
            <span>Secured with Firebase Authentication (owner account only)</span>
          </div>
        </div>
      </section>
    </div>
  );
}
