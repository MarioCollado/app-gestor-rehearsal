import { apiClient } from '@/api/client';

export type AvailabilityMode = 'ALL_DAY' | 'INTERVALS' | 'UNAVAILABLE';

export interface IntervalDto {
  startMinute: number;
  endMinute: number;
}

export interface DayRule {
  dayOfWeek: number | null;
  date: string | null;
  mode: AvailabilityMode;
  intervals: IntervalDto[];
}

export async function listRules(): Promise<DayRule[]> {
  const { data } = await apiClient.get<DayRule[]>('/availability/rules');
  return data;
}

export async function putRule(
  dayOfWeek: number,
  mode: AvailabilityMode,
  intervals: IntervalDto[],
): Promise<DayRule> {
  const { data } = await apiClient.put<DayRule>(`/availability/rules/${dayOfWeek}`, {
    mode,
    intervals,
  });
  return data;
}
