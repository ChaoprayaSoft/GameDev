/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, RefreshCw, Key, HelpCircle, Sparkles } from 'lucide-react';
import { KeyBinds, KeyLabels, DEFAULT_BINDS, DEFAULT_LABELS } from '../types';
import { audio } from '../utils/audio';

interface OptionsScreenProps {
  binds: KeyBinds;
  labels: KeyLabels;
  onUpdateBinds: (newBinds: KeyBinds, newLabels: KeyLabels) => void;
  onBack: () => void;
}

type RebindingTarget = 'up' | 'down' | 'left' | 'right' | 'jump' | 'attack' | 'skill' | null;

export default function OptionsScreen({ binds, labels, onUpdateBinds, onBack }: OptionsScreenProps) {
  const [rebinding, setRebinding] = React.useState<RebindingTarget>(null);

  // Helper to turn e.code to high-quality readable Thai/English short labels
  const getReadableLabel = (code: string): string => {
    if (code.startsWith('Key')) return code.slice(3).toUpperCase();
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
    if (code === 'Space') return 'Space';
    if (code === 'ArrowLeft') return '◀ ซ้าย';
    if (code === 'ArrowRight') return '▶ ขวา';
    if (code === 'ArrowUp') return '▲ บน';
    if (code === 'ArrowDown') return '▼ ล่าง';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
    if (code === 'AltLeft' || code === 'AltRight') return 'Alt';
    if (code === 'Enter') return 'Enter';
    if (code === 'KeyZ') return 'Z';
    if (code === 'KeyX') return 'X';
    if (code === 'KeyC') return 'C';
    return code;
  };

  React.useEffect(() => {
    if (!rebinding) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const newCode = e.code;
      const newLabel = getReadableLabel(newCode);

      // Create updated binds and labels
      const updatedBinds = { ...binds, [rebinding]: newCode };
      const updatedLabels = { ...labels, [rebinding]: newLabel };

      onUpdateBinds(updatedBinds, updatedLabels);
      audio.playSuccess();
      setRebinding(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [rebinding, binds, labels, onUpdateBinds]);

  const handleReset = () => {
    audio.playSuccess();
    onUpdateBinds({ ...DEFAULT_BINDS }, { ...DEFAULT_LABELS });
  };

  const startRebinding = (target: RebindingTarget) => {
    audio.playClick();
    setRebinding(target);
  };

  const bindingList: { id: Exclude<RebindingTarget, null>; name: string; desc: string; color: string }[] = [
    { id: 'up', name: 'เดินขึ้น (Move Up)', desc: 'เคลื่อนตัวไปทางด้านบนของแผนที่สามมิติ', color: 'from-blue-500 to-indigo-500' },
    { id: 'down', name: 'เดินลง (Move Down)', desc: 'เคลื่อนตัวมาทางด้านล่างของแผนที่สามมิติ', color: 'from-blue-500 to-indigo-500' },
    { id: 'left', name: 'เดินซ้าย (Move Left)', desc: 'เคลื่อนตัวไปทางซ้ายของหน้าจอ', color: 'from-pink-500 to-rose-500' },
    { id: 'right', name: 'เดินขวา (Move Right)', desc: 'เคลื่อนตัวไปทางขวาของหน้าจอ', color: 'from-emerald-500 to-teal-500' },
    { id: 'jump', name: 'กระโดด (Jump)', desc: 'กระโดดข้ามสิ่งกีดขวางหรือหลบสิ่งของด้วยปุ่ม Space', color: 'from-violet-500 to-purple-500' },
    { id: 'attack', name: 'ต่อย / โจมตี (Punch - ปุ่ม P)', desc: 'ฟาดฟันโจมตีด้วยความเร็ว ปล่อย Hit Box รอบตัวศัตรู', color: 'from-amber-500 to-orange-500' },
    { id: 'skill', name: 'ระเบิดพลังสกิล (Ultimate Skill - ปุ่ม O)', desc: 'ระเบิดวงแหวนพลังออร่าขยายขนาดกว้างรอบตัว', color: 'from-cyan-500 to-blue-500' },
  ];

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-6 md:p-12 select-none overflow-y-auto font-sans">
      
      {/* Background Decorative Accents */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
      <div className="absolute top-10 right-20 w-80 h-80 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-fuchsia-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Header Area */}
      <div className="w-full max-w-2xl flex items-center justify-between z-10">
        <motion.button
          id="btn-back-options"
          whileHover={{ scale: 1.05, x: -3 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            audio.playClick();
            onBack();
          }}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all cursor-pointer outline-none border-0 font-bold"
        >
          <ArrowLeft size={18} />
          <span>ย้อนกลับ</span>
        </motion.button>

        <h2 className="text-white font-black text-xl md:text-2xl tracking-tight text-right flex items-center gap-2">
          <Key className="text-cyan-400 animate-pulse" size={24} />
          <span>ตั้งค่าการบังคับ (Options)</span>
        </h2>
      </div>

      {/* Main Form Box */}
      <div className="w-full max-w-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-6 md:p-8 my-6 flex-1 flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-10 relative">
        <div>
          {/* Header instructions */}
          <div className="flex items-start gap-3 mb-6 bg-indigo-950/40 p-4 rounded-2xl border border-indigo-500/20">
            <Sparkles className="text-cyan-300 shrink-0 mt-0.5" size={20} />
            <div className="text-xs md:text-sm text-slate-300">
              <p className="font-bold text-white mb-1 text-cyan-200">วิธีการเปลี่ยนปุ่มบังคับ:</p>
              <p>คลิกที่การ์ดการทำงานที่คุณต้องการเปลี่ยน จากนั้นกดปุ่มใหม่บนแป้นพิมพ์ (Keyboard) ของคุณทันทีเพื่อบันทึกการตั้งค่า</p>
            </div>
          </div>

          {/* Action List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bindingList.map((item) => {
              const isActive = rebinding === item.id;
              const boundKey = labelForCode(binds[item.id], labels[item.id]);

              return (
                <motion.div
                  key={item.id}
                  id={`card-bind-${item.id}`}
                  whileHover={!isActive ? { scale: 1.02, y: -2 } : {}}
                  onClick={() => !rebinding && startRebinding(item.id)}
                  className={`relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isActive
                      ? 'bg-gradient-to-br from-indigo-950/80 to-purple-950/80 border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_30px_rgba(34,211,238,0.25)]'
                      : 'bg-white/5 border-white/5 hover:border-white/15 hover:bg-white/10 shadow-[0_4px_12px_rgba(0,0,0,0.15)]'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="pr-2">
                      <h4 className="text-white font-bold text-sm md:text-base">{item.name}</h4>
                      <p className="text-slate-400 text-[11px] md:text-xs mt-1 leading-relaxed">{item.desc}</p>
                    </div>

                    {/* Styled Badge Indicator */}
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm transition-all shadow-inner ${
                        isActive
                          ? 'bg-cyan-400 text-slate-950 animate-bounce'
                          : `bg-slate-950 text-cyan-300 border border-cyan-500/20`
                      }`}
                    >
                      {isActive ? '...' : boundKey}
                    </div>
                  </div>

                  {/* Rebinding overlay overlay state */}
                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 rounded-2xl bg-slate-950/90 backdrop-blur-xs flex items-center justify-center text-center p-3 z-20"
                      >
                        <div className="animate-pulse flex flex-col items-center">
                          <span className="text-cyan-300 font-black text-sm mb-1 tracking-wider uppercase">
                            🔴 กำลังรับคีย์ใหม่...
                          </span>
                          <span className="text-white/60 text-[10px] md:text-xs">
                            กดปุ่มใดก็ได้บนคีย์บอร์ดเพื่อบันทึก
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions of the Option Panel */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mt-8 pt-6 border-t border-white/5">
          <motion.button
            id="btn-reset-options"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleReset}
            disabled={!!rebinding}
            className="w-full sm:w-auto px-5 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 disabled:opacity-50 transition-colors rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer border-0 outline-none"
          >
            <RefreshCw size={16} />
            <span>คืนค่าเริ่มต้น (Reset Default)</span>
          </motion.button>

          <div className="hidden sm:block flex-1" />

          <p className="text-slate-500 text-xs text-center sm:text-right">
            ข้อมูลการบังคับจะบันทึกลงในเครื่องของคุณโดยอัตโนมัติ
          </p>
        </div>
      </div>

      {/* Decorative prompt instruction */}
      <div className="text-white/30 text-xs text-center font-mono">
        PRESETS: CUSTOM KEYS &bull; CURRENT STATUS: CALIBRATED
      </div>
    </div>
  );
}

// Inline helper to label codes cleanly
function labelForCode(code: string, label: string): string {
  if (code === 'Space') return 'SPACE';
  if (code === 'ArrowLeft') return '◀';
  if (code === 'ArrowRight') return '▶';
  if (code === 'ArrowUp') return '▲';
  if (code === 'ArrowDown') return '▼';
  return label;
}
