import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCareerData } from '../context/CareerDataContext';
import type { UserRole } from '../types/career';

export default function AuthPage() {
  const navigate = useNavigate();
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset, enterDemoMode } =
    useAuth();
  const { pushToast } = useCareerData();

  const [tab, setTab] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleChoice, setRoleChoice] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showEmailConsoleTip, setShowEmailConsoleTip] = useState(false);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      pushToast({ title: 'Signed in with Google', tone: 'success' });
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setShowEmailConsoleTip(false);

    if (!email.trim()) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      if (tab === 'reset') {
        await sendPasswordReset(email);
        setInfoMsg('Password reset instructions sent if the account exists in Firebase.');
      } else if (tab === 'signup') {
        if (!name.trim()) {
          setErrorMsg('Please enter your full name.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        await signUpWithEmail(name, email, password);
        pushToast({ title: 'Account created! Let’s customize your profile.', tone: 'success' });
        navigate('/onboarding');
      } else {
        if (!password) {
          setErrorMsg('Please enter your password.');
          setLoading(false);
          return;
        }
        await signInWithEmail(email, password);
        pushToast({ title: 'Welcome back to CareerOS', tone: 'success' });
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication error.';
      if (msg.includes('operation-not-allowed')) {
        setShowEmailConsoleTip(true);
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in this Firebase project. You can sign in with Google, enter Demo Mode below, or enable Email/Password in Firebase Console.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = (role: UserRole) => {
    enterDemoMode(role);
    pushToast({
      title: `Entered CareerOS Demo Workspace (${role})`,
      message: 'All interactive modules and AI features are ready to explore.',
      tone: 'info',
    });
    if (role === 'mentor') navigate('/mentor');
    else if (role === 'admin') navigate('/admin');
    else navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center">
          <Link to="/" className="font-display text-2xl font-bold text-white tracking-tight">
            CareerOS
          </Link>
          <p className="mt-2 text-sm text-slate-400">
            From Career Confusion to Career Clarity
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111A2E] p-6 sm:p-8 space-y-6">
          <div className="flex rounded-lg bg-[#0B1020] p-1 border border-slate-800">
            {[
              { id: 'signin', label: 'Sign In' },
              { id: 'signup', label: 'Create Account' },
              { id: 'reset', label: 'Reset Password' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id as typeof tab);
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#7C5CFC] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700 bg-[#172238] hover:bg-slate-800 text-sm font-medium text-white flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <span>Continue with Google</span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="px-3 text-xs text-slate-500">or with email</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B1020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C5CFC]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B1020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C5CFC]"
                />
              </div>
            </div>

            {tab !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0B1020] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C5CFC]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {showEmailConsoleTip && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
                <p className="font-medium">How to enable Email/Password in Firebase Console:</p>
                <p>
                  Open Firebase Console → Authentication → Sign-in method → Enable Email/Password.
                </p>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#7C5CFC] hover:bg-[#6A48F5] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : tab === 'signin'
                ? 'Sign In'
                : tab === 'signup'
                ? 'Create Account & Start Onboarding'
                : 'Send Reset Link'}
            </button>
          </form>

          {/* Interactive Demo Workspace */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-start gap-2 text-xs text-slate-400">
              <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" />
              <span>
                Want to explore immediately without signing in? Launch Demo Mode with sample data.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Select demo role"
                value={roleChoice}
                onChange={(e) => setRoleChoice(e.target.value as UserRole)}
                className="bg-[#0B1020] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
              >
                <option value="student">Student Role</option>
                <option value="mentor">Mentor Role</option>
                <option value="admin">Admin Role</option>
              </select>
              <button
                type="button"
                onClick={() => handleDemo(roleChoice)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#172238] border border-[#22D3EE]/40 text-[#22D3EE] text-xs font-medium hover:bg-[#22D3EE]/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Enter Demo Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
