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
    <div className="w-full max-w-2xl bg-slate-950/95 border border-slate-800/80 rounded-2xl p-6 md:p-8 text-white shadow-2xl overflow-y-auto max-h-[85vh] font-sans" id="epi-inspector-card">
      
      {/* HEADER */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-800/60 mb-6" id="epi-inspector-header">
        <div className="flex items-center gap-3">
          <div className="bg-blue-500/10 p-2.5 rounded-xl border border-blue-500/20 text-blue-400">
            <Shield className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Bancada de EPIs - Segurança do Trabalho (SST)</h2>
            <p className="text-xs text-slate-400 font-mono">Escolha uma opção de proteção auditiva</p>
          </div>
        </div>
        
        <div className="flex gap-1">
          <div className={`w-8 h-1.5 rounded-full ${step === 'selection' ? 'bg-blue-500' : 'bg-slate-700'}`} />
          <div className={`w-8 h-1.5 rounded-full ${step === 'fitting' ? 'bg-blue-500' : 'bg-slate-700'}`} />
        </div>
      </div>

      {/* STEP 1: SELECTION */}
      {step === 'selection' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 text-xs text-blue-300 leading-relaxed">
            📢 <strong>Instrução da Segurança:</strong> Na bancada à sua frente estão dispostos alguns equipamentos. Avalie e decida qual levar para o chão de fábrica ruidoso.
          </div>

          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-3">Selecione uma opção na Bancada:</h3>
          
          <div className="grid grid-cols-1 gap-3">
            
            {/* OPTION 1: SEU EPI COM ETIQUETA */}
            <div
              id="opt-proprio"
              onClick={() => handleSelectOption('proprio_etiqueta')}
              className="cursor-pointer bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-4 transition-all group flex items-center justify-between gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-emerald-500/20">Seu Equipamento</span>
                  <span className="text-[10px] text-slate-500 font-mono">Atenção: 23 dB NRRsf</span>
                </div>
                <h4 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">Seu Abafador de Conchas (Com Etiqueta)</h4>
                <p className="text-xs text-slate-400 mt-0.5">Seu protetor higienizado, guardado na caixa com etiqueta de nome.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
            </div>

            {/* OPTION 2: PROTETOR DE SILICONE PLUG */}
            <div
              id="opt-plug"
              onClick={() => handleSelectOption('plug')}
              className="cursor-pointer bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-blue-500/50 rounded-xl p-4 transition-all group flex items-center justify-between gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-blue-500/20">Plug Novo</span>
                  <span className="text-[10px] text-slate-500 font-mono">Atenção: 15 dB NRRsf</span>
                </div>
                <h4 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">Protetor de Silicone Tipo Plug</h4>
                <p className="text-xs text-slate-400 mt-0.5">Dispositivo auricular leve e macio. Requer técnica de inserção.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
            </div>

            {/* OPTION 3: EPI DO COLEGA */}
            <div
              id="opt-colega"
              onClick={() => handleSelectOption('colega')}
              className="cursor-pointer bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/50 rounded-xl p-4 transition-all group flex items-center justify-between gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-amber-500/10 text-amber-400 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-amber-500/20">EPI Alheio</span>
                  <span className="text-[10px] text-slate-500 font-mono">Usado</span>
                </div>
                <h4 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">Abafador de Outro Colega (Sem Etiqueta)</h4>
                <p className="text-xs text-slate-400 mt-0.5">Está solto na bancada, com manchas visíveis de graxa e cera.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
            </div>

            {/* OPTION 4: ENTRAR SEM EPI */}
            <div
              id="opt-sem"
              onClick={() => handleSelectOption('sem')}
              className="cursor-pointer bg-red-950/20 hover:bg-red-950/40 border border-red-900/40 hover:border-red-500 rounded-xl p-4 transition-all group flex items-center justify-between gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-red-500/10 text-red-400 text-[10px] px-2 py-0.5 rounded font-bold uppercase border border-red-500/20">Risco Alto</span>
                </div>
                <h4 className="text-sm font-bold text-red-200 group-hover:text-red-400 transition-colors">Entrar Sem EPI (Ficar Sem)</h4>
                <p className="text-xs text-red-400 mt-0.5">Ir para as máquinas sem nenhuma proteção acústica.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-red-400 group-hover:translate-x-1 transition-all" />
            </div>

          </div>
        </motion.div>
      )}

      {/* STEP 2: FITTING */}
      {step === 'fitting' && selectedOption && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-300 leading-relaxed">
            🔍 <strong>Como você vai colocar o protetor selecionado?</strong> Escolha o método de ajuste para vedação acústica ideal das conchas ou do plug.
          </div>

          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">Selecione a Técnica de Encaixe:</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* CORRECT TECHNIQUE */}
            <div
              id="fit-correct"
              onClick={() => setFitCorrect(true)}
              className={`cursor-pointer border p-5 rounded-xl transition-all ${
                fitCorrect === true ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/30 hover:border-slate-700'
              }`}
            >
              <h4 className="font-extrabold text-sm text-emerald-400 mb-2">Técnica Profissional</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedOption === 'plug' 
                  ? 'Puxar o topo da orelha para cima e para trás com a mão oposta para retificar o canal auditivo, inserindo o plugue até vedar completamente.'
                  : 'Regulo as hastes, afasto os cabelos da orelha e encaixo as conchas firmemente cobrindo todo o pavilhão auricular sem frestas.'
                }
              </p>
              <span className="text-[10px] text-slate-500 block mt-3">✓ Recomendado pela NR 6</span>
            </div>

            {/* INCORRECT TECHNIQUE */}
            <div
              id="fit-incorrect"
              onClick={() => setFitCorrect(false)}
              className={`cursor-pointer border p-5 rounded-xl transition-all ${
                fitCorrect === false ? 'border-red-500 bg-red-500/10' : 'border-slate-800 bg-slate-900/30 hover:border-slate-700'
              }`}
            >
              <h4 className="font-extrabold text-sm text-red-400 mb-2">Ajuste Rápido de Pressão</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {selectedOption === 'plug'
                  ? 'Apenas empurrar o plug de silicone diretamente no ouvido sem mexer na orelha, confiando que ele se ajeita sozinho.'
                  : 'Colocar o abafador rápido sobre as orelhas e boné, sem ajustar a altura das conchas ou verificar se há frestas frouxas.'
                }
              </p>
              <span className="text-[10px] text-slate-500 block mt-3">✗ Pode vazar ruído industrial</span>
            </div>

          </div>

          <div className="flex justify-between items-center pt-6 border-t border-slate-800/60">
            <button
              onClick={() => {
                setStep('selection');
                setFitCorrect(null);
              }}
              className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              ← Voltar à Bancada
            </button>

            <button
              disabled={fitCorrect === null}
              onClick={() => handleFinish(selectedOption, fitCorrect === true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs rounded-lg transition-all flex items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" /> Equipar e Entrar
            </button>
          </div>
        </motion.div>
      )}

    </div>
  );
};
