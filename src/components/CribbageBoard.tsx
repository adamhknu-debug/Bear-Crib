/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { PegState, Player } from '../types/cribbage';

interface CribbageBoardProps {
  player1: Player;
  player2: Player;
  p1Pegs: PegState;
  p2Pegs: PegState;
  targetScore: number;
  skunkLine?: number;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  recentScoreDiff?: { player: 'p1' | 'p2'; points: number; label: string } | null;
}

// Generate coordinate mapping for a classic 3-street / 4-street cribbage racetrack board
// Total holes: targetScore (usually 121, or 61 for short game)
export function getHoleCoordinates(targetScore: number) {
  // We'll design a standard 120-hole + 1 game hole continuous S-curve racetrack
  // Width: 840, Height: 260
  const holes: { [key: number]: { p1: { x: number; y: number }; p2: { x: number; y: number } } } = {};

  const isShort = targetScore <= 61;
  const maxHoles = isShort ? 60 : 120;

  // Track 1: holes 1 to 30 (left to right, top street)
  // Track 2: holes 31 to 60 (turn around right, right to left)
  // Track 3: holes 61 to 90 (turn around left, left to right)
  // Track 4: holes 91 to 120 (turn around right, right to left into middle)
  // Hole 121: Game Hole in center

  for (let h = 1; h <= maxHoles; h++) {
    let x = 0;
    let y = 0;
    const laneOffset = 14; // distance between p1 track and p2 track

    if (h <= 30) {
      // Row 1: Left to right
      // Grouping every 5 holes with an extra gap
      const group = Math.floor((h - 1) / 5);
      const inGroup = (h - 1) % 5;
      x = 70 + group * 105 + inGroup * 18;
      y = 45;
    } else if (h <= 60) {
      // Curve around right and row 2 (right to left)
      const revH = 61 - h;
      const group = Math.floor((revH - 1) / 5);
      const inGroup = (revH - 1) % 5;
      x = 70 + group * 105 + inGroup * 18;
      y = 95;
    } else if (h <= 90) {
      // Row 3: Left to right
      const relH = h - 60;
      const group = Math.floor((relH - 1) / 5);
      const inGroup = (relH - 1) % 5;
      x = 70 + group * 105 + inGroup * 18;
      y = 150;
    } else {
      // Row 4: Right to left
      const revH = 121 - h;
      const group = Math.floor((revH - 1) / 5);
      const inGroup = (revH - 1) % 5;
      x = 70 + group * 105 + inGroup * 18;
      y = 200;
    }

    holes[h] = {
      p1: { x, y: y - laneOffset / 2 },
      p2: { x, y: y + laneOffset / 2 },
    };
  }

  // Final winning Game Hole
  const finishX = 40;
  const finishY = isShort ? 70 : 175;
  holes[targetScore] = {
    p1: { x: finishX, y: finishY - 8 },
    p2: { x: finishX, y: finishY + 8 },
  };

  return { holes, isShort };
}

