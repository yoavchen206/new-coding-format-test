'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)

  const handleGoogleSignIn = async () => {
    setLoading(true)
    await signIn('google', { callbackUrl: '/dashboard' })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">✨</div>
          <h1 className="text-3xl font-bold text-purple-700">SpendSpark</h1>
          <p className="text-gray-500 text-sm mt-1">Track smart, spend wise</p>
        </div>

        {/* Hero */}
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2 leading-tight">
            Know where it went. Actually.
          </h2>
          <p className="text-gray-500 mb-6">
            The expense tracker that finally gets how Gen Z spends. Gamified, visual, and social.
          </p>

          {/* Value props */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[
              { emoji: '🚀', label: 'See It Instantly' },
              { emoji: '🏅', label: 'Feel Rewarded' },
              { emoji: '👫', label: 'Stay Social' },
            ].map((item) => (
              <div key={item.label} className="text-center p-3 bg-purple-50 rounded-2xl">
                <div className="text-2xl mb-1">{item.emoji}</div>
                <p className="text-xs font-medium text-purple-700">{item.label}</p>
              </div>
            ))}
          </div>

          {/* Sign-in buttons */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-2xl hover:bg-gray-50 hover:border-purple-300 transition-all duration-200 mb-3 disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            {loading ? 'Signing in...' : 'Continue with Google'}
          </button>

          <button
            disabled
            className="w-full flex items-center justify-center gap-3 bg-black text-white font-semibold py-3 px-6 rounded-2xl opacity-60 cursor-not-allowed mb-4"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" xmlns="http://www.w3.org/2000/svg">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
            </svg>
            Continue with Apple
          </button>

          <p className="text-center text-xs text-gray-400">
            By signing up, you agree to our{' '}
            <a href="#" className="text-purple-600 underline">Privacy Policy</a>
          </p>
        </div>

        <p className="text-center text-sm text-gray-500">
          Join 10,000+ students tracking smarter 📊
        </p>
      </div>
    </div>
  )
}
