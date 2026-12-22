import { Component } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, RotateCcw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled runtime error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#F5F7FB] px-5 py-10">
          <section
            role="alert"
            className="w-full max-w-lg rounded-[16px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_12px_40px_rgba(20,43,74,0.08)]"
          >
            <span className="mx-auto mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
              <CircleAlert size={30} />
            </span>
            <h1 className="font-heading text-[22px] font-bold text-[#142B4A]">Something went wrong</h1>
            <p className="mt-2 text-[14px] text-[#64748B]">
              {this.state.error?.message || 'This page could not be displayed. You can return to the home page and try again.'}
            </p>

            {this.state.error?.stack && (
              <details className="mt-5 text-left">
                <summary className="cursor-pointer text-[12px] font-semibold text-[#64748B] hover:text-[#142B4A]">
                  View technical error details
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-[8px] bg-[#142B4A] p-3 text-[11px] text-[#FEE2E2] font-mono">
                  {this.state.error.stack}
                </pre>
              </details>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#142B4A] hover:bg-[#F8FAFC] transition cursor-pointer"
              >
                <RotateCcw size={16} /> Try Again
              </button>
              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="inline-flex h-10 items-center rounded-[8px] bg-[#2563EB] px-5 text-[14px] font-semibold text-white hover:bg-[#1D4ED8] transition"
              >
                Back to Home
              </Link>
            </div>
          </section>
        </main>
      )
    }
    return this.props.children
  }
}