export const CribbageBoard: React.FC<CribbageBoardProps> = ({
  player1,
  player2,
  p1Pegs,
  p2Pegs,
  targetScore,
  skunkLine = targetScore === 121 ? 90 : Math.floor(targetScore * 0.75),
  isExpanded = false,
  onToggleExpand,
  recentScoreDiff,
}) => {
  const { holes, isShort } = useMemo(() => getHoleCoordinates(targetScore), [targetScore]);

  // Determine peg pixel positions
  const getPegPos = (player: 'p1' | 'p2', score: number) => {
    if (score <= 0) {
      // Start area (left side bench)
      return {
        x: 35,
        y: player === 'p1' ? 38 : 52,
      };
    }
    const safeScore = Math.min(score, targetScore);
    const coord = holes[safeScore];
    if (coord) {
      return player === 'p1' ? coord.p1 : coord.p2;
    }
    return { x: 35, y: player === 'p1' ? 38 : 52 };
  };

  const p1FrontPos = getPegPos('p1', p1Pegs.front);
  const p1BackPos = getPegPos('p1', p1Pegs.back);
  const p2FrontPos = getPegPos('p2', p2Pegs.front);
  const p2BackPos = getPegPos('p2', p2Pegs.back);

  return (
    <div className="w-full bg-[#1b1510] border-b border-[#3d2c1e] text-amber-50 select-none shadow-md">
      {/* Top Mobile Bar: Compact Quick HUD (Thumb friendly, accessible anywhere on phone) */}
      <div className="px-3 py-2 flex items-center justify-between gap-2 max-w-5xl mx-auto">
        {/* Player 1 Stats */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border border-amber-200 shadow-sm shrink-0" />
          <div className="truncate text-left">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs text-amber-200 truncate">{player1.name}</span>
              {recentScoreDiff?.player === 'p1' && (
                <span className="text-[10px] font-bold text-emerald-400 animate-pulse whitespace-nowrap">
                  +{recentScoreDiff.points} ({recentScoreDiff.label})
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums text-amber-300/80">
              <span className="font-semibold text-amber-100">{p1Pegs.front}</span>
              <span className="text-amber-500/70 text-[9px]">(prev {p1Pegs.back})</span>
              <span className="text-[9px] text-amber-500/60">· {Math.max(0, targetScore - p1Pegs.front)} to go</span>
            </div>
          </div>
        </div>

        {/* Center Target Badge & Board View Toggle */}
        <div className="flex flex-col items-center shrink-0">
          <button
            onClick={onToggleExpand}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#2e2116] hover:bg-[#3d2c1e] active:scale-95 text-amber-200/90 border border-amber-900/60 text-xs font-medium transition-colors"
            title="Expand wooden cribbage peg board"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8" cy="8" r="1.5" fill="currentColor" />
              <circle cx="16" cy="8" r="1.5" fill="currentColor" />
              <circle cx="8" cy="16" r="1.5" fill="currentColor" />
              <circle cx="16" cy="16" r="1.5" fill="currentColor" />
            </svg>
            <span className="text-[11px] whitespace-nowrap">{isExpanded ? 'Hide Board' : 'View Board'}</span>
          </button>
          <span className="text-[9px] text-amber-400/60 font-mono mt-0.5 whitespace-nowrap">
            Goal: {targetScore} {skunkLine && p1Pegs.front < skunkLine && p2Pegs.front < skunkLine ? `· Skunk ${skunkLine}` : ''}
          </span>
        </div>

        {/* Player 2 Stats */}
        <div className="flex items-center gap-2 min-w-0 justify-end text-right">
          <div className="truncate">
            <div className="flex items-center justify-end gap-1.5">
              {recentScoreDiff?.player === 'p2' && (
                <span className="text-[10px] font-bold text-emerald-400 animate-pulse whitespace-nowrap">
                  +{recentScoreDiff.points} ({recentScoreDiff.label})
                </span>
              )}
              <span className="font-bold text-xs text-sky-200 truncate">{player2.name}</span>
            </div>
            <div className="flex items-center justify-end gap-1 text-[11px] font-mono tabular-nums text-sky-300/80">
              <span className="text-[9px] text-sky-500/60">{Math.max(0, targetScore - p2Pegs.front)} to go ·</span>
              <span className="text-sky-500/70 text-[9px]">(prev {p2Pegs.back})</span>
              <span className="font-semibold text-sky-100">{p2Pegs.front}</span>
            </div>
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-sky-400 border border-sky-200 shadow-sm shrink-0" />
        </div>
      </div>

      {/* Mini Progress Race Track (Visible when full board is collapsed for swift gaming) */}
      <div className="px-3 pb-1.5 max-w-5xl mx-auto">
        <div className="relative h-2 w-full bg-[#120e0a] rounded-full overflow-hidden border border-[#302114]">
          {/* Skunk Marker */}
          {skunkLine && (
            <div
              className="absolute top-0 bottom-0 w-[1.5px] bg-red-500/70 z-10"
              style={{ left: `${(skunkLine / targetScore) * 100}%` }}
              title={`Skunk Line (${skunkLine})`}
            />
          )}
          {/* Player 1 Progress */}
          <div
            className="absolute top-0 left-0 h-1 bg-gradient-to-r from-amber-600 to-amber-400 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, (p1Pegs.front / targetScore) * 100)}%` }}
          />
          {/* Player 2 Progress */}
          <div
            className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-sky-600 to-sky-400 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${Math.min(100, (p2Pegs.front / targetScore) * 100)}%` }}
          />
        </div>
      </div>

      {/* Expandable Authentic Wooden Cribbage Board View */}
      {isExpanded && (
        <div className="p-3 bg-[#17120d] border-t border-[#352519] overflow-x-auto overflow-y-hidden scrollbar-thin">
          <div className="relative mx-auto min-w-[760px] max-w-[860px] rounded-xl overflow-hidden shadow-2xl border-4 border-[#4a3424] bg-gradient-to-b from-[#2b1e15] to-[#1c130d]">
            {/* Wooden Texture Surface Overlay */}
            <div
              className="absolute inset-0 pointer-events-none opacity-40 mix-blend-overlay bg-repeat"
              style={{
                backgroundImage: `radial-gradient(ellipse at 50% 50%, rgba(139,90,43,0.3) 0%, rgba(20,13,8,0.7) 100%)`,
              }}
            />

            {/* Brass Edge Inlay Lines */}
            <div className="absolute inset-2 border border-amber-600/30 rounded-lg pointer-events-none" />

            <svg
              viewBox="0 0 840 250"
              className="w-full h-auto block select-none"
              style={{ minHeight: isShort ? '150px' : '230px' }}
            >
              <defs>
                {/* Hole Shadow & Bevel */}
                <radialGradient id="holeGradient" cx="40%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#0a0705" />
                  <stop offset="70%" stopColor="#150f0a" />
                  <stop offset="100%" stopColor="#3d2c1e" />
                </radialGradient>

                {/* Gold Peg Gradient (Player 1) */}
                <linearGradient id="p1PegGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3b0" />
                  <stop offset="40%" stopColor="#ffd166" />
                  <stop offset="100%" stopColor="#d48c00" />
                </linearGradient>

                {/* Cobalt Peg Gradient (Player 2) */}
                <linearGradient id="p2PegGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="40%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>

                <filter id="pegShadow" x="-20%" y="-20%" width="150%" height="150%">
                  <feDropShadow dx="1.5" dy="2.5" stdDeviation="1.5" floodColor="#000000" floodOpacity="0.8" />
                </filter>
              </defs>

              {/* Start Bench Labels */}
              <text x="35" y="24" fill="#a88257" fontSize="10" fontWeight="bold" textAnchor="middle">
                START
              </text>
              <circle cx="35" cy="38" r="4" fill="url(#holeGradient)" stroke="#4a3424" strokeWidth="0.8" />
              <circle cx="35" cy="52" r="4" fill="url(#holeGradient)" stroke="#4a3424" strokeWidth="0.8" />

              {/* Street 1 Label */}
              <text x="70" y="26" fill="#806242" fontSize="9" fontWeight="600">STREET 1 (1–30) →</text>
              {/* Street 2 Label */}
              <text x="70" y="118" fill="#806242" fontSize="9" fontWeight="600">← STREET 2 (31–60)</text>
              {!isShort && (
                <>
                  {/* Street 3 Label */}
                  <text x="70" y="136" fill="#806242" fontSize="9" fontWeight="600">STREET 3 (61–90) →</text>
                  {/* Street 4 Label */}
                  <text x="70" y="228" fill="#806242" fontSize="9" fontWeight="600">← STREET 4 (91–120)</text>
                </>
              )}

              {/* Skunk Line Indicator */}
              {skunkLine && (
                <g>
                  {holes[skunkLine] && (
                    <>
                      <line
                        x1={holes[skunkLine].p1.x + 9}
                        y1={holes[skunkLine].p1.y - 12}
                        x2={holes[skunkLine].p1.x + 9}
                        y2={holes[skunkLine].p2.y + 12}
                        stroke="#ef4444"
                        strokeWidth="1.5"
                        strokeDasharray="2,2"
                        opacity="0.8"
                      />
                      <text
                        x={holes[skunkLine].p1.x + 9}
                        y={holes[skunkLine].p1.y - 15}
                        fill="#f87171"
                        fontSize="8"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        SKUNK ({skunkLine})
                      </text>
                    </>
                  )}
                </g>
              )}

              {/* Finish Game Hole Area */}
              <text x="40" y={isShort ? "60" : "165"} fill="#ffd166" fontSize="9" fontWeight="bold" textAnchor="middle">
                GOAL
              </text>
              <circle
                cx={holes[targetScore].p1.x}
                cy={holes[targetScore].p1.y}
                r="5"
                fill="url(#holeGradient)"
                stroke="#ffd166"
                strokeWidth="1.2"
              />
              <circle
                cx={holes[targetScore].p2.x}
                cy={holes[targetScore].p2.y}
                r="5"
                fill="url(#holeGradient)"
                stroke="#38bdf8"
                strokeWidth="1.2"
              />

              {/* Holes and Group Separators */}
              {Object.keys(holes).map((key) => {
                const h = Number(key);
                if (h === targetScore) return null; // rendered above
                const coord = holes[h];
                const isGroupEnd = h % 5 === 0;

                return (
                  <g key={`hole_${h}`}>
                    {/* Hole P1 (Brass track) */}
                    <circle
                      cx={coord.p1.x}
                      cy={coord.p1.y}
                      r="3.8"
                      fill="url(#holeGradient)"
                      stroke="#422f20"
                      strokeWidth="0.8"
                    />

                    {/* Hole P2 (Silver/Sky track) */}
                    <circle
                      cx={coord.p2.x}
                      cy={coord.p2.y}
                      r="3.8"
                      fill="url(#holeGradient)"
                      stroke="#422f20"
                      strokeWidth="0.8"
                    />

                    {/* Numerical Milestone every 5 holes */}
                    {isGroupEnd && (
                      <>
                        <line
                          x1={coord.p1.x + 7}
                          y1={coord.p1.y - 6}
                          x2={coord.p1.x + 7}
                          y2={coord.p2.y + 6}
                          stroke="#5a422d"
                          strokeWidth="1"
                        />
                        <text
                          x={coord.p1.x}
                          y={h <= 30 || (h > 60 && h <= 90) ? coord.p1.y - 8 : coord.p2.y + 13}
                          fill="#a37e58"
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="600"
                          textAnchor="middle"
                        >
                          {h}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* PEGS LAYER (Authentic Dual Pegs for Each Player) */}
              {/* Player 1 Back Peg (Trailer) */}
              {p1Pegs.back > 0 && (
                <g filter="url(#pegShadow)">
                  <circle
                    cx={p1BackPos.x}
                    cy={p1BackPos.y}
                    r="4"
                    fill="url(#p1PegGrad)"
                    opacity="0.55"
                    stroke="#b45309"
                    strokeWidth="0.8"
                  />
                  <circle cx={p1BackPos.x - 1} cy={p1BackPos.y - 1} r="1.5" fill="#ffffff" opacity="0.6" />
                </g>
              )}

              {/* Player 1 Front Peg (Lead) */}
              <g filter="url(#pegShadow)" className="transition-all duration-300">
                <circle
                  cx={p1FrontPos.x}
                  cy={p1FrontPos.y}
                  r="5.2"
                  fill="url(#p1PegGrad)"
                  stroke="#78350f"
                  strokeWidth="1.2"
                />
                <circle cx={p1FrontPos.x - 1.2} cy={p1FrontPos.y - 1.2} r="1.8" fill="#ffffff" opacity="0.8" />
              </g>

              {/* Player 2 Back Peg (Trailer) */}
              {p2Pegs.back > 0 && (
                <g filter="url(#pegShadow)">
                  <circle
                    cx={p2BackPos.x}
                    cy={p2BackPos.y}
                    r="4"
                    fill="url(#p2PegGrad)"
                    opacity="0.55"
                    stroke="#0369a1"
                    strokeWidth="0.8"
                  />
                  <circle cx={p2BackPos.x - 1} cy={p2BackPos.y - 1} r="1.5" fill="#ffffff" opacity="0.6" />
                </g>
              )}

              {/* Player 2 Front Peg (Lead) */}
              <g filter="url(#pegShadow)" className="transition-all duration-300">
                <circle
                  cx={p2FrontPos.x}
                  cy={p2FrontPos.y}
                  r="5.2"
                  fill="url(#p2PegGrad)"
                  stroke="#075985"
                  strokeWidth="1.2"
                />
                <circle cx={p2FrontPos.x - 1.2} cy={p2FrontPos.y - 1.2} r="1.8" fill="#ffffff" opacity="0.8" />
              </g>
            </svg>

            {/* Board Footer legend */}
            <div className="px-3 py-1.5 bg-[#140e09] border-t border-[#352519] flex items-center justify-between text-[11px] text-amber-300/70">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" />
                  {player1.name}: {p1Pegs.front} pts
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-400" />
                  {player2.name}: {p2Pegs.front} pts
                </span>
              </div>
              <span className="text-[10px] text-amber-500/60 hidden sm:inline">
                Dual-Peg System: Trailing peg jumps ahead on every score
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
