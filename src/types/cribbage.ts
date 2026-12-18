/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  value: number; // 1 for Ace, 2-9 for 2-9, 10 for 10, J, Q, K
}

export type PlayerId = 'p1' | 'p2';

export interface Player {
  id: PlayerId;
  name: string;
  isAi: boolean;
  color: string; // Tailwind color or hex for pegs
  accentHex: string;
}

export interface PegState {
  front: number; // current score
  back: number;  // previous score before last peg
}

export type GameMode = 'pass_and_play' | 'vs_ai' | 'side_by_side' | 'online';

export interface OnlineRoomInfo {
  roomId: string;
  myRole: PlayerId;
  myToken: string;
  p1Name: string;
  p2Name: string | null;
  isConnected: boolean;
}

export interface SharedGameState {
  phase: GamePhase;
  dealer: PlayerId;
  currentTurn: PlayerId;
  p1Pegs: PegState;
  p2Pegs: PegState;
  deck: Card[];
  p1Hand: Card[];
  p2Hand: Card[];
  p1ShowHand: Card[];
  p2ShowHand: Card[];
  p1SelectedDiscards: Card[];
  p2SelectedDiscards: Card[];
  crib: Card[];
  starterCard: Card | null;
  currentPegSequence: PlayedPlayCard[];
  allPlayedPegCards: PlayedPlayCard[];
  lastAnnouncement: string | null;
  showStage: 'non_dealer' | 'dealer' | 'crib';
  rules: HouseRules;
  p1Name: string;
  p2Name: string;
}

export type GamePhase =
  | 'TITLE'
  | 'CUT_FOR_DEAL'
  | 'DEAL'
  | 'DISCARD_TO_CRIB'
  | 'CUT_STARTER'
  | 'THE_PLAY'
  | 'THE_SHOW'
  | 'GAME_OVER';

export interface HouseRules {
  targetScore: number;       // default 121, or 61 (half), 91, etc.
  dealHandSize: number;      // default 6 (discard 2), or 5 (discard 1, 1 to crib)
  cardsToCrib: number;       // default 2 (or 1 in 5-card)
  peggingLimit: number;      // default 31 (could be 21 or 41)
  fifteenPoints: number;     // default 2
  pairPoints: number;        // default 2
  triplePoints: number;      // default 6
  quadPoints: number;        // default 12
  thirtyOnePoints: number;   // default 2
  goPoints: number;          // default 1
  hisHeelsPoints: number;    // default 2 (Jack cut)
  hisNobsPoints: number;     // default 1 (Jack matching starter suit in hand/crib)
  cribFlushNeedsCut: boolean;// default true (all 5 cards must match suit in crib)
  muggins: boolean;          // default false (rule allowing opponent to claim missed points)
  manualScoring: boolean;    // default false (if true, player counts hand before auto-reveal)
  dealerScoresCribOnly: boolean; // default true: Dealer only counts the crib, not their played hand
}

export const DEFAULT_RULES: HouseRules = {
  targetScore: 121,
  dealHandSize: 6,
  cardsToCrib: 2,
  peggingLimit: 31,
  fifteenPoints: 2,
  pairPoints: 2,
  triplePoints: 6,
  quadPoints: 12,
  thirtyOnePoints: 2,
  goPoints: 1,
  hisHeelsPoints: 2,
  hisNobsPoints: 1,
  cribFlushNeedsCut: true,
  muggins: false,
  manualScoring: false,
  dealerScoresCribOnly: true,
};

export interface PlayedPlayCard {
  card: Card;
  playedBy: PlayerId;
  runningTotal: number;
  pointsEarned: number;
  descriptions: string[];
}

export interface ScoreItem {
  id: string;
  category: 'fifteen' | 'pair' | 'run' | 'flush' | 'nobs' | 'heels' | '31' | 'go';
  description: string;
  points: number;
  cardIds: string[];
}

export interface HandBreakdown {
  total: number;
  items: ScoreItem[];
}
