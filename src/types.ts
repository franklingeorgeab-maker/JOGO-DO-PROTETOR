export type Shift = 'morning' | 'afternoon' | 'night';

export type EpiType = 'plug' | 'h6a' | 'h9a' | 'libus' | 'helmet';

export interface DialogueChoice {
  text: string;
  nextStep?: string;
  pointsEffect: number;
  healthEffect: number;
  onSelect?: () => void;
}

export interface DialogueNode {
  speaker: string;
  text: string;
  avatar: 'player' | 'supervisor' | 'saboteur' | 'system';
  choices?: DialogueChoice[];
}

export interface GameState {
  shift: Shift | null;
  securityPoints: number;
  hearingHealth: number; // 0 to 100
  equippedEpi: EpiType | null;
  isEpiDamaged: boolean;
  isEpiProperlyFitted: boolean;
  hasMuffSnapped: boolean; // For Helmet/Libus muffs
  currentLevel: number; // 1 to 8
  isMuted: boolean;
  hasFinishedInspection?: boolean;
  hasTalkedToSupervisor?: boolean;
  hasTalkedToMarcos?: boolean;
}
