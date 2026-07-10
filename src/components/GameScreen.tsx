/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as THREE from 'three';
import { 
  ArrowLeft, 
  RefreshCw, 
  Sparkles, 
  Sword, 
  ShieldAlert,
  Volume2,
  VolumeX,
  Keyboard,
  Heart
} from 'lucide-react';
import { KeyBinds, KeyLabels } from '../types';
import { audio } from '../utils/audio';

// 3D Particles used for explosions and item heals
interface GameParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// 2D-on-3D Interactive Enemy
interface Enemy {
  id: string;
  mesh: THREE.Mesh;
  texture: THREE.Texture;
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  hp: number;
  hitCooldown: number;
  flashTimer: number;
  flashColor: 'white' | 'red' | 'none';
  state: 'idle' | 'walk';
  frame: number;
  frameTimer: number;
  facing: 'left' | 'right';
  isDeadFlinging: boolean;
  deadFlingTimer: number;
  knockbackVel: { x: number; y: number; z: number };
}

// Interactive Healing Item
interface GameItem {
  id: string;
  mesh: THREE.Mesh;
  pos: { x: number; y: number; z: number };
  velY: number;
  phase: number;
  isGrounded: boolean;
}

interface GameScreenProps {
  binds: KeyBinds;
  labels: KeyLabels;
  onBack: () => void;
}

