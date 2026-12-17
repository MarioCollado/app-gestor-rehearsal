import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email({ message: 'Email no válido' }).max(254),
  password: z.string().min(1, { message: 'Introduce la contraseña' }),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, { message: 'Introduce un nombre' })
    .max(60, { message: 'Máximo 60 caracteres' }),
  email: z.email({ message: 'Email no válido' }).max(254),
  password: z
    .string()
    .min(8, { message: 'Mínimo 8 caracteres' })
    .max(128, { message: 'Máximo 128 caracteres' }),
});

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
