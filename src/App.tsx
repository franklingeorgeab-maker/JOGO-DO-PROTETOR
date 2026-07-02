import { useState, useEffect } from 'react';
import { GameState, Shift, EpiType, DialogueNode } from './types';
import { ShiftSelector } from './components/ShiftSelector';
import { EpiInspector } from './components/EpiInspector';
import { GameCanvas } from './components/GameCanvas';
import { DialogueBox } from './components/DialogueBox';
import { WorkbenchMiniGame } from './components/WorkbenchMiniGame';
import { audioEngine } from './audio';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sparkles, AlertOctagon, Heart, Trophy, RefreshCw, Volume2, VolumeX, BookOpen, AlertTriangle, UserCheck, Award, Printer, HelpCircle, Maximize2, Minimize2 } from 'lucide-react';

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

  // Quiz and Suspension states
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [activeQuizQuestionIndex, setActiveQuizQuestionIndex] = useState(0);
  const [showQuizOverlay, setShowQuizOverlay] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);

  // Fullscreen layout state
  const [isFullscreenLayout, setIsFullscreenLayout] = useState(false);

  const toggleFullscreen = () => {
    audioEngine.playSFX('click');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreenLayout(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreenLayout(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreenLayout(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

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

    if (eventId === 'quiz_correct') {
      setGameState(prev => ({
        ...prev,
        securityPoints: prev.securityPoints + 15
      }));
      setFeedbackModal({
        title: 'Resposta Correta!',
        type: 'success',
        message: 'Excelente! Você acertou a questão de SST e ganhou +15 pontos.',
        points: 15,
        health: 0,
        onClose: () => {
          setFeedbackModal(null);
        }
      });
      return;
    }

    if (eventId === 'room_transition_rollback') {
      const nextLevel = details?.nextLevel;
      setGameState(prev => {
        return {
          ...prev,
          currentLevel: nextLevel,
          securityPoints: Math.max(0, prev.securityPoints - 10)
        };
      });

      setFeedbackModal({
        title: 'Resposta Incorreta!',
        type: 'danger',
        message: `Errou! Você retornou para a Área ${details?.nextLevel} para reforçar as regras de SST.`,
        points: -10,
        health: 0,
        onClose: () => {
          setFeedbackModal(null);
        }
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
    setQuizMistakes(0);
    setActiveQuizQuestionIndex(0);
    setShowQuizOverlay(false);
    setIsSuspended(false);
    setActiveScreen('shift_selection');
    setCurrentDialogue(null);
    setFeedbackModal(null);
  };

  return (
    <div className={`h-screen max-h-screen w-screen bg-slate-950 text-white flex flex-col justify-center items-center font-sans select-none relative overflow-hidden bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 ${
      isFullscreenLayout ? "p-0" : "p-0 md:p-4"
    }`}>
      
      {/* Immersive Smartphone Bezel Container or Fullscreen Container (Takes up entire screen if isFullscreenLayout is true) */}
      <div className={`flex flex-col bg-slate-950 relative overflow-hidden transition-all duration-300 ${
        isFullscreenLayout 
          ? "w-screen h-screen max-h-screen max-w-none border-0 rounded-none ring-0 p-0"
          : "w-full h-[100dvh] max-h-[100dvh] md:h-[620px] md:max-h-[95vh] md:w-[1120px] md:max-w-[98vw] md:border-[10px] md:border-slate-800 md:rounded-[45px] md:shadow-2xl md:ring-4 md:ring-slate-900"
      }`} id="smartphone-wrapper">
        
        {/* Dynamic Island / Notch Bezel (Desktop Simulated Only) */}
        {!isFullscreenLayout && (
          <div className="hidden md:block absolute top-0 left-1/2 transform -translate-x-1/2 w-36 h-6 bg-slate-800 rounded-b-2xl z-50 pointer-events-none" id="simulated-bezel-island">
            <div className="w-12 h-1 bg-black rounded-full mx-auto mt-1" />
          </div>
        )}

        {/* Dynamic Simulated Mobile Status Bar (Top of Mobile Screen) */}
        <div className="h-14 shrink-0 bg-slate-950/95 border-b border-slate-900 px-5 pt-1 flex justify-between items-center text-xs font-mono text-slate-400 z-40 relative select-none" id="simulated-status-bar">
          <div className="flex items-center gap-1.5 font-bold">
            <Shield className="w-4 h-4 text-blue-500 animate-pulse" />
            <span className="text-white uppercase tracking-widest font-sans font-black text-xs md:text-sm">EPI PRO</span>
          </div>
          
          {/* Active Level Title indicator */}
          <div className="font-black text-slate-200 text-xs md:text-sm uppercase tracking-widest">
            {activeScreen === 'gameplay' ? `🏢 SETOR ${gameState.currentLevel}` : '📋 CAPACITAÇÃO SST'}
          </div>

          {/* Right Controls (Fullscreen, Mute, Restart Shortcuts) */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleFullscreen}
              className="px-3 py-1 bg-gradient-to-r from-blue-600/30 to-indigo-600/30 hover:from-blue-500/40 hover:to-indigo-500/40 border border-blue-500/40 hover:border-blue-400 text-blue-200 hover:text-white rounded-xl text-[10px] md:text-xs font-sans font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-blue-900/10 active:scale-95 animate-pulse"
              title={isFullscreenLayout ? "Minimizar Tela" : "Tela Cheia"}
            >
              {isFullscreenLayout ? <Minimize2 className="w-3.5 h-3.5 text-amber-400" /> : <Maximize2 className="w-3.5 h-3.5 text-blue-400" />}
              <span className="tracking-wider">{isFullscreenLayout ? "TELA NORMAL" : "TELA CHEIA"}</span>
            </button>

            <button
              onClick={gameState.isMuted ? unmuteAudio : toggleMute}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl hover:text-white transition-all cursor-pointer"
              title={gameState.isMuted ? "Ativar Áudio" : "Mutar Áudio"}
            >
              {gameState.isMuted ? <VolumeX className="w-4 h-4 text-rose-500 animate-bounce" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>

            <button
              onClick={handleRestart}
              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl hover:text-white transition-all cursor-pointer text-slate-400"
              title="Reiniciar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Immersive Area inside simulated mobile */}
        <div className="flex-1 overflow-hidden flex flex-col relative bg-slate-950 min-h-0" id="simulated-viewport-body">
          
          {/* SCREEN 1: SHIFT SELECTION */}
          {activeScreen === 'shift_selection' && (
            <div className="flex-1 overflow-y-auto" id="screen-shift-selector">
              <ShiftSelector onSelectShift={handleSelectShift} />
            </div>
          )}

          {/* SCREEN 2: GAMEPLAY (2D MAP WITH CONTROLLER DECK) */}
          {activeScreen === 'gameplay' && (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-950" id="screen-gameplay">
              
              {/* Status Bar: Hearing Health Heart & Points & EPI Badge */}
              <div className="bg-slate-900/95 border-b border-slate-800/80 px-4 py-2 shrink-0 flex justify-between items-center z-20" id="gameplay-stats-bar">
                {/* Hearing Health progress bar */}
                <div className="flex items-center gap-2">
                  <Heart className={`w-3.5 h-3.5 shrink-0 ${gameState.hearingHealth > 50 ? 'text-rose-500 fill-rose-500' : 'text-red-500 animate-bounce'}`} />
                  <div className="w-16 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${gameState.hearingHealth > 70 ? 'bg-emerald-500' : gameState.hearingHealth > 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${gameState.hearingHealth}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-black font-mono text-slate-300">{gameState.hearingHealth}%</span>
                </div>

                {/* EPI Status Badge */}
                <div className="flex items-center gap-1">
                  {gameState.equippedEpi ? (
                    <div className="flex items-center gap-1 bg-slate-950/80 px-2 py-0.5 rounded-full border border-slate-800 text-[8px] font-black uppercase">
                      <span className="text-emerald-400">🛡️ {gameState.equippedEpi === 'plug' ? 'PLUG' : 'CONCHA'}</span>
                      <span className={gameState.isEpiProperlyFitted ? 'text-emerald-500' : 'text-amber-400 animate-pulse'}>
                        ({gameState.isEpiProperlyFitted ? 'OK' : 'AJUSTAR'})
                      </span>
                    </div>
                  ) : (
                    <span className="bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[8px] font-black uppercase px-2 py-0.5 rounded-full animate-pulse">
                      ⚠️ SEM PROTEÇÃO!
                    </span>
                  )}
                </div>

                {/* Security Score */}
                <div className="flex items-center gap-1 bg-slate-950/70 px-2 py-0.5 rounded-full border border-slate-800/60 text-[9px] font-mono">
                  <Trophy className="w-3 h-3 text-amber-500" />
                  <span className="font-bold text-amber-400">{gameState.securityPoints} PTS</span>
                </div>
              </div>

              {/* Game Viewport Container (Render 16:9 Canvas + Gamepad Inside) */}
              <div className="flex-1 flex flex-col justify-between p-2 min-h-0">
                <GameCanvas
                  gameState={gameState}
                  onTriggerEvent={handleTriggerEvent}
                  updatePositionInfo={(zone, db) => {
                    setCurrentZone(zone);
                    setAmbientDb(db);
                  }}
                  currentDialogue={currentDialogue}
                  setCurrentDialogue={setCurrentDialogue}
                  quizMistakes={quizMistakes}
                  setQuizMistakes={setQuizMistakes}
                  activeQuizQuestionIndex={activeQuizQuestionIndex}
                  setActiveQuizQuestionIndex={setActiveQuizQuestionIndex}
                  showQuizOverlay={showQuizOverlay}
                  setShowQuizOverlay={setShowQuizOverlay}
                  isSuspended={isSuspended}
                  setIsSuspended={setIsSuspended}
                />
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

        {/* Immersive Suspension Overlay Screen */}
        {isSuspended && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 z-[60] text-center" id="screen-suspension">
            <div className="bg-slate-900 border-2 border-red-500 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl" id="suspension-box">
              <AlertOctagon className="w-12 h-12 text-red-500 mx-auto animate-bounce" />
              <h2 className="text-sm font-black text-white tracking-tight uppercase">🚫 SUSPENSÃO ADMINISTRATIVA!</h2>
              
              <p className="text-[10px] text-slate-300 leading-relaxed font-medium">
                Você desrespeitou as normas de segurança do trabalho (SST) errando as perguntas essenciais 3 vezes. 
                O Supervisor Carlos aplicou uma suspensão de 3 dias para reciclagem.
              </p>

              <div className="bg-slate-950/80 border border-slate-850 p-2.5 rounded-xl">
                <div className="text-[8px] text-amber-400 font-bold uppercase font-mono tracking-widest">Punição Aplicada</div>
                <div className="text-xs font-extrabold text-red-400 font-sans mt-0.5">3 Dias de Afastamento</div>
              </div>

              <button
                onClick={() => {
                  audioEngine.playSFX('click');
                  setQuizMistakes(0);
                  setIsSuspended(false);
                  setShowQuizOverlay(false);
                  setGameState(prev => ({
                    ...prev,
                    currentLevel: 1,
                    hearingHealth: 100,
                    securityPoints: Math.max(0, prev.securityPoints - 20)
                  }));
                }}
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-[10px] rounded-xl transition-all cursor-pointer shadow-lg shadow-red-900/20 uppercase tracking-wider"
              >
                Fazer Reciclagem e Reiniciar
              </button>
            </div>
          </div>
        )}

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
