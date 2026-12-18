/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Card, HouseRules, PlayedPlayCard } from '../types/cribbage';
import { scoreHand, scorePegPlay } from './cribbageScore';

// Helper to calculate average score of a 4-card hand across possible starter cards
function evaluateHandExpectedScore(hand: Card[], rules: HouseRules): number {
  // Test with standard representative cut cards (Ace, 5, 8, 10)
  const testCuts: Card[] = [
    { id: 'test_c1', suit: 'clubs', rank: 1, value: 1 },
    { id: 'test_c5', suit: 'hearts', rank: 5, value: 5 },
    { id: 'test_c8', suit: 'spades', rank: 8, value: 8 },
    { id: 'test_c10', suit: 'diamonds', rank: 10, value: 10 },
  ];

  let totalScore = 0;
  for (const cut of testCuts) {
    const scored = scoreHand(hand, cut, false, rules);
    totalScore += scored.total;
  }
  return totalScore / testCuts.length;
}

// Evaluate crib value of 2 cards
function evaluateCribValue(card1: Card, card2: Card): number {
  let val = 0;
  // Pairs in crib
  if (card1.rank === card2.rank) val += 3;
  // 15 combo (5+10, 7+8, 6+9)
  if (card1.value + card2.value === 15) val += 3;
  // 5 is great for crib
  if (card1.value === 5) val += 2;
  if (card2.value === 5) val += 2;
  // Consecutive ranks (runs potential)
  if (Math.abs(card1.rank - card2.rank) === 1) val += 1.5;
  // Same suit
  if (card1.suit === card2.suit) val += 0.5;

  return val;
}

// AI chooses which cards to discard to crib
export function chooseAiDiscards(
  cards: Card[],
  isDealer: boolean,
  rules: HouseRules
): Card[] {
  const countToDiscard = rules.cardsToCrib;
  if (cards.length <= countToDiscard) return cards;

  if (countToDiscard === 2 && cards.length === 6) {
    let bestNetScore = -999;
    let bestDiscards: [Card, Card] = [cards[0], cards[1]];

    for (let i = 0; i < cards.length; i++) {
      for (let j = i + 1; j < cards.length; j++) {
        const discards = [cards[i], cards[j]];
        const remaining = cards.filter((_, idx) => idx !== i && idx !== j);

        const handVal = evaluateHandExpectedScore(remaining, rules);
        const cribVal = evaluateCribValue(discards[0], discards[1]);

        // If dealer, crib is ours (+cribVal); if opponent, crib is theirs (-cribVal)
        // Under dealerScoresCribOnly, dealer's hand doesn't score in The Show, only the Crib scores!
        let netScore: number;
        if (isDealer) {
          if (rules.dealerScoresCribOnly) {
            netScore = cribVal * 2.5 + (handVal * 0.2); // Heavily prioritize building the crib
          } else {
            netScore = handVal + cribVal;
          }
        } else {
          netScore = handVal - cribVal * 1.5;
        }

        if (netScore > bestNetScore) {
          bestNetScore = netScore;
          bestDiscards = [discards[0], discards[1]];
        }
      }
    }
    return bestDiscards;
  }

  // Fallback for custom hand sizes (e.g. 5-card)
  return cards.slice(0, countToDiscard);
}

// AI selects which card to play during the Pegging phase
export function chooseAiPlayCard(
  hand: Card[],
  currentSeq: PlayedPlayCard[],
  rules: HouseRules
): Card | null {
  const currentTotal = currentSeq.length > 0 ? currentSeq[currentSeq.length - 1].runningTotal : 0;
  const legalCards = hand.filter(c => currentTotal + c.value <= rules.peggingLimit);

  if (legalCards.length === 0) return null;

  let bestCard = legalCards[0];
  let bestScore = -100;

  for (const card of legalCards) {
    const playResult = scorePegPlay(currentSeq, card, rules);
    let score = playResult.points * 3; // Immediate points are high value

    // Pegging 31 gives 2 pts and resets safely
    if (playResult.newTotal === rules.peggingLimit) {
      score += 5;
    }

    // Avoid giving opponent an easy 15
    if (playResult.newTotal === 5 || playResult.newTotal === 10) {
      score -= 3;
    }
    // Avoid leaving count at 21 (opponent might have 10 for 31)
    if (playResult.newTotal === 21) {
      score -= 2;
    }

    // Leading strategy: prefer leading with 4 or lower, or 3-of-a-kind candidate
    if (currentSeq.length === 0) {
      if (card.value === 5) score -= 6; // Never lead a 5!
      if (card.value <= 4) score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCard = card;
    }
  }

  return bestCard;
}
