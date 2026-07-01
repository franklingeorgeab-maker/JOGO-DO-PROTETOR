import { useState, useEffect } from 'react';
import { GameState, Shift, EpiType, DialogueNode } from './types';
import { ShiftSelector } from './components/ShiftSelector';
import { EpiInspector } from './components/EpiInspector';
import { GameCanvas } from './components/GameCanvas';
import { DialogueBox } from './components/DialogueBox';
import { WorkbenchMiniGame } from './components/WorkbenchMiniGame';
import { audioEngine } from './audio';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sparkles, AlertOctagon, Heart, Trophy, RefreshCw, Volume2, VolumeX, BookOpen, AlertTriangle, UserCheck } from 'lucide-react';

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
      // Quick Time Success
      setGameState(prev => ({
        ...prev,
        securityPoints: prev.securityPoints + 20
      }));
      setFeedbackModal({
        title: '🔒 REFLEXOS EXCEPCIONAIS!',
        type: 'success',
        message: 'Você acoplou os muffs (ou cobriu as orelhas) instantaneamente ao ouvir o barulho das tubulações rachando! Isso evitou que um ruído agudo transiente de 110 decibéis causasse perda auditiva imediata. Agora caminhe para a direita e passe pela porta do Vestiário.',
        points: 20,
        health: 0,
        onClose: () => {
          setFeedbackModal(null);
        }
      });
      return;
    }

    if (eventId === 'pipe_burst_fail') {
      // Quick Time Failure
      setGameState(prev => {
        const nextHealth = Math.max(10, prev.hearingHealth - 30);
        return {
          ...prev,
          hearingHealth: nextHealth,
          securityPoints: prev.securityPoints - 15
        };
      });
      setFeedbackModal({
        title: '💥 TIMPANO EXPOSTO!',
        type: 'danger',
        message: 'O vapor de alta pressão explodiu com 110dB antes que você protegesse os ouvidos! A exposição repentina a ruídos de impacto sem atenuação causou micro-traumas acústicos. Agora caminhe para a direita e passe pela porta do Vestiário.',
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
          text: `📢 *BZZZZ... CLANG...* (O compressor ao lado ruge a 98 decibéis). Carlos grita algo que soa totalmente abafado: "RE...REGULE A VÁLVULA... NÃO, ESPERE, PRECISAMOS..." O que você faz para entender o comando?`,
          avatar: 'supervisor',
          choices: [
            {
              text: 'Levantar levemente uma das conchas do abafador para ouvir melhor o Supervisor por um segundo.',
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
                  title: '🛑 PROCEDIMENTO PROIBIDO!',
                  type: 'danger',
                  message: 'FALHA GRAVE: Jamais remova o protetor auditivo, mesmo que parcialmente ou por breves segundos, em áreas ruidosas! O ruído industrial acumulado invade instantaneamente o conduto auditivo. Além disso, você entendeu mal a ordem abafada, girou a válvula errada e quebrou o medidor!',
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
              text: 'Fazer um sinal visual de "Não estou ouvindo", apontar para fora da zona vermelha ruidosa e caminhar com ele até o refeitório/corredor.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: '✓ DECISÃO SEGURA E INTELIGENTE!',
                  type: 'success',
                  message: 'Excelente! Comunicar-se em áreas de ruído removendo o EPI é uma das maiores causas de perda auditiva induzida por ruído (PAIR). Levar o diálogo para uma zona de trânsito silenciosa garantiu sua audição e evitou erros operacionais.',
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
          text: 'Você se senta no refeitório para almoçar. Onde você vai colocar seu protetor auditivo (EPI) durante a refeição?',
          avatar: 'system',
          choices: [
            {
              text: 'Deixar apoiado solto sobre a mesa do refeitório ao lado do prato.',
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
                  title: '🦊 SEU EQUIPAMENTO SUMIU!',
                  type: 'warning',
                  message: 'Você deixou o abafador na mesa suja. O colega Marcos passou, achou que estava abandonado e pegou para ele! Além do risco de contaminação por gordura e restos de comida nas almofadas, agora você está sem EPI! Fale com Amanda (Técnica de SST) perto da porta de saída para solicitar uma reposição antes de retornar ao chão de fábrica.',
                  points: -15,
                  health: 0,
                  onClose: () => {
                    setFeedbackModal(null);
                  }
                });
              }
            },
            {
              text: 'Guardar o EPI limpo dentro do estojo de proteção individual ou no bolso interno fechado do seu uniforme.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: '✓ HIGIENE E ORGANIZAÇÃO PERFEITAS!',
                  type: 'success',
                  message: 'Excelente! Guardar o equipamento no estojo próprio ou bolso limpo protege contra bactérias, graxas suspensas e impede perdas ou furtos involuntários de outros colegas de fábrica.',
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
            text: 'Olá! Notei que você está prestes a voltar para o chão de fábrica sem nenhuma proteção auricular. O que aconteceu com o seu EPI?',
            avatar: 'supervisor',
            choices: [
              {
                text: 'Eu deixei o abafador solto na mesa do refeitório e quando vi ele tinha sumido...',
                pointsEffect: -10,
                healthEffect: 0,
                onSelect: () => {
                  setGameState(prev => ({
                    ...prev,
                    equippedEpi: 'plug', // Give them a silicone plug as replacement
                    isEpiProperlyFitted: true,
                    isEpiDamaged: false,
                    securityPoints: Math.max(0, prev.securityPoints - 10)
                  }));
                  setCurrentDialogue(null);
                  setFeedbackModal({
                    title: '⚠️ REPRIMENDA DA SEGURANÇA (SST)',
                    type: 'warning',
                    message: 'A Técnica Amanda explica: "Deixar o EPI solto sobre mesas é um erro de higiene e zelo. Além do risco de perda, há risco grave de contaminação por sujeira e graxa. Mas não podemos deixar você trabalhar sem proteção. Pegue este Protetor Tipo Plug de silicone e coloque-o puxando a orelha para cima e para trás!"',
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
                text: 'Ah, eu esqueci onde guardei... Posso pegar outro?',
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
                    title: '⚠️ REGISTRO DE EXTRAVIO',
                    type: 'warning',
                    message: '"Perder equipamentos de proteção gera desperdício e mostra falta de zelo. Registrei o extravio no sistema. Use este Protetor Tipo Plug de reposição e guarde-o sempre no estojo!"',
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
            text: 'Olá! Vejo que você guardou seu EPI de conchas muito bem no estojo. Parabéns pelo zelo e higiene! Pode voltar ao trabalho quando estiver pronto.',
            avatar: 'supervisor',
            choices: [{ text: 'Obrigado!', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
          });
        }
      }

      // LEVEL 5: Saboteur NPC
      if (id === 'saboteur_npc' && gameState.currentLevel === 5) {
        setCurrentDialogue({
          speaker: 'saboteur',
          text: `E aí, parceiro! Percebi que as almofadas do seu protetor de ouvido estão impregnadas de graxa preta de usinagem. Cara, faz o seguinte: joga um jato de solvente ou querosene nelas, ou passa álcool de limpeza forte. Remove tudo num segundo! Fica novinho em folha, eu faço direto.`,
          avatar: 'saboteur',
          choices: [
            {
              text: 'Seguir o conselho e aceitar o solvente/álcool para limpar as almofadas de vinil.',
              pointsEffect: -15,
              healthEffect: -15,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: Math.max(0, prev.securityPoints - 15),
                  hearingHealth: Math.max(10, prev.hearingHealth - 15),
                  isEpiDamaged: true // Damaged polymers!
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: '☣️ ATAQUE QUÍMICO AO EPI!',
                  type: 'danger',
                  message: 'FALHA: Solventes orgânicos fortes (álcool puro, querosene, tíner) atacam quimicamente os polímeros das almofadas macias de vinil. Elas ressecam, racham e perdem toda a flexibilidade. Na próxima vez que colocar, elas machucarão suas orelhas e permitirão a entrada de ruídos perigosos pelas frestas ressecadas!',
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
              text: 'Recusar o solvente. Explicar que a limpeza deve ser realizada apenas com pano úmido, água morna e sabão neutro para não danificar o plástico das almofadas.',
              pointsEffect: 20,
              healthEffect: 0,
              onSelect: () => {
                setGameState(prev => ({
                  ...prev,
                  securityPoints: prev.securityPoints + 20
                }));
                setCurrentDialogue(null);
                setFeedbackModal({
                  title: '✓ INTEGRIDADE QUÍMICA PRESERVADA!',
                  type: 'success',
                  message: 'Parabéns pela resposta! O sabão neutro e a água morna higienizam com segurança sem dissolver ou enrijecer o material sintético das conchas e almofadas de vedação.',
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
      text: 'Muito bem! Você conversou com o supervisor Carlos. Agora caminhe para a direita e passe pela porta amarela para entrar no Refeitório.',
      avatar: 'system',
      choices: [{ text: 'Entendido', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const triggerLevel5Intro = () => {
    setCurrentDialogue({
      speaker: 'system',
      text: 'Você concluiu sua refeição. Agora caminhe para a direita e passe pela porta amarela para voltar ao Chão de Fábrica no Setor de Manutenção Mecânica.',
      avatar: 'system',
      choices: [{ text: 'Voltar ao trabalho', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const advanceToLevel6 = () => {
    setGameState(prev => ({ ...prev, hasTalkedToMarcos: true }));
    setHasTalkedToMarcos(true);
    setCurrentDialogue({
      speaker: 'system',
      text: 'Muito bem! Você conversou com o Marcos. Agora caminhe para a direita e passe pela porta amarela para ir à Área de Tubulações.',
      avatar: 'system',
      choices: [{ text: 'Seguir em frente', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
    });
  };

  const triggerLevel7Intro = () => {
    setCurrentDialogue({
      speaker: 'system',
      text: 'Excelente! Seu expediente de produção terminou sem acidentes críticos. Vá até o Vestiário (sala inferior direita) e aproxime-se da Bancada de Higienização brilhante para fazer a correta manutenção e guarda do seu EPI antes de ir para casa.',
      avatar: 'system',
      choices: [{ text: 'Ir para a Bancada de Higienização', pointsEffect: 0, healthEffect: 0, onSelect: () => setCurrentDialogue(null) }]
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
      title: result.pointsGained > 0 ? '✓ EQUIPADO COM SUCESSO!' : '⚠️ EQUIPADO COM FALHAS!',
      type: result.pointsGained > 0 ? 'success' : 'danger',
      message: result.feedback,
      points: result.pointsGained,
      health: -result.healthLost,
      onClose: () => {
        setFeedbackModal(null);
        setCurrentDialogue({
          speaker: 'system',
          text: 'Você concluiu a bancada de EPIs. Caminhe para a direita e passe pela porta amarela para entrar no Chão de Fábrica!',
          avatar: 'system',
          choices: [
            {
              text: 'Entendido',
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
    // If they had selected Libus, remind them to "snap" it
    if (gameState.equippedEpi === 'libus') {
      setCurrentDialogue({
        speaker: 'system',
        text: 'Você escolheu o Abafador Acoplado Libus. Atenção: no capacete, as hastes plásticas têm dois estágios: Aberto (afastado das orelhas) e Fechado (clicado sob pressão). Pressione [F] ou use o controle para travar as conchas sobre os ouvidos agora!',
        avatar: 'system',
        choices: [
          {
            text: 'Dar o "clique" físico e travar o abafador.',
            pointsEffect: 10,
            healthEffect: 0,
            onSelect: () => {
              setGameState(p => ({ ...p, hasMuffSnapped: true, securityPoints: p.securityPoints + 10 }));
              setCurrentDialogue(null);
              setFeedbackModal({
                title: '✓ CONCHAS TRAVADAS!',
                type: 'success',
                message: 'FANTÁSTICO! Abafadores de capacete exigem pressão mecânica ativa para isolamento acústico correto. Agora sim você está 100% protegido. Caminhe para a direita e mude de sala para encontrar o Supervisor Carlos.',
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
      // Normal floor welcome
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
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none relative overflow-hidden">
      
      {/* Background radial atmosphere */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-900/10 via-slate-950 to-slate-950 pointer-events-none" />

      {/* HEADER NAV */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md z-30 sticky top-0 px-3 py-2.5 md:px-4 md:py-3.5 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 md:p-2 rounded-lg font-black text-[10px] md:text-xs text-white tracking-widest flex items-center gap-1 shadow-lg shadow-blue-900/30">
            <Shield className="w-3.5 h-3.5 md:w-4 md:h-4 animate-pulse" /> EPI PRO
          </div>
          <div>
            <h1 className="text-xs md:text-sm font-black tracking-tight text-white uppercase font-sans">EPI Protetor Auditivo RPG</h1>
            <p className="text-[8px] md:text-[10px] text-slate-400 font-semibold font-mono tracking-wider">Treinamento NR 15 / NR 6 — Segurança do Trabalho</p>
          </div>
        </div>

        {/* Audio buttons */}
        <div className="flex items-center gap-1.5">
          {gameState.isMuted ? (
            <button
              onClick={unmuteAudio}
              className="px-2 md:px-3 py-1 md:py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-[10px] md:text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
            >
              <VolumeX className="w-3 h-3 md:w-3.5 md:h-3.5" /> Ativar Som
            </button>
          ) : (
            <button
              onClick={toggleMute}
              className="px-2 md:px-3 py-1 md:py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg text-[10px] md:text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
            >
              <Volume2 className="w-3 h-3 md:w-3.5 md:h-3.5" /> Mutar
            </button>
          )}

          <button
            onClick={handleRestart}
            className="p-1 md:p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg border border-slate-800 transition-all cursor-pointer"
            title="Reiniciar Simulação"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* CORE SCREENS */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-2 py-3 md:px-4 md:py-8 flex flex-col justify-center items-center z-20">
        
        {/* SCREEN 1: SHIFT SELECTION */}
        {activeScreen === 'shift_selection' && (
          <ShiftSelector onSelectShift={handleSelectShift} />
        )}

        {/* SCREEN 2: GAMEPLAY (2D MAP OVERLAY) */}
        {activeScreen === 'gameplay' && (
          <div className="w-full space-y-6 flex flex-col items-center">
            
            {/* Realtime Canvas visualizer */}
            <GameCanvas
              gameState={gameState}
              onTriggerEvent={handleTriggerEvent}
              updatePositionInfo={(zone, db) => {
                setCurrentZone(zone);
                setAmbientDb(db);
              }}
            />

            {/* RPG Dialog Box overlay */}
            <AnimatePresence>
              {currentDialogue && (
                <div className="w-full max-w-3xl">
                  <DialogueBox
                    node={currentDialogue}
                    onSelectChoice={(idx) => {
                      if (currentDialogue.choices && currentDialogue.choices[idx].onSelect) {
                        currentDialogue.choices[idx].onSelect?.();
                      }
                    }}
                  />
                </div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* SCREEN 3: EPI INSPECTING BANCH (LEVEL 1) */}
        {activeScreen === 'epi_inspecting' && gameState.shift && (
          <EpiInspector
            shift={gameState.shift}
            onFinishInspection={handleFinishInspection}
          />
        )}

        {/* SCREEN 4: WORKBENCH DISASSEMBLY (LEVEL 7) */}
        {activeScreen === 'workbench' && (
          <WorkbenchMiniGame onComplete={handleCompleteWorkbench} />
        )}

        {/* SCREEN 5: ENDING / AUDIOMETRY TEST (LEVEL 8) */}
        {activeScreen === 'ending' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-slate-950/95 border-2 border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl text-center space-y-6 font-sans"
          >
            {gameState.hearingHealth >= 50 ? (
              <div className="space-y-4">
                <div className="inline-flex p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400">
                  <Trophy className="w-14 h-14 animate-bounce" />
                </div>
                <h2 className="text-3xl font-black text-white tracking-tight uppercase">OPERÁRIO PADRÃO DO ANO!</h2>
                <p className="text-md text-emerald-400 font-bold font-mono">Audição Perfeita Preservada - Integridade de {gameState.hearingHealth}%</p>
                
                <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 text-left text-xs leading-relaxed text-slate-300 space-y-3">
                  <p className="font-bold text-slate-200 text-sm flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-emerald-400" /> Relatório de Excelência Ocupacional:</p>
                  <p>✓ <strong>Preservação Anatômica:</strong> Você evitou a PAIR (Perda Auditiva Induzida por Ruído) ao utilizar o equipamento de atenuação correto para ruídos de compressores.</p>
                  <p>✓ <strong>Uso Contínuo (NR 15):</strong> Não retirou o equipamento durante a conversa na zona ruidosa, impedindo danos cumulativos imediatos.</p>
                  <p>✓ <strong>Preservação do EPI (NR 6):</strong> Higienizou as almofadas apenas com sabão neutro e secou na sombra, estendendo a eficácia de atenuação das conchas acústicas.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-pulse">
                <div className="inline-flex p-4 bg-red-500/10 border border-red-500/20 rounded-full text-red-500">
                  <AlertOctagon className="w-14 h-14" />
                </div>
                <h2 className="text-3xl font-black text-rose-500 tracking-tight uppercase">DIAGÓSTICO: CASO DE PAIR DETECTADO</h2>
                <p className="text-md text-red-400 font-bold font-mono">Zumbido de Alta Frequência Constante ("Piiiii")</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  As máquinas foram desligadas, mas você continua ouvindo um chiado agudo. Suas células auditivas ciliadas sofreram lesões irreversíveis por exposição contínua sem proteção acústica funcional.
                </p>

                <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 text-left text-xs leading-relaxed text-slate-300 space-y-3">
                  <p className="font-bold text-rose-400 text-sm flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Erros Críticos Cometidos:</p>
                  <p>✗ <strong>Falta de Vedação:</strong> Entrar no chão de fábrica sem o EPI corretamente vedado/ajustado ou com almofadas rasgadas anula o isolamento físico acústico.</p>
                  <p>✗ <strong>Remover o EPI no Ruído:</strong> Retirar o abafador para escutar comandos reduziu sua proteção a zero naqueles instantes de 98dB.</p>
                  <p>✗ <strong>Danos por Solventes:</strong> Limpar o abafador com produtos químicos de solvente ressecou as almofadas de vinil, criando frestas acústicas irreversíveis.</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl font-mono">
              <div>
                <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Pontuação Total</p>
                <p className="text-2xl font-black text-amber-400">{gameState.securityPoints} PTS</p>
              </div>
              <div>
                <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Status Ocupacional</p>
                <p className={`text-sm font-bold ${gameState.hearingHealth >= 80 ? 'text-emerald-400' : gameState.hearingHealth >= 50 ? 'text-amber-400' : 'text-rose-500'}`}>
                  {gameState.hearingHealth >= 80 ? 'Apto (Excelente)' : gameState.hearingHealth >= 50 ? 'Apto com Restrições' : 'Inapto (Afastamento Médico)'}
                </p>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
              <button
                onClick={handleRestart}
                className="px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-900/20"
              >
                <RefreshCw className="w-4 h-4" /> Jogar Novamente
              </button>
            </div>
          </motion.div>
        )}

      </main>

      {/* FEEDBACK OVERLAYS MODALS */}
      <AnimatePresence>
        {feedbackModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-6 z-50 font-sans"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-slate-900 border-2 border-slate-800 max-w-md w-full p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <h3 className={`text-lg font-black tracking-tight ${
                feedbackModal.type === 'success' ? 'text-emerald-400' : feedbackModal.type === 'warning' ? 'text-amber-400' : 'text-rose-500'
              }`}>
                {feedbackModal.title}
              </h3>
              
              <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-medium">
                {feedbackModal.message}
              </p>

              {/* Effects panel */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl font-mono text-xs border border-slate-850">
                <div>
                  <span className="text-slate-500 uppercase text-[9px] font-bold">Pontos</span>
                  <p className={`font-bold ${feedbackModal.points >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {feedbackModal.points >= 0 ? `+${feedbackModal.points}` : feedbackModal.points} XP
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 uppercase text-[9px] font-bold">Saúde Auditiva</span>
                  <p className={`font-bold ${feedbackModal.health >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {feedbackModal.health >= 0 ? 'Sem Danos' : `${feedbackModal.health}%`}
                  </p>
                </div>
              </div>

              <button
                onClick={feedbackModal.onClose}
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                Prosseguir <UserCheck className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="border-t border-slate-900 py-3 text-center text-[10px] text-slate-500 font-mono tracking-wider z-20 bg-slate-950/40">
        EPI Protetor Auditivo RPG © 2026 • Norma Regulamentadora NR 15 & NR 6 • Serviço Social da Indústria (SESI)
      </footer>
    </div>
  );
}
