/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Card, HandBreakdown, HouseRules, PlayedPlayCard, Rank, ScoreItem, Suit } from '../types/cribbage';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

export function getRankLabel(rank: Rank): string {
  switch (rank) {
    case 1:
      return 'A';
    case 11:
      return 'J';
    case 12:
      return 'Q';
    case 13:
      return 'K';
    default:
      return rank.toString();
  }
}

export function getRankName(rank: Rank): string {
  switch (rank) {
    case 1:
      return 'Ace';
    case 11:
      return 'Jack';
    case 12:
      return 'Queen';
    case 13:
      return 'King';
    default:
      return rank.toString();
  }
}

export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}_${rank}`,
        suit,
        rank,
        value: rank >= 10 ? 10 : rank,
      });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Calculate pegging score for a newly played card in the current sequence (since last reset)
export function scorePegPlay(
  currentSequence: PlayedPlayCard[],
  newCard: Card,
  rules: HouseRules
): { points: number; descriptions: string[]; newTotal: number } {
  const previousTotal = currentSequence.length > 0 ? currentSequence[currentSequence.length - 1].runningTotal : 0;
  const newTotal = previousTotal + newCard.value;
  let points = 0;
  const descriptions: string[] = [];

  // 1. Check for 15
  if (newTotal === 15) {
    points += rules.fifteenPoints;
    descriptions.push(`Fifteen for ${rules.fifteenPoints}`);
  }

  // 2. Check for 31
  if (newTotal === rules.peggingLimit) {
    points += rules.thirtyOnePoints;
    descriptions.push(`${rules.peggingLimit} for ${rules.thirtyOnePoints}`);
  }

  const allCardsInSeq = [...currentSequence.map(p => p.card), newCard];

  // 3. Pairs, 3 of a kind, 4 of a kind (must be consecutive from the end)
  let pairCount = 0;
  for (let i = allCardsInSeq.length - 2; i >= 0; i--) {
    if (allCardsInSeq[i].rank === newCard.rank) {
      pairCount++;
    } else {
      break;
    }
  }

  if (pairCount === 1) {
    points += rules.pairPoints;
    descriptions.push(`Pair for ${rules.pairPoints}`);
  } else if (pairCount === 2) {
    points += rules.triplePoints;
    descriptions.push(`Three of a kind for ${rules.triplePoints}`);
  } else if (pairCount === 3) {
    points += rules.quadPoints;
    descriptions.push(`Four of a kind for ${rules.quadPoints}`);
  }

  // 4. Runs (in any order ending at newCard, minimum 3 cards)
  let longestRunLen = 0;
  for (let len = Math.min(allCardsInSeq.length, 7); len >= 3; len--) {
    const slice = allCardsInSeq.slice(allCardsInSeq.length - len);
    const ranks = slice.map(c => c.rank);
    const minR = Math.min(...ranks);
    const maxR = Math.max(...ranks);
    const uniqueCount = new Set(ranks).size;

    if (uniqueCount === len && maxR - minR === len - 1) {
      longestRunLen = len;
      break; // Only the longest run counts
    }
  }

  if (longestRunLen >= 3) {
    points += longestRunLen;
    descriptions.push(`Run of ${longestRunLen} for ${longestRunLen}`);
  }

  return { points, descriptions, newTotal };
}

// Generate power set (combinations)
function getCombinations<T>(array: T[], size: number): T[][] {
  function p(t: T[], i: number): T[][] {
    if (t.length === size) return [t];
    if (i + 1 > array.length) return [];
    return p(t.concat(array[i]), i + 1).concat(p(t, i + 1));
  }
  return p([], 0);
}

// Score a complete hand or crib with the starter card
export function scoreHand(
  handCards: Card[],
  starterCard: Card,
  isCrib: boolean,
  rules: HouseRules
): HandBreakdown {
  const items: ScoreItem[] = [];

  // Deduplicate allCards by card ID so each card is included exactly once
  const cardMap = new Map<string, Card>();
  for (const c of handCards) {
    if (c && c.id) cardMap.set(c.id, c);
  }
  if (starterCard && starterCard.id) {
    cardMap.set(starterCard.id, starterCard);
  }
  const allCards = Array.from(cardMap.values());

  // 1. Fifteens: all combinations of 2 to 5 cards that sum to 15
  const seenFifteenSets = new Set<string>();
  for (let size = 2; size <= allCards.length; size++) {
    const combos = getCombinations(allCards, size);
    for (const combo of combos) {
      const sum = combo.reduce((acc, c) => acc + c.value, 0);
      if (sum === 15) {
        // Deduplicate combinations by their card IDs so no card subset can ever be counted twice
        const sortedIdsKey = combo.map(c => c.id).sort().join('::');
        if (seenFifteenSets.has(sortedIdsKey)) continue;
        seenFifteenSets.add(sortedIdsKey);

        // Sort combo cards ascending by rank so display is consistent (e.g. 5 is always listed before Jack)
        const sortedCombo = [...combo].sort((a, b) => a.rank - b.rank);
        const labels = sortedCombo.map(c => `${getRankLabel(c.rank)}${getSuitSymbol(c.suit)}`).join(' + ');
        items.push({
          id: `fifteen_${items.length}`,
          category: 'fifteen',
          description: `Fifteen (${labels})`,
          points: rules.fifteenPoints,
          cardIds: sortedCombo.map(c => c.id),
        });
      }
    }
  }

  // 2. Pairs: all pairs of cards with the same rank
  const pairs = getCombinations(allCards, 2);
  const seenPairSets = new Set<string>();
  for (const pair of pairs) {
    const sortedPairKey = [pair[0].id, pair[1].id].sort().join('::');
    if (seenPairSets.has(sortedPairKey)) continue;
    seenPairSets.add(sortedPairKey);

    if (pair[0].rank === pair[1].rank) {
      const rankName = getRankName(pair[0].rank);
      items.push({
        id: `pair_${items.length}`,
        category: 'pair',
        description: `Pair of ${rankName}s (${getSuitSymbol(pair[0].suit)} & ${getSuitSymbol(pair[1].suit)})`,
        points: rules.pairPoints,
        cardIds: pair.map(c => c.id),
      });
    }
  }

  // 3. Runs: sequences of 3 or more consecutive ranks
  // To handle multiple runs cleanly (e.g. 4-5-5-6), we analyze rank multiplicities
  const rankCounts: Record<number, number> = {};
  for (const card of allCards) {
    rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1;
  }

  const distinctRanks = Object.keys(rankCounts).map(Number).sort((a, b) => a - b);

  // Find consecutive contiguous segments of distinct ranks
  let currentRun: number[] = [];
  const validRuns: number[][] = [];

  for (let i = 0; i < distinctRanks.length; i++) {
    if (currentRun.length === 0) {
      currentRun.push(distinctRanks[i]);
    } else if (distinctRanks[i] === currentRun[currentRun.length - 1] + 1) {
      currentRun.push(distinctRanks[i]);
    } else {
      if (currentRun.length >= 3) {
        validRuns.push([...currentRun]);
      }
      currentRun = [distinctRanks[i]];
    }
  }
  if (currentRun.length >= 3) {
    validRuns.push([...currentRun]);
  }

  for (const run of validRuns) {
    const runLength = run.length;
    // Multiplier is the product of counts of each rank in this run
    let multiplier = 1;
    for (const r of run) {
      multiplier *= rankCounts[r];
    }

    const cardsInRun = allCards.filter(c => run.includes(c.rank));
    const runNames = run.map(r => getRankLabel(r as Rank)).join('-');

    if (multiplier === 1) {
      items.push({
        id: `run_${items.length}`,
        category: 'run',
        description: `Run of ${runLength} (${runNames})`,
        points: runLength,
        cardIds: cardsInRun.map(c => c.id),
      });
    } else {
      items.push({
        id: `run_${items.length}`,
        category: 'run',
        description: `${multiplier}× Run of ${runLength} (${runNames})`,
        points: runLength * multiplier,
        cardIds: cardsInRun.map(c => c.id),
      });
    }
  }

  // 4. Flush
  // Hand: 4 hand cards same suit = 4 pts. If starter also matches = 5 pts.
  // Crib: 4 crib cards + starter card must all match (5 pts), unless rules.cribFlushNeedsCut is false.
  const handSuits = handCards.map(c => c.suit);
  const handAllSameSuit = handSuits.length >= 4 && handSuits.every(s => s === handSuits[0]);

  if (!isCrib && handAllSameSuit) {
    const starterMatches = starterCard.suit === handSuits[0];
    if (starterMatches) {
      items.push({
        id: `flush_${items.length}`,
        category: 'flush',
        description: `5-Card Flush in ${handSuits[0]}`,
        points: 5,
        cardIds: allCards.map(c => c.id),
      });
    } else {
      items.push({
        id: `flush_${items.length}`,
        category: 'flush',
        description: `4-Card Flush in ${handSuits[0]}`,
        points: 4,
        cardIds: handCards.map(c => c.id),
      });
    }
  } else if (isCrib) {
    if (handAllSameSuit) {
      const starterMatches = starterCard.suit === handSuits[0];
      if (starterMatches) {
        items.push({
          id: `flush_${items.length}`,
          category: 'flush',
          description: `5-Card Crib Flush in ${handSuits[0]}`,
          points: 5,
          cardIds: allCards.map(c => c.id),
        });
      } else if (!rules.cribFlushNeedsCut) {
        items.push({
          id: `flush_${items.length}`,
          category: 'flush',
          description: `4-Card Crib Flush in ${handSuits[0]}`,
          points: 4,
          cardIds: handCards.map(c => c.id),
        });
      }
    }
  }

  // 5. His Nobs: Jack in hand or crib matching starter suit
  const nobsJack = handCards.find(c => c.rank === 11 && c.suit === starterCard.suit);
  if (nobsJack) {
    items.push({
      id: `nobs_${items.length}`,
      category: 'nobs',
      description: `His Nobs (Jack of ${starterCard.suit})`,
      points: rules.hisNobsPoints,
      cardIds: [nobsJack.id],
    });
  }

  const total = items.reduce((acc, it) => acc + it.points, 0);
  return { total, items };
}
