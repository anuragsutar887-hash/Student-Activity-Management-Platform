import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, KeyRound, LoaderCircle, Lock } from 'lucide-react'
import ITPulseLogo from '../../components/layout/ITPulseLogo.jsx'
import { completePasswordResetAsync, validateResetTokenAsync } from '../../services/authService.js'

function uniqueMeta(values) {
  const seen = new Set()
  const out = []
  for (const val of values) {
    const clean = String(val || '').trim()
    if (!clean) continue
    const key = clean.toUpperCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(clean)
  }
  return out.join(' • ')
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''

  const [tokenState, setTokenState] = useState({
    loading: true,
    valid: false,
    record: null,
    error: '',
  })

  useEffect(() => {
    let active = true
    validateResetTokenAsync(token)
      .then((record) => {
        if (!active) return
        setTokenState({ loading: false, valid: true, record, error: '' })
      })
      .catch((err) => {
        if (!active) return
        setTokenState({
          loading: false,
          valid: false,
          record: null,
          error: err?.message || 'Invalid password reset link.',
        })
      })
    return () => {
      active = false
    }
  }, [token])

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(e) {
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
    setSubmitting(true)
    try {
      await completePasswordResetAsync({ token, newPassword })
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not update password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FB] px-4 py-8">
      <Link to="/login" className="mb-6 flex items-center gap-2.5">
        <ITPulseLogo size={38} variant="light" />
        <div>
          <span className="block font-heading text-[18px] font-bold tracking-tight text-[#142B4A] leading-tight">
            ITVERTEX
          </span>
          <span className="block text-[11px] font-medium text-[#64748B]">
            Account Security
          </span>
        </div>
      </Link>

      <div className="w-full max-w-[440px] rounded-[16px] border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_2px_12px_rgba(20,43,74,0.05)]">
        {tokenState.loading ? (
          <div className="space-y-3 py-8 text-center">
            <LoaderCircle className="mx-auto animate-spin text-[#2563EB]" size={28} />
            <p className="text-[13px] font-medium text-[#64748B]">Verifying reset link...</p>
          </div>
        ) : !tokenState.valid ? (
          <div className="space-y-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
              <KeyRound size={24} />
            </span>
            <h1 className="font-heading text-[22px] font-bold text-[#142B4A]">Invalid Reset Link</h1>
            <p className="text-[13px] text-[#DC2626]">{tokenState.error}</p>
            <Link
              to="/login"
              className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#2563EB] px-5 text-[14px] font-semibold text-white hover:bg-[#1D4ED8] transition"
            >
              Back to Sign In
            </Link>
          </div>
        ) : done ? (
          <div className="space-y-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#0F9D8A]">
              <CheckCircle2 size={26} />
            </span>
            <h1 className="font-heading text-[22px] font-bold text-[#142B4A]">Password Updated</h1>
            <p className="text-[13px] text-[#64748B]">
              <strong className="text-[#142B4A]">{tokenState.record.name || tokenState.record.identifier}</strong>
              {tokenState.record.rollNo ? ` (${tokenState.record.rollNo})` : ''} is now active. Sign in with your new password.
            </p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="flex h-[42px] w-full items-center justify-center rounded-[8px] bg-[#2563EB] text-[14px] font-semibold text-white hover:bg-[#1D4ED8] transition cursor-pointer"
            >
              Continue to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <h1 className="font-heading text-[24px] font-bold text-[#142B4A]">
                {tokenState.record.purpose === 'forgot_password' ? 'Reset Your Password' : 'Set Your Password'}
              </h1>
              <p className="mt-1 text-[12px] font-mono text-[#64748B]">
                {uniqueMeta([
                  tokenState.record.name,
                  tokenState.record.rollNo,
                  tokenState.record.identifier,
                  tokenState.record.personalEmail,
                ])}
              </p>
            </div>

            {error && (
              <div role="alert" className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="new-password" className="saas-label">
                New Password <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="new-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="saas-input pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#142B4A] cursor-pointer"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="saas-label">
                Confirm Password <span className="text-[#DC2626]">*</span>
              </label>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="confirm-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="saas-input pl-10 pr-4"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-[42px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#2563EB] text-[14px] font-semibold text-white hover:bg-[#1D4ED8] transition disabled:opacity-70 cursor-pointer"
            >
              {submitting ? <LoaderCircle size={17} className="animate-spin" /> : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
