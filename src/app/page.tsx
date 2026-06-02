'use client';
import { useState } from 'react';
import LobbyScreen from '@/components/ui/LobbyScreen';
import GameScreen from '@/components/game/GameScreen';
import type { GameConfig } from '@/lib/types';

export default function Home() {
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);

  if (gameConfig) {
    return <GameScreen config={gameConfig} onExit={() => setGameConfig(null)} />;
  }
  return <LobbyScreen onStart={setGameConfig} />;
}
