import { useState } from 'react';
import { authClient } from '../lib/auth-client';

export default function AuthScreen() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
    <div className="max-w-[430px] mx-auto min-h-screen bg-[#FFFEFD] border-x border-[#E8E5E0] flex flex-col justify-between px-6 py-10">
      <div>
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7A7A7A]">
          Kindred
        </p>
        <h1 className="font-serif text-[32px] leading-[1.18] tracking-[-0.015em] text-[#1A1A1A] mt-3">
          {mode === 'signin'
            ? 'Designed to be deleted.'
            : 'Begin something intentional.'}
        </h1>
        <p className="text-[14px] text-[#484848] mt-2">
          {mode === 'signin'
            ? 'Sign in to see who caught your eye today.'
            : 'Create an account with verified email or Google.'}
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mt-8 w-full h-[48px] flex items-center justify-center gap-2.5 rounded-full border border-[#E6E2DC] bg-[#FFFEFD] hover:bg-[#F7F5F2] text-[#1A1A1A] text-[15px] font-semibold transition duration-150 cursor-pointer disabled:opacity-50"
        >
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 my-6">
          <div className="h-px flex-1 bg-[#E6E2DC]" />
          <span className="text-[12px] uppercase tracking-wider text-[#7A7A7A]">or</span>
          <div className="h-px flex-1 bg-[#E6E2DC]" />
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[12px] bg-[#F4ECF3] border border-[#D45847]/40 text-[#D45847] text-[13px]">
            {error}
          </div>
        )}

        {notice && (
          <div className="mb-4 p-3 rounded-[12px] bg-[#F4ECF3] border border-[#097270]/30 text-[#097270] text-[13px]">
            {notice}
          </div>
        )}

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
                First Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                className="w-full px-3.5 py-3 rounded-[12px] bg-[#EFECE8] border border-transparent focus:border-[#1A1A1A] focus:bg-[#FFFEFD] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#7A7A7A]"
              />
            </div>
          )}

          <div>
            <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-3 rounded-[12px] bg-[#EFECE8] border border-transparent focus:border-[#1A1A1A] focus:bg-[#FFFEFD] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#7A7A7A]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#484848] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full px-3.5 py-3 rounded-[12px] bg-[#EFECE8] border border-transparent focus:border-[#1A1A1A] focus:bg-[#FFFEFD] focus:outline-none text-[15px] text-[#1A1A1A] placeholder:text-[#7A7A7A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[48px] rounded-full bg-[#67295F] hover:bg-[#521F4B] active:scale-[0.99] text-[#FFFEFD] text-[15px] font-semibold transition duration-150 cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>

      <p className="text-center text-[14px] text-[#484848] pt-8">
        {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError('');
            setNotice('');
          }}
          className="font-semibold text-[#67295F] hover:text-[#521F4B] underline underline-offset-4 cursor-pointer"
        >
          {mode === 'signin' ? 'Create an account' : 'Sign in'}
        </button>
      </p>
    </div>
  );
}
