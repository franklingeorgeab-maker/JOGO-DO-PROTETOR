import React from 'react';
import { DialogueNode } from '../types';
import { motion } from 'motion/react';
import { 
  Eye, 
  ShieldCheck, 
  AlertTriangle, 
  Sparkles, 
  MessageSquare, 
  X, 
  Check, 
  ArrowRight 
} from 'lucide-react';
import { audioEngine } from '../audio';

interface DialogueBoxProps {
  node: DialogueNode;
  onSelectChoice: (choiceIndex: number) => void;
}

const getChoiceIcon = (text: string) => {
  const lower = text.toLowerCase();
  if (lower.includes('inspecionar') || lower.includes('olhar') || lower.includes('verificar') || lower.includes('analisar')) {
    return <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
  }
  if (lower.includes('equipar') || lower.includes('vestir') || lower.includes('colocar') || lower.includes('proteger') || lower.includes('abafador')) {
    return <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
  }
  if (lower.includes('retirar') || lower.includes('remover') || lower.includes('tirar') || lower.includes('desajustar') || lower.includes('errado') || lower.includes('fresta')) {
    return <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
  }
  if (lower.includes('limpar') || lower.includes('lavar') || lower.includes('higienizar') || lower.includes('sabão') || lower.includes('pano')) {
    return <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
  }
  if (lower.includes('conversar') || lower.includes('falar') || lower.includes('sinal') || lower.includes('apontar')) {
    return <MessageSquare className="w-3.5 h-3.5 text-teal-400 shrink-0" />;
  }
  if (lower.includes('recusar') || lower.includes('negar') || lower.includes('não') || lower.includes('rejeitar')) {
    return <X className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
  }
  if (lower.includes('aceitar') || lower.includes('entendido') || lower.includes('seguir') || lower.includes('sim') || lower.includes('ir') || lower.includes('prosseguir') || lower.includes('voltar')) {
    return <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />;
  }
  return <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
};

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
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="w-full flex gap-3 items-start font-sans select-none min-h-0"
    >
      {/* Avatar Column */}
      <div className="flex flex-col items-center gap-1 shrink-0">
        <div className={`border border-slate-800/60 rounded-xl overflow-hidden p-0.5 shadow-md ${getAvatarColor(node.avatar)}`}>
          {renderPixelAvatar(node.avatar)}
        </div>
        <span className="text-[8px] font-black uppercase text-slate-400 bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-900/40 tracking-wider">
          {node.avatar === 'supervisor' ? 'Carlos' : node.avatar === 'saboteur' ? 'Marcos' : node.avatar === 'player' ? 'Você' : 'Sistema'}
        </span>
      </div>

      {/* Speech Balloon Body */}
      <div className="flex-1 bg-slate-950/95 border border-slate-800/80 rounded-2xl p-2.5 relative shadow-lg min-w-0">
        {/* Bubble Tail */}
        <div className="absolute top-4 -left-[5px] w-2.5 h-2.5 bg-slate-950/95 border-l border-b border-slate-800/80 transform rotate-45" />

        {/* Text */}
        <p className="text-[10px] md:text-[11px] font-semibold leading-relaxed text-slate-100">
          {node.text}
        </p>

        {/* Choices Inside Balloon */}
        {node.choices && node.choices.length > 0 && (
          <div className="grid grid-cols-1 gap-1.5 pt-2 mt-2 border-t border-slate-800/50">
            {node.choices.map((choice, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className="w-full text-left bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/60 p-2 rounded-lg transition-all flex justify-between items-center group cursor-pointer text-[10px] gap-2"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {getChoiceIcon(choice.text)}
                  <span className="text-slate-200 group-hover:text-amber-400 font-bold transition-colors leading-tight truncate">
                    {choice.text}
                  </span>
                </div>
                <span className="text-[8px] font-mono text-slate-500 group-hover:text-amber-500 shrink-0">
                  [{idx + 1}]
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};
