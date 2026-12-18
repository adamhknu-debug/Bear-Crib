/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Card, HouseRules, Player, PlayerId } from '../types/cribbage';
import { PlayingCard } from './PlayingCard';

interface DiscardPhaseProps {
  activePlayer: Player;
  dealer: PlayerId;
  cards: Card[];
  selectedCards: Card[];
  rules: HouseRules;
  onToggleSelectCard: (card: Card) => void;
  onDropToCrib: (card: Card) => void;
  onConfirmDiscards: () => void;
}

export const DiscardPhase: React.FC<DiscardPhaseProps> = ({
  activePlayer,
  dealer,
  cards,
  selectedCards,
  rules,
  onToggleSelectCard,
  onDropToCrib,
  onConfirmDiscards,
}) => {
  const [isCribDragOver, setIsCribDragOver] = useState(false);

  const neededDiscards = rules.cardsToCrib;
  const isDealer = activePlayer.id === dealer;
  const canConfirm = selectedCards.length === neededDiscards;

  const handleCribDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsCribDragOver(true);
  };

  const handleCribDragLeave = () => {
    setIsCribDragOver(false);
  };

  const handleCribDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsCribDragOver(false);
    try {
      const data = e.dataTransfer.getData('application/json');
      if (data) {
        const card: Card = JSON.parse(data);
        onDropToCrib(card);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full bg-[#181a17] border-2 border-[#333d32] rounded-2xl p-3 sm:p-4 shadow-xl select-none text-emerald-50">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#314032] pb-2 mb-3">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            Discard to Crib Phase
          </span>
          <h2 className="text-sm sm:text-base font-bold text-amber-200">
            {activePlayer.name}&apos;s Turn: Select {neededDiscards} card{neededDiscards > 1 ? 's' : ''}
          </h2>
        </div>
        <div className="text-xs font-mono">
          {isDealer ? (
            <span className="bg-amber-950/80 text-amber-300 border border-amber-600/50 px-2 py-0.5 rounded">
              Your Crib (+Points to you later)
            </span>
          ) : (
            <span className="bg-rose-950/80 text-rose-300 border border-rose-600/50 px-2 py-0.5 rounded">
              Opponent&apos;s Crib (Avoid feeding 5s or pairs!)
            </span>
          )}
        </div>
      </div>

      {/* Main Area: Player Cards & Drop Target Crib */}
      <div className="flex flex-col gap-4">
        {/* Crib Drop Box Target */}
        <div
          onDragOver={handleCribDragOver}
          onDragLeave={handleCribDragLeave}
          onDrop={handleCribDrop}
          className={`w-full py-3 px-4 rounded-xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center ${
            isCribDragOver
              ? 'bg-amber-950/60 border-amber-400 ring-2 ring-amber-400/30'
              : selectedCards.length > 0
              ? 'bg-[#1e1c15] border-amber-600/60'
              : 'bg-[#141814] border-stone-700/60'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-amber-400 text-sm">📥</span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-200">
              The Crib Box ({selectedCards.length} / {neededDiscards})
            </span>
          </div>

          {selectedCards.length > 0 ? (
            <div className="flex items-center gap-2 my-1">
              {selectedCards.map((c) => (
                <div key={`crib_sel_${c.id}`} className="relative group">
                  <PlayingCard card={c} size="sm" onClick={() => onToggleSelectCard(c)} />
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center cursor-pointer shadow">
                    ✕
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-stone-400">
              Drag cards here or tap cards below to choose discards
            </span>
          )}
        </div>

        {/* Hand Cards */}
        <div>
          <div className="text-[11px] font-mono text-emerald-300/70 mb-1.5">
            Your Hand ({cards.length} cards):
          </div>
          <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap py-1">
            {cards.map((card) => {
              const isSelected = selectedCards.some((c) => c.id === card.id);
              return (
                <PlayingCard
                  key={card.id}
                  card={card}
                  selected={isSelected}
                  size="md"
                  onClick={() => onToggleSelectCard(card)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/json', JSON.stringify(card));
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2 border-t border-[#314032]">
          <span className="text-xs text-stone-400">
            {canConfirm
              ? 'Ready to proceed'
              : `Select ${neededDiscards - selectedCards.length} more card${
                  neededDiscards - selectedCards.length > 1 ? 's' : ''
                }`}
          </span>
          <button
            disabled={!canConfirm}
            onClick={onConfirmDiscards}
            className={`px-5 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md ${
              canConfirm
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 active:scale-95 cursor-pointer border border-amber-300'
                : 'bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700'
            }`}
          >
            Confirm Discards to Crib →
          </button>
        </div>
      </div>
    </div>
  );
};
