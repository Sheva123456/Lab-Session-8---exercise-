'use client';

import { useState, useEffect } from 'react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import toast, { Toaster } from 'react-hot-toast';
import { Loader2, Mail, Lock, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [loading, setLoading]       = useState(false);

  useEffect(() => {
  if (authLoading) return; // wait for firebase
  if (user) router.push('/dashboard');
}, [user, authLoading, router]);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      router.push('/dashboard');
    } catch (err: any) {
      const msg =
        err.code === 'auth/popup-closed-by-user'      ? 'Sign-in popup was closed' :
        err.code === 'auth/cancelled-popup-request'   ? 'Only one popup at a time' :
        err.message ?? 'Google sign-in failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim())        { toast.error('Email is required');    return; }
    if (!password.trim())     { toast.error('Password is required'); return; }
    if (password.length < 6)  { toast.error('Password must be at least 6 characters'); return; }

    setLoading(true);
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
        toast.success('Account created!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      router.push('/dashboard');
    } catch (err: any) {
      const msg =
        err.code === 'auth/wrong-password'        ? 'Incorrect password' :
        err.code === 'auth/user-not-found'        ? 'No account with that email' :
        err.code === 'auth/email-already-in-use'  ? 'Email already registered — try logging in' :
        err.code === 'auth/invalid-email'         ? 'Invalid email address' :
        err.code === 'auth/too-many-requests'     ? 'Too many attempts — try again later' :
        err.message ?? 'Authentication failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return (
    <div style={styles.center}>
      <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', color: '#a78bfa' }} />
    </div>
  );

  return (
    <>
      <style>{css}</style>
      <Toaster position="top-center" toastOptions={{ style: { background: '#1e1b2e', color: '#e2e8f0', border: '1px solid #2d2a4a' } }} />

      <div style={styles.page}>
        <div style={styles.glow} />

        <div style={styles.card} className="card-enter">
          <div style={styles.logoWrap}>
            <span style={styles.logoIcon}>✦</span>
            <span style={styles.logoText}>Taskflow</span>
          </div>

          <h1 style={styles.heading}>{isRegister ? 'Create account' : 'Welcome back'}</h1>
          <p style={styles.sub}>{isRegister ? 'Start organizing your tasks' : 'Sign in to your workspace'}</p>

          <button onClick={handleGoogle} style={styles.googleBtn} className="google-btn" disabled={loading}>
            {loading
              ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
              : <><GoogleIcon /> Continue with Google</>}
          </button>

          <div style={styles.divider}>
            <div style={styles.dividerLine} />
            <span style={styles.dividerText}>or</span>
            <div style={styles.dividerLine} />
          </div>

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <div style={styles.inputWrap}>
                <Mail size={15} style={styles.inputIcon} />
                <input
                  type="email"
                  style={styles.input}
                  className="form-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <div style={styles.inputWrap}>
                <Lock size={15} style={styles.inputIcon} />
                <input
                  type={showPass ? 'text' : 'password'}
                  style={{ ...styles.input, paddingRight: 40 }}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                />
                <button type="button" onClick={() => setShowPass(v => !v)} style={styles.eyeBtn}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" style={styles.submitBtn} className="submit-btn" disabled={loading}>
              {loading
                ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <p style={styles.toggleText}>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button onClick={() => setIsRegister(v => !v)} style={styles.toggleBtn} type="button">
              {isRegister ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>
      </div>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: '#0f0d1a', fontFamily: "'DM Sans', sans-serif",
    padding: 20, position: 'relative', overflow: 'hidden',
  },
  center: {
    minHeight: '100vh', display: 'flex',
    alignItems: 'center', justifyContent: 'center', background: '#0f0d1a',
  },
  glow: {
    position: 'absolute', width: 500, height: 500, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
    top: '10%', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none',
  },
  card: {
    background: '#13111f', border: '1px solid #2d2a4a', borderRadius: 20,
    padding: '40px 36px', width: '100%', maxWidth: 420,
    display: 'flex', flexDirection: 'column', gap: 0,
    position: 'relative', zIndex: 1, boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
  },
  logoWrap: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 28 },
  logoIcon: { fontSize: 20, color: '#a78bfa' },
  logoText: { fontSize: 18, fontWeight: 700, color: '#a78bfa', letterSpacing: '-0.5px' },
  heading: { fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: '0 0 6px' },
  sub: { fontSize: 14, color: '#6b6894', margin: '0 0 28px' },
  googleBtn: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
    width: '100%', padding: '11px 16px', borderRadius: 10,
    background: '#1e1b2e', border: '1px solid #2d2a4a',
    color: '#e2e8f0', fontSize: 14, fontWeight: 500, cursor: 'pointer', marginBottom: 20,
  },
  divider: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 },
  dividerLine: { flex: 1, height: 1, background: '#1e1b2e' },
  dividerText: { fontSize: 12, color: '#4a4570' },
  form: { display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: '#6b6894', textTransform: 'uppercase', letterSpacing: '0.07em' },
  inputWrap: { position: 'relative' },
  inputIcon: { position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#4a4570', pointerEvents: 'none' },
  input: {
    width: '100%', padding: '10px 12px 10px 36px',
    background: '#0f0d1a', border: '1px solid #2d2a4a',
    borderRadius: 8, color: '#e2e8f0', fontSize: 14, outline: 'none',
    fontFamily: "'DM Sans', sans-serif", boxSizing: 'border-box' as const,
  },
  eyeBtn: {
    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer', color: '#4a4570', padding: 0,
  },
  submitBtn: {
    width: '100%', padding: '11px 16px', borderRadius: 10,
    background: '#7c3aed', border: 'none', color: '#fff',
    fontSize: 14, fontWeight: 600, cursor: 'pointer', marginTop: 4,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  toggleText: { textAlign: 'center' as const, fontSize: 13, color: '#6b6894', margin: 0 },
  toggleBtn: { background: 'none', border: 'none', color: '#a78bfa', cursor: 'pointer', fontSize: 13, fontWeight: 600 },
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
  * { box-sizing: border-box; }
  @keyframes spin   { to { transform: rotate(360deg); } }
  @keyframes cardIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  .card-enter       { animation: cardIn 0.4s ease both; }
  .google-btn:hover { background: #252238 !important; border-color: #7c3aed !important; }
  .submit-btn:hover { background: #6d28d9 !important; }
  .form-input:focus { border-color: #7c3aed !important; }
`; 