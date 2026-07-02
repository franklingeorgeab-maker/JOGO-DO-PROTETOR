import React from 'react';
import { Shift } from '../types';
import { Sun, Sunset, Moon, ShieldAlert, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { audioEngine } from '../audio';

interface ShiftSelectorProps {
  onSelectShift: (shift: Shift) => void;
}

export const ShiftSelector: React.FC<ShiftSelectorProps> = ({ onSelectShift }) => {
  const handleSelect = (shift: Shift) => {
    audioEngine.playSFX('click');
    onSelectShift(shift);
  };

  const cards = [
    {
      id: 'morning' as Shift,
      title: '1º Turno (Manhã)',
      time: '06:00 - 14:00',
      description: 'Condições padrão de trabalho. Menor nível de cansaço mental, porém maquinários estão iniciando a todo vapor.',
      badge: 'Temperatura Agradável',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      icon: <Sun className="w-12 h-12 text-amber-400" />,
      colorClass: 'border-amber-500/20 hover:border-amber-500 bg-slate-900/60 shadow-amber-500/5',
    },
    {
      id: 'afternoon' as Shift,
      title: '2º Turno (Tarde)',
      time: '14:00 - 22:00',
      description: 'Clima quente e abafado. O suor excessivo causa coceira e desconforto ao usar abafadores tipo concha.',
      badge: 'Calor e Suor Intenso',
      badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
      icon: <Sunset className="w-12 h-12 text-orange-400" />,
      colorClass: 'border-orange-500/20 hover:border-orange-500 bg-slate-900/60 shadow-orange-500/5',
    },
    {
      id: 'night' as Shift,
      title: '3º Turno (Noite)',
      time: '22:00 - 06:00',
      description: 'Alta fadiga física e mental. Reflexos e atenção reduzidos, exigindo cuidado triplicado para o acoplamento do EPI.',
      badge: 'Fadiga e Sono Elevados',
      badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
      icon: <Moon className="w-12 h-12 text-indigo-400" />,
      colorClass: 'border-indigo-500/20 hover:border-indigo-500 bg-slate-900/60 shadow-indigo-500/5',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full text-white p-4 font-sans select-none overflow-hidden max-w-full">
      <div className="w-full text-center mb-4">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2"
        >
          <Zap className="w-3 h-3 animate-pulse" /> Treinamento de Proteção Auditiva
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="text-base md:text-lg font-black tracking-tight text-white font-sans uppercase"
        >
          Selecione seu Turno de Trabalho
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="mt-1 text-slate-400 text-[10px] max-w-xs mx-auto leading-normal"
        >
          Cada período do dia traz desafios específicos para o uso correto do EPI.
        </motion.p>
      </div>

      {/* GIANT SCREEN EXPANSION ACTION BUTTON */}
      <motion.button
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: [1, 1.03, 1], opacity: 1 }}
        transition={{ repeat: Infinity, repeatType: "reverse", duration: 1.5, ease: "easeInOut" }}
        onClick={() => {
          audioEngine.playSFX('click');
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          } else {
            document.exitFullscreen().catch(() => {});
          }
        }}
        className="w-full max-w-xs mb-5 py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:via-teal-500 hover:to-blue-500 text-white font-black text-xs md:text-sm rounded-2xl shadow-xl shadow-emerald-950/40 flex items-center justify-center gap-2 border border-emerald-400/40 active:scale-95 transition-all cursor-pointer uppercase tracking-widest"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-300"></span>
        </span>
        🖥️ JOGAR EM TELA CHEIA (RECOMENDADO)
      </motion.button>

      <div className="flex flex-col gap-2.5 w-full max-w-xs shrink-0">
        {cards.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 * idx + 0.2 }}
            onClick={() => handleSelect(card.id)}
            className="cursor-pointer group flex items-center gap-3 border border-slate-800/80 hover:border-amber-500 bg-slate-900/40 p-3 rounded-xl transition-all duration-300 hover:shadow-lg active:scale-[0.98]"
          >
            <div className="p-2 bg-slate-800/80 rounded-lg group-hover:scale-105 transition-transform shrink-0">
              {React.cloneElement(card.icon, { className: 'w-6 h-6' })}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center gap-1">
                <h2 className="text-[11px] font-bold text-slate-100 group-hover:text-white truncate">
                  {card.title}
                </h2>
                <span className={`text-[7px] shrink-0 border px-1.5 py-0.5 rounded-full font-bold font-sans uppercase tracking-wider ${card.badgeColor}`}>
                  {card.badge.split(' ')[0]}
                </span>
              </div>
              <p className="font-mono text-[8px] text-blue-400 font-semibold tracking-wider -mt-0.5">
                {card.time}
              </p>
              <p className="text-[9px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                {card.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-4 flex items-center gap-1.5 text-[8px] text-slate-500 font-mono uppercase tracking-wider"
      >
        <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
        NR 15 & NR 6 • Segurança do Trabalho
      </motion.div>
    </div>
  );
};
