/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Player } from '../types/cribbage';

interface GameOverModalProps {
  winner: Player;
  loser: Player;
  winnerScore: number;
  loserScore: number;
  targetScore: number;
  skunkLine: number;
  onRematch: () => void;
  onOpenRules: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  winner,
  loser,
  winnerScore,
  loserScore,
  targetScore,
  skunkLine,
  onRematch,
  onOpenRules,
}) => {
  const isSkunked = loserScore < skunkLine;
  const isDoubleSkunked = loserScore < Math.floor(skunkLine * 0.66);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none">
      <div className="relative w-full max-w-md bg-[#191511] border-2 border-amber-500 rounded-3xl p-6 shadow-2xl text-center text-amber-50 flex flex-col items-center">
        {/* Trophy Crest */}
        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-600 to-amber-300 flex items-center justify-center text-4xl shadow-xl shadow-amber-500/20 mb-3 border-2 border-amber-200">
          🏆
        </div>

        <span className="text-xs font-mono uppercase tracking-widest text-amber-400 font-bold mb-1">
          Pegged Out · Target Reached
        </span>

        <h1 className="text-2xl sm:text-3xl font-black text-amber-100 mb-1">
          {winner.name} Wins!
        </h1>

        {/* Skunk Badge */}
        {isDoubleSkunked ? (
          <div className="my-2 px-3 py-1 bg-red-950/80 border border-red-500 text-red-200 rounded-full text-xs font-bold uppercase tracking-wider animate-bounce">
            🦨 Double Skunk! ({loser.name} under {Math.floor(skunkLine * 0.66)})
          </div>
        ) : isSkunked ? (
          <div className="my-2 px-3 py-1 bg-rose-950/80 border border-rose-500 text-rose-200 rounded-full text-xs font-bold uppercase tracking-wider">
            🦨 Skunked! ({loser.name} failed to reach {skunkLine})
          </div>
        ) : null}

        {/* Final Board Standing */}
        <div className="w-full my-4 bg-[#231b14] rounded-2xl p-4 border border-[#3e2c1e] text-left">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400/80 mb-2">
            Final Match Pegging Score:
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-[#3e2c1e]">
            <span className="font-bold text-amber-200 text-sm flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              {winner.name}
            </span>
            <span className="font-mono font-black text-lg text-amber-300">
              {winnerScore} / {targetScore}
            </span>
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="font-bold text-sky-200 text-sm flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-sky-400" />
              {loser.name}
            </span>
            <span className="font-mono font-bold text-base text-stone-300">
              {loserScore} / {targetScore}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-2 mt-2">
          <button
            onClick={onRematch}
            className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-slate-950 font-black text-sm shadow-xl border border-amber-300 transition-transform"
          >
            Play Rematch (Swap Dealer)
          </button>
          <button
            onClick={onOpenRules}
            className="w-full py-2.5 px-4 rounded-xl bg-[#2b2118] hover:bg-[#382b20] active:scale-95 text-amber-200 font-semibold text-xs border border-[#443223] transition-colors"
          >
            Tweak House Rules &amp; Play
          </button>
        </div>
      </div>
    </div>
  );
};
