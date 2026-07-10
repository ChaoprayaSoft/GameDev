/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ScreenType, KeyBinds, KeyLabels, DEFAULT_BINDS, DEFAULT_LABELS } from './types';
import { audio } from './utils/audio';

import MainMenu from './components/MainMenu';
import OptionsScreen from './components/OptionsScreen';
import GameScreen from './components/GameScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = React.useState<ScreenType>('MENU');
  
  // Persistent sound mute state
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(() => {
    const stored = localStorage.getItem('game_sound_enabled');
    return stored === null ? true : stored === 'true';
  });

  // Persistent customizable bindings
  const [binds, setBinds] = React.useState<KeyBinds>(() => {
    const stored = localStorage.getItem('game_custom_binds');
    return stored ? JSON.parse(stored) : { ...DEFAULT_BINDS };
  });

  // Persistent key labels
  const [labels, setLabels] = React.useState<KeyLabels>(() => {
    const stored = localStorage.getItem('game_custom_labels');
    return stored ? JSON.parse(stored) : { ...DEFAULT_LABELS };
  });

  // Initialize and keep audio system in sync
  React.useEffect(() => {
    audio.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleToggleSound = () => {
    const newEnabled = !soundEnabled;
    setSoundEnabled(newEnabled);
    localStorage.setItem('game_sound_enabled', newEnabled.toString());
  };

  const handleUpdateBinds = (newBinds: KeyBinds, newLabels: KeyLabels) => {
    setBinds(newBinds);
    setLabels(newLabels);
    localStorage.setItem('game_custom_binds', JSON.stringify(newBinds));
    localStorage.setItem('game_custom_labels', JSON.stringify(newLabels));
  };

  return (
    <div className="w-screen h-screen bg-gradient-to-br from-blue-950 via-[#13072e] to-black text-white flex flex-col justify-between select-none overflow-hidden relative">
      {/* Immersive galactic floating back grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))]" />

      <AnimatePresence mode="wait">
        {currentScreen === 'MENU' && (
          <motion.div
            key="screen-menu"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="w-full h-full flex flex-col"
          >
            <MainMenu
              onNavigate={setCurrentScreen}
              soundEnabled={soundEnabled}
              onToggleSound={handleToggleSound}
            />
          </motion.div>
        )}

        {currentScreen === 'OPTIONS' && (
          <motion.div
            key="screen-options"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="w-full h-full flex flex-col"
          >
            <OptionsScreen
              binds={binds}
              labels={labels}
              onUpdateBinds={handleUpdateBinds}
              onBack={() => setCurrentScreen('MENU')}
            />
          </motion.div>
        )}

        {currentScreen === 'GAME' && (
          <motion.div
            key="screen-game"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="w-full h-full flex flex-col"
          >
            <GameScreen
              binds={binds}
              labels={labels}
              onBack={() => setCurrentScreen('MENU')}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
