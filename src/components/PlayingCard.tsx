/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Card } from '../types/cribbage';
import { getRankLabel } from '../utils/cribbageScore';

interface PlayingCardProps {
  card: Card;
  faceDown?: boolean;
  selected?: boolean;
  disabled?: boolean;
  highlighted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: React.TouchEvent<HTMLDivElement>) => void;
  className?: string;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  disabled = false,
  highlighted = false,
  size = 'md',
  onClick,
  onDragStart,
  onTouchStart,
  className = '',
}) => {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const rankLabel = getRankLabel(card.rank);

  const getSuitIcon = () => {
    switch (card.suit) {
      case 'spades':
        return '♠';
      case 'hearts':
        return '♥';
      case 'diamonds':
        return '♦';
      case 'clubs':
        return '♣';
    }
  };

  // Size dimensional classes
  const sizeClasses = {
    sm: 'w-12 h-16 text-xs rounded-md',
    md: 'w-16 h-24 sm:w-20 sm:h-28 text-sm sm:text-base rounded-lg',
    lg: 'w-20 h-30 sm:w-24 sm:h-36 text-base sm:text-lg rounded-xl',
  }[size];

  if (faceDown) {
    return (
      <div
        className={`relative ${sizeClasses} select-none border-2 border-amber-950/80 shadow-md transition-transform duration-200 overflow-hidden flex items-center justify-center bg-gradient-to-br from-red-900 via-rose-950 to-red-950 ${className}`}
        style={{ touchAction: 'none' }}
      >
        {/* Vintage ornate crosshatch card back */}
        <div className="absolute inset-1 border border-amber-400/40 rounded flex items-center justify-center">
          <div className="w-full h-full opacity-25 bg-[radial-gradient(#ffd166_1px,transparent_1px)] [background-size:6px_6px]" />
          <div className="absolute w-6 h-6 rounded-full border border-amber-400/60 flex items-center justify-center text-amber-200/80 text-[10px] font-serif">
            ⚜
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      draggable={!disabled && !!onDragStart}
      onDragStart={onDragStart}
      onTouchStart={onTouchStart}
      onClick={!disabled ? onClick : undefined}
      className={`relative ${sizeClasses} select-none bg-stone-50 border transition-all duration-150 cursor-pointer overflow-hidden flex flex-col justify-between p-1 sm:p-1.5 shadow-md ${
        isRed ? 'text-rose-600' : 'text-slate-900'
      } ${
        disabled
          ? 'opacity-40 grayscale-[40%] cursor-not-allowed border-slate-300'
          : selected
          ? 'ring-3 ring-amber-400 -translate-y-2.5 shadow-xl border-amber-500 scale-[1.03] z-10'
          : highlighted
          ? 'ring-2 ring-emerald-500 bg-emerald-50/80 border-emerald-400 -translate-y-1'
          : 'border-stone-300 hover:-translate-y-1 hover:shadow-lg active:scale-95'
      } ${className}`}
      style={{ touchAction: 'manipulation' }}
    >
      {/* Top Left Rank & Suit */}
      <div className="flex flex-col items-center leading-none self-start">
        <span className="font-bold tracking-tighter font-sans">{rankLabel}</span>
        <span className="text-[11px] sm:text-xs -mt-0.5">{getSuitIcon()}</span>
      </div>

      {/* Center Art / Pip / Court Crest */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {card.rank === 1 ? (
          <span className="text-2xl sm:text-4xl opacity-90">{getSuitIcon()}</span>
        ) : card.rank >= 11 ? (
          <div className="flex flex-col items-center justify-center">
            <span className="text-xl sm:text-2xl opacity-80">
              {card.rank === 11 ? '⚔️' : card.rank === 12 ? '👑' : '⚜️'}
            </span>
            <span className="text-[9px] font-serif uppercase tracking-widest opacity-60">
              {card.rank === 11 ? 'Jack' : card.rank === 12 ? 'Queen' : 'King'}
            </span>
          </div>
        ) : (
          <span className="text-xl sm:text-3xl opacity-80">{getSuitIcon()}</span>
        )}
      </div>

      {/* Bottom Right Inverted Rank & Suit */}
      <div className="flex flex-col items-center leading-none self-end rotate-180">
        <span className="font-bold tracking-tighter font-sans">{rankLabel}</span>
        <span className="text-[11px] sm:text-xs -mt-0.5">{getSuitIcon()}</span>
      </div>

      {/* Pegging value badge if small */}
      <div className="absolute bottom-0.5 left-0.5 px-1 py-0.2 rounded text-[8px] font-mono text-stone-500/80 bg-stone-200/60 hidden sm:block">
        v:{card.value}
      </div>
    </div>
  );
};
