# Arquitectura del Sistema — Gestor de Ensayos Musicales

> Documento basado en el **Diseño definitivo v3** y las decisiones finales cerradas del proyecto.

## 1. Visión general y estilo arquitectónico

La aplicación sigue una arquitectura de **monolito modular** con separación clara entre frontend móvil y backend REST:

- **Backend:** Java 21 LTS + Spring Boot 4.2.0 (API REST versionada bajo `/api/v1`).
- **Base de datos:** PostgreSQL 17 gestionada mediante migraciones versionadas con Flyway.
- **Aplicación móvil:** React Native + Expo SDK 58 + TypeScript + Expo Router.

No se utilizan microservicios, Kubernetes, Supabase Auth ni API automática de Supabase. Spring Boot es el único responsable de la autenticación, los permisos y toda la lógica de negocio.

---

## 2. Módulos del backend

El paquete raíz es `com.rehearsals`, organizado en módulos funcionales independientes:

| Módulo | Responsabilidad | Estado |
|---|---|---|
| `common` | Configuración CORS, gestión global de errores (`ProblemDetail`), utilidades compartidas y endpoint de salud | Activo (Hito 1) |
| `auth` | Registro, login, JWT de acceso (15 min) y rotación de refresh tokens por familia | Pendiente (Fase 2) |
| `users` | Perfil de usuario y cambio de zona horaria con confirmación de impacto | Pendiente (Fase 2) |
| `bands` | Creación, edición, borrado lógico, roles (`OWNER`, `ADMIN`, `MEMBER`), expulsión, abandono y transferencia de propiedad | Pendiente (Fase 3) |
| `invitations` | Generación de códigos base32 Crockford, almacenamiento SHA-256 y canje atómico | Pendiente (Fase 3) |
| `availability` | Reglas semanales, excepciones por fecha, normalización de intervalos, conversión DST y cálculo de coincidencias | Pendiente (Fases 4 y 5) |
| `rehearsals` | Propuestas, fotografía de participantes, respuestas, confirmación, modificación, cancelación y concurrencia | Pendiente (Fase 6) |
| `calendar` | Vista agregada por rango de fechas (coincidencias, declaraciones y ensayos) | Pendiente (Fase 7) |
| `notifications` | Notificaciones internas y tokens push | Pendiente (Fase 8) |

---

## 3. Reglas temporales, zonas horarias y DST

- **Disponibilidad personal:** se expresa en fecha local (`DATE` en la zona IANA del usuario) y minutos enteros desde medianoche (`0–1440`, múltiplos de 15).
- **Resolución de un día local:** `excepción > regla semanal > UNKNOWN`. `UNAVAILABLE` es explícito y cuenta como declarado; `UNKNOWN` nunca se interpreta como libre.
- **Cambio de zona horaria del usuario:** las reglas y excepciones se conservan en hora local y se reinterpretan en la nueva zona. La API exige confirmación explícita (`acknowledgeTimezoneReinterpretation: true`) tras mostrar el impacto (`affectedWeeklyRules`, `affectedOverrides`).
- **Conversión de hora local a instante real (DST):**
  - **Salto de primavera (hora inexistente):** cualquier extremo que caiga en el hueco se resuelve al instante de la transición. Si el intervalo queda con duración cero, se descarta.
  - **Retroceso de otoño (hora duplicada):** cualquier extremo en la hora ambigua se resuelve a la primera ocurrencia (offset más temprano, enfoque conservador).
  - La duración mínima de ensayo (`min_rehearsal_minutes`, múltiplos de 15 entre 15 y 720, por defecto 120) se mide en **tiempo real transcurrido**, no en horas de pared.
- **Cálculo de coincidencias:** bajo demanda (no persistido), en un rango máximo de 90 días a partir de hoy en la zona del grupo, separando `declaration`, `fullGroupMatch` (solo `available: true` si todos han declarado y hay franjas) y `declaredOverlap` (siempre etiquetado con `scope: "DECLARED_MEMBERS"`).

---

## 4. Ciclo de vida de ensayos y decisiones finales cerradas

- **Fotografía de participantes:** al proponer un ensayo se crean respuestas `PENDING` para todos los miembros `ACTIVE` en ese momento, incluido el creador. Los miembros nuevos no entran en propuestas abiertas.
- **Confirmación y congelación:** si todas las respuestas no retiradas pasan a `ACCEPTED`, el ensayo pasa a `CONFIRMED` y las respuestas quedan congeladas.
- **Decisión final 1 — Modificar fecha u hora de un ensayo `CONFIRMED`:** permitido al creador, `ADMIN` u `OWNER` si el ensayo no ha empezado. Reinicia todas las respuestas a `PENDING` (incluido el creador), mantiene la fotografía original de participantes y devuelve el ensayo a `PROPOSED`. Modificar solo ubicación o descripción no reinicia respuestas.
- **Decisión final 2 — Salida o expulsión de un miembro:** sus respuestas en propuestas `PROPOSED` se marcan con `removed_at` y se recalcula la confirmación; si todas las respuestas restantes son `ACCEPTED`, el ensayo pasa automáticamente a `CONFIRMED`. Los ensayos `CONFIRMED` no cambian.
- **Concurrencia:** bloqueo pesimista de la fila del ensayo al responder, modificar o cancelar, combinado con bloqueo optimista (`version` + cabecera `If-Match`).

---

## 5. Roadmap de desarrollo (10 fases)

1. **Infraestructura y estructura inicial del proyecto** *(Fase actual — Hito 1)*
2. Autenticación y usuarios
3. Grupos, miembros e invitaciones
4. Disponibilidad personal
5. Algoritmo de coincidencias
6. Propuestas y confirmación de ensayos
7. Calendario
8. Notificaciones
9. Calidad, seguridad y CI
10. Despliegue
