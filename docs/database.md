# Diseño de Base de Datos — Gestor de Ensayos Musicales

> Documento basado en el **Diseño definitivo v3**.
> **Estado en Hito 1:** únicamente está aplicada la migración inicial de validación `V1__init.sql` (`SELECT 1;`). El esquema definitivo se creará progresivamente mediante Flyway en las fases correspondientes.

---

## 1. Convenciones globales

- **Motor:** PostgreSQL 17.
- **Claves primarias:** `id UUID` v4 generadas en la aplicación.
- **Auditoría:** `created_at` y `updated_at` como `TIMESTAMPTZ` en todas las tablas.
- **Enums:** almacenados como `VARCHAR` con restricción `CHECK` (sin enums nativos de PostgreSQL para facilitar migraciones Flyway).
- **Horas de disponibilidad:** `SMALLINT` en minutos desde medianoche (`0–1440`, múltiplos de 15).
- **Fechas de disponibilidad:** `DATE` en la zona horaria local del usuario.
- **Ensayos:** `TIMESTAMPTZ`.

---

## 2. Migraciones aplicadas en el Hito 1

- `V1__init.sql`: consulta mínima `SELECT 1;` para validar la conectividad JDBC y el registro de Flyway en `flyway_schema_history`.

---

## 3. Esquema definitivo de referencia (pendiente de fases posteriores)

### `users` *(Pendiente — Fase 2)*
- `id` (UUID PK), `email` (`varchar(254)`, único en minúsculas), `password_hash` (`varchar`, NOT NULL), `display_name` (`varchar(60)`, NOT NULL), `timezone` (`varchar(64)`, IANA válida), `deleted_at` (`timestamptz`, nullable), `created_at`, `updated_at`.

### `refresh_tokens` *(Pendiente — Fase 2)*
- `id` (UUID PK), `user_id` (FK `users`), `family_id` (`uuid`), `token_hash` (único), `expires_at`, `revoked_at`, `replaced_by` (`uuid`, nullable), `created_at`, `updated_at`.
- Índices en `user_id` y `family_id`.

### `bands` *(Pendiente — Fase 3)*
- `id` (UUID PK), `name` (`1–80` caracteres, NOT NULL), `timezone` (IANA válida), `min_rehearsal_minutes` (default `120`, rango `15–720`, múltiplo de 15), `created_by` (FK `users`), `deleted_at` (`timestamptz`, borrado lógico), `created_at`, `updated_at`.

### `band_members` *(Pendiente — Fase 3)*
- `id` (UUID PK), `band_id` (FK `bands`), `user_id` (FK `users`), `role` (`OWNER` | `ADMIN` | `MEMBER`), `status` (`ACTIVE` | `LEFT` | `REMOVED`), `joined_at`, `left_at`, `created_at`, `updated_at`.
- Restricciones e índices: único `(band_id, user_id)`, índice único parcial sobre `band_id` donde `role = 'OWNER' AND status = 'ACTIVE'`, índice `(user_id, status)`.

### `invitations` *(Pendiente — Fase 3)*
- `id` (UUID PK), `band_id` (FK `bands`), `created_by` (FK `users`), `code_hash` (`SHA-256`, único), `status` (`PENDING` | `ACCEPTED` | `REVOKED`), `expires_at` (por defecto creación + 7 días), `accepted_by`, `accepted_at`, `created_at`, `updated_at`.
- Índice `(band_id, status)`. La caducidad se evalúa con `expires_at` (no existe estado `EXPIRED`).

### `availability_rules` *(Pendiente — Fase 4)*
- `id` (UUID PK), `user_id` (FK `users`), `day_of_week` (`1–7`, ISO), `mode` (`ALL_DAY` | `INTERVALS` | `UNAVAILABLE`), `created_at`, `updated_at`.
- Único `(user_id, day_of_week)`. Ausencia de fila equivale a `UNKNOWN`.

### `availability_overrides` *(Pendiente — Fase 4)*
- `id` (UUID PK), `user_id` (FK `users`), `date` (`DATE` local), `mode` (`ALL_DAY` | `INTERVALS` | `UNAVAILABLE`), `created_at`, `updated_at`.
- Único `(user_id, date)`. Tiene prioridad sobre la regla semanal.

### `availability_intervals` *(Pendiente — Fase 4)*
- `id` (UUID PK), `rule_id` (FK nullable `availability_rules`, `ON DELETE CASCADE`), `override_id` (FK nullable `availability_overrides`, `ON DELETE CASCADE`), `start_minute` (`smallint`), `end_minute` (`smallint`), `created_at`, `updated_at`.
- Restricciones: exactamente uno de `rule_id` y `override_id` informado; `0 <= start_minute < end_minute <= 1440`; ambos múltiplos de 15; exclusión sin solapes mediante extensión `btree_gist` sobre `int4range(start_minute, end_minute)` separada por tipo de padre (pendiente confirmar soporte en Supabase antes de Fase 10).

### `rehearsals` *(Pendiente — Fase 6)*
- `id` (UUID PK), `band_id` (FK `bands`), `created_by` (FK `users`), `starts_at` (`TIMESTAMPTZ`), `ends_at` (`TIMESTAMPTZ`, `ends_at > starts_at`), `location` (opcional), `description` (opcional), `status` (`PROPOSED` | `CONFIRMED` | `CANCELLED`), `confirmed_at` (solo si `CONFIRMED`), `cancelled_at` / `cancelled_by` (solo si `CANCELLED`), `version` (bloqueo optimista), `created_at`, `updated_at`.
- Índice `(band_id, starts_at)`.

### `rehearsal_responses` *(Pendiente — Fase 6)*
- `id` (UUID PK), `rehearsal_id` (FK `rehearsals`), `user_id` (FK `users`), `status` (`PENDING` | `ACCEPTED` | `DECLINED`), `responded_at`, `removed_at` (nullable), `created_at`, `updated_at`.
- Único `(rehearsal_id, user_id)`, índice `(user_id)`.

### `notifications` y `push_tokens` *(Pendiente — Fase 8)*
- `notifications`: `id`, `user_id` (FK), `type`, `payload` (`jsonb`), `read_at`, `created_at`, `updated_at`. Índice `(user_id, created_at DESC)`.
- `push_tokens`: `id`, `user_id` (FK), `token` (único), `platform`, `last_seen_at`, `created_at`, `updated_at`.
