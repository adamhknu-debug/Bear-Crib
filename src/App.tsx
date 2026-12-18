/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useTransition, useRef } from 'react';
import {
  Card,
  DEFAULT_RULES,
  GameMode,
  GamePhase,
  HouseRules,
  OnlineRoomInfo,
  PegState,
  PlayedPlayCard,
  Player,
  PlayerId,
} from './types/cribbage';
import {
  createDeck,
  getRankLabel,
  getSuitSymbol,
  scoreHand,
  scorePegPlay,
  shuffleDeck,
} from './utils/cribbageScore';
import { chooseAiDiscards, chooseAiPlayCard } from './utils/aiBot';
import { sounds } from './utils/soundEffects';
import { CribbageBoard } from './components/CribbageBoard';
import { PlayingCard } from './components/PlayingCard';
import { PeggingPlayTable } from './components/PeggingPlayTable';
import { DiscardPhase } from './components/DiscardPhase';
import { ShowCountingPhase } from './components/ShowCountingPhase';
import { PassPhoneShield } from './components/PassPhoneShield';
import { HouseRulesModal } from './components/HouseRulesModal';
import { RulesQuickRefModal } from './components/RulesQuickRefModal';
import { GameOverModal } from './components/GameOverModal';
import { CheersAnimation, CheersEvent } from './components/CheersAnimation';
import { TwoBearsIcon } from './components/TwoBearsIcon';
import { OnlineRoomModal } from './components/OnlineRoomModal';

