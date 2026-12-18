import { z } from 'zod';

export const createBandSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
});

export const joinBandSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(z.string().length(16, 'El código tiene 16 caracteres')),
});

export type CreateBandForm = z.infer<typeof createBandSchema>;
export type JoinBandForm = z.infer<typeof joinBandSchema>;
