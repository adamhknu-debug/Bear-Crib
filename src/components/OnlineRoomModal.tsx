/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TwoBearsIcon } from './TwoBearsIcon';

interface OnlineRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (hostName: string) => Promise<{ roomId: string; inviteUrl: string } | null>;
  onJoinRoom: (roomId: string, guestName: string) => Promise<boolean>;
  activeRoomId?: string | null;
  initialCode?: string;
  isWaitingForOpponent?: boolean;
  opponentName?: string | null;
  onStartOnlineMatch?: () => void;
}

export function OnlineRoomModal({
  isOpen,
  onClose,
  onCreateRoom,
  onJoinRoom,
  activeRoomId,
  initialCode = '',
  isWaitingForOpponent = false,
  opponentName = null,
  onStartOnlineMatch,
}: OnlineRoomModalProps) {
  const [tab, setTab] = useState<'create' | 'join'>(initialCode ? 'join' : 'create');
  const [hostName, setHostName] = useState('Papa Bear');
  const [guestName, setGuestName] = useState('Mama Bear');
  const [joinCodeInput, setJoinCodeInput] = useState(initialCode);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(activeRoomId || null);

  if (!isOpen) return null;

  const currentInviteUrl = createdRoomCode
    ? `${window.location.origin}${window.location.pathname}?room=${createdRoomCode}`
    : '';

  const handleCreate = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await onCreateRoom(hostName.trim() || 'Player 1');
      if (res) {
        setCreatedRoomCode(res.roomId);
      } else {
        setErrorMessage('Failed to create room. Please try again.');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Error creating room');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoin = async () => {
    const rawCode = joinCodeInput.trim().toUpperCase();
    if (!rawCode) {
      setErrorMessage('Please enter a room code');
      return;
    }

    const formattedCode = rawCode.startsWith('BEAR-') ? rawCode : `BEAR-${rawCode}`;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const ok = await onJoinRoom(formattedCode, guestName.trim() || 'Player 2');
      if (!ok) {
        setErrorMessage('Could not join room. Double check the code and ensure room is not full.');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to connect to table');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareInvite = async () => {
    if (!currentInviteUrl || !createdRoomCode) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: '2 Bears Cribbage',
          text: `🐻 Join my 2 Bears Cribbage table! Room: ${createdRoomCode}`,
          url: currentInviteUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    // Fallback: Copy to clipboard
    try {
      await navigator.clipboard.writeText(currentInviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setErrorMessage('Could not copy link automatically. Copy code: ' + createdRoomCode);
    }
  };

  const handleCopyCodeOnly = async () => {
    if (!createdRoomCode) return;
    try {
      await navigator.clipboard.writeText(createdRoomCode);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-[#1f1710] border-2 border-[#543b25] rounded-3xl p-5 sm:p-6 shadow-2xl text-amber-50 relative overflow-hidden flex flex-col">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-amber-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#3d2a1a] mb-4">
          <div className="flex items-center gap-2.5">
            <TwoBearsIcon size="sm" />
            <div>
              <h3 className="text-base sm:text-lg font-black text-amber-100 leading-tight">
                Play on 2 Phones
              </h3>
              <p className="text-[11px] text-amber-300/70">
                100% Free · Direct sync over the web
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#2d1e14] hover:bg-[#3d2a1a] text-amber-300 flex items-center justify-center text-sm font-bold"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* If room is created and waiting for guest */}
        {createdRoomCode && isWaitingForOpponent ? (
          <div className="flex flex-col items-center text-center py-4 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-2xl animate-pulse">
              📱
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider font-mono text-amber-400">
                Table Created
              </span>
              <div className="text-3xl font-black font-mono tracking-wider text-amber-200 mt-1 select-all">
                {createdRoomCode}
              </div>
            </div>

            <p className="text-xs text-amber-200/80 max-w-xs leading-relaxed">
              Invite your opponent to join on their phone or tablet. They don&apos;t need an account!
            </p>

            {/* Quick Share Buttons */}
            <div className="w-full space-y-2 pt-2">
              <button
                onClick={handleShareInvite}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-stone-950 font-black text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
              >
                <span>📲</span>
                <span>{copiedLink ? '✓ Link Copied to Clipboard!' : 'Share Invite Link with Opponent'}</span>
              </button>

              <button
                onClick={handleCopyCodeOnly}
                className="w-full py-2 px-3 rounded-lg bg-[#2b1c11] hover:bg-[#382619] border border-amber-900/60 text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5"
              >
                <span>📋</span>
                <span>Copy Code Only ({createdRoomCode})</span>
              </button>
            </div>

            {/* Waiting Status Indicator */}
            <div className="w-full p-3 rounded-xl bg-[#17110b] border border-amber-900/40 flex items-center justify-center gap-2.5 text-xs text-amber-300/80 mt-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <span>Waiting for Player 2 to connect...</span>
            </div>
          </div>
        ) : createdRoomCode && opponentName ? (
          /* Opponent connected! Ready to play */
          <div className="flex flex-col items-center text-center py-4 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-2xl">
              🎉
            </div>

            <div>
              <span className="text-[11px] uppercase tracking-wider font-mono text-emerald-400">
                Opponent Joined!
              </span>
              <h4 className="text-xl font-black text-amber-100 mt-1">
                {opponentName} is at the table
              </h4>
            </div>

            <p className="text-xs text-amber-200/80">
              Both players are connected. Tap below to deal the cards and cut for the deal!
            </p>

            <button
              onClick={() => {
                onStartOnlineMatch?.();
                onClose();
              }}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-95 text-stone-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 transition-all"
            >
              <span>🃏</span>
              <span>Start Match →</span>
            </button>
          </div>
        ) : (
          /* Tabs: Host vs Join */
          <div className="flex flex-col space-y-4">
            <div className="grid grid-cols-2 p-1 bg-[#150f0a] rounded-xl border border-amber-950">
              <button
                onClick={() => {
                  setTab('create');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs font-black rounded-lg transition-all ${
                  tab === 'create'
                    ? 'bg-amber-600 text-stone-950 shadow-md'
                    : 'text-amber-300/70 hover:text-amber-200'
                }`}
              >
                Host Table
              </button>
              <button
                onClick={() => {
                  setTab('join');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs font-black rounded-lg transition-all ${
                  tab === 'join'
                    ? 'bg-amber-600 text-stone-950 shadow-md'
                    : 'text-amber-300/70 hover:text-amber-200'
                }`}
              >
                Join Table
              </button>
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded-lg bg-rose-950/80 border border-rose-700/60 text-xs text-rose-200 text-center">
                {errorMessage}
              </div>
            )}

            {tab === 'create' ? (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-amber-200 mb-1">
                    Your Name (Host):
                  </label>
                  <input
                    type="text"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    maxLength={20}
                    placeholder="e.g. Papa Bear"
                    className="w-full px-3 py-2 rounded-xl bg-[#140e0a] border border-[#4a3421] text-amber-100 text-sm focus:outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#150e09] border border-amber-900/40 text-[11px] text-amber-300/70 space-y-1">
                  <div className="font-semibold text-amber-200">How online play works:</div>
                  <div>1. Create a table to get an invite code.</div>
                  <div>2. Text or share the link with your friend.</div>
                  <div>3. As soon as they open the link, cards are dealt to both phones!</div>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-stone-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {isLoading ? (
                    <span>Creating table...</span>
                  ) : (
                    <>
                      <span>✨</span>
                      <span>Create Table &amp; Get Code</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-amber-200 mb-1">
                    Room Code:
                  </label>
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. BEAR-7K9A or 7K9A"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#140e0a] border border-[#4a3421] text-amber-100 font-mono tracking-wider text-base uppercase text-center focus:outline-none focus:border-amber-500 font-black"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-amber-200 mb-1">
                    Your Name (Guest):
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    maxLength={20}
                    placeholder="e.g. Mama Bear"
                    className="w-full px-3 py-2 rounded-xl bg-[#140e0a] border border-[#4a3421] text-amber-100 text-sm focus:outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <button
                  onClick={handleJoin}
                  disabled={isLoading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 active:scale-95 text-stone-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {isLoading ? (
                    <span>Joining table...</span>
                  ) : (
                    <>
                      <span>🃏</span>
                      <span>Join Table &amp; Play</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
