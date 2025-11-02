import React, { useEffect, useState } from 'react';
import MathTrainer from './components/MathTrainer';
import { sanitizePlayerName, flushPendingSaves } from './services/storage';

const CURRENT_PLAYER_KEY = 'fsrs-current-player';

export default function App() {
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [inputName, setInputName] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem(CURRENT_PLAYER_KEY);
    if (saved) {
      setPlayerName(saved);
    }
  }, []);

  // Flush best-effort si l'utilisateur ferme/masque la page (mobile/Safari)
  useEffect(() => {
    const onBeforeUnload = () => {
      flushPendingSaves();
    };
    const onPageHide = () => {
      flushPendingSaves();
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  function startSession() {
    const clean = sanitizePlayerName(inputName);
    if (!clean) return;
    setPlayerName(clean);
    localStorage.setItem(CURRENT_PLAYER_KEY, clean);
  }

  if (!playerName) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900 p-6">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow p-6 space-y-4 text-center">
          <h1 className="text-xl font-bold">Choisis ton pseudo</h1>
          <p className="text-sm text-slate-600">
            Entre un prénom ou un pseudo. Il servira à sauvegarder ta
            progression sur cet appareil et dans le cloud. Pas de mot de passe.
          </p>

          <input
            className="w-full px-3 py-2 text-lg text-center rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-400"
            placeholder="ex: leo, emma..."
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                startSession();
              }
            }}
          />

          <button
            onClick={startSession}
            disabled={!sanitizePlayerName(inputName)}
            className="w-full px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold shadow disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-700"
          >
            Commencer
          </button>
        </div>
      </div>
    );
  }

  // ICI: on ne rend plus le bouton, on le laisse à MathTrainer
  return (
    <MathTrainer
      playerName={playerName}
      onLogout={async () => {
        // push l'état en attente au cloud avant de quitter
        await flushPendingSaves();
        localStorage.removeItem('fsrs-current-player');
        window.location.reload();
      }}
    />
  );
}
