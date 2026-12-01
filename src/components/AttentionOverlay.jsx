import React, { useEffect, useState } from 'react';
import { AlertTriangle, ScanLine } from 'lucide-react';

const DISPLAY_DURATION_MS = 5000;

export default function AttentionOverlay({ label }) {
  const [secondsLeft, setSecondsLeft] = useState(DISPLAY_DURATION_MS / 1000);

  useEffect(() => {
    const expiresAt = Date.now() + DISPLAY_DURATION_MS;
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="attention-overlay" role="alertdialog" aria-modal="true" aria-live="assertive" aria-label="Demo attention alert">
      <div className="attention-glitch" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
      </div>
      <div className="attention-content">
        <div className="attention-symbol"><AlertTriangle size={32} /></div>
        <span className="attention-eyebrow"><i /> DEMO ALERT · NO REAL INCIDENT</span>
        <h2>ATTENTION NEEDED</h2>
        <p>Investigation required for <strong>{label}</strong></p>
        <div className="attention-progress"><span /></div>
        <div className="attention-foot"><span><ScanLine size={14} /> DEMO LOCK · SCREEN UNLOCKS AUTOMATICALLY</span><strong>{secondsLeft}s</strong></div>
      </div>
    </div>
  );
}
