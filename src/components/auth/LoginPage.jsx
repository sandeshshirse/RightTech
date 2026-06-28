import { useAuth } from '../../hooks/useAuth'

export default function LoginPage() {
  const { login, error } = useAuth()

  return (
    <div className="min-h-screen bg-brand-black grid-bg flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1 mb-4">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" fill="#111111"/>
              {/* Mini gear */}
              <circle cx="16" cy="18" r="8" stroke="#3A3A3A" strokeWidth="2.5" fill="none"/>
              {[0,45,90,135,180,225,270,315].map((a, i) => (
                <rect key={i} x="14" y="7" width="4" height="3" fill="#3A3A3A"
                  style={{ transformOrigin: '16px 18px', transform: `rotate(${a}deg)` }}/>
              ))}
              {/* RT text */}
              <text x="6" y="44" fontFamily="Arial Black" fontWeight="900" fontSize="16" fill="#F5F5F5">RT</text>
            </svg>
          </div>
          <h1 className="font-display font-800 text-3xl tracking-widest uppercase text-brand-white">
            RIGHT TECH<span className="text-brand-accent">.</span>
          </h1>
          <p className="font-mono text-xs text-brand-gray-400 tracking-widest uppercase mt-1">
            Solutions — Admin Portal
          </p>
        </div>

        {/* Login card */}
        <div className="card border-brand-gray-700">
          <p className="eyebrow mb-6">Secure Access</p>
          <p className="text-brand-gray-200 text-sm mb-6 leading-relaxed">
            This portal is private. Sign in with the authorized Google account to continue.
          </p>

          {error && (
            <div className="bg-red-950 border border-red-800 text-red-300 text-xs font-mono px-4 py-3 mb-4">
              {error}
            </div>
          )}

          <button
            onClick={login}
            className="w-full flex items-center justify-center gap-3 bg-brand-gray-700 border border-brand-gray-600
                       hover:border-brand-accent text-brand-white text-sm font-body py-3 px-4
                       transition-colors duration-200 cursor-pointer"
          >
            {/* Google icon */}
            <svg width="18" height="18" viewBox="0 0 18 18">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
              <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>

          <p className="text-brand-gray-400 text-xs text-center mt-4 font-mono">
            Founder: Dnyanoba Shirse
          </p>
        </div>

        <p className="text-brand-gray-600 text-xs text-center mt-6 font-mono">
          © 2024 Right Tech Solutions. All rights reserved.
        </p>
      </div>
    </div>
  )
}
