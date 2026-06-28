import { useEffect, useState } from 'react'

export default function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState(0)
  const [videoError, setVideoError] = useState(false)

  useEffect(() => {
    // Phase 1: show content immediately
    const t1 = setTimeout(() => setPhase(1), 100)
    const t2 = setTimeout(() => setPhase(2), 800)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  function handleVideoEnd() {
    setPhase(3)
    setTimeout(() => onDone(), 600)
  }

  function handleVideoError() {
    // If video fails to load, fall back to timer-based splash
    setVideoError(true)
    const t3 = setTimeout(() => setPhase(3), 2000)
    const t4 = setTimeout(() => onDone(), 2600)
    return () => { clearTimeout(t3); clearTimeout(t4) }
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-brand-black grid-bg flex flex-col items-center justify-center
        transition-opacity duration-600 ${phase === 3 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {/* Video or fallback logo */}
      <div className={`transition-all duration-700 ${phase >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
        {!videoError ? (
          <video
            autoPlay
            muted
            playsInline
            onEnded={handleVideoEnd}
            onError={handleVideoError}
            className="w-72 h-72 object-contain"
          >
            <source src="/intro.mp4" type="video/mp4" />
          </video>
        ) : (
          // Fallback: simple RT text logo if no video
          <div className="w-40 h-40 border-2 border-brand-accent flex items-center justify-center">
            <span className="font-display font-extrabold text-6xl text-brand-white">RT</span>
          </div>
        )}
      </div>

      {/* Company name */}
      <div className={`mt-6 text-center transition-all duration-700 delay-100
        ${phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        <h1 className="font-display font-extrabold text-5xl tracking-[0.15em] uppercase text-brand-white">
          RIGHT TECH ENGGINEERING 
        </h1>
        <h1 className="font-display font-extrabold text-5xl tracking-[0.15em] uppercase text-brand-white">
          SOLUTIONS<span className="text-brand-accent">.</span>
        </h1>
      </div>

      {/* Tagline */}
      <div className={`mt-4 transition-all duration-500 delay-200
        ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
        <div className="flex items-center gap-3">
          <div className="h-px w-8 bg-brand-accent" />
          <span className="font-mono text-xs text-brand-accent tracking-[0.3em] uppercase">
            3D Automobile Designs
          </span>
          <div className="h-px w-8 bg-brand-accent" />
        </div>
      </div>

      {/* Loading bar — only shows when no video */}
      {videoError && (
        <div className="mt-10 w-40 h-px bg-brand-gray-700 overflow-hidden">
          <div
            className="h-full bg-brand-accent"
            style={{ width: phase >= 2 ? '100%' : '40%', transition: 'width 1.5s ease-out' }}
          />
        </div>
      )}
    </div>
  )
}
