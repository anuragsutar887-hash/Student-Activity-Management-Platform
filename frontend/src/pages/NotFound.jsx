import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FB] px-5">
      <section className="w-full max-w-md rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_2px_12px_rgba(20,43,74,0.05)]">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
          <Compass size={28} strokeWidth={1.8} />
        </span>
        <p className="mt-5 text-[13px] font-semibold text-[#2563EB]">404 Error</p>
        <h1 className="mt-1 font-heading text-[22px] font-bold text-[#142B4A]">Page Not Found</h1>
        <p className="mt-2 text-[14px] text-[#64748B]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-[8px] bg-[#2563EB] px-5 text-[14px] font-semibold text-white transition hover:bg-[#1D4ED8]"
        >
          Back to Home
        </Link>
      </section>
    </main>
  )
}
