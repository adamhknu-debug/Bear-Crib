/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';

export interface CheersEvent {
  type: 'nobs' | 'sixty_nine';
  title: string;
  subtitle: string;
}

interface CheersAnimationProps {
  event: CheersEvent | null;
  onDismiss: () => void;
}

export const CheersAnimation: React.FC<CheersAnimationProps> = ({ event, onDismiss }) => {
  const [phase, setPhase] = useState<'enter' | 'clink' | 'celebrate' | 'exit'>('enter');

  useEffect(() => {
    if (!event) return;

    setPhase('enter');
    // Rapid sequence for snappy celebratory feel:
    // 0ms: enter from sides
    // 150ms: clink impact
    const clinkTimer = setTimeout(() => {
      setPhase('clink');
    }, 180);

    // 400ms: celebrate with bubbles & sparkles
    const celebrateTimer = setTimeout(() => {
      setPhase('celebrate');
    }, 450);

    // 2500ms: fade exit
    const exitTimer = setTimeout(() => {
      setPhase('exit');
    }, 2500);

    // 2800ms: remove
    const doneTimer = setTimeout(() => {
      onDismiss();
    }, 2850);

    return () => {
      clearTimeout(clinkTimer);
      clearTimeout(celebrateTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [event, onDismiss]);

  if (!event) return null;

  return (
    <div
      onClick={onDismiss}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none select-none transition-opacity duration-300 ${
        phase === 'exit' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Background warm golden radial aura */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity" />

      {/* Main Celebration Card Container */}
      <div className="relative pointer-events-auto cursor-pointer max-w-sm w-full mx-auto flex flex-col items-center">
        {/* Rising Golden Fizz Bubbles */}
        <div className="absolute -top-16 inset-x-0 h-48 pointer-events-none overflow-hidden flex justify-center">
          {[...Array(14)].map((_, i) => (
            <span
              key={`bubble_${i}`}
              className="absolute w-2.5 h-2.5 rounded-full bg-amber-300/80 shadow-[0_0_8px_rgba(251,191,36,0.8)] animate-bounce"
              style={{
                left: `${35 + (i * 22) % 35}%`,
                animationDuration: `${0.8 + (i % 5) * 0.25}s`,
                animationDelay: `${(i * 0.1)}s`,
                transform: `scale(${0.6 + (i % 4) * 0.25})`,
              }}
            />
          ))}
        </div>

        {/* Animated Clinking Champagne Flutes SVG */}
        <div className="relative w-44 h-36 flex items-center justify-center mb-1">
          {/* Left Champagne Flute */}
          <div
            className={`absolute left-4 top-2 transform transition-transform duration-300 ease-out origin-bottom-right ${
              phase === 'enter'
                ? '-translate-x-12 -rotate-25 opacity-0'
                : phase === 'clink'
                ? 'translate-x-5 rotate-18 scale-110'
                : 'translate-x-3 rotate-12'
            }`}
          >
            <svg width="65" height="110" viewBox="0 0 65 110" fill="none">
              {/* Glass Bowl */}
              <path
                d="M 15 10 Q 15 50 32 60 Q 48 50 48 10 Z"
                fill="rgba(254, 240, 138, 0.25)"
                stroke="#fef08a"
                strokeWidth="2"
              />
              {/* Champagne Liquid with bubbles */}
              <path
                d="M 18 24 Q 24 52 32 58 Q 40 52 45 24 Z"
                fill="url(#champagneGold)"
              />
              {/* Stem & Base */}
              <line x1="32" y1="60" x2="32" y2="98" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
              <ellipse cx="32" cy="100" rx="18" ry="4" fill="rgba(254, 240, 138, 0.4)" stroke="#fef08a" strokeWidth="2" />
              {/* Effervescence dots */}
              <circle cx="30" cy="42" r="1.5" fill="#ffffff" opacity="0.8" />
              <circle cx="34" cy="34" r="1.2" fill="#ffffff" opacity="0.9" />
              <circle cx="27" cy="28" r="1" fill="#ffffff" opacity="0.7" />
            </svg>
          </div>

          {/* Clink Impact Sparkle Stars */}
          {(phase === 'clink' || phase === 'celebrate') && (
            <div className="absolute z-20 flex items-center justify-center animate-ping">
              <span className="text-3xl filter drop-shadow-[0_0_12px_rgba(255,215,0,1)]">
                ✨
              </span>
            </div>
          )}

          {/* Right Champagne Flute */}
          <div
            className={`absolute right-4 top-2 transform transition-transform duration-300 ease-out origin-bottom-left ${
              phase === 'enter'
                ? 'translate-x-12 rotate-25 opacity-0'
                : phase === 'clink'
                ? '-translate-x-5 -rotate-18 scale-110'
                : '-translate-x-3 -rotate-12'
            }`}
          >
            <svg width="65" height="110" viewBox="0 0 65 110" fill="none">
              <defs>
                <linearGradient id="champagneGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="40%" stopColor="#fde047" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
              </defs>
              {/* Glass Bowl */}
              <path
                d="M 15 10 Q 15 50 32 60 Q 48 50 48 10 Z"
                fill="rgba(254, 240, 138, 0.25)"
                stroke="#fef08a"
                strokeWidth="2"
              />
              {/* Champagne Liquid */}
              <path
                d="M 18 24 Q 24 52 32 58 Q 40 52 45 24 Z"
                fill="url(#champagneGold)"
              />
              {/* Stem & Base */}
              <line x1="32" y1="60" x2="32" y2="98" stroke="#fef08a" strokeWidth="2.5" strokeLinecap="round" />
              <ellipse cx="32" cy="100" rx="18" ry="4" fill="rgba(254, 240, 138, 0.4)" stroke="#fef08a" strokeWidth="2" />
              {/* Effervescence dots */}
              <circle cx="33" cy="40" r="1.5" fill="#ffffff" opacity="0.8" />
              <circle cx="29" cy="32" r="1.2" fill="#ffffff" opacity="0.9" />
              <circle cx="36" cy="27" r="1" fill="#ffffff" opacity="0.7" />
            </svg>
          </div>
        </div>

        {/* Celebration Banner Card */}
        <div
          className={`relative px-6 py-4 rounded-3xl bg-gradient-to-b from-[#2a1d12] to-[#17100a] border-2 border-amber-400 shadow-[0_10px_35px_rgba(245,158,11,0.35)] text-center transform transition-all duration-300 ${
            phase === 'enter' ? 'scale-75 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          {/* Top Pill Kicker */}
          <div className="flex items-center justify-center gap-1.5 text-xs font-mono font-bold uppercase tracking-widest text-amber-300 mb-1">
            <span>🍾</span>
            <span>{event.title}</span>
            <span>🍾</span>
          </div>

          {/* Big CHEERS Headline */}
          <h2 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-500 tracking-tight drop-shadow-sm mb-1.5">
            CHEERS! 🥂
          </h2>

          {/* Subtitle Explaining the trigger */}
          <p className="text-xs sm:text-sm font-semibold text-amber-100/90 leading-tight">
            {event.subtitle}
          </p>

          <div className="mt-2 text-[10px] text-amber-400/60 font-mono">
            Tap anywhere to dismiss
          </div>
        </div>
      </div>
    </div>
  );
};
