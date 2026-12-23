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

export type PersonalDayState = 'FREE' | 'PARTIAL' | 'BUSY' | 'UNDECLARED';

export interface PersonalDay {
  date: string;
  state: PersonalDayState;
  spans: { start: string; end: string }[];
}

export async function listPersonalDays(from: string, to: string): Promise<PersonalDay[]> {
  const { data } = await apiClient.get<PersonalDay[]>('/availability/days', {
    params: { from, to },
  });
  return data;
}