export default function GameScreen({ binds, labels, onBack }: GameScreenProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  // States for HUD display and Game Over popup
  const [score, setScore] = React.useState(0);
  const [playerHp, setPlayerHp] = React.useState(5);
  const [highScore, setHighScore] = React.useState(() => {
    return parseInt(localStorage.getItem('game_high_score') || '0', 10);
  });
  const [soundEnabled, setSoundEnabled] = React.useState(audio.isSoundEnabled());
  const [activeKeys, setActiveKeys] = React.useState<Set<string>>(new Set());
  const [showGameHelp, setShowGameHelp] = React.useState(true);
  const [gameOver, setGameOver] = React.useState(false);
  const [screenDamageFlash, setScreenDamageFlash] = React.useState(false);

  // Keep references of Three.js objects to access safely inside the animation loop
  const threeRef = React.useRef<{
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    renderer: THREE.WebGLRenderer | null;
    playerMesh: THREE.Mesh | null;
    playerTexture: THREE.Texture | null;
    groundMesh: THREE.Mesh | null;
    ambientLight: THREE.AmbientLight | null;
    dirLight: THREE.DirectionalLight | null;
    pointLight: THREE.PointLight | null;
    
    enemies: Enemy[];
    items: GameItem[];
    particles: GameParticle[];
    
    hitboxMesh: THREE.Mesh | null;
    skillRingMesh: THREE.Mesh | null;
    
    // Physics and animation state
    playerPos: { x: number; y: number; z: number };
    playerVel: { x: number; y: number; z: number };
    playerFacing: 'left' | 'right';
    playerFacingDir: { x: number; z: number };
    playerState: 'idle' | 'walk' | 'attack' | 'dance';
    playerFrame: number;
    playerFrameTimer: number;
    
    isGrounded: boolean;
    attackCooldown: number;
    skillCooldown: number;
    invulnerabilityFrames: number;
    
    // Skill effect duration states
    hitboxLife: number;
    skillRingLife: number;
    skillRingMaxLife: number;
    
    score: number;
    hp: number;
    gameOver: boolean;
    lastTime: number;
    runTime: number;
    itemSpawnTimer: number;
    keysPressed: Set<string>;
  }>({
    scene: null,
    camera: null,
    renderer: null,
    playerMesh: null,
    playerTexture: null,
    groundMesh: null,
    ambientLight: null,
    dirLight: null,
    pointLight: null,
    
    enemies: [],
    items: [],
    particles: [],
    
    hitboxMesh: null,
    skillRingMesh: null,
    
    playerPos: { x: 0, y: 1.25, z: 0 },
    playerVel: { x: 0, y: 0, z: 0 },
    playerFacing: 'right',
    playerFacingDir: { x: 1, z: 0 },
    playerState: 'idle',
    playerFrame: 0,
    playerFrameTimer: 0,
    
    isGrounded: true,
    attackCooldown: 0,
    skillCooldown: 0,
    invulnerabilityFrames: 0,
    
    hitboxLife: 0,
    skillRingLife: 0,
    skillRingMaxLife: 30,
    
    score: 0,
    hp: 5,
    gameOver: false,
    lastTime: 0,
    runTime: 0,
    itemSpawnTimer: 0,
    keysPressed: new Set<string>(),
  });

  // Sync high score
  React.useEffect(() => {
    localStorage.setItem('game_high_score', highScore.toString());
  }, [highScore]);

  // Sync controls with custom key bindings
  React.useEffect(() => {
    const keysPressed = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (threeRef.current.gameOver) return;

      keysPressed.add(e.code);
      setActiveKeys(new Set(keysPressed));

      const game = threeRef.current;
      game.keysPressed.add(e.code);

      // Update facing direction instantly on key press for responsive feeling
      let tempDx = 0;
      let tempDz = 0;
      if (keysPressed.has(binds.up) || keysPressed.has('ArrowUp')) tempDz -= 1;
      if (keysPressed.has(binds.down) || keysPressed.has('ArrowDown')) tempDz += 1;
      if (keysPressed.has(binds.left) || keysPressed.has('ArrowLeft')) tempDx -= 1;
      if (keysPressed.has(binds.right) || keysPressed.has('ArrowRight')) tempDx += 1;

      if (tempDx !== 0 || tempDz !== 0) {
        const len = Math.sqrt(tempDx * tempDx + tempDz * tempDz);
        game.playerFacingDir = { x: tempDx / len, z: tempDz / len };
        if (tempDx < 0) {
          game.playerFacing = 'left';
        } else if (tempDx > 0) {
          game.playerFacing = 'right';
        }
      }

      // Handle Jump trigger ('Space' key)
      if (e.code === binds.jump && game.isGrounded) {
        game.playerVel.y = 0.35; // jumping impulse
        game.isGrounded = false;
        audio.playJump();
      }

      // Handle Attack trigger ('P' key)
      if ((e.code === binds.attack || e.code === 'KeyP') && game.attackCooldown <= 0) {
        game.playerState = 'attack';
        game.playerFrame = 0;
        game.playerFrameTimer = 0;
        game.attackCooldown = 15; // cooldown frames
        audio.playSlash();

        // Position & Show Hit Box Mesh
        if (game.hitboxMesh) {
          game.hitboxMesh.visible = true;
          const offsetDist = 1.8;
          const fx = game.playerFacingDir.x;
          const fz = game.playerFacingDir.z;
          game.hitboxMesh.position.set(
            game.playerPos.x + fx * offsetDist,
            game.playerPos.y,
            game.playerPos.z + fz * offsetDist
          );
          game.hitboxMesh.scale.set(1.5, 1.2, 1.5);
          game.hitboxMesh.rotation.y = Math.atan2(fx, fz);
          game.hitboxLife = 10; // active for 10 frames
        }

        // Apply physical dash thrust along facing direction
        const dashSpeed = 0.18;
        game.playerVel.x += game.playerFacingDir.x * dashSpeed;
        game.playerVel.z += game.playerFacingDir.z * dashSpeed;

        // Perform attack hit detection
        checkPlayerAttack(false);
      }

      // Handle Ultimate Skill trigger ('O' key)
      if ((e.code === binds.skill || e.code === 'KeyO') && game.skillCooldown <= 0) {
        game.playerState = 'dance'; // cute pose
        game.playerFrame = 0;
        game.playerFrameTimer = 0;
        game.skillCooldown = 180; // 3 seconds cooldown
        audio.playExplosion();

        // Position & Show Ultimate Skill Ring Mesh
        if (game.skillRingMesh) {
          game.skillRingMesh.visible = true;
          game.skillRingMesh.position.set(game.playerPos.x, 0.05, game.playerPos.z);
          game.skillRingMesh.scale.set(0.1, 0.1, 0.1);
          game.skillRingLife = game.skillRingMaxLife;
        }

        // Perform ultimate area of effect blast hit detection
        checkPlayerAttack(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.delete(e.code);
      setActiveKeys(new Set(keysPressed));
      threeRef.current.keysPressed.delete(e.code);
    };

    const handleBlur = () => {
      keysPressed.clear();
      setActiveKeys(new Set());
      threeRef.current.keysPressed.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [binds]);

  // Execute Player Attack Hit Detection on Enemies
  const checkPlayerAttack = (isUltimate: boolean) => {
    const game = threeRef.current;
    if (!game.scene) return;

    const reachDistance = isUltimate ? 6.0 : 2.8;
    const px = game.playerPos.x;
    const pz = game.playerPos.z;

    game.enemies.forEach((enemy) => {
      if (enemy.isDeadFlinging) return;

      const ex = enemy.pos.x;
      const ez = enemy.pos.z;
      const dx = ex - px;
      const dz = ez - pz;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist <= reachDistance) {
        // If normal attack, check if enemy is generally in front of player
        if (!isUltimate) {
          const fx = game.playerFacingDir.x;
          const fz = game.playerFacingDir.z;
          // Dot product to check alignment
          const dot = dx * fx + dz * fz;
          if (dot < -0.2) return; // not in front of player
        }

        // Hit enemy!
        damageEnemy(enemy, isUltimate);
      }
    });
  };

  // Damage or push an enemy back
  const damageEnemy = (enemy: Enemy, isUltimate: boolean) => {
    const game = threeRef.current;
    enemy.hp -= 1;
    enemy.flashTimer = 15;

    // Calculate knockback direction
    let kx = enemy.pos.x - game.playerPos.x;
    let kz = enemy.pos.z - game.playerPos.z;
    const len = Math.sqrt(kx * kx + kz * kz);
    if (len > 0) {
      kx /= len;
      kz /= len;
    } else {
      kx = game.playerFacingDir.x;
      kz = game.playerFacingDir.z;
    }

    const kbForce = isUltimate ? 0.45 : 0.28;

    if (enemy.hp === 1) {
      // Hit 1: Knocked back away with white flash
      enemy.flashColor = 'white';
      enemy.knockbackVel = { x: kx * kbForce, y: 0.1, z: kz * kbForce };
      audio.playSlash();
      
      // Flash particles
      spawnParticles(enemy.pos, 0xffffff, 8);
    } else if (enemy.hp <= 0) {
      // Hit 2: Flashes white rapidly, gets flung high in the air and disappears
      enemy.isDeadFlinging = true;
      enemy.deadFlingTimer = 40; // fling for 40 frames
      enemy.flashColor = 'white';
      enemy.knockbackVel = { x: kx * kbForce * 1.5, y: 0.35, z: kz * kbForce * 1.5 };
      audio.playExplosion();

      // Give score
      game.score += 500;
      setScore(game.score);
      if (game.score > highScore) {
        setHighScore(game.score);
      }
    }
  };

  // Damage Player
  const damagePlayer = () => {
    const game = threeRef.current;
    if (game.invulnerabilityFrames > 0 || game.gameOver) return;

    game.hp -= 1;
    setPlayerHp(game.hp);
    game.invulnerabilityFrames = 90; // ~1.5s invulnerable
    audio.playExplosion();

    // Flash screen red
    setScreenDamageFlash(true);
    setTimeout(() => setScreenDamageFlash(false), 200);

    if (game.hp <= 0) {
      game.gameOver = true;
      setGameOver(true);
    }
  };

  // Particle spawning helper
  const spawnParticles = (pos: { x: number; y: number; z: number }, colorHex: number, count: number) => {
    const game = threeRef.current;
    if (!game.scene) return;

    for (let i = 0; i < count; i++) {
      const geo = new THREE.BoxGeometry(0.12 + Math.random() * 0.12, 0.12 + Math.random() * 0.12, 0.12 + Math.random() * 0.12);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x, pos.y + Math.random() * 0.5, pos.z);
      game.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = 0.04 + Math.random() * 0.08;

      game.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 0.05 + Math.random() * 0.1,
        vz: Math.sin(angle) * speed,
        life: 30 + Math.floor(Math.random() * 15),
        maxLife: 45
      });
    }
  };

  // Spawn a fresh item from the sky
  const spawnItem = () => {
    const game = threeRef.current;
    if (!game.scene) return;

    // Load texture of item.png
    const loader = new THREE.TextureLoader();
    const texture = loader.load('https://res.cloudinary.com/mqdyy0ak/image/upload/v1783650495/item_kqhjo0.png', (tex) => {
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
    });

    const itemGeo = new THREE.PlaneGeometry(1.5, 1.5);
    const itemMat = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0.1
    });

    const mesh = new THREE.Mesh(itemGeo, itemMat);
    // Spawn in bounding box (-22 to 22) high in the sky (Y = 8)
    const rx = (Math.random() - 0.5) * 40;
    const rz = (Math.random() - 0.5) * 40;
    mesh.position.set(rx, 8, rz);
    mesh.castShadow = true;
    game.scene.add(mesh);

    game.items.push({
      id: Math.random().toString(),
      mesh,
      pos: { x: rx, y: 8, z: rz },
      velY: -0.08, // falling down speed
      phase: Math.random() * Math.PI * 2,
      isGrounded: false
    });
  };

  // Spawn a fresh enemy at the map boundary edges
  const spawnEnemy = () => {
    const game = threeRef.current;
    if (!game.scene) return;

    // Load enemy texture
    const loader = new THREE.TextureLoader();
    const texture = loader.load('https://res.cloudinary.com/mqdyy0ak/image/upload/v1783650545/enemy2_jgcvkl.png', (tex) => {
      // 4 Columns, 2 Rows. Repeat values: (1/4 = 0.25, 1/2 = 0.5)
      tex.repeat.set(0.25, 0.5);
      tex.offset.set(0.0, 0.5); // Row 1 (Idle)
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
    });

    const enemyGeo = new THREE.PlaneGeometry(2.3, 2.3);
    const enemyMat = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0
    });

    const mesh = new THREE.Mesh(enemyGeo, enemyMat);
    
    // Spawn at outer edge of ground plane
    const angle = Math.random() * Math.PI * 2;
    const radius = 23 + Math.random() * 2;
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;
    
    mesh.position.set(rx, 1.15, rz);
    mesh.castShadow = true;
    game.scene.add(mesh);

    game.enemies.push({
      id: Math.random().toString(),
      mesh,
      texture,
      pos: { x: rx, y: 1.15, z: rz },
      vel: { x: 0, y: 0, z: 0 },
      hp: 2,
      hitCooldown: 0,
      flashTimer: 0,
      flashColor: 'none',
      state: 'walk',
      frame: 0,
      frameTimer: 0,
      facing: Math.random() > 0.5 ? 'left' : 'right',
      isDeadFlinging: false,
      deadFlingTimer: 0,
      knockbackVel: { x: 0, y: 0, z: 0 }
    });
  };

  // Reset/Restart Game
  const handleRestart = () => {
    audio.playSuccess();
    setGameOver(false);
    setScore(0);
    setPlayerHp(5);

    const game = threeRef.current;
    game.gameOver = false;
    game.score = 0;
    game.hp = 5;
    game.playerPos = { x: 0, y: 1.25, z: 0 };
    game.playerVel = { x: 0, y: 0, z: 0 };
    game.playerFacing = 'right';
    game.playerFacingDir = { x: 1, z: 0 };
    game.playerState = 'idle';
    game.invulnerabilityFrames = 0;

    // Remove all old enemies, items, and particles
    game.enemies.forEach(e => game.scene?.remove(e.mesh));
    game.items.forEach(i => game.scene?.remove(i.mesh));
    game.particles.forEach(p => game.scene?.remove(p.mesh));
    
    game.enemies = [];
    game.items = [];
    game.particles = [];

    // Spawn starting batch
    for (let i = 0; i < 4; i++) spawnEnemy();
    for (let i = 0; i < 3; i++) spawnItem();
  };

  // Toggle Sound State
  const handleToggleSound = () => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    audio.setSoundEnabled(nextState);
    audio.playClick();
  };

  // Main game loop initialization & React lifecycle hook
  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const game = threeRef.current;

    // --- 1. SETUP THREEJS SCENE, PERSPECTIVE CAMERA, WEBGL RENDERER ---
    const scene = new THREE.Scene();
    // Soft cyber theme atmosphere with mist fogging
    scene.background = new THREE.Color(0x060611);
    scene.fog = new THREE.FogExp2(0x060611, 0.022);
    game.scene = scene;

    const camera = new THREE.PerspectiveCamera(50, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 9, 13);
    game.camera = camera;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    game.renderer = renderer;

    // --- 2. AMBIENT & LIGHTING CONFIGURATION ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);
    game.ambientLight = ambientLight;

    const dirLight = new THREE.DirectionalLight(0xa5f3fc, 1.4);
    dirLight.position.set(15, 25, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 50;
    const shSize = 25;
    dirLight.shadow.camera.left = -shSize;
    dirLight.shadow.camera.right = shSize;
    dirLight.shadow.camera.top = shSize;
    dirLight.shadow.camera.bottom = -shSize;
    scene.add(dirLight);
    game.dirLight = dirLight;

    // Point Light hovering overhead to illuminate the action area
    const pointLight = new THREE.PointLight(0xd946ef, 2.5, 20);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);
    game.pointLight = pointLight;

    // --- 3. GROUND PLANE (50x50 with small tiled texture) ---
    const groundTexture = new THREE.TextureLoader().load(
      'https://res.cloudinary.com/mqdyy0ak/image/upload/v1783650483/ground_tkfpjo.png',
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        // High density small tiling ("ทำ tiling เล็กหน่อย")
        tex.repeat.set(20, 20);
      }
    );

    const groundGeo = new THREE.PlaneGeometry(50, 50);
    const groundMat = new THREE.MeshStandardMaterial({ 
      map: groundTexture, 
      roughness: 0.8, 
      metalness: 0.1 
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2; // Lie flat
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    game.groundMesh = groundMesh;

    // Glowing boundary neon rings or cylinders at map corners
    const borderGeo = new THREE.CylinderGeometry(0.15, 0.15, 6, 8);
    const borderMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6 });
    const edgeCoords = [-25, 25];
    edgeCoords.forEach(x => {
      edgeCoords.forEach(z => {
        const cylinder = new THREE.Mesh(borderGeo, borderMat);
        cylinder.position.set(x, 3, z);
        scene.add(cylinder);
      });
    });

    // --- 4. PLAYER SPRITE BILLBOARD SETUP ---
    const playerTexture = new THREE.TextureLoader().load(
      'https://res.cloudinary.com/mqdyy0ak/image/upload/v1783650079/player_normal_k8gqym.png',
      (tex) => {
        tex.repeat.set(0.25, 0.25);
        tex.offset.set(0.0, 0.75); // Idle frame row
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
      }
    );
    game.playerTexture = playerTexture;

    const playerGeo = new THREE.PlaneGeometry(2.5, 2.5);
    const playerMat = new THREE.MeshStandardMaterial({
      map: playerTexture,
      transparent: true,
      alphaTest: 0.3,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0
    });
    const playerMesh = new THREE.Mesh(playerGeo, playerMat);
    playerMesh.position.set(0, 1.25, 0);
    playerMesh.castShadow = true;
    scene.add(playerMesh);
    game.playerMesh = playerMesh;

    // --- 5. ATTACK SLASH CRESCENT (HIT BOX representation) ---
    const hitboxGeo = new THREE.RingGeometry(1.2, 1.8, 32, 1, 0, Math.PI);
    const hitboxMat = new THREE.MeshBasicMaterial({ 
      color: 0x22d3ee, 
      transparent: true, 
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    const hitboxMesh = new THREE.Mesh(hitboxGeo, hitboxMat);
    hitboxMesh.rotation.x = -Math.PI / 2; // Flat on the horizontal plane
    hitboxMesh.visible = false;
    scene.add(hitboxMesh);
    game.hitboxMesh = hitboxMesh;

    // --- 6. ULTIMATE NEON RING (วงแหวนรอบตัวขยาย) ---
    const ringGeo = new THREE.RingGeometry(0.8, 1.1, 48);
    const ringMat = new THREE.MeshBasicMaterial({ 
      color: 0xd946ef, 
      transparent: true, 
      opacity: 0.9,
      side: THREE.DoubleSide
    });
    const skillRingMesh = new THREE.Mesh(ringGeo, ringMat);
    skillRingMesh.rotation.x = -Math.PI / 2;
    skillRingMesh.position.y = 0.06;
    skillRingMesh.visible = false;
    scene.add(skillRingMesh);
    game.skillRingMesh = skillRingMesh;

    // --- 7. SPAWN INITIAL WORLD ENTITIES ---
    game.enemies = [];
    game.items = [];
    game.particles = [];
    game.hp = 5;
    game.score = 0;
    setPlayerHp(5);
    setScore(0);
    setGameOver(false);

    for (let i = 0; i < 4; i++) spawnEnemy();
    for (let i = 0; i < 3; i++) spawnItem();

    // --- 8. RESIZING VIA OBSERVER ---
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // --- 9. ANIMATION LOOP ---
    let animFrameId = 0;
    const clock = new THREE.Clock();

    const loop = () => {
      animFrameId = requestAnimationFrame(loop);

      const delta = Math.min(clock.getDelta(), 0.1); // cap delta lag spike
      game.runTime += delta;

      // Skip updates if game is over
      if (game.gameOver) {
        renderer.render(scene, camera);
        return;
      }

      // Invulnerability blink effect
      if (game.invulnerabilityFrames > 0) {
        game.invulnerabilityFrames -= 1;
        if (playerMesh) {
          playerMesh.material.opacity = (Math.floor(game.invulnerabilityFrames / 3) % 2 === 0) ? 0.3 : 1.0;
        }
      } else {
        if (playerMesh) {
          playerMesh.material.opacity = 1.0;
        }
      }

      // Attack and Skill Cooldown decreases
      if (game.attackCooldown > 0) game.attackCooldown -= 1;
      if (game.skillCooldown > 0) game.skillCooldown -= 1;

      // --- A. PLAYER MOTION & PHYSICS (8 DIRECTIONS) ---
      let dx = 0;
      let dz = 0;
      const bindsActive = game.keysPressed;

      if (bindsActive.has(binds.up) || bindsActive.has('ArrowUp')) dz -= 1;
      if (bindsActive.has(binds.down) || bindsActive.has('ArrowDown')) dz += 1;
      if (bindsActive.has(binds.left) || bindsActive.has('ArrowLeft')) dx -= 1;
      if (bindsActive.has(binds.right) || bindsActive.has('ArrowRight')) dx += 1;

      // Update state
      if (game.playerState !== 'attack' && game.playerState !== 'dance') {
        if (dx !== 0 || dz !== 0) {
          game.playerState = 'walk';
        } else {
          game.playerState = 'idle';
        }
      }

      // Velocity handling
      let speedMultiplier = 0.12;
      if (dx !== 0 && dz !== 0) {
        const norm = Math.sqrt(dx * dx + dz * dz);
        dx /= norm;
        dz /= norm;
      }

      if (!game.isGrounded) {
        speedMultiplier *= 0.85; // airborne dampening
      }

      game.playerVel.x = dx * speedMultiplier;
      game.playerVel.z = dz * speedMultiplier;

      // Gravity
      if (!game.isGrounded) {
        game.playerVel.y -= 0.015;
      }

      // Apply movement positions
      game.playerPos.x += game.playerVel.x;
      game.playerPos.y += game.playerVel.y;
      game.playerPos.z += game.playerVel.z;

      // Board clamps (-24.5 to 24.5)
      const borderLimit = 24.5;
      game.playerPos.x = Math.max(-borderLimit, Math.min(borderLimit, game.playerPos.x));
      game.playerPos.z = Math.max(-borderLimit, Math.min(borderLimit, game.playerPos.z));

      // Ground landing clamp
      if (game.playerPos.y <= 1.25) {
        game.playerPos.y = 1.25;
        game.playerVel.y = 0;
        game.isGrounded = true;
      }

      // Align Player Mesh
      if (playerMesh) {
        playerMesh.position.set(game.playerPos.x, game.playerPos.y, game.playerPos.z);
        // Face camera rotation
        playerMesh.rotation.y = camera.rotation.y;

        // Horizontally flip the 2D billboard depending on facing direction
        if (game.playerFacing === 'left') {
          playerMesh.scale.x = -1.0;
        } else {
          playerMesh.scale.x = 1.0;
        }
      }

      // Move pointLight to track player
      if (pointLight) {
        pointLight.position.set(game.playerPos.x, game.playerPos.y + 2, game.playerPos.z);
      }

      // --- B. PLAYER TEXTURE SPRITE SHEET FRAMES TIMING ---
      let rowIdx = 0; // Row 1: Idle
      let totFrames = 4;
      let frameMs = 120;

      if (game.playerState === 'idle') {
        rowIdx = 0;
        frameMs = 150;
      } else if (game.playerState === 'walk') {
        rowIdx = 1;
        frameMs = 95;
      } else if (game.playerState === 'attack') {
        rowIdx = 2;
        frameMs = 45; // Plays faster!
      } else if (game.playerState === 'dance') {
        rowIdx = 3;
        frameMs = 85;
      }

      game.playerFrameTimer += 16.6; // approx 60fps ms increment
      if (game.playerFrameTimer >= frameMs) {
        game.playerFrameTimer = 0;
        game.playerFrame = (game.playerFrame + 1) % totFrames;

        // Reset transient states back to idle/walk when complete
        if (game.playerFrame === 0 && (game.playerState === 'attack' || game.playerState === 'dance')) {
          game.playerState = 'idle';
        }
      }

      if (playerTexture) {
        playerTexture.offset.x = game.playerFrame * 0.25;
        playerTexture.offset.y = (3 - rowIdx) * 0.25; // 4 rows
      }

      // --- C. ATTACK SLICE VISUALIZATION (Ring slice) ---
      if (hitboxMesh && hitboxMesh.visible) {
        game.hitboxLife -= 1;
        if (game.hitboxLife <= 0) {
          hitboxMesh.visible = false;
        } else {
          // Push slice further outward from character
          const offsetDist = 1.4 + (10 - game.hitboxLife) * 0.15;
          const fx = game.playerFacingDir.x;
          const fz = game.playerFacingDir.z;
          hitboxMesh.position.set(
            game.playerPos.x + fx * offsetDist,
            game.playerPos.y - 0.2,
            game.playerPos.z + fz * offsetDist
          );
          hitboxMesh.rotation.z = -Math.atan2(fz, fx) - Math.PI / 2;
        }
      }

      // --- D. ULTIMATE SKILL POWER RING EXPANSION ---
      if (skillRingMesh && skillRingMesh.visible) {
        game.skillRingLife -= 1;
        if (game.skillRingLife <= 0) {
          skillRingMesh.visible = false;
        } else {
          // Expand scale rapidly
          const lifeFactor = (game.skillRingMaxLife - game.skillRingLife) / game.skillRingMaxLife; // 0 to 1
          const radiusScale = lifeFactor * 6.5;
          skillRingMesh.scale.set(radiusScale, radiusScale, radiusScale);
          skillRingMesh.position.set(game.playerPos.x, 0.06, game.playerPos.z);
          
          // Fade out near the end
          if (game.skillRingLife < 10) {
            (skillRingMesh.material as THREE.MeshBasicMaterial).opacity = game.skillRingLife / 10;
          } else {
            (skillRingMesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
          }
        }
      }

      // --- E. UPDATE INTERACTIVE ITEMS (FALLING & BOUNCING) ---
      game.itemSpawnTimer += delta;
      if (game.itemSpawnTimer >= 5.5) { // Spawns an item every 5.5 seconds
        game.itemSpawnTimer = 0;
        if (game.items.length < 5) spawnItem();
      }

      for (let i = game.items.length - 1; i >= 0; i--) {
        const item = game.items[i];

        // Apply gravity until grounded
        if (!item.isGrounded) {
          item.pos.y += item.velY;
          if (item.pos.y <= 0.6) {
            item.pos.y = 0.6;
            item.isGrounded = true;
          }
        }

        // Float bobbing effect using sin waves
        const bob = Math.sin(game.runTime * 4 + item.phase) * 0.12;
        item.mesh.position.set(item.pos.x, item.pos.y + bob, item.pos.z);
        item.mesh.rotation.y = camera.rotation.y; // Face camera

        // Check distance to player for collection
        const dx = item.pos.x - game.playerPos.x;
        const dz = item.pos.z - game.playerPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 1.6) {
          // Picked up! Restore player health and gain bonus score
          audio.playCoin();
          
          if (game.hp < 5) {
            game.hp += 1;
            setPlayerHp(game.hp);
          }
          
          game.score += 200;
          setScore(game.score);
          if (game.score > highScore) {
            setHighScore(game.score);
          }

          // Green sparkle burst
          spawnParticles(item.pos, 0x10b981, 15);

          // Clean up
          scene.remove(item.mesh);
          game.items.splice(i, 1);
        }
      }

      // --- F. UPDATE ACTIVE ENEMIES (CHASING, FLASHING, FLINGING) ---
      if (game.enemies.length < 4) {
        spawnEnemy();
      }

      game.enemies.forEach((enemy) => {
        // Handle flashing colors
        if (enemy.flashTimer > 0) {
          enemy.flashTimer -= 1;
          const mat = enemy.mesh.material as THREE.MeshStandardMaterial;
          if (enemy.flashTimer <= 0) {
            enemy.flashColor = 'none';
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0.0;
          } else {
            if (enemy.flashColor === 'white') {
              mat.emissive.setHex(0xffffff);
              mat.emissiveIntensity = 1.4;
            } else if (enemy.flashColor === 'red') {
              mat.emissive.setHex(0xff0000);
              mat.emissiveIntensity = 1.2;
            }
          }
        }

        // Dead flinging launch animation (Hit 2)
        if (enemy.isDeadFlinging) {
          enemy.deadFlingTimer -= 1;
          
          // Fly up/backwards and spin
          enemy.pos.x += enemy.knockbackVel.x;
          enemy.pos.y += enemy.knockbackVel.y;
          enemy.pos.z += enemy.knockbackVel.z;
          
          enemy.knockbackVel.y -= 0.015; // apply gravity

          enemy.mesh.position.set(enemy.pos.x, enemy.pos.y, enemy.pos.z);
          enemy.mesh.rotation.z += 0.25; // tumble spin
          enemy.mesh.rotation.y = camera.rotation.y;

          // Flash rapidly
          const mat = enemy.mesh.material as THREE.MeshStandardMaterial;
          if (Math.floor(enemy.deadFlingTimer / 3) % 2 === 0) {
            mat.emissive.setHex(0xffffff);
            mat.emissiveIntensity = 1.5;
          } else {
            mat.emissive.setHex(0xff0000);
            mat.emissiveIntensity = 0.8;
          }

          if (enemy.deadFlingTimer <= 0) {
            // Explode into tiny red tech shards
            spawnParticles(enemy.pos, 0xef4444, 18);
            scene.remove(enemy.mesh);
            game.enemies = game.enemies.filter(e => e.id !== enemy.id);
          }
          return;
        }

        // Handle hit pushbacks
        if (Math.abs(enemy.knockbackVel.x) > 0.01 || Math.abs(enemy.knockbackVel.z) > 0.01) {
          enemy.pos.x += enemy.knockbackVel.x;
          enemy.pos.z += enemy.knockbackVel.z;
          
          // Friction decay
          enemy.knockbackVel.x *= 0.85;
          enemy.knockbackVel.z *= 0.85;
        } else {
          // Normal Chase AI towards player
          const chX = game.playerPos.x - enemy.pos.x;
          const chZ = game.playerPos.z - enemy.pos.z;
          const chDist = Math.sqrt(chX * chX + chZ * chZ);

          if (chDist > 1.2) {
            // Walk speed
            const chSpeed = 0.04;
            enemy.vel.x = (chX / chDist) * chSpeed;
            enemy.vel.z = (chZ / chDist) * chSpeed;
            enemy.state = 'walk';
          } else {
            // Right next to the player - ready to attack!
            enemy.vel.x = 0;
            enemy.vel.z = 0;
            enemy.state = 'idle';

            // Damage player if they get too close
            if (game.invulnerabilityFrames <= 0) {
              enemy.flashColor = 'red';
              enemy.flashTimer = 25; // flash red when hitting player
              damagePlayer();
            }
          }

          enemy.pos.x += enemy.vel.x;
          enemy.pos.z += enemy.vel.z;
        }

        // Keep on ground plane clamp
        enemy.pos.y = 1.15;

        // Position mesh
        enemy.mesh.position.set(enemy.pos.x, enemy.pos.y, enemy.pos.z);
        enemy.mesh.rotation.y = camera.rotation.y;

        // Face horizontally towards the player horizontally
        if (game.playerPos.x < enemy.pos.x) {
          enemy.mesh.scale.x = -1.0; // face left
        } else {
          enemy.mesh.scale.x = 1.0; // face right
        }

        // Enemy sprite timing
        let enemyRow = 0; // Row 1: Idle
        if (enemy.state === 'walk') {
          enemyRow = 1; // Row 2: Walk
        }

        enemy.frameTimer += 16.6;
        if (enemy.frameTimer >= 140) {
          enemy.frameTimer = 0;
          enemy.frame = (enemy.frame + 1) % 4;
        }

        if (enemy.texture) {
          enemy.texture.offset.x = enemy.frame * 0.25;
          enemy.texture.offset.y = (1 - enemyRow) * 0.5; // 2 rows total
        }
      });

      // --- G. UPDATE 3D PARTICLES ---
      for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];
        p.life -= 1;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          game.particles.splice(i, 1);
        } else {
          p.mesh.position.x += p.vx;
          p.mesh.position.y += p.vy;
          p.mesh.position.z += p.vz;
          p.vy -= 0.005; // gravity gravity
          
          // Fade opacity
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = p.life / p.maxLife;
        }
      }

      // --- H. CAMERA FOLLOWING PLAYER SLOW DAMP ---
      if (camera) {
        // RPG view looking down over player's shoulder
        const targetCamX = game.playerPos.x;
        const targetCamY = game.playerPos.y + 8.5;
        const targetCamZ = game.playerPos.z + 12.0;

        camera.position.x += (targetCamX - camera.position.x) * 0.08;
        camera.position.y += (targetCamY - camera.position.y) * 0.08;
        camera.position.z += (targetCamZ - camera.position.z) * 0.08;

        camera.lookAt(game.playerPos.x, game.playerPos.y + 0.5, game.playerPos.z);
      }

      // Render the scene frame
      renderer.render(scene, camera);
    };

    // Begin looping
    loop();

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
      // Clean up meshes in scene
      scene.children.forEach((child) => {
        scene.remove(child);
      });
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 w-screen h-screen flex flex-col justify-between overflow-hidden select-none bg-[#050611] font-sans">
      
      {/* Dynamic Screen Damage Red Alert flash overlay */}
      <AnimatePresence>
        {screenDamageFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 w-full h-full bg-red-600/25 pointer-events-none z-40 transition-colors"
          />
        )}
      </AnimatePresence>

      {/* WEBGL GL CANVAS CONTAINER - Full Screen viewport */}
      <div className="absolute inset-0 w-full h-full z-0 bg-[#060611]">
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* FLOAT HUD OVERLAY ON TOP */}
      <div className="relative w-full p-4 md:p-6 flex flex-col gap-4 pointer-events-none z-10">
        
        {/* HUD top row bar */}
        <div className="w-full flex items-center justify-between pointer-events-auto">
          {/* Back button */}
          <motion.button
            id="hud-back-btn"
            whileHover={{ scale: 1.05, x: -3 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              audio.playClick();
              onBack();
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white rounded-xl transition-all cursor-pointer border-0 outline-none font-bold"
          >
            <ArrowLeft size={18} />
            <span>ออกจากห้องต่อสู้</span>
          </motion.button>

          {/* Sound, Help, Reset utilities */}
          <div className="flex items-center gap-3">
            <motion.button
              id="hud-sound-toggle"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleToggleSound}
              className="p-3 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white rounded-full transition-colors cursor-pointer border-0 outline-none"
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </motion.button>
            <motion.button
              id="hud-restart-btn"
              whileHover={{ scale: 1.1, rotate: 180 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRestart}
              className="p-3 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white rounded-full transition-all cursor-pointer border-0 outline-none"
              title="เริ่มเกมใหม่"
            >
              <RefreshCw size={18} />
            </motion.button>
          </div>
        </div>

        {/* HUD stat rows: Lives, Score, High score */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full mt-2">
          
          {/* Health Hearts panel */}
          <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/5 pointer-events-auto shadow-lg">
            <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider font-mono">
              Life (พลังชีวิต)
            </span>
            <div className="flex items-center gap-1.5">
              {[...Array(5)].map((_, index) => {
                const filled = index < playerHp;
                return (
                  <motion.div
                    key={index}
                    animate={filled ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Heart
                      size={20}
                      className={filled ? "fill-red-500 text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "text-white/20"}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Scoreboard panel */}
          <div className="flex items-center gap-6 bg-black/60 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/5 pointer-events-auto shadow-lg text-sm font-mono">
            <div>
              <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-widest block leading-none mb-1">
                Score (คะแนน)
              </span>
              <span className="text-white text-lg font-black tracking-wider">
                {score.toLocaleString()}
              </span>
            </div>
            <div className="border-l border-white/10 h-6" />
            <div>
              <span className="text-[10px] text-fuchsia-400 font-bold uppercase tracking-widest block leading-none mb-1">
                Hi-Score (สถิติสูงสุด)
              </span>
              <span className="text-white/95 text-lg font-black tracking-wider">
                {highScore.toLocaleString()}
              </span>
            </div>
          </div>

        </div>

        {/* Floating Help Overlays inside Viewport */}
        <AnimatePresence>
          {showGameHelp && (
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="absolute top-48 left-6 max-w-xs bg-slate-950/95 border border-indigo-500/20 backdrop-blur-md p-4 rounded-2xl shadow-xl z-20 pointer-events-auto"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-cyan-300 font-bold text-xs flex items-center gap-1">
                  <Sword size={14} className="animate-pulse" />
                  <span>ปุ่มบังคับและการเล่น</span>
                </span>
                <button 
                  onClick={() => setShowGameHelp(false)}
                  className="text-white/40 hover:text-white text-[10px] font-mono border-0 bg-transparent cursor-pointer outline-none"
                >
                  [ซ่อน]
                </button>
              </div>
              <div className="space-y-2 text-slate-300 text-xs font-sans leading-relaxed">
                <p>
                  🚶 เดิน 8 ทิศทาง: <strong className="text-white font-mono bg-white/10 px-1 py-0.5 rounded">{labels.up}{labels.left}{labels.down}{labels.right}</strong> หรือ ปุ่มลูกศร
                </p>
                <p>
                  ⚔️ กด <strong className="text-amber-300 font-bold">{labels.attack} (หรือปุ่ม P)</strong>: ต่อยโจมตีปล่อยวงดาบดาเมจ 2 ขั้น!
                </p>
                <p>
                  💥 กด <strong className="text-fuchsia-300 font-bold">{labels.skill} (หรือปุ่ม O)</strong>: สกิลวงแหวนคลื่นกระแทกขนาดยักษ์ผลักศัตรูถอยหลัง!
                </p>
                <p>
                  🍎 เก็บ <strong className="text-green-300">ผลึกคริสตัล (Item)</strong> ที่ตกลงมาจากฟ้า เพื่อฟื้นพลังชีวิต 1 ดวง!
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* BOTTOM KEY INDICATOR OVERLAY (Keyboard calibrated status) */}
      <div className="relative w-full p-4 md:p-6 pointer-events-none z-10 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-white/5 pointer-events-auto">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-slate-300 text-[11px] font-bold">
            แป้นพิมพ์ของคุณพร้อมใช้ (Calibration Active)
          </span>
        </div>

        {/* Live inputs row */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          {/* UP */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.up) || activeKeys.has('ArrowUp')
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-cyan-300">
              {labels.up}
            </span>
            <span>ขึ้น</span>
          </div>

          {/* DOWN */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.down) || activeKeys.has('ArrowDown')
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-cyan-300">
              {labels.down}
            </span>
            <span>ลง</span>
          </div>

          {/* LEFT */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.left) || activeKeys.has('ArrowLeft')
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-cyan-300">
              {labels.left}
            </span>
            <span>ซ้าย</span>
          </div>

          {/* RIGHT */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.right) || activeKeys.has('ArrowRight')
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-cyan-300">
              {labels.right}
            </span>
            <span>ขวา</span>
          </div>

          {/* ATTACK */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.attack) || activeKeys.has('KeyP')
                ? 'bg-amber-500/20 border-amber-400 text-amber-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-amber-300">
              {labels.attack}
            </span>
            <span>โจมตี</span>
          </div>

          {/* SKILL */}
          <div
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all duration-100 text-[11px] ${
              activeKeys.has(binds.skill) || activeKeys.has('KeyO')
                ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-300 scale-95 shadow-md'
                : 'bg-black/50 border-white/5 text-slate-400'
            }`}
          >
            <span className="font-black px-1.5 py-0.5 bg-slate-900 rounded border border-white/10 text-fuchsia-300">
              {labels.skill}
            </span>
            <span>สกิล</span>
          </div>
        </div>
      </div>

      {/* GAME OVER DIALOG MODAL popup (Shown when player dies) */}
      <AnimatePresence>
        {gameOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 w-full h-full bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 z-50 pointer-events-auto"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="bg-slate-900 border border-red-500/30 p-8 md:p-10 rounded-3xl max-w-md w-full text-center relative shadow-[0_0_50px_rgba(239,68,68,0.3)] flex flex-col items-center"
            >
              <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-6 border border-red-500/20">
                <ShieldAlert className="text-red-500 animate-pulse" size={32} />
              </div>

              <h2 className="text-white text-3xl font-black tracking-tight mb-2 font-sans">
                พลังชีวิตหมดแล้ว! (GAME OVER)
              </h2>
              <p className="text-slate-300 text-sm md:text-base mb-6 leading-relaxed">
                คุณต่อสู้อย่างกล้าหาญ ทำคะแนนรวมได้ทั้งหมด <strong className="text-cyan-300">{score.toLocaleString()} คะแนน</strong> สถิติสูงสุดเดิมคือ {highScore.toLocaleString()} คะแนน
              </p>

              {/* Retry & back buttons (Borderless, Bold, Noto Sans Thai) */}
              <div className="flex flex-col gap-3 w-full">
                <motion.button
                  id="game-over-retry-btn"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleRestart}
                  className="w-full py-4 bg-gradient-to-r from-red-600 to-amber-500 text-white font-black text-lg rounded-2xl cursor-pointer border-0 outline-none select-none transition-all duration-200"
                >
                  เริ่มท้าทายใหม่อีกครั้ง
                </motion.button>

                <motion.button
                  id="game-over-back-btn"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    audio.playClick();
                    onBack();
                  }}
                  className="w-full py-4 bg-white/5 hover:bg-white/10 text-white/85 font-bold text-base rounded-2xl cursor-pointer border-0 outline-none select-none transition-all duration-200"
                >
                  ย้อนกลับไปหน้าเมนูหลัก
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
