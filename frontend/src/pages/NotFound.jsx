import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-5">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
          <Compass size={26} />
        </span>
        <p className="mt-5 text-sm font-semibold text-indigo-700 dark:text-indigo-400">404</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Page Not Found</h1>
        <Link to="/login" className="mt-6 inline-flex items-center justify-center rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800">
          Home
        </Link>
      </section>
    </main>
  )
}
