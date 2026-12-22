import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} })

export function ThemeProvider({ children }) {
  // Keep enterprise light SaaS palette as the active visual identity.
  const [theme] = useState('light')

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark')
    try {
      localStorage.setItem('itpulse-theme', 'light')
    } catch {
      /* ignore */
    }
  }, [theme])

  function toggleTheme() {
    // Preserved API for compatibility with existing components.
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext)
}
