/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Card, HouseRules, PlayedPlayCard, Player, PlayerId } from '../types/cribbage';
import { PlayingCard } from './PlayingCard';

interface PeggingPlayTableProps {
  currentSequence: PlayedPlayCard[];
  allPlayedCards: PlayedPlayCard[];
  starterCard: Card | null;
  currentTurn: PlayerId;
  player1: Player;
  player2: Player;
  dealer: PlayerId;
  runningTotal: number;
  peggingLimit: number;
  rules: HouseRules;
  canPlayAnyCard: boolean;
  onDropCard: (card: Card) => void;
  onCallGo: () => void;
  lastAnnouncement: string | null;
}

export const PeggingPlayTable: React.FC<PeggingPlayTableProps> = ({
  currentSequence,
  starterCard,
  currentTurn,
  player1,
  player2,
  dealer,
  runningTotal,
  peggingLimit,
  canPlayAnyCard,
  onDropCard,
  onCallGo,
  lastAnnouncement,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const activePlayer = currentTurn === 'p1' ? player1 : player2;
  const dealerPlayer = dealer === 'p1' ? player1 : player2;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      const cardData = e.dataTransfer.getData('application/json');
      if (cardData) {
        const card: Card = JSON.parse(cardData);
        onDropCard(card);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full rounded-2xl p-3 sm:p-4 transition-all duration-200 border-2 shadow-inner select-none ${
        isDragOver
          ? 'bg-emerald-950/90 border-emerald-400 ring-4 ring-emerald-500/30'
          : 'bg-[#0f2e1d] border-[#1e4d32]'
      }`}
      style={{
        backgroundImage: 'radial-gradient(ellipse at 50% 50%, #153e28 0%, #0c2417 100%)',
      }}
    >
      {/* Felt Texture subtle pattern */}
      <div className="absolute inset-0 rounded-2xl opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:12px_12px] pointer-events-none" />

      {/* Top Header: Turn Status & Dealer Badge */}
      <div className="relative flex items-center justify-between gap-2 mb-2 pb-2 border-b border-emerald-800/60">
        <div className="flex items-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              currentTurn === 'p1' ? 'bg-amber-400' : 'bg-sky-400'
            } animate-ping`}
          />
          <span className="text-xs sm:text-sm font-semibold text-emerald-100">
            {activePlayer.name}&apos;s Turn to Play
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-emerald-300/80 font-mono">
          <span>Dealer:</span>
          <span className="font-semibold text-amber-200">{dealerPlayer.name}</span>
          <span className="text-[10px] bg-emerald-900/80 px-1.5 py-0.5 rounded border border-emerald-700/60 text-emerald-200">
            Crib
          </span>
        </div>
      </div>

      {/* Main Play Arena: Cut Starter Card & Running Count Dial */}
      <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 my-2">
        {/* Starter Cut Card */}
        <div className="flex items-center gap-3">
          {starterCard ? (
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/80 mb-1">
                Starter (Cut)
              </span>
              <div className="relative transform hover:scale-105 transition-transform">
                <PlayingCard card={starterCard} size="sm" />
                {starterCard.rank === 11 && (
                  <span className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-full shadow-md">
                    Heels! +2
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="w-12 h-16 rounded-md border border-dashed border-emerald-700 flex items-center justify-center text-[10px] text-emerald-400/60">
              Cut
            </div>
          )}

          {/* Running Count Badge */}
          <div className="flex flex-col items-center bg-[#091a10] px-4 py-2.5 rounded-xl border border-emerald-700/60 shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/80">
              Count / {peggingLimit}
            </span>
            <div className="flex items-baseline gap-1 my-0.5">
              <span
                className={`text-3xl sm:text-4xl font-black font-mono tabular-nums ${
                  runningTotal === 15
                    ? 'text-amber-300 animate-bounce'
                    : runningTotal === peggingLimit
                    ? 'text-emerald-400'
                    : 'text-white'
                }`}
              >
                {runningTotal}
              </span>
              <span className="text-xs font-mono text-emerald-500">/{peggingLimit}</span>
            </div>

            {/* Progress bar to 31 */}
            <div className="w-24 h-1.5 bg-emerald-950 rounded-full overflow-hidden border border-emerald-800">
              <div
                className={`h-full transition-all duration-300 ${
                  runningTotal === 15
                    ? 'bg-amber-400'
                    : runningTotal === peggingLimit
                    ? 'bg-emerald-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, (runningTotal / peggingLimit) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center Live Announcement or Drag Prompt */}
        <div className="flex-1 flex flex-col items-center justify-center text-center px-2">
          {lastAnnouncement ? (
            <div className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-bold animate-pulse">
              {lastAnnouncement}
            </div>
          ) : (
            <div className="text-[11px] sm:text-xs text-emerald-300/70 italic flex items-center gap-1.5">
              <span>Drag or tap a card to play onto felt</span>
            </div>
          )}

          {/* GO Button if player cannot play */}
          {!canPlayAnyCard && (
            <button
              onClick={onCallGo}
              className="mt-2 px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 active:scale-95 text-slate-950 font-bold text-xs sm:text-sm rounded-lg shadow-lg border border-amber-300 transition-all flex items-center gap-1.5"
            >
              <span>Say &quot;GO!&quot;</span>
              <span className="text-[10px] opacity-80">(Cannot play ≤ {peggingLimit})</span>
            </button>
          )}
        </div>
      </div>

      {/* Played Sequence Cards Trail */}
      <div className="mt-3 pt-2 border-t border-emerald-800/40">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400/70">
            Current Sequence ({currentSequence.length} played)
          </span>
          {currentSequence.length > 0 && (
            <span className="text-[10px] font-mono text-emerald-400/60">
              Last: +{currentSequence[currentSequence.length - 1].card.value} (Total {runningTotal})
            </span>
          )}
        </div>

        {currentSequence.length === 0 ? (
          <div className="h-16 rounded-lg border border-dashed border-emerald-800/50 flex items-center justify-center text-emerald-400/50 text-xs italic">
            Waiting for {activePlayer.name} to lead a card...
          </div>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-thin">
            {currentSequence.map((item, idx) => {
              const playedByP1 = item.playedBy === 'p1';
              return (
                <div key={`played_${idx}_${item.card.id}`} className="flex flex-col items-center shrink-0">
                  <div className="relative">
                    <PlayingCard card={item.card} size="sm" />
                    {/* Player Indicator Tag */}
                    <div
                      className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border border-black/40 flex items-center justify-center text-[8px] font-bold text-slate-900 ${
                        playedByP1 ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                      title={`Played by ${playedByP1 ? player1.name : player2.name}`}
                    >
                      {playedByP1 ? '1' : '2'}
                    </div>
                  </div>
                  <span className="text-[9px] font-mono font-bold text-emerald-300 mt-0.5">
                    ={item.runningTotal}
                  </span>
                  {item.pointsEarned > 0 && (
                    <span className="text-[8px] font-bold text-amber-300 whitespace-nowrap">
                      +{item.pointsEarned}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
