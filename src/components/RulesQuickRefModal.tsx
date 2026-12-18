/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { HouseRules } from '../types/cribbage';

interface RulesQuickRefModalProps {
  isOpen: boolean;
  onClose: () => void;
  rules: HouseRules;
}

export const RulesQuickRefModal: React.FC<RulesQuickRefModalProps> = ({
  isOpen,
  onClose,
  rules,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg bg-[#181512] border-2 border-amber-800/80 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-amber-50">
        <div className="px-5 py-4 border-b border-[#3b2a1e] flex items-center justify-between bg-[#221c16]">
          <div className="flex items-center gap-2">
            <span className="text-xl">📖</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-amber-100">
                Cribbage Rules &amp; Play Sequence
              </h2>
              <p className="text-[11px] text-amber-400/70">
                Standard cribbage mechanics and current house variations
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#2e2319] hover:bg-[#403123] text-stone-300 flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs text-stone-200 scrollbar-thin">
          {/* Phase 1: The Deal & Discard */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <h3 className="font-bold text-amber-300 text-sm mb-1">
              1. The Deal &amp; Discard to the Crib
            </h3>
            <p className="text-stone-300 leading-relaxed">
              Each player is dealt {rules.dealHandSize} cards. Each player discards {rules.cardsToCrib} cards into the
              <span className="text-amber-200 font-semibold"> Crib (Kitty)</span>. The Crib belongs to the dealer and will be scored at the end of the round.
            </p>
          </div>

          {/* Phase 2: Starter Cut Card */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <h3 className="font-bold text-amber-300 text-sm mb-1">
              2. The Starter Cut Card (&quot;His Heels&quot;)
            </h3>
            <p className="text-stone-300 leading-relaxed">
              Non-dealer cuts the deck to reveal the starter card. If the cut card is a
              <span className="text-amber-200 font-semibold"> Jack</span>, the dealer immediately pegs
              <span className="text-emerald-400 font-bold"> {rules.hisHeelsPoints} points</span> (&quot;His Heels&quot;).
            </p>
          </div>

          {/* Phase 3: The Play (Pegging) */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <h3 className="font-bold text-amber-300 text-sm mb-1">
              3. The Play (Pegging up to {rules.peggingLimit})
            </h3>
            <ul className="list-disc list-inside space-y-1 text-stone-300">
              <li>Non-dealer plays first card. Running count cannot exceed {rules.peggingLimit}.</li>
              <li>Face cards (J, Q, K) = 10, Aces = 1, number cards = face value.</li>
              <li><strong className="text-amber-200">15 Count:</strong> Peg {rules.fifteenPoints} pts for reaching exactly 15.</li>
              <li><strong className="text-amber-200">{rules.peggingLimit} Count:</strong> Peg {rules.thirtyOnePoints} pts for reaching exactly {rules.peggingLimit}.</li>
              <li><strong className="text-amber-200">Pairs:</strong> 2 of same rank = {rules.pairPoints} pts, 3 = {rules.triplePoints} pts, 4 = {rules.quadPoints} pts.</li>
              <li><strong className="text-amber-200">Runs:</strong> 3+ consecutive ranks in any order (e.g. 7-9-8) = 1 pt per card.</li>
              <li><strong className="text-amber-200">Go / Last Card:</strong> If opponent cannot play, say &quot;Go&quot;. Last card played scores {rules.goPoints} pt.</li>
            </ul>
          </div>

          {/* Phase 4: The Show */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <h3 className="font-bold text-amber-300 text-sm mb-1">
              4. The Show (Scoring Phase)
            </h3>
            <p className="text-stone-300 mb-1.5 leading-relaxed">
              {rules.dealerScoresCribOnly ? (
                <>
                  <span className="text-amber-300 font-bold">House Rule Active: </span>
                  Counting order has only 2 steps:
                  <strong className="text-amber-200"> 1) Non-Dealer&apos;s Hand</strong> →
                  <strong className="text-amber-200"> 2) Dealer&apos;s Crib</strong>.
                  The dealer only scores the Crib, not their played hand! First to reach {rules.targetScore} wins instantly (&quot;pegs out&quot;)!
                </>
              ) : (
                <>
                  Counting order:
                  <strong className="text-amber-200"> 1) Non-Dealer&apos;s Hand</strong> →
                  <strong className="text-amber-200"> 2) Dealer&apos;s Hand</strong> →
                  <strong className="text-amber-200"> 3) Dealer&apos;s Crib</strong>.
                  First to reach {rules.targetScore} wins instantly (&quot;pegs out&quot;)!
                </>
              )}
            </p>
            <div className="grid grid-cols-2 gap-2 mt-2 text-[11px] font-mono">
              <div className="bg-[#17120e] p-2 rounded border border-[#2e2015]">
                <span className="text-amber-300">Fifteens:</span> {rules.fifteenPoints} pts each
              </div>
              <div className="bg-[#17120e] p-2 rounded border border-[#2e2015]">
                <span className="text-amber-300">Pairs:</span> {rules.pairPoints} pts each
              </div>
              <div className="bg-[#17120e] p-2 rounded border border-[#2e2015]">
                <span className="text-amber-300">Runs:</span> 1 pt per card in run
              </div>
              <div className="bg-[#17120e] p-2 rounded border border-[#2e2015]">
                <span className="text-amber-300">Flush:</span> 4 or 5 pts (all same suit)
              </div>
              <div className="bg-[#17120e] p-2 rounded border border-[#2e2015] col-span-2">
                <span className="text-amber-300">His Nobs:</span> {rules.hisNobsPoints} pt for Jack in hand matching cut card suit
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#3b2a1e] flex justify-end bg-[#221c16]">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
