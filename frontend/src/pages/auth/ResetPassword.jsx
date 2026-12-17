import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, Moon, Sun } from 'lucide-react'
import ITPulseLogo from '../../components/layout/ITPulseLogo.jsx'
import { useTheme } from '../../context/ThemeContext.jsx'
import { completeFirstTimePasswordReset, validateResetToken } from '../../services/authService.js'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const token = searchParams.get('token') || ''

  const [tokenState] = useState(() => {
    try {
      return { valid: true, record: validateResetToken(token), error: '' }
    } catch (err) {
      return { valid: false, record: null, error: err.message }
    }
  })

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    try {
      completeFirstTimePasswordReset({ token, newPassword })
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not update password.')
    }
  }

  return (
    <main className="min-h-screen flex flex-col justify-between bg-[var(--app-background)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link to="/login" className="flex items-center gap-2">
          <ITPulseLogo size={32} />
          <span className="font-extrabold tracking-wider text-sm text-slate-900 dark:text-white">IT VERTEX</span>
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="rounded-full border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#121524] p-2 text-slate-600 dark:text-slate-300"
        >
          {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
        </button>
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-3xl border border-slate-200 dark:border-[#202538] bg-white dark:bg-[#111420] p-6 sm:p-8 shadow-2xl">
        {!tokenState.valid ? (
          <div className="text-center space-y-4">
            <KeyRound className="mx-auto text-rose-500" size={32} />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Invalid Reset Link</h1>
            <p className="text-xs text-rose-600 dark:text-rose-400">{tokenState.error}</p>
            <Link
              to="/login"
              className="inline-flex rounded-xl bg-[#f5b544] px-5 py-2.5 text-xs font-bold text-[#090b10]"
            >
              Back to Sign In
            </Link>
          </div>
        ) : done ? (
          <div className="text-center space-y-4">
            <CheckCircle2 className="mx-auto text-emerald-500" size={36} />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Password Updated</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <strong>{tokenState.record.name || tokenState.record.identifier}</strong>
              {tokenState.record.rollNo ? ` (${tokenState.record.rollNo})` : ''} is now active. Sign in with your new password.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full rounded-xl bg-[#f5b544] py-3 text-sm font-bold text-[#090b10] hover:bg-[#e5a83b]"
            >
              Continue to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {tokenState.record.purpose === 'forgot_password' ? 'Reset Your Password' : 'Set Your Password'}
              </h1>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                {[tokenState.record.name, tokenState.record.rollNo, tokenState.record.identifier, tokenState.record.personalEmail]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                New Password *
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#141828] pl-10 pr-10 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 dark:border-[#232940] bg-white dark:bg-[#141828] pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#f5b544] py-3 text-sm font-bold text-[#090b10] hover:bg-[#e5a83b] transition"
            >
              Update Password
            </button>
          </form>
        )}
      </div>

      <div className="h-2" />
    </main>
  )
}
