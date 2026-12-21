export type BandRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface Band {
  id: string;
  name: string;
  timezone: string;
  minRehearsalMinutes: number;
  role: BandRole;
}

export interface BandMember {
  userId: string;
  displayName: string;
  role: BandRole;
  joinedAt: string;
  avatarUpdatedAt: string | null;
}

export interface CreatedInvitation {
  code: string;
  expiresAt: string;
}