export default function App() {
  const [, startTransition] = useTransition();

  // Settings & Configuration
  const [rules, setRules] = useState<HouseRules>(DEFAULT_RULES);
  const [gameMode, setGameMode] = useState<GameMode>('pass_and_play');
  const [isMuted, setIsMuted] = useState(sounds.getMuted());
  const [isBoardExpanded, setIsBoardExpanded] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  const [isQuickRefOpen, setIsQuickRefOpen] = useState(false);

  // Online Multiplayer State
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomInfo | null>(null);
  const [isOnlineModalOpen, setIsOnlineModalOpen] = useState(false);
  const [isWaitingForGuest, setIsWaitingForGuest] = useState(false);
  const [urlInviteCode, setUrlInviteCode] = useState<string>('');
  const [hasConfirmedLocalDiscard, setHasConfirmedLocalDiscard] = useState(false);
  const sseRef = useRef<EventSource | null>(null);

  // Players State
  const [player1, setPlayer1] = useState<Player>({
    id: 'p1',
    name: 'Player 1',
    isAi: false,
    color: 'amber',
    accentHex: '#f59e0b',
  });
  const [player2, setPlayer2] = useState<Player>({
    id: 'p2',
    name: 'Player 2',
    isAi: false,
    color: 'sky',
    accentHex: '#0284c7',
  });

  // Board Pegs State (Dual Peg Leapfrog)
  const [p1Pegs, setP1Pegs] = useState<PegState>({ front: 0, back: 0 });
  const [p2Pegs, setP2Pegs] = useState<PegState>({ front: 0, back: 0 });
  const [recentScoreDiff, setRecentScoreDiff] = useState<{
    player: PlayerId;
    points: number;
    label: string;
  } | null>(null);

  // Game Lifecycle State
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [dealer, setDealer] = useState<PlayerId>('p1');
  const [currentTurn, setCurrentTurn] = useState<PlayerId>('p2'); // Non-dealer leads

  // Cards State
  const [deck, setDeck] = useState<Card[]>([]);
  const [p1Hand, setP1Hand] = useState<Card[]>([]);
  const [p2Hand, setP2Hand] = useState<Card[]>([]);
  const [crib, setCrib] = useState<Card[]>([]);
  const [starterCard, setStarterCard] = useState<Card | null>(null);

  // Cut For Deal State
  const [p1CutCard, setP1CutCard] = useState<Card | null>(null);
  const [p2CutCard, setP2CutCard] = useState<Card | null>(null);

  // Discard Phase Selections
  const [p1SelectedDiscards, setP1SelectedDiscards] = useState<Card[]>([]);
  const [p2SelectedDiscards, setP2SelectedDiscards] = useState<Card[]>([]);
  const [activeDiscardPlayer, setActiveDiscardPlayer] = useState<PlayerId>('p1');
  const [showPassShield, setShowPassShield] = useState(false);
  const [shieldMessage, setShieldMessage] = useState('');

  // Pegging Play Phase State
  const [currentPegSequence, setCurrentPegSequence] = useState<PlayedPlayCard[]>([]);
  const [allPlayedPegCards, setAllPlayedPegCards] = useState<PlayedPlayCard[]>([]);
  const [lastAnnouncement, setLastAnnouncement] = useState<string | null>(null);
  const [goCalledBy, setGoCalledBy] = useState<PlayerId | null>(null);

  // The Show Phase State
  const [showStage, setShowStage] = useState<'non_dealer' | 'dealer' | 'crib'>('non_dealer');
  const [p1ShowHand, setP1ShowHand] = useState<Card[]>([]);
  const [p2ShowHand, setP2ShowHand] = useState<Card[]>([]);
  const [, setOriginalP1Hand] = useState<Card[]>([]);
  const [, setOriginalP2Hand] = useState<Card[]>([]);

  // Winner State
  const [winner, setWinner] = useState<Player | null>(null);

  // Celebratory Cheers Champagne Event State
  const [cheersEvent, setCheersEvent] = useState<CheersEvent | null>(null);
  const [celebratedNobsStage, setCelebratedNobsStage] = useState<string | null>(null);

  // Audio mute toggle
  const handleToggleMute = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  };

  // Check URL params for room invite on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setUrlInviteCode(roomParam.toUpperCase());
      setIsOnlineModalOpen(true);
    }
  }, []);

  // Dual-peg leap scoring function
  const pegPoints = useCallback(
    (playerId: PlayerId, points: number, label: string) => {
      if (points <= 0) return;

      sounds.playPegClink();
      sounds.playScoreChime(points);

      setRecentScoreDiff({ player: playerId, points, label });
      setTimeout(() => setRecentScoreDiff(null), 3000);

      if (playerId === 'p1') {
        setP1Pegs((prev) => {
          const newFront = Math.min(rules.targetScore, prev.front + points);
          if (newFront >= rules.targetScore) {
            sounds.playVictory();
            setWinner(player1);
            setPhase('GAME_OVER');
          }
          return { front: newFront, back: prev.front };
        });
      } else {
        setP2Pegs((prev) => {
          const newFront = Math.min(rules.targetScore, prev.front + points);
          if (newFront >= rules.targetScore) {
            sounds.playVictory();
            setWinner(player2);
            setPhase('GAME_OVER');
          }
          return { front: newFront, back: prev.front };
        });
      }
    },
    [player1, player2, rules.targetScore]
  );

  // Helper to dispatch online action
  const dispatchOnlineAction = useCallback(
    async (actionType: string, payload: unknown) => {
      if (!onlineRoom) return;
      try {
        await fetch(`/api/rooms/${onlineRoom.roomId}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerToken: onlineRoom.myToken,
            actionType,
            payload,
          }),
        });
      } catch (err) {
        console.error('Error dispatching online action:', err);
      }
    },
    [onlineRoom]
  );

  // Handle remote action received from SSE
  const handleRemoteAction = useCallback(
    (actionType: string, payload: Record<string, unknown>) => {
      switch (actionType) {
        case 'INIT_ONLINE_MATCH': {
          const newDealer = payload.dealer as PlayerId;
          const cut1 = payload.p1CutCard as Card;
          const cut2 = payload.p2CutCard as Card;
          setDealer(newDealer);
          setP1CutCard(cut1);
          setP2CutCard(cut2);
          setP1Pegs({ front: 0, back: 0 });
          setP2Pegs({ front: 0, back: 0 });
          setWinner(null);
          setPhase('CUT_FOR_DEAL');
          sounds.playCardSlide();
          break;
        }

        case 'DEAL_CARDS': {
          const hand1 = payload.p1Hand as Card[];
          const hand2 = payload.p2Hand as Card[];
          const remDeck = payload.deck as Card[];
          const dl = payload.dealer as PlayerId;
          setDealer(dl);
          setP1Hand(hand1);
          setP2Hand(hand2);
          setOriginalP1Hand(hand1);
          setOriginalP2Hand(hand2);
          setP1ShowHand([]);
          setP2ShowHand([]);
          setCrib([]);
          setStarterCard(null);
          setDeck(remDeck);
          setP1SelectedDiscards([]);
          setP2SelectedDiscards([]);
          setHasConfirmedLocalDiscard(false);
          setCurrentPegSequence([]);
          setAllPlayedPegCards([]);
          setLastAnnouncement(null);
          setGoCalledBy(null);
          setPhase('DISCARD_TO_CRIB');
          sounds.playCardSlide();
          break;
        }

        case 'REMOTE_DISCARD': {
          const role = payload.role as PlayerId;
          const discards = payload.discards as Card[];

          if (role === 'p1') {
            setP1SelectedDiscards(discards);
            setP1Hand((prev) => prev.filter((c) => !discards.some((d) => d.id === c.id)));
            setP1ShowHand((prev) => prev.filter((c) => !discards.some((d) => d.id === c.id)));
          } else {
            setP2SelectedDiscards(discards);
            setP2Hand((prev) => prev.filter((c) => !discards.some((d) => d.id === c.id)));
            setP2ShowHand((prev) => prev.filter((c) => !discards.some((d) => d.id === c.id)));
          }
          break;
        }

        case 'CUT_STARTER': {
          const cut = payload.starterCard as Card;
          const rem = payload.deck as Card[];
          setStarterCard(cut);
          setDeck(rem);
          sounds.playCardSnap();

          if (cut.rank === 11) {
            if (rules.hisHeelsPoints > 0) {
              pegPoints(dealer, rules.hisHeelsPoints, 'His Heels (Jack Cut)');
              setLastAnnouncement(
                `${dealer === 'p1' ? player1.name : player2.name} pegged His Heels (+${rules.hisHeelsPoints})!`
              );
            }
            sounds.playChampagneCheers();
            setCheersEvent({
              type: 'nobs',
              title: 'Jack Turned Up!',
              subtitle: `Two for his heels! A Jack was cut from the deck! 🎩🥂`,
            });
          }

          const nonDealer = dealer === 'p1' ? 'p2' : 'p1';
          setCurrentTurn(nonDealer);
          setTimeout(() => {
            setPhase('THE_PLAY');
          }, 1200);
          break;
        }

        case 'REMOTE_PLAY_CARD': {
          const c = payload.card as Card;
          const pid = payload.playedBy as PlayerId;

          // Check for 69 cheers
          if (currentPegSequence.length > 0) {
            const lastCard = currentPegSequence[currentPegSequence.length - 1].card;
            const isSixtyNine =
              (lastCard.rank === 6 && c.rank === 9) || (lastCard.rank === 9 && c.rank === 6);
            if (isSixtyNine) {
              sounds.playChampagneCheers();
              setCheersEvent({
                type: 'sixty_nine',
                title: '69 Played!',
                subtitle: `${lastCard.rank === 6 ? '6 then 9' : '9 then 6'} hit the table! Cheers! 🍾`,
              });
            }
          }

          sounds.playCardSnap();

          if (pid === 'p1') {
            setP1Hand((prev) => prev.filter((it) => it.id !== c.id));
          } else {
            setP2Hand((prev) => prev.filter((it) => it.id !== c.id));
          }

          const playResult = scorePegPlay(currentPegSequence, c, rules);
          const playedCardItem: PlayedPlayCard = {
            card: c,
            playedBy: pid,
            runningTotal: playResult.newTotal,
            pointsEarned: playResult.points,
            descriptions: playResult.descriptions,
          };

          if (playResult.points > 0) {
            pegPoints(pid, playResult.points, playResult.descriptions.join(', '));
          }

          const updatedSequence = [...currentPegSequence, playedCardItem];
          setCurrentPegSequence(updatedSequence);
          setAllPlayedPegCards((prev) => [...prev, playedCardItem]);

          const currentAnnouncement =
            playResult.points > 0
              ? `${pid === 'p1' ? player1.name : player2.name}: ${playResult.descriptions.join(', ')} (+${playResult.points})`
              : null;
          setLastAnnouncement(currentAnnouncement);

          const opponentId: PlayerId = pid === 'p1' ? 'p2' : 'p1';
          const p1Remaining = pid === 'p1' ? p1Hand.filter((it) => it.id !== c.id) : p1Hand;
          const p2Remaining = pid === 'p2' ? p2Hand.filter((it) => it.id !== c.id) : p2Hand;

          if (p1Remaining.length === 0 && p2Remaining.length === 0) {
            if (playResult.newTotal !== rules.peggingLimit) {
              pegPoints(pid, rules.goPoints, 'Last Card (1 pt)');
            }
            setTimeout(() => {
              sounds.playBigScore();
              setPhase('THE_SHOW');
              setShowStage('non_dealer');
            }, 1500);
            return;
          }

          if (playResult.newTotal === rules.peggingLimit) {
            sounds.playBigScore();
            setTimeout(() => {
              setCurrentPegSequence([]);
              setGoCalledBy(null);
              const nextHand = opponentId === 'p1' ? p1Remaining : p2Remaining;
              if (nextHand.length > 0) {
                setCurrentTurn(opponentId);
              } else {
                setCurrentTurn(pid);
              }
            }, 800);
          } else {
            const oppHand = opponentId === 'p1' ? p1Remaining : p2Remaining;
            const oppCanPlay = oppHand.some((it) => playResult.newTotal + it.value <= rules.peggingLimit);
            if (oppCanPlay) {
              setCurrentTurn(opponentId);
              setGoCalledBy(null);
            } else {
              const actHand = pid === 'p1' ? p1Remaining : p2Remaining;
              const actCanPlay = actHand.some((it) => playResult.newTotal + it.value <= rules.peggingLimit);
              if (!actCanPlay) {
                pegPoints(pid, rules.goPoints, 'Go (1 pt)');
                setTimeout(() => {
                  setCurrentPegSequence([]);
                  setGoCalledBy(null);
                  if (oppHand.length > 0) {
                    setCurrentTurn(opponentId);
                  } else {
                    setCurrentTurn(pid);
                  }
                }, 800);
              }
            }
          }
          break;
        }

        case 'REMOTE_CALL_GO': {
          sounds.playGo();
          const callerId = payload.playerId as PlayerId;
          const oppId: PlayerId = callerId === 'p1' ? 'p2' : 'p1';
          setGoCalledBy(callerId);

          const oppHand = oppId === 'p1' ? p1Hand : p2Hand;
          const curTotal =
            currentPegSequence.length > 0
              ? currentPegSequence[currentPegSequence.length - 1].runningTotal
              : 0;

          const oppCanPlay = oppHand.some((it) => curTotal + it.value <= rules.peggingLimit);
          if (oppCanPlay) {
            setLastAnnouncement(
              `${callerId === 'p1' ? player1.name : player2.name} calls "Go!"`
            );
            setCurrentTurn(oppId);
          } else {
            const lastPlayer =
              currentPegSequence.length > 0
                ? currentPegSequence[currentPegSequence.length - 1].playedBy
                : oppId;
            pegPoints(lastPlayer, rules.goPoints, 'Go (1 pt)');
            setLastAnnouncement('Reset count — 1 pt for Go');
            setTimeout(() => {
              setCurrentPegSequence([]);
              setGoCalledBy(null);
              setCurrentTurn(oppId);
            }, 1000);
          }
          break;
        }

        case 'REMOTE_CONFIRM_SHOW': {
          const pts = payload.points as number;
          const nextStage = payload.nextStage as 'non_dealer' | 'dealer' | 'crib' | 'deal_next';
          const scorerRole = payload.scorerRole as PlayerId;

          pegPoints(scorerRole, pts, 'Hand Score');

          if (nextStage === 'deal_next') {
            const nextDealer: PlayerId = dealer === 'p1' ? 'p2' : 'p1';
            setDealer(nextDealer);
            if (onlineRoom?.myRole === nextDealer) {
              handleProceedToDeal();
            }
          } else {
            setShowStage(nextStage);
          }
          break;
        }

        case 'REMOTE_REMATCH': {
          const nextDealer = payload.dealer as PlayerId;
          setDealer(nextDealer);
          setP1Pegs({ front: 0, back: 0 });
          setP2Pegs({ front: 0, back: 0 });
          setWinner(null);
          if (onlineRoom?.myRole === nextDealer) {
            handleProceedToDeal();
          }
          break;
        }

        default:
          break;
      }
    },
    [
      onlineRoom,
      currentPegSequence,
      dealer,
      p1Hand,
      p2Hand,
      pegPoints,
      player1.name,
      player2.name,
      rules,
    ]
  );

  // Setup SSE connection when in an online room
  useEffect(() => {
    if (!onlineRoom) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      return;
    }

    const eventSource = new EventSource(`/api/rooms/${onlineRoom.roomId}/events`);
    sseRef.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'CONNECTED') {
          if (data.p2Name && onlineRoom.myRole === 'p1') {
            setPlayer2((p) => ({ ...p, name: data.p2Name, isAi: false }));
            setIsWaitingForGuest(false);
          }
        } else if (data.type === 'PLAYER_JOINED') {
          setPlayer2((p) => ({ ...p, name: data.p2Name, isAi: false }));
          setIsWaitingForGuest(false);
          sounds.playVictory();
        } else if (data.type === 'ROOM_ACTION') {
          if (data.fromRole === onlineRoom.myRole) {
            // My own action echo, already applied
            return;
          }
          handleRemoteAction(data.actionType, data.payload || {});
        }
      } catch (e) {
        console.error('Error handling SSE event:', e);
      }
    };

    return () => {
      eventSource.close();
      sseRef.current = null;
    };
  }, [onlineRoom, handleRemoteAction]);

  // Handle auto-advancing to cut starter once both players have discarded in online mode
  useEffect(() => {
    if (gameMode !== 'online' || phase !== 'DISCARD_TO_CRIB') return;

    if (
      p1SelectedDiscards.length === rules.cardsToCrib &&
      p2SelectedDiscards.length === rules.cardsToCrib
    ) {
      setCrib([...p1SelectedDiscards, ...p2SelectedDiscards]);
      setPhase('CUT_STARTER');
    }
  }, [gameMode, phase, p1SelectedDiscards, p2SelectedDiscards, rules.cardsToCrib]);

  // Start new local match
  const handleStartGame = (mode: GameMode) => {
    setGameMode(mode);
    const isP2Ai = mode === 'vs_ai';

    setPlayer2((prev) => ({
      ...prev,
      name: isP2Ai ? 'Computer AI' : 'Player 2',
      isAi: isP2Ai,
    }));

    setP1Pegs({ front: 0, back: 0 });
    setP2Pegs({ front: 0, back: 0 });
    setWinner(null);

    // Initial Cut for Deal
    setPhase('CUT_FOR_DEAL');
    const freshDeck = shuffleDeck(createDeck());
    const c1 = freshDeck[0];
    const c2 = freshDeck[1];
    setP1CutCard(c1);
    setP2CutCard(c2);

    const firstDealer: PlayerId = c1.rank <= c2.rank ? 'p1' : 'p2';
    setDealer(firstDealer);
  };

  // Start online match once guest is connected
  const handleStartOnlineMatch = () => {
    setGameMode('online');
    setP1Pegs({ front: 0, back: 0 });
    setP2Pegs({ front: 0, back: 0 });
    setWinner(null);

    const freshDeck = shuffleDeck(createDeck());
    const c1 = freshDeck[0];
    const c2 = freshDeck[1];
    setP1CutCard(c1);
    setP2CutCard(c2);

    const firstDealer: PlayerId = c1.rank <= c2.rank ? 'p1' : 'p2';
    setDealer(firstDealer);
    setPhase('CUT_FOR_DEAL');

    dispatchOnlineAction('INIT_ONLINE_MATCH', {
      dealer: firstDealer,
      p1CutCard: c1,
      p2CutCard: c2,
    });
  };

  // Proceed to Deal Phase
  const handleProceedToDeal = useCallback(() => {
    sounds.playCardSlide();
    const freshDeck = shuffleDeck(createDeck());
    const handSize = rules.dealHandSize;

    const hand1 = freshDeck.slice(0, handSize);
    const hand2 = freshDeck.slice(handSize, handSize * 2);
    const remainingDeck = freshDeck.slice(handSize * 2);

    setP1Hand(hand1);
    setP2Hand(hand2);
    setOriginalP1Hand(hand1);
    setOriginalP2Hand(hand2);
    setP1ShowHand(hand1);
    setP2ShowHand(hand2);
    setCrib([]);
    setStarterCard(null);
    setDeck(remainingDeck);

    setP1SelectedDiscards([]);
    setP2SelectedDiscards([]);
    setHasConfirmedLocalDiscard(false);
    setActiveDiscardPlayer('p1');
    setCurrentPegSequence([]);
    setAllPlayedPegCards([]);
    setLastAnnouncement(null);
    setGoCalledBy(null);

    setPhase('DISCARD_TO_CRIB');

    if (gameMode === 'pass_and_play') {
      setShowPassShield(false);
    }

    if (gameMode === 'online') {
      dispatchOnlineAction('DEAL_CARDS', {
        p1Hand: hand1,
        p2Hand: hand2,
        deck: remainingDeck,
        dealer,
      });
    }
  }, [dealer, dispatchOnlineAction, gameMode, rules.dealHandSize]);

  // Card selection in Discard phase
  const handleToggleSelectDiscard = (card: Card) => {
    const isP1 =
      gameMode === 'online'
        ? onlineRoom?.myRole === 'p1'
        : activeDiscardPlayer === 'p1';
    const selected = isP1 ? p1SelectedDiscards : p2SelectedDiscards;
    const setSelected = isP1 ? setP1SelectedDiscards : setP2SelectedDiscards;

    if (selected.some((c) => c.id === card.id)) {
      setSelected(selected.filter((c) => c.id !== card.id));
      sounds.playCardSlide();
    } else {
      if (selected.length < rules.cardsToCrib) {
        setSelected([...selected, card]);
        sounds.playCardSnap();
      }
    }
  };

  const handleDropToCrib = (card: Card) => {
    const isP1 =
      gameMode === 'online'
        ? onlineRoom?.myRole === 'p1'
        : activeDiscardPlayer === 'p1';
    const selected = isP1 ? p1SelectedDiscards : p2SelectedDiscards;
    const setSelected = isP1 ? setP1SelectedDiscards : setP2SelectedDiscards;

    if (!selected.some((c) => c.id === card.id) && selected.length < rules.cardsToCrib) {
      setSelected([...selected, card]);
      sounds.playCardSnap();
    }
  };

  // Confirm Discards
  const handleConfirmDiscards = useCallback(() => {
    if (gameMode === 'online') {
      const myRole = onlineRoom?.myRole || 'p1';
      if (myRole === 'p1') {
        const remaining = p1Hand.filter(
          (c) => !p1SelectedDiscards.some((sel) => sel.id === c.id)
        );
        setP1Hand(remaining);
        setP1ShowHand(remaining);
        setHasConfirmedLocalDiscard(true);
        dispatchOnlineAction('REMOTE_DISCARD', {
          role: 'p1',
          discards: p1SelectedDiscards,
        });
      } else {
        const remaining = p2Hand.filter(
          (c) => !p2SelectedDiscards.some((sel) => sel.id === c.id)
        );
        setP2Hand(remaining);
        setP2ShowHand(remaining);
        setHasConfirmedLocalDiscard(true);
        dispatchOnlineAction('REMOTE_DISCARD', {
          role: 'p2',
          discards: p2SelectedDiscards,
        });
      }
      return;
    }

    if (activeDiscardPlayer === 'p1') {
      const remainingHand1 = p1Hand.filter(
        (c) => !p1SelectedDiscards.some((sel) => sel.id === c.id)
      );
      setP1Hand(remainingHand1);
      setP1ShowHand(remainingHand1);

      if (gameMode === 'vs_ai') {
        const aiDiscards = chooseAiDiscards(p2Hand, dealer === 'p2', rules);
        const remainingHand2 = p2Hand.filter(
          (c) => !aiDiscards.some((sel) => sel.id === c.id)
        );
        setP2SelectedDiscards(aiDiscards);
        setP2Hand(remainingHand2);
        setP2ShowHand(remainingHand2);
        setCrib([...p1SelectedDiscards, ...aiDiscards]);
        startCutStarter();
      } else if (gameMode === 'pass_and_play') {
        setActiveDiscardPlayer('p2');
        setShieldMessage('Ready for Player 2 to choose cards for the Crib');
        setShowPassShield(true);
      } else {
        setActiveDiscardPlayer('p2');
      }
    } else {
      const remainingHand2 = p2Hand.filter(
        (c) => !p2SelectedDiscards.some((sel) => sel.id === c.id)
      );
      setP2Hand(remainingHand2);
      setP2ShowHand(remainingHand2);
      setCrib([...p1SelectedDiscards, ...p2SelectedDiscards]);
      startCutStarter();
    }
  }, [
    activeDiscardPlayer,
    dealer,
    dispatchOnlineAction,
    gameMode,
    onlineRoom?.myRole,
    p1Hand,
    p1SelectedDiscards,
    p2Hand,
    p2SelectedDiscards,
    rules,
  ]);

  const startCutStarter = () => {
    setPhase('CUT_STARTER');
    setShowPassShield(false);
  };

  // Cut Starter Card Phase
  const handleCutStarterCard = useCallback(() => {
    sounds.playCardSnap();
    const cut = deck[0];
    const rest = deck.slice(1);
    setStarterCard(cut);
    setDeck(rest);

    if (gameMode === 'online') {
      dispatchOnlineAction('CUT_STARTER', {
        starterCard: cut,
        deck: rest,
      });
    }

    // His Heels: Jack cut scores 2 points for the dealer
    if (cut.rank === 11) {
      if (rules.hisHeelsPoints > 0) {
        pegPoints(dealer, rules.hisHeelsPoints, 'His Heels (Jack Cut)');
        setLastAnnouncement(
          `${dealer === 'p1' ? player1.name : player2.name} pegged His Heels (+${rules.hisHeelsPoints})!`
        );
      }
      sounds.playChampagneCheers();
      setCheersEvent({
        type: 'nobs',
        title: 'Jack Turned Up!',
        subtitle: `Two for his heels! A Jack was cut from the deck! 🎩🥂`,
      });
    }

    const nonDealer = dealer === 'p1' ? 'p2' : 'p1';
    setCurrentTurn(nonDealer);

    setTimeout(() => {
      setPhase('THE_PLAY');
      if (gameMode === 'pass_and_play' && nonDealer === 'p2') {
        setShieldMessage(`Non-dealer leads the pegging play`);
        setShowPassShield(true);
      }
    }, 1200);
  }, [
    deck,
    dealer,
    rules.hisHeelsPoints,
    pegPoints,
    player1.name,
    player2.name,
    gameMode,
    dispatchOnlineAction,
  ]);

  // Pegging Phase: Play a Card
  const handlePlayCard = useCallback(
    (card: Card, playerId: PlayerId) => {
      sounds.playCardSnap();

      // Check for 69 or 96 played back-to-back: "cheers" champagne animation!
      if (currentPegSequence.length > 0) {
        const lastCard = currentPegSequence[currentPegSequence.length - 1].card;
        const isSixtyNine =
          (lastCard.rank === 6 && card.rank === 9) ||
          (lastCard.rank === 9 && card.rank === 6);

        if (isSixtyNine) {
          sounds.playChampagneCheers();
          setCheersEvent({
            type: 'sixty_nine',
            title: '69 Played!',
            subtitle: `${lastCard.rank === 6 ? '6 then 9' : '9 then 6'} hit the table! Cheers! 🍾`,
          });
        }
      }

      if (playerId === 'p1') {
        setP1Hand((prev) => prev.filter((c) => c.id !== card.id));
      } else {
        setP2Hand((prev) => prev.filter((c) => c.id !== card.id));
      }

      if (gameMode === 'online') {
        dispatchOnlineAction('REMOTE_PLAY_CARD', { card, playedBy: playerId });
      }

      const playResult = scorePegPlay(currentPegSequence, card, rules);
      const playedCardItem: PlayedPlayCard = {
        card,
        playedBy: playerId,
        runningTotal: playResult.newTotal,
        pointsEarned: playResult.points,
        descriptions: playResult.descriptions,
      };

      if (playResult.points > 0) {
        pegPoints(playerId, playResult.points, playResult.descriptions.join(', '));
      }

      const updatedSequence = [...currentPegSequence, playedCardItem];
      setCurrentPegSequence(updatedSequence);
      setAllPlayedPegCards((prev) => [...prev, playedCardItem]);

      const currentAnnouncement =
        playResult.points > 0
          ? `${playerId === 'p1' ? player1.name : player2.name}: ${playResult.descriptions.join(', ')} (+${playResult.points})`
          : null;
      setLastAnnouncement(currentAnnouncement);

      const opponentId: PlayerId = playerId === 'p1' ? 'p2' : 'p1';
      const p1Remaining = playerId === 'p1' ? p1Hand.filter((c) => c.id !== card.id) : p1Hand;
      const p2Remaining = playerId === 'p2' ? p2Hand.filter((c) => c.id !== card.id) : p2Hand;

      if (p1Remaining.length === 0 && p2Remaining.length === 0) {
        if (playResult.newTotal !== rules.peggingLimit) {
          pegPoints(playerId, rules.goPoints, 'Last Card (1 pt)');
        }
        setTimeout(() => {
          sounds.playBigScore();
          setPhase('THE_SHOW');
          setShowStage('non_dealer');
        }, 1500);
        return;
      }

      if (playResult.newTotal === rules.peggingLimit) {
        sounds.playBigScore();
        setTimeout(() => {
          setCurrentPegSequence([]);
          setGoCalledBy(null);
          const nextLeader = opponentId;
          const nextHand = nextLeader === 'p1' ? p1Remaining : p2Remaining;
          if (nextHand.length > 0) {
            setCurrentTurn(nextLeader);
          } else {
            setCurrentTurn(playerId);
          }
        }, 800);
      } else {
        const opponentHand = opponentId === 'p1' ? p1Remaining : p2Remaining;
        const opponentCanPlay = opponentHand.some(
          (c) => playResult.newTotal + c.value <= rules.peggingLimit
        );

        if (opponentCanPlay) {
          setCurrentTurn(opponentId);
          setGoCalledBy(null);
          if (gameMode === 'pass_and_play' && opponentId === 'p2' && !player2.isAi) {
            setShieldMessage(`Player 2's turn to peg`);
            setShowPassShield(true);
          } else if (gameMode === 'pass_and_play' && opponentId === 'p1') {
            setShieldMessage(`Player 1's turn to peg`);
            setShowPassShield(true);
          }
        } else {
          const activeHand = playerId === 'p1' ? p1Remaining : p2Remaining;
          const activeCanPlay = activeHand.some(
            (c) => playResult.newTotal + c.value <= rules.peggingLimit
          );

          if (!activeCanPlay) {
            pegPoints(playerId, rules.goPoints, 'Go (1 pt)');
            setTimeout(() => {
              setCurrentPegSequence([]);
              setGoCalledBy(null);
              if (opponentHand.length > 0) {
                setCurrentTurn(opponentId);
              } else {
                setCurrentTurn(playerId);
              }
            }, 800);
          } else {
            setLastAnnouncement(
              `Opponent says "Go" — ${playerId === 'p1' ? player1.name : player2.name} plays again`
            );
          }
        }
      }
    },
    [
      currentPegSequence,
      rules,
      p1Hand,
      p2Hand,
      gameMode,
      dispatchOnlineAction,
      pegPoints,
      player1.name,
      player2.name,
      player2.isAi,
    ]
  );

  // Calling "Go" explicitly
  const handleCallGo = useCallback(() => {
    sounds.playGo();
    const opponentId: PlayerId = currentTurn === 'p1' ? 'p2' : 'p1';
    setGoCalledBy(currentTurn);

    if (gameMode === 'online') {
      dispatchOnlineAction('REMOTE_CALL_GO', { playerId: currentTurn });
    }

    const opponentHand = opponentId === 'p1' ? p1Hand : p2Hand;
    const currentTotal =
      currentPegSequence.length > 0
        ? currentPegSequence[currentPegSequence.length - 1].runningTotal
        : 0;

    const opponentCanPlay = opponentHand.some(
      (c) => currentTotal + c.value <= rules.peggingLimit
    );

    if (opponentCanPlay) {
      setLastAnnouncement(`${currentTurn === 'p1' ? player1.name : player2.name} calls "Go!"`);
      setCurrentTurn(opponentId);
    } else {
      const lastPlayer =
        currentPegSequence.length > 0
          ? currentPegSequence[currentPegSequence.length - 1].playedBy
          : opponentId;
      pegPoints(lastPlayer, rules.goPoints, 'Go (1 pt)');
      setLastAnnouncement('Reset count — 1 pt for Go');

      setTimeout(() => {
        setCurrentPegSequence([]);
        setGoCalledBy(null);
        setCurrentTurn(opponentId);
      }, 1000);
    }
  }, [
    currentTurn,
    gameMode,
    dispatchOnlineAction,
    p1Hand,
    p2Hand,
    currentPegSequence,
    rules,
    pegPoints,
    player1.name,
    player2.name,
  ]);

  // AI Turn in Pegging Phase
  useEffect(() => {
    if (phase !== 'THE_PLAY') return;
    if (currentTurn !== 'p2' || !player2.isAi) return;

    const timer = setTimeout(() => {
      startTransition(() => {
        const aiCard = chooseAiPlayCard(p2Hand, currentPegSequence, rules);
        if (aiCard) {
          handlePlayCard(aiCard, 'p2');
        } else {
          handleCallGo();
        }
      });
    }, 700);

    return () => clearTimeout(timer);
  }, [
    phase,
    currentTurn,
    player2.isAi,
    p2Hand,
    currentPegSequence,
    rules,
    handlePlayCard,
    handleCallGo,
  ]);

  // Show Phase Hand Calculations
  const nonDealerId: PlayerId = dealer === 'p1' ? 'p2' : 'p1';
  const dealerId: PlayerId = dealer;

  const currentShowPlayer =
    showStage === 'non_dealer'
      ? nonDealerId === 'p1'
        ? player1
        : player2
      : dealerId === 'p1'
      ? player1
      : player2;

  const currentShowCards =
    showStage === 'non_dealer'
      ? nonDealerId === 'p1'
        ? p1ShowHand
        : p2ShowHand
      : showStage === 'dealer'
      ? dealerId === 'p1'
        ? p1ShowHand
        : p2ShowHand
      : crib;

  const currentShowBreakdown =
    starterCard && currentShowCards.length > 0
      ? scoreHand(currentShowCards, starterCard, showStage === 'crib', rules)
      : { total: 0, items: [] };

  // Trigger Cheers champagne when "One for his knob" happens in The Show
  useEffect(() => {
    if (phase !== 'THE_SHOW' || !starterCard) {
      setCelebratedNobsStage(null);
      return;
    }
    const hasNobs = currentShowBreakdown.items.some((it) => it.category === 'nobs');
    const stageKey = `${showStage}_${currentShowPlayer.id}`;
    if (hasNobs && celebratedNobsStage !== stageKey) {
      setCelebratedNobsStage(stageKey);
      sounds.playChampagneCheers();
      setCheersEvent({
        type: 'nobs',
        title: 'One for His Knob!',
        subtitle: `${currentShowPlayer.name} has the Jack matching starter ${starterCard.suit}! 🎩🥂`,
      });
    }
  }, [
    phase,
    showStage,
    currentShowPlayer.id,
    currentShowPlayer.name,
    currentShowBreakdown.items,
    celebratedNobsStage,
    starterCard,
  ]);

  // Total steps in The Show
  const totalShowSteps = rules.dealerScoresCribOnly ? 2 : 3;
  const currentShowStep =
    showStage === 'non_dealer'
      ? 1
      : showStage === 'dealer'
      ? 2
      : rules.dealerScoresCribOnly
      ? 2
      : 3;

  // Advance The Show stages
  const handleConfirmShowScore = (points: number) => {
    pegPoints(currentShowPlayer.id, points, `${showStage === 'crib' ? 'Crib' : 'Hand'} Score`);

    const checkWinScore =
      currentShowPlayer.id === 'p1' ? p1Pegs.front + points : p2Pegs.front + points;
    if (checkWinScore >= rules.targetScore) {
      return;
    }

    let nextStage: 'non_dealer' | 'dealer' | 'crib' | 'deal_next' = 'non_dealer';

    if (showStage === 'non_dealer') {
      if (rules.dealerScoresCribOnly) {
        nextStage = 'crib';
        setShowStage('crib');
      } else {
        nextStage = 'dealer';
        setShowStage('dealer');
      }
    } else if (showStage === 'dealer') {
      nextStage = 'crib';
      setShowStage('crib');
    } else {
      nextStage = 'deal_next';
      const nextDealer: PlayerId = dealer === 'p1' ? 'p2' : 'p1';
      setDealer(nextDealer);
      handleProceedToDeal();
    }

    if (gameMode === 'online') {
      dispatchOnlineAction('REMOTE_CONFIRM_SHOW', {
        points,
        nextStage,
        scorerRole: currentShowPlayer.id,
      });
    }
  };

  // Online Room Creators & Joiners
  const handleCreateOnlineRoom = async (hostName: string) => {
    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: hostName,
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const roomInfo: OnlineRoomInfo = {
        roomId: data.roomId,
        myRole: 'p1',
        myToken: data.playerToken,
        p1Name: hostName,
        p2Name: null,
        isConnected: true,
      };
      setOnlineRoom(roomInfo);
      setGameMode('online');
      setPlayer1((p) => ({ ...p, name: hostName, isAi: false }));
      setIsWaitingForGuest(true);
      const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${data.roomId}`;
      return { roomId: data.roomId, inviteUrl };
    } catch {
      return null;
    }
  };

  const handleJoinOnlineRoom = async (roomId: string, guestName: string) => {
    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId,
          playerName: guestName,
        }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      const roomInfo: OnlineRoomInfo = {
        roomId: data.roomId,
        myRole: 'p2',
        myToken: data.playerToken,
        p1Name: data.room.p1Name,
        p2Name: guestName,
        isConnected: true,
      };
      setOnlineRoom(roomInfo);
      setGameMode('online');
      setPlayer1((p) => ({ ...p, name: data.room.p1Name, isAi: false }));
      setPlayer2((p) => ({ ...p, name: guestName, isAi: false }));
      setIsWaitingForGuest(false);
      setIsOnlineModalOpen(false);
      return true;
    } catch {
      return false;
    }
  };

  // Helper values for active cards in Pegging
  const currentTotal =
    currentPegSequence.length > 0
      ? currentPegSequence[currentPegSequence.length - 1].runningTotal
      : 0;

  const isOnline = gameMode === 'online';
  const myOnlineRole = onlineRoom?.myRole || 'p1';
  const isMyTurn = !isOnline || currentTurn === myOnlineRole;

  const displayHand = isOnline
    ? myOnlineRole === 'p1'
      ? p1Hand
      : p2Hand
    : currentTurn === 'p1'
    ? p1Hand
    : p2Hand;

  const opponentRemainingCount = isOnline
    ? (myOnlineRole === 'p1' ? p2Hand : p1Hand).length
    : (currentTurn === 'p1' ? p2Hand : p1Hand).length;

  const canPlayAnyCard = displayHand.some(
    (c) => currentTotal + c.value <= rules.peggingLimit
  );

  return (
    <div className="min-h-screen bg-[#110e0a] text-amber-50 flex flex-col font-sans select-none overflow-x-hidden">
      {/* Universal Top Bar */}
      <header className="sticky top-0 z-40 bg-[#19140e]/95 backdrop-blur-md border-b border-[#382618] px-3 py-2 flex items-center justify-between gap-4">
        {/* Brand Lockup */}
        <div
          className="flex items-center gap-2.5 cursor-pointer"
          onClick={() => phase !== 'TITLE' && setPhase('TITLE')}
          title="2 Bears Cribbage - Return to Title Screen"
        >
          <TwoBearsIcon size="sm" />
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-black tracking-tight text-amber-200 leading-none">
              2 BEARS CRIBBAGE
            </span>
            <span className="text-[9px] uppercase font-mono tracking-wider text-amber-500/80 hidden sm:inline leading-tight mt-0.5">
              Cozy Duels
            </span>
          </div>
        </div>

        {/* Online Room Badge (if connected) */}
        {onlineRoom && (
          <button
            onClick={() => setIsOnlineModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-500/60 text-emerald-200 text-xs font-mono shadow"
            title="View Room & Share Link"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold">{onlineRoom.roomId}</span>
            <span className="text-[10px] text-emerald-400">({myOnlineRole.toUpperCase()})</span>
          </button>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Rules Quick Ref */}
          <button
            onClick={() => setIsQuickRefOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#271d15] hover:bg-[#382a1d] text-amber-200 border border-amber-900/60 text-xs font-semibold flex items-center gap-1"
            title="Cribbage Rules & Scoring Cheat Sheet"
          >
            <span>📖</span>
            <span className="hidden sm:inline">Rules</span>
          </button>

          {/* House Rules Customizer */}
          <button
            onClick={() => setIsRulesModalOpen(true)}
            className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#271d15] hover:bg-[#382a1d] text-amber-200 border border-amber-900/60 text-xs font-semibold flex items-center gap-1"
            title="Customize Cribbage House Rules"
          >
            <span>⚙️</span>
            <span className="hidden sm:inline">House Rules</span>
          </button>

          {/* Audio Mute Toggle */}
          <button
            onClick={handleToggleMute}
            className="p-1.5 sm:px-2 sm:py-1 rounded-lg bg-[#271d15] hover:bg-[#382a1d] text-amber-200 border border-amber-900/60 text-xs font-semibold"
            title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>

          {/* New Match Button */}
          {phase !== 'TITLE' && (
            <button
              onClick={() => setPhase('TITLE')}
              className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-800/60 text-xs font-semibold"
            >
              Exit
            </button>
          )}
        </div>
      </header>

      {/* Visual Cribbage Wooden Board (Always accessible with dual-peg leap mechanics) */}
      {phase !== 'TITLE' && (
        <CribbageBoard
          player1={player1}
          player2={player2}
          p1Pegs={p1Pegs}
          p2Pegs={p2Pegs}
          targetScore={rules.targetScore}
          isExpanded={isBoardExpanded}
          onToggleExpand={() => setIsBoardExpanded((prev) => !prev)}
          recentScoreDiff={recentScoreDiff}
        />
      )}

      {/* Main Playfield Content Area */}
      <main className="flex-1 w-full max-w-4xl mx-auto p-3 sm:p-5 flex flex-col justify-between">
        {/* ================= PHASE 1: TITLE SCREEN ================= */}
        {phase === 'TITLE' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-6">
            <TwoBearsIcon size="xl" className="mb-3 ring-4 ring-amber-500/30 shadow-2xl" />

            <h1 className="text-3xl sm:text-5xl font-black text-amber-100 tracking-tight mb-2">
              2 Bears Cribbage
            </h1>

            <p className="text-xs sm:text-sm text-amber-200/80 max-w-md mb-8 leading-relaxed">
              Cozy, tactile two-player cribbage designed for phones. Drag-and-drop cards, an authentic wooden pegboard with leapfrog pegs, and customizable house rules.
            </p>

            {/* Game Mode Selectors */}
            <div className="w-full max-w-md space-y-3 mb-8">
              {/* Option 1: Play Online across 2 phones */}
              <button
                onClick={() => setIsOnlineModalOpen(true)}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-600 hover:from-emerald-500 hover:to-amber-500 active:scale-[0.98] text-amber-50 font-black text-sm sm:text-base shadow-xl border border-emerald-400/60 transition-all text-left flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌐</span>
                    <span className="text-white font-black">Play Online (2 Phones)</span>
                    <span className="text-[10px] bg-emerald-950 text-emerald-300 font-mono px-2 py-0.5 rounded-full border border-emerald-500/50">
                      $0 FREE · NO LOGIN
                    </span>
                  </div>
                  <div className="text-[11px] font-normal text-emerald-100/90 mt-0.5">
                    Invite a friend with a room code or 1-tap share link
                  </div>
                </div>
                <span className="text-xl text-amber-200">→</span>
              </button>

              <button
                onClick={() => handleStartGame('pass_and_play')}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 active:scale-[0.98] text-slate-950 font-black text-sm sm:text-base shadow-xl border border-amber-300 transition-all text-left flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span>📱</span>
                    <span>Pass &amp; Play (1 Phone)</span>
                  </div>
                  <div className="text-[11px] font-normal opacity-90 mt-0.5">
                    Share one phone secretly with private hand shields
                  </div>
                </div>
                <span className="text-xl">→</span>
              </button>

              <button
                onClick={() => handleStartGame('vs_ai')}
                className="w-full p-4 rounded-2xl bg-[#251d16] hover:bg-[#33271d] active:scale-[0.98] text-amber-100 font-bold text-sm sm:text-base border border-amber-900/80 transition-all text-left flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span>🤖</span>
                    <span>Solo vs Computer AI</span>
                  </div>
                  <div className="text-[11px] font-normal text-amber-300/70 mt-0.5">
                    Tactical cribbage bot with optimal discard and pegging AI
                  </div>
                </div>
                <span className="text-xl text-amber-400">→</span>
              </button>

              <button
                onClick={() => handleStartGame('side_by_side')}
                className="w-full p-4 rounded-2xl bg-[#251d16] hover:bg-[#33271d] active:scale-[0.98] text-amber-100 font-bold text-sm sm:text-base border border-amber-900/80 transition-all text-left flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span>👥</span>
                    <span>Open Table / Side-by-Side</span>
                  </div>
                  <div className="text-[11px] font-normal text-amber-300/70 mt-0.5">
                    Face-to-face table mode for iPads or friendly open hands
                  </div>
                </div>
                <span className="text-xl text-amber-400">→</span>
              </button>
            </div>

            {/* Quick Rules Preview Pill */}
            <div className="flex items-center gap-2 text-xs text-amber-400/80 font-mono">
              <span>Goal: {rules.targetScore} pts</span>
              <span>·</span>
              <span>Deal: {rules.dealHandSize} cards</span>
              <span>·</span>
              <span>Peg limit: {rules.peggingLimit}</span>
              <button
                onClick={() => setIsRulesModalOpen(true)}
                className="underline hover:text-amber-200 ml-1 font-sans"
              >
                Change rules
              </button>
            </div>
          </div>
        )}

        {/* ================= PHASE 2: CUT FOR DEAL ================= */}
        {phase === 'CUT_FOR_DEAL' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-4">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400 mb-2">
              Traditional Ritual
            </span>
            <h2 className="text-2xl font-black text-amber-100 mb-6">
              Cut the Deck for Deal
            </h2>
            <p className="text-xs text-stone-300 mb-6">
              Lowest card deals first. (Ace is lowest, King highest)
            </p>

            <div className="flex items-center justify-center gap-8 mb-8">
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-amber-300">{player1.name}</span>
                {p1CutCard && <PlayingCard card={p1CutCard} size="lg" />}
                <span className="text-xs font-mono text-stone-400">
                  {p1CutCard ? `${getRankLabel(p1CutCard.rank)}${getSuitSymbol(p1CutCard.suit)}` : ''}
                </span>
              </div>

              <span className="text-xl font-bold text-amber-500">VS</span>

              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-sky-300">{player2.name}</span>
                {p2CutCard && <PlayingCard card={p2CutCard} size="lg" />}
                <span className="text-xs font-mono text-stone-400">
                  {p2CutCard ? `${getRankLabel(p2CutCard.rank)}${getSuitSymbol(p2CutCard.suit)}` : ''}
                </span>
              </div>
            </div>

            <div className="mb-6 p-3 bg-amber-950/40 border border-amber-600/40 rounded-xl text-xs text-amber-200">
              <span className="font-bold">
                {dealer === 'p1' ? player1.name : player2.name}
              </span>{' '}
              wins the cut and deals first!
            </div>

            {(!isOnline || myOnlineRole === dealer) ? (
              <button
                onClick={handleProceedToDeal}
                className="py-3 px-8 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-xl border border-amber-300 transition-transform active:scale-95"
              >
                Deal Cards ({rules.dealHandSize} each) →
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs text-amber-300/80 font-mono">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <span>Waiting for dealer ({dealer === 'p1' ? player1.name : player2.name}) to deal cards...</span>
              </div>
            )}
          </div>
        )}

        {/* ================= PASS PHONE PRIVACY SHIELD ================= */}
        {showPassShield && (
          <div className="my-auto">
            <PassPhoneShield
              nextPlayer={activeDiscardPlayer === 'p2' ? player2 : currentTurn === 'p2' ? player2 : player1}
              actionMessage={shieldMessage}
              onReveal={() => setShowPassShield(false)}
            />
          </div>
        )}

        {/* ================= PHASE 3: DISCARD TO CRIB ================= */}
        {!showPassShield && phase === 'DISCARD_TO_CRIB' && (
          <div className="flex-1 flex flex-col justify-between my-auto">
            {isOnline && hasConfirmedLocalDiscard ? (
              <div className="w-full bg-[#181a17] border border-[#333d32] rounded-2xl p-6 text-center space-y-3 shadow-xl">
                <div className="text-4xl animate-bounce">📥</div>
                <h3 className="text-base font-bold text-amber-200">
                  Your {rules.cardsToCrib} cards are in the Crib!
                </h3>
                <p className="text-xs text-stone-300 max-w-sm mx-auto">
                  Cards sent secretly to the Crib box. Waiting for {myOnlineRole === 'p1' ? player2.name : player1.name} to choose discards...
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-950/60 border border-amber-600/40 text-xs text-amber-300 font-mono">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  <span>Waiting for opponent...</span>
                </div>
              </div>
            ) : (
              <DiscardPhase
                activePlayer={
                  isOnline
                    ? myOnlineRole === 'p1'
                      ? player1
                      : player2
                    : activeDiscardPlayer === 'p1'
                    ? player1
                    : player2
                }
                dealer={dealer}
                cards={
                  isOnline
                    ? myOnlineRole === 'p1'
                      ? p1Hand
                      : p2Hand
                    : activeDiscardPlayer === 'p1'
                    ? p1Hand
                    : p2Hand
                }
                selectedCards={
                  isOnline
                    ? myOnlineRole === 'p1'
                      ? p1SelectedDiscards
                      : p2SelectedDiscards
                    : activeDiscardPlayer === 'p1'
                    ? p1SelectedDiscards
                    : p2SelectedDiscards
                }
                rules={rules}
                onToggleSelectCard={handleToggleSelectDiscard}
                onDropToCrib={handleDropToCrib}
                onConfirmDiscards={handleConfirmDiscards}
              />
            )}
          </div>
        )}

        {/* ================= PHASE 4: CUT STARTER CARD ================= */}
        {!showPassShield && phase === 'CUT_STARTER' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-6">
            <span className="text-xs font-mono uppercase tracking-widest text-amber-400 mb-2">
              The Starter Card
            </span>
            <h2 className="text-2xl font-black text-amber-100 mb-2">
              Non-Dealer Cuts the Deck
            </h2>
            <p className="text-xs text-stone-300 max-w-sm mb-8">
              Cut the deck to reveal the starter card. If a Jack is revealed, the dealer scores
              &quot;His Heels&quot; (+{rules.hisHeelsPoints} pts) immediately!
            </p>

            <button
              onClick={handleCutStarterCard}
              className="group relative transform transition-transform active:scale-95 cursor-pointer"
            >
              <div className="w-24 h-36 rounded-xl bg-gradient-to-br from-red-950 to-red-900 border-2 border-amber-500/70 shadow-2xl flex items-center justify-center text-amber-300 font-bold text-sm">
                <div className="flex flex-col items-center">
                  <span className="text-2xl">✂️</span>
                  <span className="mt-1">Tap to Cut</span>
                </div>
              </div>
            </button>
          </div>
        )}

        {/* ================= PHASE 5: THE PLAY (PEGGING) ================= */}
        {!showPassShield && phase === 'THE_PLAY' && (
          <div className="flex-1 flex flex-col justify-between gap-4">
            {/* Opponent Card Indicators (Face Down) */}
            <div className="flex items-center justify-between px-2 text-xs text-stone-400">
              <span className="font-semibold text-stone-300">
                {isOnline
                  ? `${myOnlineRole === 'p1' ? player2.name : player1.name}'s Hand (${opponentRemainingCount} left):`
                  : `${currentTurn === 'p1' ? player2.name : player1.name}'s Remaining Hand:`}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: opponentRemainingCount }).map((_, i) => (
                  <div
                    key={`opp_card_back_${i}`}
                    className="w-7 h-10 rounded bg-red-950 border border-red-700/60 shadow-sm"
                  />
                ))}
              </div>
            </div>

            {/* Central Felt Play Table */}
            <PeggingPlayTable
              currentSequence={currentPegSequence}
              allPlayedCards={allPlayedPegCards}
              starterCard={starterCard}
              currentTurn={currentTurn}
              player1={player1}
              player2={player2}
              dealer={dealer}
              runningTotal={currentTotal}
              peggingLimit={rules.peggingLimit}
              rules={rules}
              canPlayAnyCard={canPlayAnyCard}
              onDropCard={(c) => {
                if (isMyTurn) {
                  if (currentTotal + c.value <= rules.peggingLimit) {
                    handlePlayCard(c, currentTurn);
                  }
                }
              }}
              onCallGo={() => {
                if (isMyTurn) {
                  handleCallGo();
                }
              }}
              lastAnnouncement={lastAnnouncement}
            />

            {/* Active Player's Hand Cards (Drag & Drop or Tap to Play) */}
            <div className="bg-[#181a17] border border-[#333d32] rounded-2xl p-3 shadow-lg">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-amber-200">
                  {isOnline
                    ? isMyTurn
                      ? 'Your Playable Cards (Your Turn!):'
                      : `Waiting for ${currentTurn === 'p1' ? player1.name : player2.name} to peg...`
                    : `${currentTurn === 'p1' ? player1.name : player2.name}'s Playable Cards:`}
                </span>
                <span className="text-[11px] text-stone-400">
                  {isMyTurn ? 'Drag card to felt or tap to play' : 'Turn in progress'}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap py-1">
                {displayHand.map((card) => {
                  const isLegal = isMyTurn && currentTotal + card.value <= rules.peggingLimit;
                  return (
                    <PlayingCard
                      key={`play_${card.id}`}
                      card={card}
                      disabled={!isLegal}
                      size="md"
                      onClick={() => {
                        if (isLegal) {
                          handlePlayCard(card, currentTurn);
                        }
                      }}
                      onDragStart={(e) => {
                        if (isLegal) {
                          e.dataTransfer.setData('application/json', JSON.stringify(card));
                        }
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= PHASE 6: THE SHOW (COUNTING HANDS & CRIB) ================= */}
        {phase === 'THE_SHOW' && starterCard && (
          <div className="flex-1 flex flex-col justify-center my-auto">
            <ShowCountingPhase
              currentStage={showStage}
              handOwner={currentShowPlayer}
              isCrib={showStage === 'crib'}
              cards={currentShowCards}
              starterCard={starterCard}
              breakdown={currentShowBreakdown}
              manualScoring={rules.manualScoring}
              dealerScoresCribOnly={rules.dealerScoresCribOnly}
              stepNumber={currentShowStep}
              totalSteps={totalShowSteps}
              onConfirmScore={handleConfirmShowScore}
            />
          </div>
        )}

        {/* ================= PHASE 7: GAME OVER / VICTORY ================= */}
        {phase === 'GAME_OVER' && winner && (
          <GameOverModal
            winner={winner}
            loser={winner.id === 'p1' ? player2 : player1}
            winnerScore={winner.id === 'p1' ? p1Pegs.front : p2Pegs.front}
            loserScore={winner.id === 'p1' ? p2Pegs.front : p1Pegs.front}
            targetScore={rules.targetScore}
            skunkLine={rules.targetScore === 121 ? 90 : Math.floor(rules.targetScore * 0.75)}
            onRematch={() => {
              const nextDealer: PlayerId = dealer === 'p1' ? 'p2' : 'p1';
              setDealer(nextDealer);
              setP1Pegs({ front: 0, back: 0 });
              setP2Pegs({ front: 0, back: 0 });
              setWinner(null);

              if (gameMode === 'online') {
                dispatchOnlineAction('REMOTE_REMATCH', { dealer: nextDealer });
              }
              handleProceedToDeal();
            }}
            onOpenRules={() => setIsRulesModalOpen(true)}
          />
        )}
      </main>

      {/* Online Room Host & Join Modal */}
      <OnlineRoomModal
        isOpen={isOnlineModalOpen}
        onClose={() => setIsOnlineModalOpen(false)}
        onCreateRoom={handleCreateOnlineRoom}
        onJoinRoom={handleJoinOnlineRoom}
        activeRoomId={onlineRoom?.roomId}
        initialCode={urlInviteCode}
        isWaitingForOpponent={isWaitingForGuest}
        opponentName={player2.isAi ? null : player2.name}
        onStartOnlineMatch={handleStartOnlineMatch}
      />

      {/* House Rules Configuration Modal */}
      <HouseRulesModal
        currentRules={rules}
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
        onSaveRules={(newRules) => setRules(newRules)}
      />

      {/* Rules Quick Reference Cheat Sheet Modal */}
      <RulesQuickRefModal
        isOpen={isQuickRefOpen}
        onClose={() => setIsQuickRefOpen(false)}
        rules={rules}
      />

      {/* Celebratory Cheers Champagne Animation Overlay */}
      <CheersAnimation
        event={cheersEvent}
        onDismiss={() => setCheersEvent(null)}
      />
    </div>
  );
}
