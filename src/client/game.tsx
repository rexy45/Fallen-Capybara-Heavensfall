import './index.css';
import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

function GameContainer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    iframeRef.current?.focus();

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      iframeRef.current?.focus();
    };

    const onMessage = async (event: MessageEvent) => {
      if (event.data?.type === 'HEAVENSFALL_SUBMIT_SCORE') {
        try {
          await fetch('/api/score/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(event.data.payload ?? {}),
          });
        } catch (err) {
          console.error('Failed to submit Heavensfall score:', err);
        }
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('message', onMessage);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen toggle unavailable:', err);
    } finally {
      iframeRef.current?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-screen h-screen bg-black overflow-hidden"
    >
      <button
        type="button"
        onClick={toggleFullscreen}
        className="absolute top-3 right-3 z-50 px-3 py-1.5 rounded text-xs font-semibold tracking-wide bg-black/70 text-[#F4EFE6] border border-[#D8A657]/50 hover:bg-[#D8A657] hover:text-black transition-colors cursor-pointer"
      >
        {isFullscreen ? '✕ Exit Fullscreen' : '⛶ Fullscreen'}
      </button>

      <iframe
        ref={iframeRef}
        src="./game/index.html"
        title="Fallen Capybara: Heavensfall"
        allow="autoplay; fullscreen; gamepad; pointer-lock"
        allowFullScreen
        className="w-full h-full border-0 block"
      />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameContainer />
  </StrictMode>
);
