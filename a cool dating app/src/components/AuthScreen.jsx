import { useState } from 'react';
import { motion } from 'motion/react';
import { authClient } from '../lib/auth-client';
import { SPRING_SNAPPY } from '../lib/motion';

export default function AuthScreen() {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [logoErr, setLogoErr] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: window.location.origin,
      });
    } catch (err) {
      setError(err.message || 'Google sign-in failed');
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const { error: signUpError } = await authClient.signUp.email({
          name,
          email,
          password,
          callbackURL: window.location.origin,
        });
        if (signUpError) throw new Error(signUpError.message);
        setNotice(
          'Account created. Check your email (or backend console in dev) to verify your address before signing in.'
        );
        setMode('signin');
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email,
          password,
          callbackURL: window.location.origin,
        });
        if (signInError) throw new Error(signInError.message);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-[#EFECE8] flex justify-center overflow-hidden">
      <div className="w-full max-w-[460px] h-full bg-[#FFFFFF] md:border-x md:border-[#EAE7E2] overflow-y-auto px-6 py-10 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            {!logoErr && (
              <img
                src="/assets/logo-monogram.png"
                alt="Kindred"
                onError={() => setLogoErr(true)}
                className="w-9 h-9 object-contain mix-blend-multiply"
              />
            )}
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8A8A8A]">
              Kindred
            </span>
          </div>

          <h1 className="font-serif text-[32px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#1A1A1A] mt-4">
            {mode === 'signin'
              ? 'Designed to be deleted.'
              : 'Begin something intentional.'}
          </h1>
          <p className="text-[14px] text-[#525252] mt-2">
            {mode === 'signin'
              ? 'Sign in to see who caught your eye today.'
              : 'Create an account with verified email or Google.'}
          </p>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            onClick={handleGoogleLogin}
            disabled={loading}
            className="mt-8 w-full h-[48px] flex items-center justify-center gap-2.5 rounded-full border border-[#EAE7E2] bg-[#FFFFFF] hover:bg-[#F5F4F2] text-[#1A1A1A] text-[15px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>Continue with Google</span>
          </motion.button>

          <div className="flex items-center gap-3 my-6">
            <div className="h-px flex-1 bg-[#EAE7E2]" />
            <span className="text-[12px] uppercase tracking-wider text-[#8A8A8A]">or</span>
            <div className="h-px flex-1 bg-[#EAE7E2]" />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-[12px] bg-[#F3EDF5] border border-[#D45847]/40 text-[#D45847] text-[13px]">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 p-3 rounded-[12px] bg-[#CBE3DF]/50 border border-[#0E625E]/30 text-[#0E625E] text-[13px]">
              {notice}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex"
                  className="w-full px-3.5 py-3 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] focus:border-[#1A1A1A] focus:bg-[#FFFFFF] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#8A8A8A]"
                />
              </div>
            )}

            <div>
              <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-3 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] focus:border-[#1A1A1A] focus:bg-[#FFFFFF] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#8A8A8A]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#525252] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-3 rounded-[12px] bg-[#F5F4F2] border border-[#EAE7E2] focus:border-[#1A1A1A] focus:bg-[#FFFFFF] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#8A8A8A]"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              disabled={loading}
              className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#511E4A] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </motion.button>
          </form>
        </div>

        <p className="text-center text-[14px] text-[#525252] pt-8">
          {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setError('');
              setNotice('');
            }}
            className="font-semibold text-[#67295F] hover:text-[#511E4A] underline underline-offset-4 cursor-pointer"
          >
            {mode === 'signin' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
