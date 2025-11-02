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
    <div className="kmt-wrapper">
      <header className="kmt-header">
        <div className="kmt-h-left"></div>
        <div className="kmt-h-center">Kids Math Trainer</div>
        <div className="kmt-h-right"></div>
      </header>

      <main className="kmt-main">
        <section className="kmt-card text-center">
          <h1 className="text-2xl font-semibold text-slate-800">Bienvenue 👋</h1>
          <p className="text-slate-600 mt-2">Entre ton prénom pour commencer</p>

          <div className="mt-3">
            <input
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && inputName.trim()) setPlayerName(sanitizePlayerName(inputName.trim())); }}
              className="kmt-input-lg"
              type="text"
              placeholder="Prénom"
              autoCapitalize="words"
              autoComplete="given-name"
            />
          </div>

          <div className="mt-4">
            <button
              disabled={!inputName.trim()}
              onClick={() => setPlayerName(sanitizePlayerName(inputName.trim()))}
              className="kmt-btn kmt-btn-primary disabled:opacity-50"
            >
              Commencer
            </button>
          </div>
        </section>
      </main>
    </div>
  );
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
