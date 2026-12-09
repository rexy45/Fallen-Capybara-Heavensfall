import './index.css';
import { navigateTo } from '@devvit/web/client';
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

export function GameContainer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cinemaMode, setCinemaMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
    );
  });

  useEffect(() => {
    iframeRef.current?.focus();

    let lastSubmittedKey = '';
    const postLeaderboardScore = async (score: unknown, rank: unknown) => {
      const numScore = Number(score);
      if (!Number.isFinite(numScore) || numScore < 0) return;
      const cleanScore = Math.round(numScore);
      const cleanRank = typeof rank === 'string' && rank.trim() ? rank.trim().toUpperCase() : 'B';
      const dedupKey = `${cleanScore}:${cleanRank}`;
      if (dedupKey === lastSubmittedKey) return;
      lastSubmittedKey = dedupKey;

      try {
        await fetch('/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score: cleanScore, rank: cleanRank }),
        });
      } catch (err) {
        console.error('Failed to submit Heavensfall leaderboard score:', err);
      }
    };

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      window.dispatchEvent(new Event('resize'));
      iframeRef.current?.focus();
    };

    const onCustomScore = (event: Event) => {
      const detail = (event as CustomEvent<{ score?: unknown; rank?: unknown }>).detail;
      if (detail && detail.score !== undefined) {
        void postLeaderboardScore(detail.score, detail.rank);
      }
    };

    const onMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; score?: unknown; rank?: unknown; payload?: { score?: unknown; rank?: unknown } }
        | undefined;
      if (!data) return;

      if (data.type === 'heavensfall:score' || data.type === 'GAME_VICTORY' || data.type === 'GAME_DEFEAT') {
        void postLeaderboardScore(data.score, data.rank);
      } else if (data.type === 'HEAVENSFALL_SUBMIT_SCORE') {
        const p = data.payload ?? {};
        void postLeaderboardScore(p.score, p.rank);
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('heavensfall:score', onCustomScore);
    window.addEventListener('message', onMessage);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('heavensfall:score', onCustomScore);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setCinemaMode(false);
        window.dispatchEvent(new Event('resize'));
      }
      iframeRef.current?.focus();
      return;
    }

    if (cinemaMode) {
      setCinemaMode(false);
      window.dispatchEvent(new Event('resize'));
      iframeRef.current?.focus();
      return;
    }

    try {
      await document.documentElement.requestFullscreen();
    } catch {
      try {
        await containerRef.current?.requestFullscreen();
      } catch {
        setCinemaMode((prev) => !prev);
        window.dispatchEvent(new Event('resize'));
      }
    } finally {
      iframeRef.current?.focus();
    }
  };

  const expanded = isFullscreen || cinemaMode;

  return (
    <div
      ref={containerRef}
      className={
        cinemaMode
          ? 'fixed inset-0 w-screen h-[100dvh] max-h-[100dvh] z-50 bg-black overflow-hidden touch-none'
          : 'relative w-screen h-[100dvh] max-h-[100dvh] bg-black overflow-hidden touch-none'
      }
    >
      <div className="absolute top-3 right-3 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="px-3 py-1.5 rounded text-xs font-semibold tracking-wide bg-black/70 text-[#F4EFE6] border border-[#D8A657]/50 hover:bg-[#D8A657] hover:text-black transition-colors cursor-pointer"
        >
          {expanded ? '✕ Exit Fullscreen' : '⛶ Fullscreen'}
        </button>

        <button
          type="button"
          onClick={() =>
            navigateTo('https://rexy45.github.io/Fallen-Capybara-Heavensfall/')
          }
          className="px-3 py-1.5 rounded text-xs font-semibold tracking-wide bg-black/70 text-[#F4EFE6] border border-[#D8A657]/50 hover:bg-[#D8A657] hover:text-black transition-colors cursor-pointer"
        >
          ↗ Pop Out
        </button>
      </div>

      <iframe
        ref={iframeRef}
        src="./game/index.html"
        title="Fallen Capybara: Heavensfall"
        allow="autoplay; fullscreen; gamepad; pointer-lock"
        allowFullScreen
        className="w-full h-full border-0 block touch-none"
      />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameContainer />
  </StrictMode>
);
