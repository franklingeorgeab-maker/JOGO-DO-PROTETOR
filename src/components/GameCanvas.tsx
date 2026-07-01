import React, { useEffect, useRef, useState } from 'react';
import { GameState, EpiType } from '../types';
import { audioEngine } from '../audio';
import { Play, RotateCcw, AlertTriangle, Volume2, VolumeX, Shield, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GameCanvasProps {
  gameState: GameState;
  onTriggerEvent: (eventId: string, details?: any) => void;
  updatePositionInfo: (zone: string, db: number) => void;
}

// Bounding box interface for collisions
interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
  name?: string;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  gameState,
  onTriggerEvent,
  updatePositionInfo
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Player state
  const [player, setPlayer] = useState({
    x: 100, // Spawn on left side of room
    y: 270,
    w: 24,
    h: 36,
    speed: 3.5,
    direction: 'down' as 'up' | 'down' | 'left' | 'right',
    isMoving: false,
    frame: 0
  });

  // Touch control flags
  const [touchKeys, setTouchKeys] = useState({
    up: false,
    down: false,
    left: false,
    right: false,
    interact: false
  });

  // Joystick states for finger touch drag
  const [joystickOffset, setJoystickOffset] = useState({ x: 0, y: 0 });
  const joystickActive = useRef(false);
  const joystickStart = useRef({ x: 0, y: 0 });

  const [currentZone, setCurrentZone] = useState<string>('Segurança do Trabalho (SST)');
  const [ambientDb, setAmbientDb] = useState<number>(55);
  
  // Particles for machines and steam pipes
  const [particles, setParticles] = useState<{x: number, y: number, vx: number, vy: number, alpha: number, size: number}[]>([]);
  
  const requestRef = useRef<number | null>(null);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Pipe burst status (Level 6)
  const [pipeBurstActive, setPipeBurstActive] = useState(false);
  const [pipeBurstTimer, setPipeBurstTimer] = useState(0);
  const [pipeBurstReactionComplete, setPipeBurstReactionComplete] = useState(false);
  const pipeBurstX = 480;
  const pipeBurstY = 80;

  // Get active solids for current level
  const getActiveSolids = (level: number): BoundingBox[] => {
    // Outer walls are identical for all rooms, with an exit doorway on the right
    const baseSolids: BoundingBox[] = [
      { x: 0, y: 0, w: 960, h: 60, name: 'Parede Norte' },
      { x: 0, y: 480, w: 960, h: 60, name: 'Parede Sul' },
      { x: 0, y: 0, w: 30, h: 540, name: 'Parede Oeste' },
      // East wall has door between y:180 and y:360
      { x: 930, y: 0, w: 30, h: 180, name: 'Parede Leste Superior' },
      { x: 930, y: 360, w: 30, h: 180, name: 'Parede Leste Inferior' },
    ];

    switch (level) {
      case 1: // Segurança do Trabalho (SST)
        return [
          ...baseSolids,
          { x: 380, y: 200, w: 200, h: 100, name: 'Mesa de Inspeção de EPI' }
        ];
      case 2: // Chão de Fábrica - Entrada
        return [
          ...baseSolids,
          { x: 250, y: 100, w: 160, h: 100, name: 'Torno CNC Ruidoso 1' },
          { x: 550, y: 280, w: 160, h: 100, name: 'Compressor de Ar Central' }
        ];
      case 3: // Chão de Fábrica - Supervisor
        return [
          ...baseSolids,
          { x: 440, y: 100, w: 80, h: 80, name: 'Painel de Controle Central' }
        ];
      case 4: // Refeitório
        return [
          ...baseSolids,
          { x: 150, y: 120, w: 180, h: 70, name: 'Mesa do Refeitório' },
          { x: 150, y: 310, w: 180, h: 70, name: 'Mesa do Refeitório' },
          { x: 500, y: 120, w: 180, h: 70, name: 'Mesa do Refeitório' },
          { x: 500, y: 310, w: 180, h: 70, name: 'Mesa do Refeitório' },
        ];
      case 5: // Chão de Fábrica - Mecânica
        return [
          ...baseSolids,
          { x: 380, y: 200, w: 200, h: 100, name: 'Bancada de Manutenção' }
        ];
      case 6: // Chão de Fábrica - Tubulações
        return [
          ...baseSolids,
          { x: 30, y: 60, w: 900, h: 20, name: 'Tubulações de Vapor' }
        ];
      case 7: // Vestiário
        return [
          ...baseSolids,
          { x: 150, y: 80, w: 660, h: 40, name: 'Armários de Metal' },
          { x: 380, y: 280, w: 200, h: 80, name: 'Bancada de Higienização' }
        ];
      default:
        return baseSolids;
    }
  };

  // Get active interactable targets for current level
  const getActiveInteractables = (level: number) => {
    switch (level) {
      case 1:
        return [
          { x: 480, y: 250, r: 140, id: 'inspect_table', label: 'Bancada de Inspeção' }
        ];
      case 3:
        return [
          { x: 480, y: 240, r: 110, id: 'supervisor_npc', label: 'Supervisor Carlos' }
        ];
      case 4:
        const list = [
          { x: 240, y: 155, r: 140, id: 'cafeteria_table', label: 'Mesa de Almoço' }
        ];
        // If they lost their EPI, Amanda (SST) spawns near the exit door to deliver replacement
        if (gameState.equippedEpi === null) {
          list.push({ x: 820, y: 270, r: 110, id: 'sst_npc', label: 'Amanda (Técnica de SST)' });
        }
        return list;
      case 5:
        return [
          { x: 480, y: 240, r: 140, id: 'saboteur_npc', label: 'Colega Marcos' }
        ];
      case 7:
        return [
          { x: 480, y: 320, r: 140, id: 'locker_workbench', label: 'Bancada de Higienização' }
        ];
      default:
        return [];
    }
  };

  // Sound check & Zone status mapping based on current room level
  useEffect(() => {
    let zoneStr = 'Segurança do Trabalho (SST)';
    let db = 55;

    const level = gameState.currentLevel;
    if (level === 1) {
      zoneStr = 'Segurança do Trabalho (SST)';
      db = 55;
    } else if (level === 2) {
      zoneStr = 'Chão de Fábrica (Entrada)';
      db = 98;
    } else if (level === 3) {
      zoneStr = 'Chão de Fábrica (Compressores)';
      db = 98;
    } else if (level === 4) {
      zoneStr = 'Refeitório';
      db = 65;
    } else if (level === 5) {
      zoneStr = 'Chão de Fábrica (Mecânica)';
      db = 95;
    } else if (level === 6) {
      zoneStr = 'Área de Tubulações';
      db = 105;
    } else if (level === 7) {
      zoneStr = 'Vestiário (Higienização)';
      db = 50;
    } else if (level === 8) {
      zoneStr = 'Ambulatório';
      db = 30;
    }

    setCurrentZone(zoneStr);
    setAmbientDb(db);
    updatePositionInfo(zoneStr, db);

    // Audio Engine ambient noise volume
    const hasEpi = !!gameState.equippedEpi && gameState.isEpiProperlyFitted && !gameState.isEpiDamaged;
    const isNoiseLevel = db >= 85;
    audioEngine.updateAmbientEnvironment(isNoiseLevel, hasEpi);

  }, [gameState.currentLevel, gameState.equippedEpi, gameState.isEpiProperlyFitted, gameState.isEpiDamaged]);

  // Audio damage tick helper (Hurts every 1s if in loud level without proper protection)
  useEffect(() => {
    const interval = setInterval(() => {
      const level = gameState.currentLevel;
      const isLoudRoom = level === 2 || level === 3 || level === 5 || level === 6;

      if (isLoudRoom) {
        const hasEffectiveProtection = !!gameState.equippedEpi && 
                                      gameState.isEpiProperlyFitted && 
                                      !gameState.isEpiDamaged &&
                                      (!gameState.hasMuffSnapped ? gameState.equippedEpi !== 'libus' : true);

        if (!hasEffectiveProtection) {
          onTriggerEvent('noise_damage', { amount: 3 });
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState.equippedEpi, gameState.isEpiProperlyFitted, gameState.isEpiDamaged, gameState.hasMuffSnapped, gameState.currentLevel]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      audioEngine.resume(); // unlocks browser context

      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        checkInteractions();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [player, gameState.currentLevel, gameState.equippedEpi]);

  const checkInteractions = () => {
    let px = player.x + player.w / 2;
    let py = player.y + player.h / 2;

    const activeInteractables = getActiveInteractables(gameState.currentLevel);
    const near = activeInteractables.find(item => {
      const dist = Math.hypot(px - item.x, py - item.y);
      return dist <= item.r;
    });

    if (near) {
      audioEngine.playSFX('click');
      onTriggerEvent('interact', { id: near.id });
    }
  };

  const handleTouchDirection = (dir: 'up' | 'down' | 'left' | 'right', active: boolean, e?: React.TouchEvent | React.MouseEvent) => {
    if (e && e.cancelable) {
      e.preventDefault();
    }
    setTouchKeys(prev => ({ ...prev, [dir]: active }));
    audioEngine.resume();
  };

  const handleJoystickStart = (e: React.TouchEvent | React.MouseEvent) => {
    let clientX = 0;
    let clientY = 0;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    joystickStart.current = { x: clientX, y: clientY };
    joystickActive.current = true;
    audioEngine.resume();
  };

  const handleJoystickMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!joystickActive.current) return;
    
    let clientX = 0;
    let clientY = 0;
    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const dx = clientX - joystickStart.current.x;
    const dy = clientY - joystickStart.current.y;
    const dist = Math.hypot(dx, dy);
    const maxRadius = 35; // Maximum travel in px

    let offset = { x: dx, y: dy };
    if (dist > maxRadius) {
      offset = {
        x: (dx / dist) * maxRadius,
        y: (dy / dist) * maxRadius
      };
    }

    setJoystickOffset(offset);

    // Map to discrete directions for simple engine movement
    const threshold = 12;
    setTouchKeys({
      up: offset.y < -threshold,
      down: offset.y > threshold,
      left: offset.x < -threshold,
      right: offset.x > threshold,
      interact: false
    });
  };

  const handleJoystickEnd = () => {
    joystickActive.current = false;
    setJoystickOffset({ x: 0, y: 0 });
    setTouchKeys({
      up: false,
      down: false,
      left: false,
      right: false,
      interact: false
    });
  };

  // Level 6 Pipe Burst triggering logic
  useEffect(() => {
    if (gameState.currentLevel === 6 && !pipeBurstActive && !pipeBurstReactionComplete) {
      const px = player.x + player.w / 2;
      const py = player.y + player.h / 2;
      const distanceToPipes = Math.hypot(px - pipeBurstX, py - pipeBurstY);
      
      if (distanceToPipes < 110) {
        setPipeBurstActive(true);
        setPipeBurstTimer(3.0); // 3 seconds reaction window
        audioEngine.playSFX('explosion');
        onTriggerEvent('pipe_burst_start');
      }
    }
  }, [player.x, player.y, gameState.currentLevel, pipeBurstActive, pipeBurstReactionComplete]);

  // Pipe Burst countdown ticker
  useEffect(() => {
    if (pipeBurstActive && pipeBurstTimer > 0) {
      const timer = setTimeout(() => {
        setPipeBurstTimer(prev => {
          if (prev <= 0.1) {
            setPipeBurstActive(false);
            setPipeBurstReactionComplete(true);
            onTriggerEvent('pipe_burst_fail');
            return 0;
          }
          return prev - 0.1;
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [pipeBurstActive, pipeBurstTimer]);

  const handlePipeBurstAction = () => {
    if (pipeBurstActive) {
      setPipeBurstActive(false);
      setPipeBurstReactionComplete(true);
      audioEngine.playSFX('success');
      onTriggerEvent('pipe_burst_success');
    }
  };

  // Main rendering & updates loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = (time: number) => {
      updateParticles();
      updatePlayerPosition();
      draw(ctx);
      requestRef.current = requestAnimationFrame(gameLoop);
    };

    requestRef.current = requestAnimationFrame(gameLoop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [player, touchKeys, pipeBurstActive, particles, gameState]);

  // Particle updates (steam/smoke)
  const updateParticles = () => {
    const newParticles = [...particles];
    
    // Steam from CNC machine in level 2
    if (gameState.currentLevel === 2 && Math.random() < 0.1) {
      newParticles.push({
        x: 330 + (Math.random() * 40 - 20),
        y: 110,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.5 - Math.random() * 0.7,
        alpha: 0.7,
        size: 3 + Math.random() * 3
      });
    }

    // Huge steam from burst pipe in Level 6
    if (gameState.currentLevel === 6 && pipeBurstActive && Math.random() < 0.8) {
      newParticles.push({
        x: pipeBurstX,
        y: pipeBurstY,
        vx: (Math.random() - 0.5) * 3,
        vy: 1.5 + Math.random() * 2,
        alpha: 0.9,
        size: 5 + Math.random() * 6
      });
    }

    const updated = newParticles
      .map(p => ({
        ...p,
        x: p.x + p.vx,
        y: p.y + p.vy,
        alpha: p.alpha - 0.02,
        size: p.size + 0.1
      }))
      .filter(p => p.alpha > 0);

    setParticles(updated);
  };

  const updatePlayerPosition = () => {
    let dx = 0;
    let dy = 0;

    if (keysPressed.current['w'] || keysPressed.current['arrowup'] || touchKeys.up) {
      dy = -1;
    } else if (keysPressed.current['s'] || keysPressed.current['arrowdown'] || touchKeys.down) {
      dy = 1;
    }

    if (keysPressed.current['a'] || keysPressed.current['arrowleft'] || touchKeys.left) {
      dx = -1;
    } else if (keysPressed.current['d'] || keysPressed.current['arrowright'] || touchKeys.right) {
      dx = 1;
    }

    const isMoving = dx !== 0 || dy !== 0;
    let newDir = player.direction;

    if (dy === -1) newDir = 'up';
    else if (dy === 1) newDir = 'down';
    else if (dx === -1) newDir = 'left';
    else if (dx === 1) newDir = 'right';

    if (isMoving) {
      const length = Math.hypot(dx, dy);
      const moveX = (dx / length) * player.speed;
      const moveY = (dy / length) * player.speed;

      let nextX = player.x + moveX;
      let nextY = player.y + moveY;

      // Handle map bounds
      nextX = Math.max(20, Math.min(940 - player.w, nextX));
      nextY = Math.max(50, Math.min(480 - player.h, nextY));

      // Doorway transition trigger
      if (nextX >= 910 && nextY >= 160 && nextY <= 380) {
        let canPass = true;
        let warningText = '';

        if (gameState.currentLevel === 1) {
          if (!gameState.hasFinishedInspection) {
            canPass = false;
            warningText = 'Você precisa inspecionar e escolher um equipamento na bancada de EPIs antes de entrar no Chão de Fábrica!';
          }
        } else if (gameState.currentLevel === 3) {
          if (!gameState.hasTalkedToSupervisor) {
            canPass = false;
            warningText = 'Supervisor Carlos: "Ei, escute com atenção! Converse comigo para alinharmos as instruções de segurança antes de ir ao almoço!"';
          }
        } else if (gameState.currentLevel === 4) {
          if (gameState.equippedEpi === null) {
            canPass = false;
            warningText = 'SEGURANÇA BLOQUEADA: Você está sem proteção auricular! Comunique o Técnico de Segurança do Trabalho (SST) Amanda perto da porta para solicitar uma reposição antes de voltar ao chão de fábrica!';
          }
        } else if (gameState.currentLevel === 5) {
          if (!gameState.hasTalkedToMarcos) {
            canPass = false;
            warningText = 'Você precisa falar com o colega Marcos na bancada de manutenção antes de prosseguir com a ronda.';
          }
        }

        if (canPass) {
          audioEngine.playSFX('click');
          onTriggerEvent('room_transition', { nextLevel: gameState.currentLevel + 1 });
          setPlayer(prev => ({
            ...prev,
            x: 60,
            y: 270,
            direction: 'right'
          }));
          return;
        } else if (warningText) {
          onTriggerEvent('show_warning', { text: warningText });
          nextX = 870; // bounce back
        }
      }

      // Check collision with solids
      let collideX = false;
      let collideY = false;
      const activeSolids = getActiveSolids(gameState.currentLevel);

      for (const solid of activeSolids) {
        if (checkRectCollision(nextX, player.y, player.w, player.h, solid.x, solid.y, solid.w, solid.h)) {
          collideX = true;
          break;
        }
      }

      for (const solid of activeSolids) {
        if (checkRectCollision(player.x, nextY, player.w, player.h, solid.x, solid.y, solid.w, solid.h)) {
          collideY = true;
          break;
        }
      }

      setPlayer(prev => ({
        ...prev,
        x: collideX ? prev.x : nextX,
        y: collideY ? prev.y : nextY,
        direction: newDir,
        isMoving: true,
        frame: (prev.frame + 1) % 30
      }));
    } else {
      setPlayer(prev => ({
        ...prev,
        isMoving: false,
        frame: 0
      }));
    }
  };

  const checkRectCollision = (x1: number, y1: number, w1: number, h1: number, x2: number, y2: number, w2: number, h2: number) => {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  };

  // Rendering procedures
  const draw = (ctx: CanvasRenderingContext2D) => {
    // Background clear
    let floorColor = '#0f172a';
    let roomTitle = '';
    let roomNoise = '';

    const level = gameState.currentLevel;
    if (level === 1) {
      floorColor = '#1e293b';
      roomTitle = 'PORTARIA (RECEPÇÃO)';
      roomNoise = '55 dB (Silencioso)';
    } else if (level === 2) {
      floorColor = '#334155';
      roomTitle = 'CHÃO DE FÁBRICA (ENTRADA)';
      roomNoise = '98 dB (Altíssimo Ruído - Torno CNC)';
    } else if (level === 3) {
      floorColor = '#334155';
      roomTitle = 'CHÃO DE FÁBRICA (COMPRESSORES)';
      roomNoise = '98 dB (Altíssimo Ruído - Carlos)';
    } else if (level === 4) {
      floorColor = '#475569';
      roomTitle = 'REFEITÓRIO (ALMOÇO)';
      roomNoise = '65 dB (Silencioso)';
    } else if (level === 5) {
      floorColor = '#334155';
      roomTitle = 'CHÃO DE FÁBRICA (MECÂNICA)';
      roomNoise = '95 dB (Alto Ruído - Marcos)';
    } else if (level === 6) {
      floorColor = '#1e293b';
      roomTitle = 'ÁREA DE TUBULAÇÕES';
      roomNoise = '105 dB (Ruído Extremo - Vapor)';
    } else if (level === 7) {
      floorColor = '#1e293b';
      roomTitle = 'VESTIÁRIO (HIGIENIZAÇÃO)';
      roomNoise = '50 dB (Silencioso)';
    }

    ctx.fillStyle = floorColor;
    ctx.fillRect(0, 0, 960, 540);

    // Hazard warning zone outlines for loud rooms
    const isLoudRoom = level === 2 || level === 3 || level === 5 || level === 6;
    if (isLoudRoom) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
      ctx.fillRect(30, 60, 900, 420);
      
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.lineWidth = 4;
      ctx.setLineDash([15, 15]);
      ctx.strokeRect(30, 60, 900, 420);
      ctx.setLineDash([]);
    }

    // Outer walls and borders
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, 960, 60);
    ctx.fillRect(0, 480, 960, 60);
    ctx.fillRect(0, 0, 30, 540);
    // East wall with doorway
    ctx.fillRect(930, 0, 30, 180);
    ctx.fillRect(930, 360, 30, 180);

    // Hazard stripes around door frame
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(925, 175, 10, 10);
    ctx.fillRect(925, 355, 10, 10);

    // Door Passage Floor
    ctx.fillStyle = '#10b981';
    ctx.fillRect(928, 180, 32, 180);

    // Dynamic Safety Sign next to the door (SST Standard)
    ctx.fillStyle = '#fbbf24'; // Warning yellow
    ctx.fillRect(835, 115, 90, 50);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(835, 115, 90, 50);
    
    // Draw sign hazard header (black stripes / bar)
    ctx.fillStyle = '#000000';
    ctx.fillRect(835, 115, 90, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AVISO DE SEGURANÇA', 880, 125);

    // Sign message based on Level
    ctx.fillStyle = '#000000';
    ctx.font = '900 7.5px sans-serif';
    if (level === 1) {
      ctx.fillText('👉 CHÃO DE FÁBRICA', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('RUÍDO ALTÍSSIMO > 85dB', 880, 147);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('USO DE EPI OBRIGATÓRIO', 880, 157);
    } else if (level === 2) {
      ctx.fillText('👉 COMPRESSORES', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('ÁREA DE ALTO RUÍDO', 880, 147);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('ABAFADOR ACOPLADO!', 880, 157);
    } else if (level === 3) {
      ctx.fillText('👉 REFEITÓRIO', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('ÁREA DE ALIMENTAÇÃO', 880, 147);
      ctx.fillStyle = '#16a34a';
      ctx.fillText('HIGIENIZE SUAS MÃOS', 880, 157);
    } else if (level === 4) {
      ctx.fillText('👉 RETORNO FÁBRICA', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('ENTRADA NO SETOR 2', 880, 147);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('PROTEÇÃO REQUERIDA', 880, 157);
    } else if (level === 5) {
      ctx.fillText('👉 TUBULAÇÕES', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('RISCO VAPOR / EXTREMO', 880, 147);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('CUIDADO: 105 dB!', 880, 157);
    } else if (level === 6) {
      ctx.fillText('👉 VESTIÁRIO', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('HIGIENIZAÇÃO DE EPI', 880, 147);
      ctx.fillStyle = '#16a34a';
      ctx.fillText('GUARDE SEU PROTETOR', 880, 157);
    } else if (level === 7) {
      ctx.fillText('👉 AMBULATÓRIO', 880, 138);
      ctx.font = 'bold 6.5px monospace';
      ctx.fillText('EXAME DE AUDIOMETRIA', 880, 147);
      ctx.fillStyle = '#2563eb';
      ctx.fillText('AVALIAÇÃO DE SAÚDE', 880, 157);
    }

    // Header Display UI
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(240, 10, 480, 40);
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1;
    ctx.strokeRect(240, 10, 480, 40);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${roomTitle} — ${roomNoise}`, 480, 34);

    // Draw active solids for current level
    const activeSolids = getActiveSolids(level);
    activeSolids.forEach(solid => {
      // Don't redraw boundaries
      if (solid.name?.includes('Parede')) return;

      if (solid.name === 'Mesa de Inspeção de EPI') {
        // Wooden desk
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(solid.x + 4, solid.y + 4, solid.w - 8, solid.h - 16);
        
        // Items on desk
        ctx.fillStyle = '#fbbf24'; // helmet
        ctx.fillRect(solid.x + 25, solid.y + 20, 24, 15);
        ctx.fillStyle = '#3b82f6'; // earmuff conchas
        ctx.fillRect(solid.x + 80, solid.y + 18, 12, 18);
        ctx.fillRect(solid.x + 100, solid.y + 18, 12, 18);
        ctx.strokeStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(solid.x + 96, solid.y + 27, 10, Math.PI, 0);
        ctx.stroke();
        return;
      }

      if (solid.name?.includes('Torno CNC') || solid.name?.includes('Compressor')) {
        // Machine body
        ctx.fillStyle = '#475569';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(solid.x, solid.y + solid.h - 20, solid.w, 20);
        
        // Grille vent
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3;
        for (let gx = solid.x + 20; gx < solid.x + solid.w - 20; gx += 16) {
          ctx.beginPath();
          ctx.moveTo(gx, solid.y + solid.h - 15);
          ctx.lineTo(gx, solid.y + solid.h - 5);
          ctx.stroke();
        }

        // Turning gear animation
        const angle = (Date.now() / 200) % (Math.PI * 2);
        ctx.save();
        ctx.translate(solid.x + 40, solid.y + 40);
        ctx.rotate(angle);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-15, -15, 30, 30);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-15, -15, 30, 30);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Control Panel screen
        ctx.fillStyle = (Math.floor(Date.now() / 400) % 2 === 0) ? '#10b981' : '#059669';
        if (solid.name.includes('Compressor')) {
          ctx.fillStyle = (Math.floor(Date.now() / 300) % 2 === 0) ? '#f43f5e' : '#e11d48';
        }
        ctx.fillRect(solid.x + solid.w - 55, solid.y + 15, 35, 22);
        
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(solid.x + solid.w - 55, solid.y + 45, 35, 8);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('98dB', solid.x + solid.w - 37, solid.y + 51);
        return;
      }

      if (solid.name === 'Painel de Controle Central') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(solid.x + 10, solid.y + 10, solid.w - 20, solid.h - 20);
        // glowing buttons
        ctx.fillStyle = (Math.floor(Date.now() / 250) % 2 === 0) ? '#38bdf8' : '#0284c7';
        ctx.fillRect(solid.x + 15, solid.y + 15, 12, 12);
        ctx.fillStyle = (Math.floor(Date.now() / 350) % 2 === 0) ? '#fb7185' : '#e11d48';
        ctx.fillRect(solid.x + 35, solid.y + 15, 12, 12);
        return;
      }

      if (solid.name === 'Mesa do Refeitório') {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(solid.x + 3, solid.y + 3, solid.w - 6, solid.h - 10);

        // Food Tray details
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(solid.x + 40, solid.y + 15, 45, 25);
        ctx.fillStyle = '#f43f5e'; // red apple
        ctx.beginPath();
        ctx.arc(solid.x + 52, solid.y + 27, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22c55e'; // salad lettuce
        ctx.fillRect(solid.x + 65, solid.y + 22, 12, 10);
        return;
      }

      if (solid.name === 'Bancada de Manutenção') {
        ctx.fillStyle = '#0284c7'; // bright engineering blue workbench
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(solid.x + 4, solid.y + 4, solid.w - 8, solid.h - 16);
        // tools
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(solid.x + 25, solid.y + 25);
        ctx.lineTo(solid.x + 45, solid.y + 45);
        ctx.stroke(); // hammer shaft
        return;
      }

      if (solid.name === 'Armários de Metal') {
        ctx.fillStyle = '#475569';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        for (let lx = solid.x + 20; lx < solid.x + solid.w; lx += 20) {
          ctx.beginPath();
          ctx.moveTo(lx, solid.y);
          ctx.lineTo(lx, solid.y + solid.h);
          ctx.stroke();
          // handle
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(lx - 5, solid.y + 15, 2, 8);
        }
        return;
      }

      if (solid.name === 'Bancada de Higienização') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(solid.x + 4, solid.y + 4, solid.w - 8, solid.h - 16);
        return;
      }

      // Default solid box
      ctx.fillStyle = '#334155';
      ctx.fillRect(solid.x, solid.y, solid.w, solid.h);
    });

    // Draw Particles (steam / gas leaks)
    particles.forEach(p => {
      ctx.fillStyle = `rgba(241, 245, 249, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw NPCs for active rooms
    if (level === 3) {
      // Supervisor Carlos standing in center of Room 3
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(480 - 12, 240 + 26, 24, 8); // shadow
      ctx.fillStyle = '#fbbf24'; // Orange/Yellow high-vis vest
      ctx.fillRect(480 - 11, 240 + 10, 22, 16);
      ctx.fillStyle = '#fbcfe8'; // Skin
      ctx.fillRect(480 - 8, 240, 16, 11);
      ctx.fillStyle = '#2563eb'; // Blue safety helmet
      ctx.fillRect(480 - 9, 240 - 7, 18, 8);
      ctx.fillRect(480 - 12, 240 - 1, 24, 2); // Brim
    }

    if (level === 4 && gameState.equippedEpi === null) {
      // Amanda (SST Tech) near door
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(820 - 12, 270 + 26, 24, 8); // shadow
      ctx.fillStyle = '#10b981'; // Green SST safety vest
      ctx.fillRect(820 - 11, 270 + 10, 22, 16);
      ctx.fillStyle = '#fed7aa'; // Skin
      ctx.fillRect(820 - 8, 270, 16, 11);
      ctx.fillStyle = '#ffffff'; // White SST helmet
      ctx.fillRect(820 - 9, 270 - 7, 18, 8);
      ctx.fillRect(820 - 12, 270 - 1, 24, 2);
    }

    if (level === 5) {
      // Saboteur Marcos standing in center of Room 5
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(480 - 12, 240 + 26, 24, 8); // shadow
      ctx.fillStyle = '#64748b'; // Dirty grey outfit
      ctx.fillRect(480 - 11, 240 + 10, 22, 16);
      ctx.fillStyle = '#fdba74'; // Skin
      ctx.fillRect(480 - 8, 240, 16, 11);
      ctx.fillStyle = '#78350f'; // Messy brown hair (no helmet!)
      ctx.fillRect(480 - 9, 240 - 6, 18, 7);
    }

    // Level 6 Pipes drawing
    if (level === 6) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(30, 70, 900, 14);
      ctx.fillStyle = '#334155';
      for (let bx = 100; bx < 900; bx += 200) {
        ctx.fillRect(bx, 60, 12, 25);
      }
    }

    // Draw interactive prompt markers
    const activeInteractables = getActiveInteractables(level);
    activeInteractables.forEach(item => {
      let px = player.x + player.w / 2;
      let py = player.y + player.h / 2;
      const dist = Math.hypot(px - item.x, py - item.y);
      const glow = Math.sin(Date.now() / 150) * 0.3 + 0.7;

      ctx.strokeStyle = dist <= item.r ? `rgba(245, 158, 11, ${glow})` : `rgba(59, 130, 246, 0.4)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.r - 5, 0, Math.PI * 2);
      ctx.stroke();

      if (dist <= item.r) {
        const bounce = Math.sin(Date.now() / 120) * 3;
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.roundRect(item.x - 18, item.y - 48 + bounce, 36, 18, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#000000';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('[E]', item.x, item.y - 35 + bounce);
      }
    });

    // Draw Player Character
    let px = player.x;
    let py = player.y;

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(px + player.w/2, py + player.h - 2, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Uniform shirt
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(px, py + 14, player.w, 16);

    // Legs animation
    ctx.fillStyle = '#1e293b';
    if (player.isMoving && Math.floor(player.frame / 6) % 2 === 0) {
      ctx.fillRect(px + 2, py + 30, 7, 7);
      ctx.fillRect(px + 14, py + 30, 7, 5);
    } else if (player.isMoving) {
      ctx.fillRect(px + 2, py + 30, 7, 5);
      ctx.fillRect(px + 14, py + 30, 7, 7);
    } else {
      ctx.fillRect(px + 2, py + 30, 7, 6);
      ctx.fillRect(px + 14, py + 30, 7, 6);
    }

    // Skin
    ctx.fillStyle = '#ffedd5';
    ctx.fillRect(px + 3, py + 4, 18, 11);

    // Hair
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 3, py + 2, 18, 4);

    // Render Equipped EPI over Player!
    if (gameState.equippedEpi) {
      if (gameState.equippedEpi === 'plug') {
        // Small yellow silicone plug dots on ears
        ctx.fillStyle = '#eab308';
        ctx.fillRect(px + 1, py + 8, 3, 3);
        ctx.fillRect(px + player.w - 4, py + 8, 3, 3);
      } else {
        // Double-earmuffs drawing
        ctx.fillStyle = '#10b981'; // Green / Teal ear cups
        ctx.fillRect(px - 3, py + 5, 5, 10);
        ctx.fillRect(px + player.w - 2, py + 5, 5, 10);
        
        // Headband connection
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px + player.w / 2, py + 5, player.w / 2 + 1, Math.PI, 0);
        ctx.stroke();
      }
    }
  };

  return (
    <div className="w-full flex flex-col select-none" id="gameplay-viewport-column">
      
      {/* 1. Visual game view screen (strictly 16:9) */}
      <div className="relative w-full aspect-[16/9] bg-slate-950 border-2 border-slate-900 rounded-2xl overflow-hidden shadow-2xl" id="canvas-container">
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="w-full h-full block cursor-crosshair"
          id="game-viewport"
        />

        {/* QUICK TIME VALVE POPUP (Level 6) */}
        <AnimatePresence>
          {pipeBurstActive && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm z-30"
              id="qte-container"
            >
              <div className="bg-red-950 border-4 border-red-500 rounded-3xl p-8 max-w-md text-center shadow-2xl relative animate-bounce" id="qte-box">
                <div className="absolute top-3 right-3 bg-red-600 text-white font-mono text-xs px-2.5 py-1 rounded-full border border-red-400">
                  ⏳ {pipeBurstTimer.toFixed(1)}s
                </div>
                
                <AlertTriangle className="w-16 h-16 text-yellow-400 mx-auto mb-4 animate-pulse" />
                <h3 className="text-xl font-extrabold text-red-100 tracking-tight uppercase">💥 TUBO RUPTURADO!</h3>
                <p className="text-sm text-red-300 mt-2 leading-relaxed">
                  O vapor de alta pressão está escapando a 110 decibéis! Acople os protetores auditivos (ou cubra os ouvidos) imediatamente!
                </p>

                <div className="mt-6 flex flex-col gap-2">
                  <button
                    id="qte-action-btn"
                    onClick={handlePipeBurstAction}
                    className="w-full bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black py-4 px-6 rounded-2xl text-base shadow-lg hover:shadow-yellow-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Shield className="w-5 h-5" />
                    PRESSIONE PARA PROTEGER!
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 2. Interactive Retro Handheld Gamepad (Tactile layout) */}
      <div className="w-full mt-3 bg-slate-900/90 border-2 border-slate-800/80 rounded-[28px] p-4 flex justify-between items-center h-[170px] relative select-none shadow-xl" id="handheld-controller-deck">
        
        {/* Left Side: Tactile Joystick for multi-directional touch dragging */}
        <div className="flex items-center justify-center pl-2 select-none" id="controller-joystick-zone">
          <div
            className="w-24 h-24 bg-slate-950/90 rounded-full border-[3px] border-slate-700/80 flex items-center justify-center relative touch-none select-none active:border-amber-500/60 shadow-inner transition-colors cursor-grab active:cursor-grabbing"
            onTouchStart={handleJoystickStart}
            onTouchMove={handleJoystickMove}
            onTouchEnd={handleJoystickEnd}
            onMouseDown={handleJoystickStart}
            onMouseMove={handleJoystickMove}
            onMouseUp={handleJoystickEnd}
            onMouseLeave={handleJoystickEnd}
          >
            {/* Outer decorative guides */}
            <div className="absolute top-1 w-1.5 h-1.5 bg-slate-700 rounded-full" />
            <div className="absolute bottom-1 w-1.5 h-1.5 bg-slate-700 rounded-full" />
            <div className="absolute left-1 w-1.5 h-1.5 bg-slate-700 rounded-full" />
            <div className="absolute right-1 w-1.5 h-1.5 bg-slate-700 rounded-full" />

            {/* Simulated cross lines */}
            <div className="absolute inset-0 border-t border-b border-slate-900/40 w-full h-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute inset-0 border-l border-r border-slate-900/40 h-full w-0 left-1/2 -translate-x-1/2 pointer-events-none" />

            {/* Joystick Inner Knob */}
            <div
              className="w-11 h-11 bg-slate-800 rounded-full border-2 border-slate-950 absolute shadow-2xl flex items-center justify-center text-[10px] font-black text-slate-400 select-none pointer-events-none"
              style={{
                transform: `translate(${joystickOffset.x}px, ${joystickOffset.y}px)`,
                boxShadow: joystickActive.current ? '0 0 15px rgba(245, 158, 11, 0.4)' : 'none',
                borderColor: joystickActive.current ? '#f59e0b' : '#090d16'
              }}
            >
              <div className="w-4 h-4 bg-amber-500/20 rounded-full border border-amber-500/40" />
            </div>
          </div>
        </div>

        {/* Center Section: Joystick instructions */}
        <div className="flex flex-col items-center justify-center text-center opacity-60 px-2" id="controller-label-zone">
          <span className="text-[8px] font-bold tracking-widest text-slate-500 uppercase">Analógico de Toque</span>
          <span className="text-[7px] font-mono text-slate-500 uppercase mt-0.5">Arraste para mover</span>
        </div>

        {/* Right Side: Primary Action Button A (Interagir) and Secondary B (QTE) */}
        <div className="flex items-center gap-4 pr-2 select-none" id="controller-buttons-zone">
          
          {/* Action B (QTE or Quick Snap) */}
          <button
            onClick={handlePipeBurstAction}
            className={`w-12 h-12 bg-rose-600 border-[3px] border-slate-950 text-white rounded-full flex flex-col items-center justify-center shadow-lg active:scale-90 transition-transform cursor-pointer relative select-none ${
              pipeBurstActive ? 'animate-pulse ring-4 ring-rose-500/30' : 'opacity-60'
            }`}
          >
            <Shield className="w-4 h-4 text-white" />
            <span className="text-[7px] uppercase tracking-widest font-extrabold mt-0.5 text-rose-200">Reagir</span>
          </button>

          {/* Action A (Interagir) */}
          <button
            onClick={checkInteractions}
            onTouchStart={(e) => {
              if (e.cancelable) e.preventDefault();
              checkInteractions();
            }}
            className="w-18 h-18 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 active:scale-90 text-slate-950 rounded-full shadow-2xl flex flex-col items-center justify-center border-[4px] border-slate-950 select-none cursor-pointer font-sans"
          >
            <span className="text-[9px] uppercase font-black tracking-widest text-slate-950/70 font-sans">Ação</span>
            <span className="text-sm font-black -mt-1 font-sans">[E]</span>
          </button>
        </div>

      </div>

    </div>
  );
};
