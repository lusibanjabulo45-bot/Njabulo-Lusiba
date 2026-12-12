import {Loader2, Lock, Mail, User, X} from 'lucide-react';
import {type FormEvent, useState} from 'react';
import {sanitizeUsername} from '../data/socialSeed';
import {signInWithEmail, signInWithGooglePopup, signUpWithEmail} from '../utils/socialService';

interface AuthModalProps {
  isOpen: boolean;
  promptReason?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as {code?: string})?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password login is not enabled yet in Firebase Console. Use Google 1-Click Login or enable Email/Password in Authentication -> Sign-in method.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Please check and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'This email already has an account. Switch to Login.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  return err instanceof Error ? err.message : 'Login failed. Please try again.';
}

export function AuthModal({isOpen, promptReason, onClose, onSuccess}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleClick = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGooglePopup();
      onSuccess('Signed in with Google!');
      onClose();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        onSuccess('Welcome back to AYBULLO!');
      } else {
        if (!displayName.trim()) {
          setError('Enter your display name.');
          setLoading(false);
          return;
        }
        await signUpWithEmail({
          email,
          password,
          displayName: displayName.trim(),
          username: sanitizeUsername(username.trim() || displayName),
        });
        onSuccess('Account created! Welcome to AYBULLO.');
      }
      onClose();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AYBULLO Login and Sign Up"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-[#F5BE3F]/60 bg-[#0D0D0D] p-5 text-white gold-glow sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-wide text-white">
              {mode === 'login' ? 'LOGIN TO AYBULLO' : 'CREATE FAN ACCOUNT'}
            </h2>
            <p className="mt-0.5 text-xs text-[#F5BE3F]">
              {promptReason || 'Sign in to follow artists, love songs, comment, and customize your profile.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1-Click Google Login */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleClick}
          className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-black transition hover:bg-white/90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
          )}
          <span>CONTINUE WITH GOOGLE</span>
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-white/40">
          <div className="h-px flex-1 bg-white/10" />
          <span>OR EMAIL &amp; PASSWORD</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Mode Switch */}
        <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl bg-black p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[38px] rounded-lg text-xs font-extrabold tracking-wider transition ${
              mode === 'login' ? 'bg-[#F5BE3F] text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            LOGIN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`min-h-[38px] rounded-lg text-xs font-extrabold tracking-wider transition ${
              mode === 'signup' ? 'bg-[#F5BE3F] text-black' : 'text-white/70 hover:text-white'
            }`}
          >
            SIGN UP
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                  Display Name
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black px-3">
                  <User className="h-4 w-4 text-[#F5BE3F]" />
                  <input
                    type="text"
                    value={displayName}
                    maxLength={60}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="min-h-[42px] w-full bg-transparent text-sm text-white placeholder-white/40 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
                  Username
                </label>
                <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black px-3">
                  <span className="text-sm font-bold text-[#F5BE3F]">@</span>
                  <input
                    type="text"
                    value={username}
                    maxLength={28}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))}
                    placeholder="username"
                    className="min-h-[42px] w-full bg-transparent text-sm text-white placeholder-white/40 focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
              Email
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black px-3">
              <Mail className="h-4 w-4 text-[#F5BE3F]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[42px] w-full bg-transparent text-sm text-white placeholder-white/40 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-white/65">
              Password
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black px-3">
              <Lock className="h-4 w-4 text-[#F5BE3F]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="min-h-[42px] w-full bg-transparent text-sm text-white placeholder-white/40 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl border border-[#FF2E4D]/50 bg-[#FF2E4D]/10 px-3 py-2 text-xs font-semibold text-[#FF7A8F]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] w-full rounded-xl bg-[#F5BE3F] px-4 py-2.5 text-xs font-extrabold tracking-wider text-black gold-btn-glow disabled:opacity-50"
          >
            {loading ? 'PLEASE WAIT...' : mode === 'login' ? 'LOGIN' : 'CREATE ACCOUNT'}
          </button>
        </form>
      </div>
    </div>
  );
}
