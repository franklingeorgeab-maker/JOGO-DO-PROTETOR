import { useState, useEffect } from 'react';
import { GameState, Shift, EpiType, DialogueNode } from './types';
import { ShiftSelector } from './components/ShiftSelector';
import { EpiInspector } from './components/EpiInspector';
import { GameCanvas } from './components/GameCanvas';
import { DialogueBox } from './components/DialogueBox';
import { WorkbenchMiniGame } from './components/WorkbenchMiniGame';
import { audioEngine } from './audio';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sparkles, AlertOctagon, Heart, Trophy, RefreshCw, Volume2, VolumeX, BookOpen, AlertTriangle, UserCheck, Award, Printer } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    shift: null,
    securityPoints: 0,
    hearingHealth: 100,
    equippedEpi: null,
    isEpiDamaged: false,
    isEpiProperlyFitted: false,
    hasMuffSnapped: false,
    currentLevel: 1,
    isMuted: false,
    hasFinishedInspection: false,
    hasTalkedToSupervisor: false,
    hasTalkedToMarcos: false
  });

  const [activeScreen, setActiveScreen] = useState<'shift_selection' | 'gameplay' | 'epi_inspecting' | 'workbench' | 'ending'>('shift_selection');
  const [currentDialogue, setCurrentDialogue] = useState<DialogueNode | null>(null);
  
  // Custom alerts/modal feedback
  const [feedbackModal, setFeedbackModal] = useState<{
    title: string;
    type: 'success' | 'warning' | 'danger';
    message: string;
    points: number;
    health: number;
    onClose: () => void;
  } | null>(null);

  // HUD variables synced with canvas position
  const [currentZone, setCurrentZone] = useState('Segurança do Trabalho (SST)');
  const [ambientDb, setAmbientDb] = useState(55);

  // Trigger audio engine on initial action
  const unmuteAudio = () => {
    audioEngine.resume();
    audioEngine.setMute(false);
    setGameState(prev => ({ ...prev, isMuted: false }));
  };

  const toggleMute = () => {
    const nextMute = !gameState.isMuted;
    audioEngine.setMute(nextMute);
    setGameState(prev => ({ ...prev, isMuted: nextMute }));
  };

  // Welcome introduction dialogue on starting shift
  const handleSelectShift = (shift: Shift) => {
    setGameState(prev => ({
      ...prev,
      shift,
      currentLevel: 1
    }));
    setActiveScreen('gameplay');

    // Welcome Dialogue
    setCurrentDialogue({
      speaker: 'system',
      text: `Bem-vindo ao ${shift === 'morning' ? '1º Turno (Manhã)' : shift === 'afternoon' ? '2º Turno (Tarde)' : '3º Turno (Noite)'} da Planta Industrial Metalúrgica! Seu objetivo é passar ileso pelos riscos de poluição sonora. Aproxime-se da Bancada de Inspeção brilhante à sua esquerda para escolher e ajustar seu EPI antes de entrar no Chão de Fábrica.`,
      avatar: 'system',
      choices: [
        {
          text: 'Entendido, vou inspecionar o EPI na mesa.',
          pointsEffect: 0,
          healthEffect: 0,
          onSelect: () => setCurrentDialogue(null)
        }
      ]
    });
  };

  // State flags for unlocking doors
  const [hasTalkedToSupervisor, setHasTalkedToSupervisor] = useState(false);
  const [hasTalkedToMarcos, setHasTalkedToMarcos] = useState(false);
  const [workerName, setWorkerName] = useState('');

  // Triggered by Canvas interactables
  const handleTriggerEvent = (eventId: string, details?: any) => {
    if (eventId === 'noise_damage') {
      const damage = details?.amount || 2;
      setGameState(prev => {
        const nextHealth = Math.max(0, prev.hearingHealth - damage);
        if (nextHealth === 0) {
          setActiveScreen('ending');
        }
        return { ...prev, hearingHealth: nextHealth };
      });
      return;
    }

    if (eventId === 'show_warning') {
      setCurrentDialogue({
        speaker: 'system',
        text: details?.text || 'Atenção!',
        avatar: 'system',
        choices: [{ text: 'Entendido', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
      });
      return;
    }

    if (eventId === 'room_transition') {
      const nextLevel = details?.nextLevel;
      setGameState(prev => {
        if (nextLevel > prev.currentLevel && nextLevel <= 8) {
          if (nextLevel === 2) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Você passou pela porta e entrou no Chão de Fábrica! O ruído das grandes máquinas é ensurdecedor (98 dB). Caminhe com cuidado.',
              avatar: 'system',
              choices: [{ text: 'Seguir em frente', pointsEffect: 0, healthEffect: 0, onSelect: () => {
                setCurrentDialogue(null);
                triggerLevel2FloorWelcome();
              } }]
            });
          }
          else if (nextLevel === 3) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Você entrou no setor de Compressores. De repente, o Supervisor Carlos se aproxima correndo de você na zona ruidosa (98 dB). Fale com ele.',
              avatar: 'system',
              choices: [{ text: 'Ir falar com Carlos', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
            });
          }
          else if (nextLevel === 4) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Você passou pela porta e entrou no Refeitório (65 dB). O ambiente é silencioso. Vá até a mesa para almoçar.',
              avatar: 'system',
              choices: [{ text: 'Ir comer', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
            });
          }
          else if (nextLevel === 5) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Seu almoço acabou e você voltou para o Chão de Fábrica, agora no Setor de Manutenção Mecânica (95 dB). Encontre o colega Marcos.',
              avatar: 'system',
              choices: [{ text: 'Prosseguir', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
            });
          }
          else if (nextLevel === 6) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Você entrou na Área de Tubulações de Vapor de Alta Pressão (105 dB). Você precisa verificar os medidores na parede norte.',
              avatar: 'system',
              choices: [{ text: 'Prestar atenção', pointsEffect: 0, healthEffect: 0, onSelect: () => {
                setCurrentDialogue(null);
              } }]
            });
          }
          else if (nextLevel === 7) {
            setCurrentDialogue({
              speaker: 'system',
              text: 'Seu expediente acabou! Você passou pela porta do Vestiário (50 dB). Aproxime-se da Bancada de Higienização brilhante para guardar seu EPI.',
              avatar: 'system',
              choices: [{ text: 'Caminhar para a bancada', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
            });
          }
          return { ...prev, currentLevel: nextLevel };
        }
        return prev;
      });
      return;
    }

    if (eventId === 'pipe_burst_start') {
      // Temporary dialogue blocks while resolving quick-time event
      return;
    }

    if (eventId === 'pipe_burst_success') {
      setGameState(prev => ({
        ...prev,
        securityPoints: prev.securityPoints + 20
      }));
      setFeedbackModal({
        title: 'Reflexos Rápidos!',
        type: 'success',
        message: 'Você protegeu seus ouvidos a tempo! Isso evitou que o ruído extremo de 110dB causasse danos imediatos. Siga para o Vestiário à direita.',
        points: 20,
        health: 0,
        onClose: () => {
          setFeedbackModal(null);
        }
      });
      return;
    }

    if (eventId === 'pipe_burst_fail') {
      setGameState(prev => {
        const nextHealth = Math.max(10, prev.hearingHealth - 30);
        return {
          ...prev,
          hearingHealth: nextHealth,
          securityPoints: prev.securityPoints - 15
        };
      });
      setFeedbackModal({
        title: 'Exposição Perigosa!',
        type: 'danger',
        message: 'O cano estourou com ruído extremo de 110dB antes que você protegesse os ouvidos. Esse impacto forte causou lesões à sua audição. Siga para o Vestiário à direita.',
        points: -15,
        health: -30,
        onClose: () => {
          setFeedbackModal(null);
        }
      });
      return;
    }

    if (eventId === 'interact') {
      const id = details?.id;

      // LEVEL 1: Inspect Table
      if (id === 'inspect_table' && gameState.currentLevel === 1) {
        setActiveScreen('epi_inspecting');
      }

      // LEVEL 3: Supervisor dialogue
      if (id === 'supervisor_npc' && gameState.currentLevel === 3) {
        setCurrentDialogue({
          speaker: 'supervisor',
          text: `📢 (O compressor ao lado faz muito barulho - 98 dB). Carlos grita para você, mas o som está abafado. O que você faz para entender o que ele diz?`,
          avatar: 'supervisor',
          choices: [
            {
              text: 'Levantar de leve uma das conchas do abafador de ouvidos para escutar melhor.',
              pointsEffect: -20,
              healthEffect: -25,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: Math.max(0, prev.securityPoints - 20),
                  hearingHealth: Math.max(10, prev.hearingHealth - 25)
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Ação Incorreta!',
                  type: 'danger',
                  message: 'FALHA: Nunca retire o protetor auricular em ambientes ruidosos! Mesmo por poucos segundos, o ruído alto invade o ouvido e causa danos imediatos.',
                  points: -20,
                  health: -25,
                  onClose: () => {
                    setFeedbackModal(null);
                    advanceToLevel4();
                  }
                });
              }
            },
            {
              text: 'Fazer um sinal de que não está ouvindo, apontar para fora da área ruidosa e ir conversar em um local silencioso.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Ação Correta!',
                  type: 'success',
                  message: 'EXCELENTE: Retirar o EPI no barulho para conversar é um erro comum que causa perda auditiva. Conversar em um local silencioso é a melhor escolha!',
                  points: 20,
                  health: 0,
                  onClose: () => {
                    setFeedbackModal(null);
                    advanceToLevel4();
                  }
                });
              }
            }
          ]
        });
      }

      // LEVEL 4: Cafeteria Lunch
      if (id === 'cafeteria_table' && gameState.currentLevel === 4) {
        setCurrentDialogue({
          speaker: 'system',
          text: 'Você se senta no refeitório para o almoço. Onde você vai colocar seu protetor auditivo (EPI) enquanto come?',
          avatar: 'system',
          choices: [
            {
              text: 'Deixar solto sobre a mesa do refeitório ao lado do prato.',
              pointsEffect: -15,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: Math.max(0, prev.securityPoints - 15),
                  equippedEpi: null, // Stolen!
                  isEpiProperlyFitted: false
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Equipamento Sumiu!',
                  type: 'warning',
                  message: 'Você deixou o abafador na mesa comum. O colega Marcos achou que estava abandonado e levou embora! Além de sujar o EPI, agora você está sem proteção. Fale com Amanda perto da porta para pegar uma reposição.',
                  points: -15,
                  health: 0,
                  onClose: () => {
                    setFeedbackModal(null);
                  }
                });
              }
            },
            {
              text: 'Guardar o protetor limpo dentro do estojo ou no bolso fechado do seu uniforme.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Higiene Correta!',
                  type: 'success',
                  message: 'EXCELENTE: Guardar o protetor no estojo próprio ou bolso limpo evita contaminação, sujeira e impede perdas ou confusões.',
                  points: 20,
                  health: 0,
                  onClose: () => {
                    setFeedbackModal(null);
                    triggerLevel5Intro();
                  }
                });
              }
            }
          ]
        });
      }

      // LEVEL 4: SST Amanda Replacement Dialog
      if (id === 'sst_npc' && gameState.currentLevel === 4) {
        if (gameState.equippedEpi === null) {
          setCurrentDialogue({
            speaker: 'supervisor',
            text: 'Olá! Notei que você está voltando para a fábrica sem seu protetor de ouvidos. O que aconteceu com o seu EPI?',
            avatar: 'supervisor',
            choices: [
              {
                text: 'Deixei o abafador solto na mesa do refeitório e ele sumiu.',
                pointsEffect: -10,
                healthEffect: 0,
                onSelect: () => {
                  setGameState(prev => ({
                    ...prev,
                    equippedEpi: 'plug',
                    isEpiProperlyFitted: true,
                    isEpiDamaged: false,
                    securityPoints: Math.max(0, prev.securityPoints - 10)
                  }));
                  setCurrentDialogue(null);
                  setFeedbackModal({
                    title: 'Atenção com o Equipamento!',
                    type: 'warning',
                    message: 'Amanda diz: "Deixar o EPI solto em mesas é descuido. Registrei no sistema. Use este protetor tipo plug de silicone e coloque-o de forma correta, puxando a orelha para cima e para trás!"',
                    points: -10,
                    health: 0,
                    onClose: () => {
                      setFeedbackModal(null);
                      triggerLevel5Intro();
                    }
                  });
                }
              },
              {
                text: 'Esqueci onde guardei o protetor... Posso pegar outro?',
                pointsEffect: -10,
                healthEffect: 0,
                onSelect: () => {
                  setGameState(prev => ({
                    ...prev,
                    equippedEpi: 'plug',
                    isEpiProperlyFitted: true,
                    isEpiDamaged: false,
                    securityPoints: Math.max(0, prev.securityPoints - 10)
                  }));
                  setCurrentDialogue(null);
                  setFeedbackModal({
                    title: 'Equipamento Perdido!',
                    type: 'warning',
                    message: 'Amanda diz: "Perder o protetor gera desperdício. Tome mais cuidado. Pegue este protetor tipo plug de reposição e guarde-o sempre no estojo!"',
                    points: -10,
                    health: 0,
                    onClose: () => {
                      setFeedbackModal(null);
                      triggerLevel5Intro();
                    }
                  });
                }
              }
            ]
          });
        } else {
          setCurrentDialogue({
            speaker: 'supervisor',
            text: 'Olá! Vejo que guardou seu protetor no estojo. Muito bem! Pode voltar ao trabalho quando estiver pronto.',
            avatar: 'supervisor',
            choices: [{ text: 'Obrigado!', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
          });
        }
      }

      // LEVEL 5: Saboteur NPC
      if (id === 'saboteur_npc' && gameState.currentLevel === 5) {
        setCurrentDialogue({
          speaker: 'saboteur',
          text: `E aí! Notei que o seu abafador está sujo de graxa de máquina. Faz o seguinte: passa querosene ou álcool forte nele, limpa na hora! Fica novinho, eu faço direto.`,
          avatar: 'saboteur',
          choices: [
            {
              text: 'Seguir o conselho dele e usar querosene ou álcool para limpar as almofadas.',
              pointsEffect: -15,
              healthEffect: -15,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: Math.max(0, prev.securityPoints - 15),
                  hearingHealth: Math.max(10, prev.hearingHealth - 15),
                  isEpiDamaged: true
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Dano Químico ao EPI!',
                  type: 'danger',
                  message: 'FALHA: Solventes fortes (como álcool ou querosene) ressecam e racham as almofadas do abafador de ouvidos. Na próxima vez que usar, elas machucarão suas orelhas e deixarão o barulho passar!',
                  points: -15,
                  health: -15,
                  onClose: () => {
                    setFeedbackModal(null);
                    advanceToLevel6();
                  }
                });
              }
            },
            {
              text: 'Recusar o solvente. Explicar que a limpeza deve ser feita apenas com pano úmido, água morna e sabão neutro.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: 'Escolha Correta!',
                  type: 'success',
                  message: 'EXCELENTE: Água morna e sabão neutro limpam com segurança sem estragar o material das almofadas de vedação.',
                  points: 20,
                  health: 0,
                  onClose: () => {
                    setFeedbackModal(null);
                    advanceToLevel6();
                  }
                });
              }
            }
          ]
        });
      }

      // LEVEL 7: Locker room workbench mini-game
      if (id === 'locker_workbench' && gameState.currentLevel === 7) {
        setActiveScreen('workbench');
      }
    }
  };

  const advanceToLevel4 = () => {
    setGameState(prev => ({ ...prev, hasTalkedToSupervisor: true }));
    setHasTalkedToSupervisor(true);
    setCurrentDialogue({
      speaker: 'system',
      text: 'Você conversou com o supervisor Carlos. Agora caminhe para a direita e passe pela porta amarela para entrar no Refeitório.',
      avatar: 'system',
      choices: [{ text: 'Seguir', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const triggerLevel5Intro = () => {
    setCurrentDialogue({
      speaker: 'system',
      text: 'Você terminou de almoçar. Agora passe pela porta amarela para voltar ao Chão de Fábrica.',
      avatar: 'system',
      choices: [{ text: 'Voltar', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const advanceToLevel6 = () => {
    setGameState(prev => ({ ...prev, hasTalkedToMarcos: true }));
    setHasTalkedToMarcos(true);
    setCurrentDialogue({
      speaker: 'system',
      text: 'Você conversou com o Marcos. Agora passe pela porta amarela para ir à Área de Tubulações.',
      avatar: 'system',
      choices: [{ text: 'Seguir', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const triggerLevel7Intro = () => {
    setCurrentDialogue({
      speaker: 'system',
      text: 'Expediente encerrado! Vá para o Vestiário (sala abaixo à direita) e aproxime-se da Bancada para guardar seu EPI.',
      avatar: 'system',
      choices: [{ text: 'Ir', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  // Level 1 Finish handler
  const handleFinishInspection = (result: {
    epi: EpiType;
    isDamaged: boolean;
    isProperlyFitted: boolean;
    pointsGained: number;
    healthLost: number;
    feedback: string;
  }) => {
    setGameState(prev => {
      const nextHealth = Math.max(10, prev.hearingHealth - result.healthLost);
      return {
        ...prev,
        equippedEpi: result.epi,
        isEpiDamaged: result.isDamaged,
        isEpiProperlyFitted: result.isProperlyFitted,
        securityPoints: prev.securityPoints + result.pointsGained,
        hearingHealth: nextHealth,
        currentLevel: 1, // Stays on Level 1, they walk to Level 2!
        hasFinishedInspection: true
      };
    });

    setActiveScreen('gameplay');

    setFeedbackModal({
      title: result.pointsGained > 0 ? 'Equipado!' : 'Equipado com Falhas!',
      type: result.pointsGained > 0 ? 'success' : 'danger',
      message: result.feedback,
      points: result.pointsGained,
      health: -result.healthLost,
      onClose: () => {
        setFeedbackModal(null);
        setCurrentDialogue({
          speaker: 'system',
          text: 'Você concluiu a bancada de EPIs. Caminhe para a direita e passe pela porta amarela para entrar no Chão de Fábrica.',
          avatar: 'system',
          choices: [
            {
              text: 'Seguir',
              pointsEffect: 0,
              healthEffect: 0,
              onSelect: () => {
                setCurrentDialogue(null);
              }
            }
          ]
        });
      }
    });
  };

  const triggerLevel2FloorWelcome = () => {
    if (gameState.equippedEpi === 'libus') {
      setCurrentDialogue({
        speaker: 'system',
        text: 'Você escolheu o Abafador Acoplado ao capacete. No capacete, você precisa travar as conchas pressionando-as contra as orelhas. Pressione [F] ou toque no controle para travar as conchas agora!',
        avatar: 'system',
        choices: [
          {
            text: 'Travar o abafador',
            pointsEffect: 10,
            healthEffect: 0,
            onSelect: () => {
              setGameState(p => ({ ...p, hasMuffSnapped: true, securityPoints: p.securityPoints + 10 }));
              setCurrentDialogue(null);
              setFeedbackModal({
                title: 'Conchas Travadas!',
                type: 'success',
                message: 'Abafadores de capacete exigem pressão manual para vedação acústica correta. Agora você está protegido. Caminhe para a direita e mude de sala para encontrar o Supervisor Carlos.',
                points: 10,
                health: 0,
                onClose: () => {
                  setFeedbackModal(null);
                }
              });
            }
          }
        ]
      });
    } else {
      setCurrentDialogue({
        speaker: 'system',
        text: 'Cuidado com o ruído! Caminhe para a direita e pise na porta amarela para ir para o Setor de Compressores.',
        avatar: 'system',
        choices: [{ text: 'Entendido', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
      });
    }
  };

  // Level 7 complete handler
  const handleCompleteWorkbench = (points: number, health: number, feedback: string) => {
    setGameState(prev => ({
      ...prev,
      securityPoints: prev.securityPoints + points,
      hearingHealth: Math.min(100, Math.max(0, prev.hearingHealth + health)),
      currentLevel: 8 // Transition to audiometry test
    }));

    setActiveScreen('ending');
    
    // Trigger tinnitus ringing if health is under 50%
    const isDeaf = (gameState.hearingHealth + health) < 50;
    audioEngine.setTinnitus(isDeaf);
  };

  // Reset complete simulation
  const handleRestart = () => {
    audioEngine.setTinnitus(false);
    audioEngine.playSFX('click');
    setGameState({
      shift: null,
      securityPoints: 0,
      hearingHealth: 100,
      equippedEpi: null,
      isEpiDamaged: false,
      isEpiProperlyFitted: false,
      hasMuffSnapped: false,
      currentLevel: 1,
      isMuted: false
    });
    setActiveScreen('shift_selection');
    setCurrentDialogue(null);
    setFeedbackModal(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center font-sans select-none relative overflow-hidden p-0 md:p-6 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950">
      
      {/* Immersive Smartphone Bezel Container (Desktop simulated frame, full screen on mobile) */}
      <div className="w-full h-screen md:h-[840px] md:max-h-[92vh] md:w-[420px] md:border-[12px] md:border-slate-800 md:rounded-[48px] md:shadow-2xl md:relative md:overflow-hidden md:bg-slate-950 flex flex-col md:ring-8 md:ring-slate-900 bg-slate-950" id="smartphone-wrapper">
        
        {/* Dynamic Island / Notch Bezel (Desktop Simulated Only) */}
        <div className="hidden md:block absolute top-0 left-1/2 transform -translate-x-1/2 w-36 h-6 bg-slate-800 rounded-b-2xl z-50 pointer-events-none" id="simulated-bezel-island">
          <div className="w-12 h-1 bg-black rounded-full mx-auto mt-1" />
        </div>

        {/* Dynamic Simulated Mobile Status Bar (Top of Mobile Screen) */}
        <div className="h-12 shrink-0 bg-slate-950/90 border-b border-slate-900 px-4 pt-2 md:pt-4 flex justify-between items-center text-[10px] font-mono text-slate-400 z-40 relative select-none" id="simulated-status-bar">
          <div className="flex items-center gap-1 font-bold">
            <Shield className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
            <span className="text-white uppercase tracking-wider font-sans font-black">EPI PRO</span>
          </div>
          
          {/* Active Level Title indicator */}
          <div className="font-bold text-slate-300 text-[9px] uppercase tracking-wider">
            {activeScreen === 'gameplay' ? `ÁREA ${gameState.currentLevel}` : 'Treinamento'}
          </div>

          {/* Right Controls (Mute / Restart Shortcuts) */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={gameState.isMuted ? unmuteAudio : toggleMute}
              className="p-1 hover:text-white transition-colors cursor-pointer"
              title={gameState.isMuted ? "Ativar Áudio" : "Mutar Áudio"}
            >
              {gameState.isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
            <button
              onClick={handleRestart}
              className="p-1 hover:text-white transition-colors cursor-pointer text-slate-400"
              title="Reiniciar"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Main Immersive Area inside simulated mobile */}
        <div className="flex-1 overflow-y-auto flex flex-col relative bg-slate-950 min-h-0" id="simulated-viewport-body">
          
          {/* SCREEN 1: SHIFT SELECTION */}
          {activeScreen === 'shift_selection' && (
            <div className="flex-1 overflow-y-auto" id="screen-shift-selector">
              <ShiftSelector onSelectShift={handleSelectShift} />
            </div>
          )}

          {/* SCREEN 2: GAMEPLAY (2D MAP WITH CONTROLLER DECK) */}
          {activeScreen === 'gameplay' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden" id="screen-gameplay">
              
              {/* Game Viewport Container (Render 16:9 Canvas + Gamepad Inside) */}
              <div className="w-full shrink-0">
                <GameCanvas
                  gameState={gameState}
                  onTriggerEvent={handleTriggerEvent}
                  updatePositionInfo={(zone, db) => {
                    setCurrentZone(zone);
                    setAmbientDb(db);
                  }}
                />
              </div>

              {/* Status Bar: Hearing Health Heart & Points */}
              <div className="bg-slate-900/95 border-b border-slate-800/80 px-4 py-2 shrink-0 flex justify-between items-center z-20" id="gameplay-stats-bar">
                {/* Hearing Health progress bar */}
                <div className="flex items-center gap-2">
                  <Heart className={`w-4 h-4 shrink-0 ${gameState.hearingHealth > 50 ? 'text-rose-500 fill-rose-500' : 'text-red-500 animate-bounce'}`} />
                  <div className="w-20 bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${gameState.hearingHealth > 70 ? 'bg-emerald-500' : gameState.hearingHealth > 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${gameState.hearingHealth}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-300">{gameState.hearingHealth}%</span>
                </div>

                {/* Security Score */}
                <div className="flex items-center gap-1 bg-slate-950/70 px-2 py-0.5 rounded-full border border-slate-800/60 text-[9px] font-mono">
                  <Trophy className="w-3 h-3 text-amber-500" />
                  <span className="font-bold text-amber-400">{gameState.securityPoints} PTS</span>
                </div>
              </div>

              {/* Middle Interactive Zone (Dialogue, or real-time analyzer/inventory when not talking) */}
              <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950 p-3.5 flex flex-col justify-center relative border-b border-slate-900" id="gameplay-dialog-deck">
                <AnimatePresence mode="wait">
                  {currentDialogue ? (
                    <motion.div
                      key="dialogue"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="w-full h-full flex flex-col justify-center"
                    >
                      <DialogueBox
                        node={currentDialogue}
                        onSelectChoice={(idx) => {
                          if (currentDialogue.choices && currentDialogue.choices[idx].onSelect) {
                            currentDialogue.choices[idx].onSelect?.();
                          }
                        }}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="dashboard"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-full h-full flex flex-col justify-between py-1 space-y-2.5 text-xs select-none"
                    >
                      {/* Active Sector Decibel Meter */}
                      <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-3 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-[8px] text-slate-500 uppercase tracking-wider font-bold">Setor Atual</p>
                          <p className="font-black text-slate-100 uppercase text-[10px] truncate max-w-[170px]">{currentZone}</p>
                        </div>
                        
                        <div className="text-right flex items-center gap-2">
                          <div className="space-y-0.5">
                            <p className="text-[8px] text-slate-500 uppercase tracking-wider font-bold text-right font-sans">Ruído</p>
                            <p className={`font-black font-mono text-xs ${ambientDb >= 85 ? 'text-red-500' : 'text-emerald-400'}`}>
                              {ambientDb} dB
                            </p>
                          </div>
                          <div className={`w-2 h-2 rounded-full ${ambientDb >= 85 ? 'bg-red-500 animate-pulse' : 'bg-emerald-400'}`} />
                        </div>
                      </div>

                      {/* Equiped EPI Detail */}
                      <div className="bg-slate-900/40 border border-slate-900/60 rounded-xl p-3 flex items-center justify-between">
                        <div>
                          <p className="text-[8px] text-slate-500 uppercase tracking-wider font-bold mb-1">EPI Equipado</p>
                          {gameState.equippedEpi ? (
                            <div className="flex items-center gap-1 text-emerald-400 font-bold">
                              <Shield className="w-3.5 h-3.5" />
                              <span className="text-[10px] font-sans uppercase">
                                {gameState.equippedEpi === 'plug' ? 'Silicone Tipo Plug' : 'Abafador Concha'}
                              </span>
                            </div>
                          ) : (
                            <span className="text-red-500 font-bold text-[10px] flex items-center gap-1 uppercase">
                              <AlertOctagon className="w-3.5 h-3.5 animate-pulse" /> Desprotegido
                            </span>
                          )}
                        </div>

                        <div className="text-right text-[10px]">
                          <p className="text-[8px] text-slate-500 uppercase tracking-wider font-bold mb-1 font-sans">Vedação</p>
                          {gameState.equippedEpi ? (
                            gameState.isEpiProperlyFitted ? (
                              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-black text-[9px] font-sans">
                                100% Vedado
                              </span>
                            ) : (
                              <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-black text-[9px] font-sans animate-pulse">
                                Com Frestas
                              </span>
                            )
                          ) : (
                            <span className="text-slate-600 font-bold font-sans">Nenhuma</span>
                          )}
                        </div>
                      </div>

                      {/* Informative Guidance Tip */}
                      <div className="bg-blue-950/25 border border-blue-900/40 text-blue-400 p-2.5 rounded-xl text-[9px] leading-relaxed flex items-start gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-400" />
                        <div>
                          <p className="font-extrabold uppercase text-[8px] tracking-wider">Diretriz de SST (NR 15):</p>
                          <p className="text-slate-300">
                            {ambientDb >= 85
                              ? 'Exposição contínua sem EPI adequado a mais de 85dB causará perda auditiva permanente em suas células ciliadas!'
                              : 'Excelente! Em salas sem ruído perigoso, aproveite para verificar o ajuste e manter a higienização.'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

            </div>
          )}

          {/* SCREEN 3: EPI INSPECTING BANCH (LEVEL 1) */}
          {activeScreen === 'epi_inspecting' && gameState.shift && (
            <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center" id="screen-epi-inspector">
              <EpiInspector
                shift={gameState.shift}
                onFinishInspection={handleFinishInspection}
              />
            </div>
          )}

          {/* SCREEN 4: WORKBENCH DISASSEMBLY (LEVEL 7) */}
          {activeScreen === 'workbench' && (
            <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center" id="screen-workbench">
              <WorkbenchMiniGame onComplete={handleCompleteWorkbench} />
            </div>
          )}

          {/* SCREEN 5: ENDING / AUDIOMETRY TEST (LEVEL 8) */}
          {activeScreen === 'ending' && (() => {
            const maxPoints = 160;
            const scorePercentage = Math.round((gameState.securityPoints / maxPoints) * 100);
            const isCertificateRange = scorePercentage >= 80 && scorePercentage <= 90;

            return (
              <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center" id="screen-ending">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full bg-slate-900/80 border border-slate-800 rounded-3xl p-5 text-center space-y-5 font-sans relative shadow-xl"
                >
                  <style>{`
                    @media print {
                      body * {
                        visibility: hidden;
                      }
                      #printable-certificate, #printable-certificate * {
                        visibility: visible;
                      }
                      #printable-certificate {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        max-width: 100%;
                        border: 10px double #d97706 !important;
                        padding: 2rem !important;
                        margin: 0 !important;
                        box-shadow: none !important;
                        background: white !important;
                        color: black !important;
                      }
                    }
                  `}</style>

                  {isCertificateRange ? (
                    <div className="space-y-4">
                      <div className="inline-flex p-3 bg-amber-500/10 border border-amber-500/20 rounded-full text-amber-400">
                        <Award className="w-12 h-12 animate-pulse" />
                      </div>
                      <h2 className="text-xl font-black text-white tracking-tight uppercase leading-tight">VOCÊ CONQUISTOU SEU CERTIFICADO!</h2>
                      <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                        Sua pontuação final de SST ficou entre 80% e 90% (obteve exatamente <strong>{scorePercentage}%</strong>), atestando a tomada de decisões corretas com discernimento. Digite seu nome completo para gerar o certificado:
                      </p>

                      <div className="max-w-xs mx-auto">
                        <input
                          type="text"
                          value={workerName}
                          onChange={(e) => setWorkerName(e.target.value)}
                          placeholder="Nome Completo do Funcionário"
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 text-white rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500 text-center font-bold text-xs"
                        />
                      </div>

                      {/* Printable Certificate Template */}
                      <div id="printable-certificate" className="bg-white text-slate-900 border-[6px] border-double border-amber-600 p-4 rounded-xl shadow-2xl space-y-4 max-w-xs mx-auto relative overflow-hidden text-center">
                        <div className="absolute inset-1 border border-slate-200 pointer-events-none"></div>
                        <div className="space-y-1 relative z-10">
                          <span className="text-[7px] font-mono tracking-widest text-slate-500 uppercase block font-bold">SEGURANÇA DO TRABALHO (SST)</span>
                          <h3 className="text-base font-serif font-black tracking-tight text-amber-800">CERTIFICADO DE CONCORDAÇÃO</h3>
                          <p className="text-[8px] text-slate-500 font-bold uppercase font-sans">Treinamento de Proteção Auditiva</p>
                        </div>

                        <div className="space-y-2 py-1 relative z-10">
                          <p className="text-[9px] text-slate-600 font-medium">Colaborador Concluinte:</p>
                          <p className="text-sm font-bold font-serif underline decoration-amber-500 text-slate-800 truncate">
                            {workerName || 'Nome do Operador'}
                          </p>
                          <p className="text-[8px] text-slate-500 leading-relaxed px-2">
                            Concluiu os módulos práticos sobre atenuação de ruídos (NR 15), vedação profunda de plugues, higienização (NR 6) e limites de tolerância com aproveitamento de <strong>{scorePercentage}%</strong>.
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 text-[7px] text-slate-400 font-mono relative z-10">
                          <div className="text-left font-sans">
                            <p className="font-bold text-slate-500">DATA:</p>
                            <p>{new Date().toLocaleDateString('pt-BR')}</p>
                          </div>
                          <div className="text-right border-t border-slate-200 pt-0.5 font-sans">
                            <p className="font-bold text-slate-500">ASSINATURA SST:</p>
                            <p>Planta Metalúrgica</p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-1 flex justify-center">
                        <button
                          onClick={() => window.print()}
                          className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
                        >
                          <Printer className="w-3.5 h-3.5" /> Imprimir Certificado (PDF)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {gameState.hearingHealth >= 50 ? (
                        <div className="space-y-3">
                          <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400">
                            <Trophy className="w-12 h-12" />
                          </div>
                          <h2 className="text-xl font-black text-white tracking-tight uppercase leading-tight">AUDIÇÃO PROTEGIDA!</h2>
                          <p className="text-xs text-emerald-400 font-bold font-mono">Preservação Auditiva de {gameState.hearingHealth}%</p>
                          
                          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-left text-[10px] leading-relaxed text-slate-300 space-y-2">
                            <p className="font-bold text-slate-200 text-[11px] flex items-center gap-1"><BookOpen className="w-3.5 h-3.5 text-emerald-400" /> Relatório Ocupacional:</p>
                            <p>✓ <strong>Preservação Ocupacional:</strong> Você evitou a fadiga acústica irreversível no conduto.</p>
                            <p>✓ <strong>Uso Contínuo (NR 15):</strong> Manteve o EPI acoplado durantes as atividades ruidosas.</p>
                            <p>✓ <strong>Higienização (NR 6):</strong> Realizou desmontagem e limpeza correta sem agentes químicos danosos.</p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="inline-flex p-3 bg-red-500/10 border border-red-500/20 rounded-full text-red-500">
                            <AlertOctagon className="w-12 h-12" />
                          </div>
                          <h2 className="text-xl font-black text-red-500 tracking-tight uppercase leading-tight">LESÃO AUDITIVA DETECTADA (PAIR)</h2>
                          <p className="text-xs text-red-400 font-bold font-mono">Preservação Auditiva em apenas {gameState.hearingHealth}%</p>
                          
                          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-left text-[10px] leading-relaxed text-slate-300 space-y-2">
                            <p className="font-bold text-red-400 text-[11px] flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Erros Cometidos:</p>
                            <p>✗ <strong>Falta de Vedação:</strong> Inserir o protetor sem puxar a orelha para alinhar o canal auditivo.</p>
                            <p>✗ <strong>Retirar EPI no Barulho:</strong> Retirar as conchas para conversar próximo a máquinas pesadas.</p>
                            <p>✗ <strong>Ataque Químico ao EPI:</strong> Limpar as almofadas com álcool ou solventes enrijeceu o material acústico.</p>
                          </div>
                        </div>
                      )}

                      <p className="text-[10px] text-slate-400 leading-normal">
                        Seu aproveitamento: <strong>{scorePercentage}%</strong>. Acerte as melhores escolhas de SST para atingir a faixa ideal de <strong>80% a 90%</strong> para obter o seu certificado!
                      </p>
                    </div>
                  )}

                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={handleRestart}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-blue-900/10"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Jogar Novamente
                    </button>
                  </div>
                </motion.div>
              </div>
            );
          })()}

        </div>

        {/* Simulated iOS/Android Home Swipe Bar (Desktop Only smartphone bezel details) */}
        <div className="hidden md:block h-6 bg-slate-950 shrink-0 relative pointer-events-none" id="simulated-bottom-bezel">
          <div className="w-24 h-1 bg-slate-700 rounded-full absolute bottom-2 left-1/2 transform -translate-x-1/2" />
        </div>

      </div>

      {/* FEEDBACK OVERLAYS MODALS (Rendered inside the responsive phone screen context) */}
      <AnimatePresence>
        {feedbackModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50 font-sans"
            id="global-feedback-modal"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-slate-900 border border-slate-800 max-w-[320px] w-full p-5 rounded-2xl shadow-2xl space-y-4"
            >
              <h3 className="text-sm font-black tracking-tight text-white uppercase flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-blue-500 animate-pulse" />
                {feedbackModal.title}
              </h3>
              
              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                {feedbackModal.message}
              </p>

              <button
                onClick={feedbackModal.onClose}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
              >
                Prosseguir <UserCheck className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
