import type { Instrument } from '@/lib/instruments';

export type BandRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface Band {
  id: string;
  name: string;
  timezone: string;
  minRehearsalMinutes: number;
  role: BandRole;
  /** Prioridad propia en este grupo: 1 alta, 2 media, 3 baja. */
  myPriority: 1 | 2 | 3;
  /** Color compartido del grupo (clave de la paleta). */
  colorKey: string;
}

export interface BandMember {
  userId: string;
  displayName: string;
  role: BandRole;
  joinedAt: string;
  avatarUpdatedAt: string | null;
  instruments: Instrument[];
}

export interface CreatedInvitation {
  code: string;
  expiresAt: string;
}
