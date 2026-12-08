import './index.css';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

function GameContainer() {
  useEffect(() => {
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
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', margin: 0, padding: 0, overflow: 'hidden', background: '#0b1018' }}>
      <iframe
        src="./game/index.html"
        title="Fallen Capybara: Heavensfall"
        allow="autoplay; fullscreen; gamepad"
        style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
      />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameContainer />
  </StrictMode>
);
