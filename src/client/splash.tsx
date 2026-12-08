import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { LeaderboardResponse } from '../shared/api';

export const Splash = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/leaderboard');
        if (!res.ok) return;
        const data = (await res.json()) as LeaderboardResponse;
        if (active) setLeaderboard(data);
      } catch {
        // Fallback silently to empty state
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const entries = leaderboard?.entries ?? [];
  const personalBest = leaderboard?.personalBest ?? null;
  return (
    <div className="relative flex flex-col justify-between min-h-screen w-full overflow-hidden bg-[#0B0D12] text-[#F4EFE6] select-none">
      {/* 16:9 Cover Banner with Dark Gradient Vignette */}
      <div className="relative w-full flex-1 flex items-end justify-center overflow-hidden">
        <img
          src="./thumbnail.png"
          alt="Fallen Capybara: Heavensfall"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-[#0B0D12]/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/80 via-transparent to-[#0B0D12]/80" />

        {/* Cover Card Content */}
        <div className="relative z-10 w-full max-w-2xl mx-auto px-5 pb-6 pt-8 flex flex-col items-center text-center gap-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded border border-[#D8A657]/60 bg-black/75 text-[#D8A657] text-[11px] font-bold tracking-[0.2em] uppercase">
            3D ACTION • BOSS RUSH
          </span>

          <h1 className="text-2xl sm:text-4xl font-black tracking-wider text-[#F4EFE6] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
            FALLEN CAPYBARA: <span className="text-[#D8A657]">HEAVENSFALL</span>
          </h1>

          <p className="max-w-lg text-xs sm:text-sm text-[#F4EFE6]/85 leading-relaxed">
            Exiled from the High Heavens. Reclaim your celestial blade, purify the three Corrupted Shrines, and ascend North Peak.
          </p>

          {/* Top 5 Shrine Leaderboard */}
          <div
            id="leaderboard-mount"
            data-slot="redis-leaderboard"
            className="w-full max-w-md rounded-md border border-[#D8A657]/65 bg-[#0B0D12]/90 px-4 py-3 text-xs text-[#F4EFE6] shadow-[0_0_18px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center justify-between border-b border-[#D8A657]/25 pb-1.5 mb-2">
              <span className="font-bold tracking-wider text-[#D8A657] uppercase">
                Top 5 Shrine Leaderboard
              </span>
              {personalBest && (
                <span className="text-[11px] text-[#F4EFE6]/75">
                  Best: <strong className="text-[#FFD66B]">{personalBest.score.toLocaleString()}</strong> ({personalBest.rank})
                </span>
              )}
            </div>

            {loading ? (
              <div className="py-1 text-center text-[11px] text-[#F4EFE6]/55">
                Loading Shrine records...
              </div>
            ) : entries.length === 0 ? (
              <div className="py-1 text-center text-[11px] text-[#F4EFE6]/70">
                Be the first to claim the Shrine!
              </div>
            ) : (
              <ul className="space-y-1">
                {entries.map((entry, idx) => (
                  <li
                    key={`${entry.username}-${idx}`}
                    className="flex items-center justify-between py-0.5 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 font-black text-[#D8A657]">#{idx + 1}</span>
                      <span className="truncate font-semibold text-[#F4EFE6]">
                        {entry.username}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#D8A657]/20 border border-[#D8A657]/50 text-[#FFD66B] font-bold text-[10px]">
                        {entry.rank}
                      </span>
                      <span className="font-mono font-bold text-[#F4EFE6]">
                        {entry.score.toLocaleString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
            className="mt-1 px-8 py-3 rounded-md bg-[#D8A657] hover:bg-[#FFD66B] active:scale-[0.98] text-[#0B0D12] font-black text-sm sm:text-base tracking-widest uppercase shadow-[0_0_24px_rgba(216,166,87,0.45)] transition-all cursor-pointer"
          >
            ▶ PLAY NOW
          </button>
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
