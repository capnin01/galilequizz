import React from 'react';

export default function SocrativeLogo({ className = '', showText = true, light = true }) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center shadow-md shadow-indigo-500/30 ring-1 ring-white/20">
        {/* Ringed Planet + Star Emblem */}
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="5" />
          <ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-22 12 12)" />
        </svg>
      </div>
      {showText && (
        <span
          className={`text-xl font-extrabold tracking-tight ${
            light
              ? 'bg-gradient-to-r from-white via-cyan-100 to-indigo-200 bg-clip-text text-transparent'
              : 'text-slate-900'
          }`}
        >
          GalileQuizz
        </span>
      )}
    </div>
  );
}
