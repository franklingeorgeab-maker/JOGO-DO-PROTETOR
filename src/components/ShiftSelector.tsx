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
    <div className="flex flex-col items-center justify-center min-h-[600px] text-white p-6 md:p-12 font-sans">
      <div className="max-w-4xl w-full text-center mb-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 px-3 py-1.5 rounded-full text-xs font-semibold text-blue-400 uppercase tracking-widest mb-4"
        >
          <Zap className="w-3.5 h-3.5 animate-pulse" /> Treinamento EPI Protetor Auditivo
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl md:text-5xl font-black tracking-tight text-white font-sans bg-clip-text"
        >
          SELECIONE SEU TURNO DE TRABALHO
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-3 text-slate-400 text-sm md:text-base max-w-2xl mx-auto"
        >
          Cada turno apresenta desafios específicos que afetam a adesão, o conforto e a atenção ao uso dos protetores auditivos (EPIs).
        </motion.p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
        {cards.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 * idx + 0.3 }}
            onClick={() => handleSelect(card.id)}
            className={`cursor-pointer group flex flex-col justify-between border rounded-2xl p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-lg ${card.colorClass}`}
          >
            <div>
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-slate-800/80 rounded-xl group-hover:scale-110 transition-transform duration-300">
                  {card.icon}
                </div>
                <span className={`text-xs border px-2.5 py-1 rounded-full font-medium ${card.badgeColor}`}>
                  {card.badge}
                </span>
              </div>

              <h2 className="text-xl font-bold mb-1 text-slate-100 group-hover:text-white transition-colors">
                {card.title}
              </h2>
              <p className="font-mono text-xs text-blue-400 font-semibold tracking-wider mb-3">
                {card.time}
              </p>
              <p className="text-sm text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">
                {card.description}
              </p>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800/60 flex items-center justify-between text-xs font-semibold text-blue-400 group-hover:text-blue-300">
              <span>Iniciar Expediente</span>
              <span className="transform translate-x-0 group-hover:translate-x-1.5 transition-transform">→</span>
            </div>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-12 flex items-center gap-2 text-xs text-slate-500 font-mono"
      >
        <ShieldAlert className="w-4 h-4 text-slate-500" />
        NR 15 e NR 6 - Limites de Tolerância e Uso de EPI Obrigatório
      </motion.div>
    </div>
  );
};
