/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Player } from '../types/cribbage';

interface PassPhoneShieldProps {
  nextPlayer: Player;
  actionMessage: string;
  onReveal: () => void;
}

export const PassPhoneShield: React.FC<PassPhoneShieldProps> = ({
  nextPlayer,
  actionMessage,
  onReveal,
}) => {
  return (
    <div className="w-full bg-[#14120e] border-2 border-amber-900/50 rounded-2xl p-6 shadow-2xl flex flex-col items-center justify-center text-center select-none min-h-[320px]">
      <div className="w-16 h-16 rounded-full bg-amber-950 border-2 border-amber-500/60 flex items-center justify-center text-2xl shadow-inner mb-4">
        📱
      </div>

      <span className="text-xs font-mono uppercase tracking-widest text-amber-400/80 mb-1">
        Pass &amp; Play · Secret Hand
      </span>

      <h2 className="text-xl sm:text-2xl font-black text-amber-100 mb-2">
        Pass phone to {nextPlayer.name}
      </h2>

      <p className="text-xs sm:text-sm text-stone-300 max-w-sm mb-6 leading-relaxed">
        {actionMessage}. Keep the screen angled away to prevent peeking at secret cards!
      </p>

      <button
        onClick={onReveal}
        className="w-full max-w-xs py-3 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-slate-950 font-black text-sm shadow-xl border border-amber-300 transition-transform flex items-center justify-center gap-2"
      >
        <span>I am {nextPlayer.name} · Reveal Hand</span>
        <span>→</span>
      </button>

      <span className="text-[10px] text-stone-500 mt-4">
        Tip: Switch to Side-by-Side or vs AI in settings anytime
      </span>
    </div>
  );
};
