import React, { useState } from 'react';
import { EpiType, Shift } from '../types';
import { Shield, Sparkles, Check, AlertTriangle, ArrowRight, UserCheck, Trash2, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { audioEngine } from '../audio';

interface EpiInspectorProps {
  shift: Shift;
  onFinishInspection: (choice: {
    epi: EpiType | null;
    isDamaged: boolean;
    isProperlyFitted: boolean;
    pointsGained: number;
    healthLost: number;
    feedback: string;
  }) => void;
}

export const EpiInspector: React.FC<EpiInspectorProps> = ({ shift, onFinishInspection }) => {
  const [selectedOption, setSelectedOption] = useState<'colega' | 'proprio_etiqueta' | 'plug' | 'sem' | null>(null);
  const [fitCorrect, setFitCorrect] = useState<boolean | null>(null);
  const [step, setStep] = useState<'selection' | 'fitting'>('selection');

  const handleSelectOption = (opt: 'colega' | 'proprio_etiqueta' | 'plug' | 'sem') => {
    audioEngine.playSFX('click');
    setSelectedOption(opt);
    if (opt === 'sem') {
      // If "Sem EPI", skip fitting step entirely and submit directly
      handleFinish('sem', false, false);
    } else {
      setStep('fitting');
    }
  };

  const handleFinish = (
    opt: 'colega' | 'proprio_etiqueta' | 'plug' | 'sem',
    isFittingCorrect: boolean,
    isCleaningOption?: boolean
  ) => {
    let epi: EpiType | null = null;
    let isDamaged = false;
    let isProperlyFitted = isFittingCorrect;
    let pointsGained = 0;
    let healthLost = 0;
    let feedback = '';

    if (opt === 'proprio_etiqueta') {
      epi = 'h9a'; // Maps to high performance earmuff
      isDamaged = false;
      if (isFittingCorrect) {
        pointsGained = 30;
        feedback = '✓ EXCELENTE ESCOLHA! Você pegou seu próprio abafador (com etiqueta de identificação), limpo e bem conservado, e utilizou a técnica correta de ajuste. Máxima proteção garantida!';
      } else {
        pointsGained = 10;
        healthLost = 10;
        feedback = '⚠️ ATENÇÃO: Você pegou seu próprio abafador de concha, mas não o ajustou corretamente na cabeça (deixou frestas ou cabelos atrapalhando a vedação). Isso reduz muito a atenuação do ruído!';
      }
    } else if (opt === 'plug') {
      epi = 'plug';
      isDamaged = false;
      if (isFittingCorrect) {
        pointsGained = 25;
        feedback = '✓ BOA ESCOLHA! O plug de silicone novo oferece boa proteção se bem inserido. Você usou a técnica certa (puxando a orelha para cima e para trás para alinhar o canal auditivo).';
      } else {
        pointsGained = 5;
        healthLost = 15;
        feedback = '⚠️ PERIGO: Você escolheu o protetor tipo plug, mas apenas o empurrou de qualquer jeito no ouvido sem alinhar o canal auditivo. Sem a vedação profunda, o ruído perigoso passa direto!';
      }
    } else if (opt === 'colega') {
      epi = 'h6a'; // Standard earmuff
      isDamaged = true; // Classified as damaged/contaminated
      pointsGained = -15;
      healthLost = 20;
      feedback = '❌ INFECÇÃO E ERRO DE HIGIENE: Você escolheu o EPI usado de outro colega! Compartilhar protetores auditivos transmite fungos e bactérias da cera de ouvido alheia, podendo causar otite severa. Além disso, as hastes não estão reguladas para você.';
    } else if (opt === 'sem') {
      epi = null;
      isDamaged = false;
      isProperlyFitted = false;
      pointsGained = -30;
      healthLost = 35;
      feedback = '❌ PERIGO TOTAL! Você decidiu entrar no chão de fábrica COMPLETAMENTE SEM PROTEÇÃO auditiva. O ruído das máquinas pesadas causará fadiga acústica imediata e danos irreversíveis às células ciliadas do ouvido.';
    }

    onFinishInspection({
      epi,
      isDamaged,
      isProperlyFitted,
      pointsGained,
      healthLost,
      feedback
    });
  };

  return (
    <div className="w-full max-w-sm bg-slate-950 border border-slate-900 rounded-2xl p-4 text-white shadow-2xl overflow-y-auto max-h-full font-sans scrollbar-thin" id="epi-inspector-card">
      
      {/* HEADER */}
      <div className="flex justify-between items-center pb-2.5 border-b border-slate-900 mb-3" id="epi-inspector-header">
        <div className="flex items-center gap-2">
          <div className="bg-blue-500/10 p-1.5 rounded-lg border border-blue-500/20 text-blue-400">
            <Shield className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xs font-black text-white tracking-tight uppercase">Bancada de EPIs (SST)</h2>
            <p className="text-[9px] text-slate-500 font-mono uppercase tracking-wider">Escolha seu Protetor Auditivo</p>
          </div>
        </div>
        
        <div className="flex gap-1 shrink-0">
          <div className={`w-5 h-1 rounded-full ${step === 'selection' ? 'bg-blue-500' : 'bg-slate-800'}`} />
          <div className={`w-5 h-1 rounded-full ${step === 'fitting' ? 'bg-blue-500' : 'bg-slate-800'}`} />
        </div>
      </div>

      {/* STEP 1: SELECTION */}
      {step === 'selection' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
          <div className="bg-slate-900/60 border border-slate-900 p-2.5 rounded-xl text-[10px] text-slate-300 leading-normal">
            📢 <strong>Instrução:</strong> Escolha uma opção de proteção na bancada antes de prosseguir ao chão de fábrica.
          </div>

          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Selecione uma opção:</h3>
          
          <div className="flex flex-col gap-2">
            
            {/* OPTION 1: SEU EPI COM ETIQUETA */}
            <div
              id="opt-proprio"
              onClick={() => handleSelectOption('proprio_etiqueta')}
              className="cursor-pointer bg-slate-900/30 hover:bg-slate-900/80 border border-slate-900 hover:border-blue-500 rounded-xl p-3 transition-all group flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="bg-slate-800 text-slate-400 text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider border border-slate-700">Equipamento A</span>
                </div>
                <h4 className="text-xs font-bold text-slate-200 group-hover:text-blue-400 transition-colors">Abafador Concha Identificado</h4>
                <p className="text-[9px] text-slate-400 truncate">Sua concha higienizada com etiqueta de identificação.</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
            </div>

            {/* OPTION 2: PROTETOR DE SILICONE PLUG */}
            <div
              id="opt-plug"
              onClick={() => handleSelectOption('plug')}
              className="cursor-pointer bg-slate-900/30 hover:bg-slate-900/80 border border-slate-900 hover:border-blue-500 rounded-xl p-3 transition-all group flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="bg-slate-800 text-slate-400 text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider border border-slate-700">Equipamento B</span>
                </div>
                <h4 className="text-xs font-bold text-slate-200 group-hover:text-blue-400 transition-colors">Plug de Silicone Novo</h4>
                <p className="text-[9px] text-slate-400 truncate">Protetor de inserção flexível em saco esterilizado.</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
            </div>

            {/* OPTION 3: EPI DO COLEGA */}
            <div
              id="opt-colega"
              onClick={() => handleSelectOption('colega')}
              className="cursor-pointer bg-slate-900/30 hover:bg-slate-900/80 border border-slate-900 hover:border-blue-500 rounded-xl p-3 transition-all group flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="bg-slate-800 text-slate-400 text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider border border-slate-700">Equipamento C</span>
                </div>
                <h4 className="text-xs font-bold text-slate-200 group-hover:text-blue-400 transition-colors">Abafador Usado do Colega</h4>
                <p className="text-[9px] text-slate-400 truncate">Protetor acústico solto na mesa comum.</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 shrink-0" />
            </div>

            {/* OPTION 4: ENTRAR SEM EPI */}
            <div
              id="opt-sem"
              onClick={() => handleSelectOption('sem')}
              className="cursor-pointer bg-slate-900/30 hover:bg-slate-900/80 border border-slate-900 hover:border-blue-500 rounded-xl p-3 transition-all group flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="bg-slate-800 text-slate-400 text-[8px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider border border-slate-700">Opção D</span>
                </div>
                <h4 className="text-xs font-bold text-red-400 group-hover:text-red-300 transition-colors">Entrar Sem Protetor</h4>
                <p className="text-[9px] text-slate-500 truncate">Ir direto para as máquinas sem equipamento.</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-red-400 shrink-0" />
            </div>

          </div>
        </motion.div>
      )}

      {/* STEP 2: FITTING */}
      {step === 'fitting' && selectedOption && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3.5">
          <div className="bg-slate-900/60 border border-slate-900 p-2.5 rounded-xl text-[10px] text-slate-300 leading-normal">
            🔍 <strong>Ajuste:</strong> Como você vai colocar o protetor selecionado? Escolha o método correto.
          </div>

          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Selecione o método de encaixe:</h3>
          
          <div className="flex flex-col gap-2.5">
            
            {/* METHOD A */}
            <div
              id="fit-correct"
              onClick={() => setFitCorrect(true)}
              className={`cursor-pointer border p-3 rounded-xl transition-all ${
                fitCorrect === true ? 'border-blue-500 bg-blue-500/10' : 'border-slate-900 bg-slate-900/20 hover:border-slate-800'
              }`}
            >
              <h4 className="font-extrabold text-[11px] text-slate-100 mb-1">Método de Ajuste 1</h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                {selectedOption === 'plug' 
                  ? 'Puxar a orelha para cima e para trás com a outra mão para abrir o canal auditivo, inserindo o protetor tipo plugue firmemente.'
                  : 'Ajustar a altura das conchas, afastar o cabelo das orelhas e encaixar as conchas cobrindo os ouvidos por completo.'
                }
              </p>
            </div>

            {/* METHOD B */}
            <div
              id="fit-incorrect"
              onClick={() => setFitCorrect(false)}
              className={`cursor-pointer border p-3 rounded-xl transition-all ${
                fitCorrect === false ? 'border-blue-500 bg-blue-500/10' : 'border-slate-900 bg-slate-900/20 hover:border-slate-800'
              }`}
            >
              <h4 className="font-extrabold text-[11px] text-slate-100 mb-1">Método de Ajuste 2</h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                {selectedOption === 'plug'
                  ? 'Colocar o plug de silicone pressionando diretamente no ouvido sem mexer na orelha.'
                  : 'Encaixar o abafador de conchas diretamente sobre a cabeça e o cabelo de forma rápida.'
                }
              </p>
            </div>

          </div>

          <div className="flex justify-between items-center pt-3 border-t border-slate-900">
            <button
              onClick={() => {
                setStep('selection');
                setFitCorrect(null);
              }}
              className="text-[10px] font-bold text-slate-500 hover:text-white transition-colors"
            >
              ← Voltar à Bancada
            </button>

            <button
              disabled={fitCorrect === null}
              onClick={() => handleFinish(selectedOption, fitCorrect === true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-black text-[10px] uppercase rounded-lg transition-all flex items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" /> Equipar e Entrar
            </button>
          </div>
        </motion.div>
      )}

    </div>
  );
};
