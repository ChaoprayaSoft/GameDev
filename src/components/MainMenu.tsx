/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX, Keyboard, Play, HelpCircle } from 'lucide-react';
import { ScreenType } from '../types';
import { audio } from '../utils/audio';

interface MainMenuProps {
  onNavigate: (screen: ScreenType) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export default function MainMenu({ onNavigate, soundEnabled, onToggleSound }: MainMenuProps) {
  const [showHelp, setShowHelp] = React.useState(false);

  const handleAction = (screen: ScreenType) => {
    audio.playClick();
    onNavigate(screen);
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-6 md:p-12 select-none overflow-hidden font-sans">
      {/* Absolute top right settings bar */}
      <div className="absolute top-6 right-6 flex items-center gap-3 z-10">
        <motion.button
          id="sound-toggle-btn"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            onToggleSound();
            audio.playClick();
          }}
          className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer outline-none border-0"
          title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
        >
          {soundEnabled ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </motion.button>
        <motion.button
          id="help-toggle-btn"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setShowHelp(!showHelp);
            audio.playClick();
          }}
          className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer outline-none border-0"
          title="วิธีการเล่น"
        >
          <HelpCircle size={22} />
        </motion.button>
      </div>

      {/* Decorative background grid and ambient glows */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/20 rounded-full blur-[100px] pointer-events-none animate-pulse duration-5000" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-[100px] pointer-events-none animate-pulse duration-5000" />

      {/* Hero Header Area (Logo with gentle floating loop) */}
      <div className="flex-1 flex flex-col items-center justify-center mt-8 max-w-lg">
        <motion.div
          id="logo-container"
          initial={{ y: -50, opacity: 0 }}
          animate={{
            y: [0, -12, 0],
            opacity: 1,
            rotate: [0, 0.5, -0.5, 0],
          }}
          transition={{
            y: {
              duration: 3.2,
              repeat: Infinity,
              ease: "easeInOut",
            },
            rotate: {
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            },
            opacity: {
              duration: 0.8,
            },
          }}
          className="relative drop-shadow-[0_20px_50px_rgba(99,102,241,0.5)] z-20"
        >
          <img
            id="game-logo-img"
            src="https://res.cloudinary.com/mqdyy0ak/image/upload/v1783651459/logo_3_udmdhb.png"
            alt="Game Logo"
            className="w-64 md:w-80 h-auto object-contain select-none pointer-events-none"
            referrerPolicy="no-referrer"
          />
        </motion.div>

        {/* Game subtitle in Thai */}
        <motion.div
          id="game-subtitle"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-center mt-6"
        >
          <span className="px-4 py-1.5 rounded-full text-xs font-bold tracking-widest bg-indigo-500/10 text-cyan-300 border border-cyan-500/20 uppercase font-mono shadow-[0_0_15px_rgba(6,182,212,0.15)]">
            Retro Infinite Slasher
          </span>
          <h2 className="text-white/60 text-sm mt-3 font-semibold tracking-wide">
            ทดสอบฝีมือและการปรับแต่งปุ่มบังคับของคุณ
          </h2>
        </motion.div>
      </div>

      {/* Navigation Menu Buttons (Strictly borderless, bold, Noto Sans Thai) */}
      <motion.div
        id="menu-options"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="w-full max-w-sm flex flex-col gap-4 mb-8 z-20"
      >
        <motion.button
          id="btn-play"
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleAction('GAME')}
          className="relative group w-full py-4 bg-gradient-to-r from-indigo-500 to-cyan-500 text-white font-black text-lg md:text-xl rounded-2xl shadow-[0_8px_30px_rgb(99,102,241,0.35)] hover:shadow-[0_8px_35px_rgba(6,182,212,0.5)] active:scale-95 transition-all duration-200 outline-none select-none border-0 font-sans cursor-pointer flex items-center justify-center gap-3"
        >
          {/* Neon inner highlight */}
          <div className="absolute inset-0 rounded-2xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          <Play className="fill-white" size={20} />
          <span>เข้าสู่การต่อสู้ (เข้าเกม)</span>
        </motion.button>

        <motion.button
          id="btn-options"
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleAction('OPTIONS')}
          className="relative group w-full py-4 bg-white/5 hover:bg-white/10 text-white font-black text-base md:text-lg rounded-2xl shadow-[0_4px_20px_rgba(255,255,255,0.02)] hover:text-cyan-300 transition-all duration-200 outline-none select-none border-0 font-sans cursor-pointer flex items-center justify-center gap-3"
        >
          <Keyboard size={20} />
          <span>ปรับแต่งปุ่มบังคับ (Options)</span>
        </motion.button>
      </motion.div>

      {/* Help info modal */}
      {showHelp && (
        <motion.div
          id="help-modal"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 z-50 font-sans"
        >
          <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 md:p-8 max-w-md w-full relative shadow-[0_0_50px_rgba(99,102,241,0.3)]">
            <h3 className="text-xl font-black text-white mb-4 text-center">🎮 วิธีเล่น & ข้อมูลจำลอง</h3>
            <div className="text-slate-300 space-y-3 text-sm md:text-base">
              <p>
                ในหน้านี้ คุณสามารถเข้าไปสู่ <strong className="text-cyan-300">"Options"</strong> เพื่อตั้งค่าปุ่มบอร์ดบังคับตัวละครของคุณเองได้อย่างอิสระ!
              </p>
              <p>
                เมื่อตั้งค่าแล้ว ให้กด <strong className="text-indigo-400">"เข้าเกม"</strong> เพื่อสัมผัสเกมเพลย์ 2D Action เต็มรูปแบบที่คุณสามารถวิ่ง กระโดด และกดโจมตีศัตรูได้โดยอิงตามปุ่มที่คุณปรับแต่งไว้จริงแบบเรียลไทม์!
              </p>
              <div className="bg-slate-800/80 p-4 rounded-xl border border-white/5 font-mono text-xs text-cyan-200 space-y-1">
                <p>🔹 วิ่งซ้าย-ขวา เพื่อหลบหลีกและเคลื่อนที่</p>
                <p>🔹 กระโดด เพื่อข้ามสิ่งกีดขวางหรือหนาม</p>
                <p>🔹 โจมตี เพื่อทำลายหุ่นยนต์เป้าหมายและสะสมคะแนน!</p>
              </div>
            </div>
            <button
              id="help-close-btn"
              onClick={() => {
                setShowHelp(false);
                audio.playClick();
              }}
              className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-colors cursor-pointer border-0 outline-none"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </motion.div>
      )}

      {/* Footer copyright */}
      <div className="text-white/20 text-[10px] md:text-xs text-center font-mono tracking-wider">
        DEVELOPED BY DEEPMIND GEMINI &bull; 2026
      </div>
    </div>
  );
}
