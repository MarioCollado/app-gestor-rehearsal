import { apiClient } from '@/api/client';

export interface SpanDto {
  start: string;
  end: string;
}

export interface MissingMember {
  userId: string;
  displayName: string;
}

export interface MatchDay {
  date: string;
  declaration: { complete: boolean; missing: MissingMember[] };
  declaredOverlap: SpanDto[];
  fullGroupMatch: { available: boolean; spans: SpanDto[] };
  /** Ensayos de otros grupos menos prioritarios que alguien cede al agendar este grupo. */
  conflicts: {
    userId: string;
    displayName: string;
    bandName: string;
    start: string;
    end: string;
  }[];
}

export async function getMatches(bandId: string, from: string, to: string): Promise<MatchDay[]> {
  const { data } = await apiClient.get<MatchDay[]>(`/bands/${bandId}/availability/matches`, {
    params: { from, to },
  });
  return data;
}
