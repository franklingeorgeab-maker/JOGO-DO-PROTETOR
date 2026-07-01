import React from 'react';
import { DialogueNode } from '../types';
import { motion } from 'motion/react';
import { Shield, Sparkles, AlertCircle, Heart } from 'lucide-react';
import { audioEngine } from '../audio';

interface DialogueBoxProps {
  node: DialogueNode;
  onSelectChoice: (choiceIndex: number) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({ node, onSelectChoice }) => {
  const handleSelect = (idx: number) => {
    audioEngine.playSFX('click');
    onSelectChoice(idx);
  };

  const getAvatarColor = (avatar: string) => {
    switch (avatar) {
      case 'supervisor':
        return 'border-blue-500 bg-blue-950 text-blue-400';
      case 'saboteur':
        return 'border-red-500 bg-red-950 text-red-400';
      case 'player':
        return 'border-emerald-500 bg-emerald-950 text-emerald-400';
      default:
        return 'border-slate-500 bg-slate-950 text-slate-400';
    }
  };

  const getSpeakerName = (speaker: string) => {
    if (speaker === 'supervisor') return 'Supervisor Carlos (Técnico de Segurança)';
    if (speaker === 'saboteur') return 'Marcos (Colega Impaciente)';
    if (speaker === 'player') return 'Você (Operador de Produção)';
    return speaker;
  };

  // Generate SVG pixel-art style face based on avatar
  const renderPixelAvatar = (avatar: string) => {
    return (
      <svg viewBox="0 0 32 32" className="w-16 h-16 pixelated shrink-0">
        <rect width="32" height="32" fill="#0f172a" />
        {avatar === 'supervisor' && (
          <g>
            {/* Blue helmet */}
            <rect x="8" y="2" width="16" height="6" fill="#2563eb" />
            <rect x="6" y="6" width="20" height="2" fill="#1d4ed8" />
            <rect x="5" y="8" width="22" height="1" fill="#1e40af" />
            {/* Skin */}
            <rect x="8" y="9" width="16" height="12" fill="#fbcfe8" />
            {/* Safety glasses */}
            <rect x="7" y="11" width="18" height="3" fill="#60a5fa" fillOpacity="0.8" />
            <rect x="9" y="12" width="5" height="1" fill="#ffffff" />
            <rect x="18" y="12" width="5" height="1" fill="#ffffff" />
            {/* Mouth */}
            <rect x="13" y="17" width="6" height="1" fill="#e11d48" />
            {/* Collar/Vest */}
            <rect x="6" y="21" width="20" height="8" fill="#eab308" />
            {/* Tie / ID */}
            <rect x="15" y="21" width="2" height="6" fill="#1e293b" />
          </g>
        )}
        {avatar === 'saboteur' && (
          <g>
            {/* Hair */}
            <rect x="8" y="3" width="16" height="6" fill="#78350f" />
            {/* Skin */}
            <rect x="8" y="9" width="16" height="12" fill="#fed7aa" />
            {/* Eyes */}
            <rect x="10" y="12" width="3" height="3" fill="#000000" />
            <rect x="19" y="12" width="3" height="3" fill="#000000" />
            {/* Mean eyebrows */}
            <rect x="9" y="10" width="5" height="1" fill="#451a03" />
            <rect x="18" y="10" width="5" height="1" fill="#451a03" />
            {/* Snarky smile */}
            <rect x="17" y="17" width="4" height="1" fill="#991b1b" />
            {/* Dirty uniform */}
            <rect x="6" y="21" width="20" height="8" fill="#475569" />
            <rect x="8" y="23" width="3" height="3" fill="#d97706" /> {/* Grease stain */}
          </g>
        )}
        {avatar === 'player' && (
          <g>
            {/* Yellow helmet */}
            <rect x="8" y="2" width="16" height="6" fill="#eab308" />
            <rect x="6" y="6" width="20" height="2" fill="#ca8a04" />
            <rect x="5" y="8" width="22" height="1" fill="#a16207" />
            {/* Skin */}
            <rect x="8" y="9" width="16" height="12" fill="#ffedd5" />
            {/* Eyes */}
            <rect x="10" y="12" width="2" height="2" fill="#1e3a8a" />
            <rect x="20" y="12" width="2" height="2" fill="#1e3a8a" />
            {/* Smile */}
            <rect x="13" y="16" width="6" height="2" fill="#f43f5e" />
            {/* Blue Uniform */}
            <rect x="6" y="21" width="20" height="8" fill="#0284c7" />
          </g>
        )}
        {avatar === 'system' && (
          <g>
            {/* Robot/Screen */}
            <rect x="6" y="4" width="20" height="18" fill="#334155" rx="2" />
            <rect x="8" y="6" width="16" height="12" fill="#020617" />
            {/* Heartbeat pulse */}
            <path d="M10,12 L14,12 L16,8 L18,16 L20,12 L24,12" stroke="#22c55e" strokeWidth="1" fill="none" />
            {/* Base */}
            <rect x="12" y="22" width="8" height="4" fill="#475569" />
            <rect x="8" y="26" width="16" height="3" fill="#1e293b" />
          </g>
        )}
      </svg>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      className="w-full bg-slate-900 border-2 border-amber-500/80 rounded-2xl p-5 md:p-6 shadow-2xl shadow-black/60 relative font-sans"
    >
      {/* Speaker Tag */}
      <div className="absolute -top-3.5 left-6 bg-amber-500 text-slate-950 text-xs font-black px-4 py-1 rounded-full uppercase tracking-wider shadow">
        {getSpeakerName(node.avatar)}
      </div>

      <div className="flex flex-col md:flex-row gap-5 items-start mt-2">
        {/* Visual representation */}
        <div className={`border-2 rounded-xl overflow-hidden p-1 ${getAvatarColor(node.avatar)}`}>
          {renderPixelAvatar(node.avatar)}
        </div>

        {/* Text and Choices */}
        <div className="flex-1 space-y-4 w-full">
          <p className="text-sm md:text-base font-medium leading-relaxed text-slate-100 font-sans">
            {node.text}
          </p>

          {/* Render dialogue options */}
          {node.choices && node.choices.length > 0 && (
            <div className="grid grid-cols-1 gap-2.5 pt-2">
              {node.choices.map((choice, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelect(idx)}
                  className="w-full text-left bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/60 p-3.5 rounded-xl transition-all flex justify-between items-center group cursor-pointer text-xs md:text-sm"
                >
                  <span className="text-slate-200 group-hover:text-amber-400 font-medium transition-colors pr-4">
                    {idx + 1}. {choice.text}
                  </span>
                  
                  {/* Subtle point feedback preview (educational benefit) */}
                  <div className="flex gap-2 shrink-0 text-[10px] font-mono font-bold uppercase">
                    {choice.pointsEffect !== 0 && (
                      <span className={choice.pointsEffect > 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {choice.pointsEffect > 0 ? `+${choice.pointsEffect} pts` : `${choice.pointsEffect} pts`}
                      </span>
                    )}
                    {choice.healthEffect !== 0 && (
                      <span className={choice.healthEffect > 0 ? 'text-emerald-400' : 'text-red-400'}>
                        {choice.healthEffect > 0 ? `+${choice.healthEffect}% Saúde` : `${choice.healthEffect}% Saúde`}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
