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

  // Sauvegarde best-effort à la fermeture (mobile/Safari inclus)
  useEffect(() => {
    const onBeforeUnload = () => flushPendingSaves();
    const onPageHide = () => flushPendingSaves();

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  // ---- Écran d’accueil ----
  if (!playerName) {
    const safeStart = () => {
      const name = sanitizePlayerName(inputName.trim());
      if (!name) return;
      setPlayerName(name);
      localStorage.setItem(CURRENT_PLAYER_KEY, name);
    };

    return (
      <div className="kmt-wrapper">
        <header className="kmt-header">
          <div className="kmt-h-left"></div>
          <div className="kmt-h-center">Kids Math Trainer</div>
          <div className="kmt-h-right"></div>
        </header>

        <main className="kmt-main">
          <section className="kmt-card text-center">
            <h1 className="text-2xl font-semibold text-slate-800">
              Bienvenue 👋
            </h1>
            <p className="text-slate-600 mt-2">
              Entre ton prénom pour commencer
            </p>

            <div className="mt-3">
              <input
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') safeStart();
                }}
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
                onClick={safeStart}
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

  // ---- Après login : on lance le module principal ----
  return (
    <MathTrainer
      playerName={playerName}
      onLogout={async () => {
        await flushPendingSaves();
        localStorage.removeItem(CURRENT_PLAYER_KEY);
        window.location.reload();
      }}
    />
  );
}
