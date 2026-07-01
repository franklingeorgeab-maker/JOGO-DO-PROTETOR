import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, ShieldAlert, Sparkles, RefreshCw, Archive, Wrench, GlassWater } from 'lucide-react';
import { audioEngine } from '../audio';

interface WorkbenchMiniGameProps {
  onComplete: (pointsGained: number, healthEffect: number, feedback: string) => void;
}

interface Step {
  id: number;
  title: string;
  description: string;
  question: string;
  options: {
    text: string;
    isCorrect: boolean;
    points: number;
    healthEffect: number;
    feedback: string;
  }[];
}

export const WorkbenchMiniGame: React.FC<WorkbenchMiniGameProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [cumulativePoints, setCumulativePoints] = useState<number>(0);
  const [cumulativeHealth, setCumulativeHealth] = useState<number>(0);
  const [historyFeedback, setHistoryFeedback] = useState<string[]>([]);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const steps: Step[] = [
    {
      id: 1,
      title: 'Passo 1: Desmontagem das Almofadas',
      description: 'O abafador tipo concha acumula suor, graxa e células mortas da pele nas almofadas laterais após semanas de uso.',
      question: 'Qual é o primeiro procedimento correto para realizar a limpeza profunda?',
      options: [
        {
          text: 'Puxar com cuidado o anel de plástico rígido que prende as almofadas às conchas de plástico para soltá-las.',
          isCorrect: true,
          points: 10,
          healthEffect: 0,
          feedback: 'Correto! As almofadas e anéis de retenção são projetados para desencaixe sob leve pressão, permitindo inspeção e higienização interna.'
        },
        {
          text: 'Mergulhar o abafador inteiro, montado, diretamente em um balde de água quente para soltar a sujeira.',
          isCorrect: false,
          points: -5,
          healthEffect: -5,
          feedback: 'Incorreto! Molhar a concha montada aprisiona água dentro da espuma acústica interna. Espuma úmida desenvolve fungos (bolor) e perde propriedades de atenuação!'
        }
      ]
    },
    {
      id: 2,
      title: 'Passo 2: Remoção do Filtro Interno (Espuma)',
      description: 'Atrás da almofada há uma espuma acústica macia de célula aberta que dissipa a vibração sonora.',
      question: 'Como higienizar esta espuma interna amortecedora de ruídos?',
      options: [
        {
          text: 'Retirar a espuma interna com cuidado e apenas chacoalhá-la ou lavá-la separadamente à mão com água fria, sem torcer.',
          isCorrect: true,
          points: 10,
          healthEffect: 0,
          feedback: 'Excelente! A espuma acústica é muito sensível. Lavar delicadamente sem torcer ou esmagar mantém a sua densidade original intacta.'
        },
        {
          text: 'Deixar a espuma dentro da concha plástica e esfregar com uma escova de cerdas duras.',
          isCorrect: false,
          points: -5,
          healthEffect: -5,
          feedback: 'Incorreto! Escovar a espuma rasga suas células abertas micro-porosas, diminuindo permanentemente o poder de absorção sonora do protetor.'
        }
      ]
    },
    {
      id: 3,
      title: 'Passo 3: Escolha do Agente Químico de Limpeza',
      description: 'A concha externa e as almofadas plásticas estão com acúmulo de óleo de usinagem e poeira do turno.',
      question: 'Qual produto de limpeza garante a higiene e a preservação do material sintético?',
      options: [
        {
          text: 'Água corrente morna e sabão neutro biodegradável, usando um pano macio.',
          isCorrect: true,
          points: 10,
          healthEffect: 0,
          feedback: 'Correto! Água e sabão neutro removem a gordura da pele e resíduos industriais sem ressecar o vinil/borracha das almofadas.'
        },
        {
          text: 'Passar álcool isopropílico 70% ou querosene/solvente com algodão para remover as manchas rapidamente.',
          isCorrect: false,
          points: -10,
          healthEffect: -5,
          feedback: 'Incorreto! Solventes de petróleo ou álcoois atacam os polímeros das almofadas, tornando-as duras e quebradiças. Almofadas endurecidas não selam a orelha, vazando ruído!'
        }
      ]
    },
    {
      id: 4,
      title: 'Passo 4: Secagem e Reclicagem',
      description: 'Agora os componentes estão higienizados, porém molhados.',
      question: 'Qual a técnica correta de secagem para evitar a deformação dos componentes?',
      options: [
        {
          text: 'Deixar secar naturalmente à sombra, em local arejado, com a espuma para fora das conchas.',
          isCorrect: true,
          points: 10,
          healthEffect: 0,
          feedback: 'Perfeito! Secar na sombra preserva a flexibilidade do vinil e evita o encolhimento das células de espuma acústica.'
        },
        {
          text: 'Secar no sol forte ou usar o soprador térmico quente da manutenção para acelerar a secagem.',
          isCorrect: false,
          points: -5,
          healthEffect: -5,
          feedback: 'Incorreto! Calor extremo deforma a estrutura plástica das conchas e derrete as vedações das almofadas, destruindo a barreira acústica!'
        }
      ]
    },
    {
      id: 5,
      title: 'Passo 5: Armazenamento Seguro',
      description: 'Seu EPI está limpo, seco e montado novamente.',
      question: 'Onde guardar seu protetor auditivo ao final do seu turno de trabalho?',
      options: [
        {
          text: 'Dentro de uma sacola plástica limpa ou estojo original, guardado no seu armário individual livre de umidade.',
          isCorrect: true,
          points: 10,
          healthEffect: 0,
          feedback: 'Excelente! Armazenar em local fechado e seco previne contaminação por microrganismos e poeira suspensa.'
        },
        {
          text: 'Pendurar na haste lateral da máquina ou solto junto com ferramentas sujas na gaveta.',
          isCorrect: false,
          points: -10,
          healthEffect: -10,
          feedback: 'FALHA: Deixar o EPI exposto no ambiente sujo acumula poeira de metal abrasiva que irritará seu conduto auditivo na próxima inserção.'
        }
      ]
    }
  ];

  const handleSelectOption = (idx: number) => {
    setSelectedOption(idx);
    audioEngine.playSFX(steps[currentStep].options[idx].isCorrect ? 'success' : 'error');
  };

  const handleNextStep = () => {
    if (selectedOption === null) return;

    const opt = steps[currentStep].options[selectedOption];
    setCumulativePoints(prev => prev + opt.points);
    setCumulativeHealth(prev => prev + opt.healthEffect);
    setHistoryFeedback(prev => [...prev, `${steps[currentStep].title}: ${opt.feedback}`]);

    setSelectedOption(null);

    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handleFinish = () => {
    const finalFeedback = historyFeedback.join('\n\n');
    onComplete(cumulativePoints, cumulativeHealth, finalFeedback);
  };

  const currentStepData = steps[currentStep];

  return (
    <div className="w-full max-w-3xl bg-slate-950/95 border border-slate-800 rounded-2xl p-6 md:p-8 text-white shadow-2xl font-sans">
      
      {/* HEADER */}
      <div className="flex items-center gap-3 border-b border-slate-800/80 pb-4 mb-6">
        <div className="bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 text-amber-400">
          <Wrench className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold tracking-tight">Bancada de Manutenção e Higienização</h2>
          <p className="text-xs text-slate-400 font-mono">Preservação do EPI e Garantia da Vida Útil</p>
        </div>
      </div>

      {!isCompleted ? (
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          {/* STEP PROGRESS CARD */}
          <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
            <span>PASSO {currentStep + 1} DE {steps.length}</span>
            <div className="flex gap-1">
              {steps.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-8 h-1 rounded-full transition-all ${
                    idx === currentStep ? 'bg-amber-500' : idx < currentStep ? 'bg-amber-500/40' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* STEP DESCRIPTION */}
          <div className="bg-slate-900/60 border border-slate-800/80 p-5 rounded-xl">
            <h3 className="text-md font-bold text-slate-100 mb-2">{currentStepData.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">{currentStepData.description}</p>
          </div>

          {/* QUESTION */}
          <div className="space-y-3">
            <h4 className="text-sm md:text-base font-bold text-white flex items-start gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              {currentStepData.question}
            </h4>

            <div className="grid grid-cols-1 gap-3 pt-2">
              {currentStepData.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full text-left p-4 rounded-xl border transition-all text-sm leading-relaxed ${
                    selectedOption === idx
                      ? opt.isCorrect
                        ? 'border-emerald-500 bg-emerald-500/5 text-emerald-300'
                        : 'border-red-500 bg-red-500/5 text-red-300'
                      : 'border-slate-800 bg-slate-900/30 hover:border-slate-700 hover:bg-slate-900/50 text-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center border text-xs font-bold ${
                        selectedOption === idx
                          ? opt.isCorrect
                            ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                            : 'border-red-500 bg-red-500 text-white'
                          : 'border-slate-700'
                      }`}
                    >
                      {selectedOption === idx ? (opt.isCorrect ? '✓' : '✗') : String.fromCharCode(65 + idx)}
                    </div>
                    <span>{opt.text}</span>
                  </div>

                  {/* Feedback on selection */}
                  {selectedOption === idx && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className={`mt-3 pt-3 border-t text-xs leading-relaxed ${
                        opt.isCorrect ? 'border-emerald-500/20 text-emerald-400' : 'border-red-500/20 text-red-400'
                      }`}
                    >
                      {opt.feedback}
                    </motion.div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* FOOTER CONTROLS */}
          <div className="pt-4 border-t border-slate-800/60 flex justify-end">
            <button
              disabled={selectedOption === null}
              onClick={handleNextStep}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
            >
              Confirmar & Avançar <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      ) : (
        /* COMPLETED STATE */
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6 text-center py-4">
          <div className="inline-flex p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 mb-2">
            <Sparkles className="w-10 h-10 animate-bounce" />
          </div>

          <h3 className="text-2xl font-extrabold text-white">Manutenção Concluída!</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Você aprendeu as diretrizes cruciais de preservação do protetor auditivo, aumentando a durabilidade física e selamento higiênico.
          </p>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-slate-900/60 border border-slate-800/80 p-4 rounded-xl font-mono text-sm">
            <div>
              <p className="text-slate-500 text-xs uppercase font-semibold">Pontos de Segurança</p>
              <p className={`text-lg font-bold ${cumulativePoints >= 30 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {cumulativePoints >= 0 ? `+${cumulativePoints}` : cumulativePoints}
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-xs uppercase font-semibold">Integridade Física</p>
              <p className={`text-lg font-bold ${cumulativeHealth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {cumulativeHealth >= 0 ? `+${cumulativeHealth}%` : `${cumulativeHealth}%`}
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/60">
            <button
              onClick={handleFinish}
              className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition-all flex items-center gap-2 mx-auto shadow-lg shadow-emerald-900/20 cursor-pointer"
            >
              <Archive className="w-4 h-4" /> Guardar EPI e Ir para Teste de Audiometria
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};
