/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Card, HandBreakdown, Player, ScoreItem } from '../types/cribbage';
import { PlayingCard } from './PlayingCard';

interface ShowCountingPhaseProps {
  currentStage: 'non_dealer' | 'dealer' | 'crib';
  handOwner: Player;
  isCrib: boolean;
  cards: Card[];
  starterCard: Card;
  breakdown: HandBreakdown;
  manualScoring: boolean;
  dealerScoresCribOnly?: boolean;
  stepNumber: number;
  totalSteps: number;
  onConfirmScore: (pointsToPeg: number) => void;
  onCallMuggins?: (claimed: number, actual: number) => void;
}

export const ShowCountingPhase: React.FC<ShowCountingPhaseProps> = ({
  handOwner,
  isCrib,
  cards,
  starterCard,
  breakdown,
  manualScoring,
  dealerScoresCribOnly = true,
  stepNumber,
  totalSteps,
  onConfirmScore,
}) => {
  const [activeHighlightItem, setActiveHighlightItem] = useState<ScoreItem | null>(null);
  const [claimedScore, setClaimedScore] = useState<string>('');
  const [manualRevealed, setManualRevealed] = useState(false);

  const highlightedCardIds = new Set(activeHighlightItem ? activeHighlightItem.cardIds : []);

  const handlePegPoints = () => {
    if (manualScoring && !manualRevealed) {
      const claim = parseInt(claimedScore, 10);
      if (isNaN(claim)) return;
      setManualRevealed(true);
      // peg points
      onConfirmScore(claim);
    } else {
      onConfirmScore(breakdown.total);
    }
  };

  return (
    <div className="w-full bg-[#181f19] border-2 border-[#2d4734] rounded-2xl p-4 shadow-xl select-none text-emerald-50">
      {/* Step Indicator & Header Banner */}
      <div className="flex items-center justify-between border-b border-emerald-800/60 pb-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-300 border border-emerald-700/60 font-semibold">
            Count {stepNumber} of {totalSteps}
          </span>
          <span className="font-bold text-sm sm:text-base text-amber-300">
            {handOwner.name}&apos;s {isCrib ? 'Crib (Dealer)' : 'Hand'}
          </span>
        </div>
        <div className="text-xs font-mono font-bold bg-emerald-950 px-2.5 py-1 rounded border border-emerald-700/60 text-emerald-200">
          Score: +{breakdown.total} pts
        </div>
      </div>

      {/* House Rule Notice when dealer only uses crib */}
      {dealerScoresCribOnly && (
        <div className="mb-3 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-600/30 text-[11px] text-amber-200 flex items-center justify-between">
          <span>
            {isCrib
              ? `🎯 Dealer (${handOwner.name}) scores the Crib only — played hand was skipped!`
              : `1️⃣ Non-dealer (${handOwner.name}) scores their played hand first.`}
          </span>
          <span className="text-[10px] font-mono text-amber-400 font-bold uppercase shrink-0 ml-2">
            House Rule Active
          </span>
        </div>
      )}

      {/* Cards Display Row */}
      <div className="flex flex-col items-center justify-center my-3">
        <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
          {cards.map((c) => (
            <PlayingCard
              key={c.id}
              card={c}
              size="md"
              highlighted={highlightedCardIds.has(c.id)}
            />
          ))}

          {/* Cut Card Divider & Starter Card */}
          <div className="flex items-center gap-1.5 pl-2 border-l-2 border-dashed border-emerald-700/80">
            <div className="relative">
              <PlayingCard
                card={starterCard}
                size="md"
                highlighted={highlightedCardIds.has(starterCard.id)}
              />
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 font-bold text-[8px] uppercase tracking-wider px-1 rounded-sm shadow">
                Cut
              </span>
            </div>
          </div>
        </div>

        <span className="text-[11px] text-emerald-400/60 mt-2">
          Tap any combination below to highlight the cards
        </span>
      </div>

      {/* Breakdown Items List */}
      <div className="bg-[#0f1610] rounded-xl p-3 border border-emerald-900/80 max-h-48 overflow-y-auto scrollbar-thin">
        {breakdown.items.length === 0 ? (
          <div className="text-center py-4 text-emerald-400/60 text-xs italic">
            Zero points (19 Hand) - no 15s, pairs, runs, flushes, or nobs.
          </div>
        ) : (
          <div className="space-y-1.5">
            {breakdown.items.map((item) => {
              const isSelected = activeHighlightItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveHighlightItem(isSelected ? null : item)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-emerald-700/60 text-white border border-emerald-400'
                      : 'bg-emerald-950/60 hover:bg-emerald-900/50 text-emerald-200 border border-emerald-800/30'
                  }`}
                >
                  <span className="truncate">{item.description}</span>
                  <span className="font-mono font-bold text-amber-300 ml-2 shrink-0">
                    +{item.points} pts
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Manual Scoring Input (if active) */}
      {manualScoring && !manualRevealed && (
        <div className="mt-3 p-2.5 rounded-xl bg-amber-950/40 border border-amber-600/40 flex items-center justify-between gap-3">
          <div className="text-xs text-amber-200">
            <span className="font-bold">Manual Scoring:</span> Count your hand and enter score
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={claimedScore}
              onChange={(e) => setClaimedScore(e.target.value)}
              placeholder="0"
              className="w-16 px-2 py-1 bg-stone-900 text-amber-300 font-mono text-center font-bold text-sm rounded border border-amber-500/60 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Action CTA Button */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-[11px] text-emerald-400/80">
          Pegs will leap on the wooden board
        </span>
        <button
          onClick={handlePegPoints}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-slate-950 font-bold text-sm shadow-lg shadow-amber-900/30 border border-amber-300 transition-transform flex items-center gap-1.5"
        >
          <span>Peg +{breakdown.total} Points</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
