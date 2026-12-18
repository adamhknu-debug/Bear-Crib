/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DEFAULT_RULES, HouseRules } from '../types/cribbage';

interface HouseRulesModalProps {
  currentRules: HouseRules;
  isOpen: boolean;
  onClose: () => void;
  onSaveRules: (rules: HouseRules) => void;
}

export const HouseRulesModal: React.FC<HouseRulesModalProps> = ({
  currentRules,
  isOpen,
  onClose,
  onSaveRules,
}) => {
  const [rules, setRules] = useState<HouseRules>({ ...currentRules });

  if (!isOpen) return null;

  const handleApplyPreset = (presetName: 'standard' | 'quick61' | 'fiveCard' | 'highRoller') => {
    switch (presetName) {
      case 'standard':
        setRules({ ...DEFAULT_RULES });
        break;
      case 'quick61':
        setRules({
          ...DEFAULT_RULES,
          targetScore: 61,
        });
        break;
      case 'fiveCard':
        setRules({
          ...DEFAULT_RULES,
          targetScore: 61,
          dealHandSize: 5,
          cardsToCrib: 1,
          thirtyOnePoints: 2,
        });
        break;
      case 'highRoller':
        setRules({
          ...DEFAULT_RULES,
          targetScore: 121,
          peggingLimit: 41,
          fifteenPoints: 3,
          thirtyOnePoints: 3,
          hisHeelsPoints: 3,
          hisNobsPoints: 2,
        });
        break;
    }
  };

  const handleSave = () => {
    onSaveRules(rules);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-lg bg-[#191511] border-2 border-amber-800/80 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-amber-50">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#3b2a1e] flex items-center justify-between bg-[#221c16]">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚙️</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-amber-100">
                Custom House Rules
              </h2>
              <p className="text-[11px] text-amber-400/70">
                Customize cribbage rules, scoring values, and deck limits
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

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 scrollbar-thin">
          {/* Quick Presets */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-amber-300/80 mb-2">
              Quick Rule Presets:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => handleApplyPreset('standard')}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  rules.targetScore === 121 && rules.dealHandSize === 6 && rules.peggingLimit === 31
                    ? 'bg-amber-600 text-slate-950 border-amber-300 shadow'
                    : 'bg-[#261f18] text-amber-200 border-[#3d2e20] hover:bg-[#34291f]'
                }`}
              >
                Standard (121)
              </button>
              <button
                onClick={() => handleApplyPreset('quick61')}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  rules.targetScore === 61 && rules.dealHandSize === 6
                    ? 'bg-amber-600 text-slate-950 border-amber-300 shadow'
                    : 'bg-[#261f18] text-amber-200 border-[#3d2e20] hover:bg-[#34291f]'
                }`}
              >
                Short Game (61)
              </button>
              <button
                onClick={() => handleApplyPreset('fiveCard')}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  rules.dealHandSize === 5
                    ? 'bg-amber-600 text-slate-950 border-amber-300 shadow'
                    : 'bg-[#261f18] text-amber-200 border-[#3d2e20] hover:bg-[#34291f]'
                }`}
              >
                5-Card Classic
              </button>
              <button
                onClick={() => handleApplyPreset('highRoller')}
                className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  rules.peggingLimit === 41
                    ? 'bg-amber-600 text-slate-950 border-amber-300 shadow'
                    : 'bg-[#261f18] text-amber-200 border-[#3d2e20] hover:bg-[#34291f]'
                }`}
              >
                High Roller (41)
              </button>
            </div>
          </div>

          {/* Target Score Setting */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-amber-200">
                Winning Target Score:
              </label>
              <span className="text-sm font-mono font-bold text-amber-400">
                {rules.targetScore} points
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              {[61, 91, 121, 151].map((val) => (
                <button
                  key={`score_${val}`}
                  onClick={() => setRules({ ...rules, targetScore: val })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    rules.targetScore === val
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-[#2b2118] text-amber-300 border-[#423122] hover:bg-[#382b20]'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          {/* Hand Deal Size & Crib Discards */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <label className="text-xs font-bold text-amber-200 block mb-2">
              Cards Dealt &amp; Discarded:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setRules({ ...rules, dealHandSize: 6, cardsToCrib: 2 })}
                className={`p-2 rounded-lg text-left text-xs border ${
                  rules.dealHandSize === 6
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                    : 'bg-[#261e16] text-stone-300 border-[#3d2e20]'
                }`}
              >
                <div className="font-bold">Deal 6 · Discard 2</div>
                <div className="text-[10px] opacity-70">Standard North American rules</div>
              </button>
              <button
                onClick={() => setRules({ ...rules, dealHandSize: 5, cardsToCrib: 1 })}
                className={`p-2 rounded-lg text-left text-xs border ${
                  rules.dealHandSize === 5
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                    : 'bg-[#261e16] text-stone-300 border-[#3d2e20]'
                }`}
              >
                <div className="font-bold">Deal 5 · Discard 1</div>
                <div className="text-[10px] opacity-70">Traditional English 5-card</div>
              </button>
            </div>
          </div>

          {/* Pegging Limit */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a]">
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-amber-200">
                Pegging Play Limit:
              </label>
              <span className="text-sm font-mono font-bold text-amber-400">
                {rules.peggingLimit} Max
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[21, 31, 41].map((limit) => (
                <button
                  key={`limit_${limit}`}
                  onClick={() => setRules({ ...rules, peggingLimit: limit })}
                  className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    rules.peggingLimit === limit
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-[#2b2118] text-amber-300 border-[#423122] hover:bg-[#382b20]'
                  }`}
                >
                  {limit === 31 ? '31 (Standard)' : limit === 21 ? '21 (Quick)' : '41 (Marathon)'}
                </button>
              ))}
            </div>
          </div>

          {/* Points Breakdown Tweaks */}
          <div className="bg-[#201913] p-3.5 rounded-xl border border-[#38271a] space-y-3">
            <label className="text-xs font-bold text-amber-200 block">
              Point Values &amp; House Scoring:
            </label>

            {/* 15s Point Value */}
            <div className="flex items-center justify-between text-xs">
              <span>Points for 15s (Fifteen-Two):</span>
              <div className="flex items-center gap-1.5">
                {[2, 3, 4].map((v) => (
                  <button
                    key={`15_v_${v}`}
                    onClick={() => setRules({ ...rules, fifteenPoints: v })}
                    className={`w-7 h-7 rounded text-xs font-mono font-bold border ${
                      rules.fifteenPoints === v
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-[#2b2118] text-amber-200 border-[#3d2e20]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Starter Jack "His Heels" */}
            <div className="flex items-center justify-between text-xs">
              <span>Starter Jack Cut (&quot;His Heels&quot;):</span>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map((v) => (
                  <button
                    key={`heels_v_${v}`}
                    onClick={() => setRules({ ...rules, hisHeelsPoints: v })}
                    className={`w-7 h-7 rounded text-xs font-mono font-bold border ${
                      rules.hisHeelsPoints === v
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-[#2b2118] text-amber-200 border-[#3d2e20]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Hand Jack "His Nobs" */}
            <div className="flex items-center justify-between text-xs">
              <span>Hand Jack matching cut suit (&quot;His Nobs&quot;):</span>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((v) => (
                  <button
                    key={`nobs_v_${v}`}
                    onClick={() => setRules({ ...rules, hisNobsPoints: v })}
                    className={`w-7 h-7 rounded text-xs font-mono font-bold border ${
                      rules.hisNobsPoints === v
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-[#2b2118] text-amber-200 border-[#3d2e20]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Crib Flush Rule */}
            <div className="flex items-center justify-between text-xs pt-1 border-t border-[#2e2015]">
              <span>Crib Flush requires starter card:</span>
              <button
                onClick={() => setRules({ ...rules, cribFlushNeedsCut: !rules.cribFlushNeedsCut })}
                className={`px-2 py-1 rounded text-[11px] font-bold border ${
                  rules.cribFlushNeedsCut
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-600/60'
                    : 'bg-stone-800 text-stone-300 border-stone-600'
                }`}
              >
                {rules.cribFlushNeedsCut ? 'Yes (5 Cards)' : 'No (4 Cards ok)'}
              </button>
            </div>

            {/* Dealer Show Scoring (User Rule: Crib Only) */}
            <div className="pt-2 border-t border-[#2e2015]">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-amber-200">The Show · Dealer Hand Rule:</span>
                <span className="text-[10px] font-mono text-amber-400">
                  {rules.dealerScoresCribOnly ? 'Crib Only' : 'Hand + Crib'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  onClick={() => setRules({ ...rules, dealerScoresCribOnly: true })}
                  className={`p-2 rounded-lg text-left text-xs border transition-all ${
                    rules.dealerScoresCribOnly
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400 font-bold'
                      : 'bg-[#261e16] text-stone-400 border-[#3d2e20]'
                  }`}
                >
                  <div>Crib Only (Active Rule)</div>
                  <div className="text-[10px] font-normal opacity-70">
                    Dealer only scores the Crib; played hand is skipped
                  </div>
                </button>
                <button
                  onClick={() => setRules({ ...rules, dealerScoresCribOnly: false })}
                  className={`p-2 rounded-lg text-left text-xs border transition-all ${
                    !rules.dealerScoresCribOnly
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400 font-bold'
                      : 'bg-[#261e16] text-stone-400 border-[#3d2e20]'
                  }`}
                >
                  <div>Traditional (Hand + Crib)</div>
                  <div className="text-[10px] font-normal opacity-70">
                    Dealer counts both their played hand and the crib
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-[#3b2a1e] flex items-center justify-between bg-[#221c16]">
          <button
            onClick={() => setRules({ ...DEFAULT_RULES })}
            className="text-xs text-amber-400 hover:text-amber-300 underline"
          >
            Reset to Standard Rules
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-300 hover:bg-[#33251a]"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md border border-amber-300"
            >
              Apply Rules
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
