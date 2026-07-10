/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface KeyBinds {
  up: string;     // e.g., "KeyW", "ArrowUp"
  down: string;   // e.g., "KeyS", "ArrowDown"
  left: string;   // e.g., "KeyA", "ArrowLeft"
  right: string;  // e.g., "KeyD", "ArrowRight"
  jump: string;   // e.g., "Space"
  attack: string; // e.g., "KeyP"
  skill: string;  // e.g., "KeyO"
}

export interface KeyLabels {
  up: string;
  down: string;
  left: string;
  right: string;
  jump: string;
  attack: string;
  skill: string;
}

export type ScreenType = 'MENU' | 'OPTIONS' | 'GAME';

export const DEFAULT_BINDS: KeyBinds = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  attack: 'KeyP',
  skill: 'KeyO',
};

export const DEFAULT_LABELS: KeyLabels = {
  up: 'W',
  down: 'S',
  left: 'A',
  right: 'D',
  jump: 'Space',
  attack: 'P',
  skill: 'O',
};
