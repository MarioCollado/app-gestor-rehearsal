# Contratos de API REST — Gestor de Ensayos Musicales

> Documento basado en el **Diseño definitivo v3**.

---

## 1. Convenciones generales

- **Prefijo base:** `/api/v1`
- **Formato:** JSON en `camelCase`.
- **Fechas y horas:**
  - Fechas locales: `YYYY-MM-DD`.
  - Instantes: ISO-8601 con offset (ej. `2027-01-11T18:00:00+01:00`).
  - Horas de disponibilidad: minutos enteros desde medianoche (`0–1440`).
- **Errores:** `application/problem+json` (RFC 9457 / `ProblemDetail`) con un campo `code` estable (ej. `OVERLAPPING_INTERVALS`, `RECURRENCE_PAST_DATE`, `REHEARSAL_NOT_PROPOSED`, `INVITATION_INVALID`, `TIMEZONE_CHANGE_NOT_ACKNOWLEDGED`, `FORBIDDEN_ROLE`).
- **Concurrencia:** escrituras con cabecera `If-Match` en recursos versionados.
- **Autenticación:** `Authorization: Bearer <accessToken>` *(pendiente de Fase 2)*.

---

## 2. Endpoints activos en el Hito 1

| Método y ruta | Descripción | Permiso | Estado |
|---|---|---|---|
| `GET /api/v1/health` | Comprobación de arranque del backend | Público | Activo (Hito 1) |

Además, OpenAPI / Swagger UI está disponible en `/swagger-ui/index.html` y `/v3/api-docs`.

---

## 3. Catálogo completo del Diseño definitivo v3 (pendiente de fases posteriores)

### Autenticación y usuarios *(Pendiente — Fase 2)*
- `POST /api/v1/auth/register` — Registro (público)
- `POST /api/v1/auth/login` — Login, devuelve access y refresh (público)
- `POST /api/v1/auth/refresh` — Rotación de refresh token (público con refresh)
- `POST /api/v1/auth/logout` — Revoca la familia actual (autenticado)
- `GET /api/v1/users/me` — Perfil (autenticado)
- `PATCH /api/v1/users/me` — Actualizar nombre y zona horaria con confirmación `acknowledgeTimezoneReinterpretation` si hay impacto (autenticado)

### Grupos, miembros e invitaciones *(Pendiente — Fase 3)*
- `POST /api/v1/bands` — Crear grupo (autenticado)
- `GET /api/v1/bands` — Mis grupos (autenticado)
- `GET /api/v1/bands/{id}` — Detalle del grupo (miembro activo)
- `PATCH /api/v1/bands/{id}` — Editar nombre, zona y duración mínima (`ADMIN+`)
- `DELETE /api/v1/bands/{id}` — Borrado lógico (`OWNER`)
- `GET /api/v1/bands/{id}/members` — Lista de miembros (miembro activo)
- `PATCH /api/v1/bands/{id}/members/{userId}` — Cambiar rol `ADMIN`/`MEMBER` (`OWNER`)
- `POST /api/v1/bands/{id}/ownership-transfer` — Transferir propiedad (`OWNER`)
- `DELETE /api/v1/bands/{id}/members/{userId}` — Expulsar (`ADMIN+`)
- `DELETE /api/v1/bands/{id}/membership` — Abandonar grupo (`ADMIN` y `MEMBER`)
- `POST /api/v1/bands/{id}/invitations` — Crear invitación; código visible una sola vez (`ADMIN+`)
- `GET /api/v1/bands/{id}/invitations` — Listar invitaciones sin códigos (`ADMIN+`)
- `DELETE /api/v1/bands/{id}/invitations/{invId}` — Revocar invitación (`ADMIN+`)
- `POST /api/v1/invitations/redeem` — Canjear código (autenticado)

### Disponibilidad y coincidencias *(Pendiente — Fases 4 y 5)*
- `GET /api/v1/availability/rules` — Reglas semanales (propio)
- `PUT /api/v1/availability/rules/{dayOfWeek}` — Reemplazar regla de un día (propio)
- `GET /api/v1/availability/overrides?from&to` — Excepciones en rango (propio)
- `PUT /api/v1/availability/overrides/{date}` — Reemplazar excepción (propio, fecha no pasada)
- `DELETE /api/v1/availability/overrides/{date}` — Eliminar excepción (propio, fecha no pasada)
- `GET /api/v1/bands/{id}/availability/matches?from&to` — Coincidencias por día (miembro activo)

### Ensayos y calendario *(Pendiente — Fases 6 y 7)*
- `GET /api/v1/bands/{id}/calendar?from&to` — Vista agregada: coincidencias, declaraciones y ensayos (miembro activo)
- `POST /api/v1/bands/{id}/rehearsals` — Crear propuesta (miembro activo)
- `GET /api/v1/bands/{id}/rehearsals?from&to` — Ensayos en rango (miembro activo)
- `GET /api/v1/rehearsals/{id}` — Detalle con respuestas (miembro del grupo)
- `PATCH /api/v1/rehearsals/{id}` — Modificar; requiere `If-Match` (creador, `ADMIN+`)
- `POST /api/v1/rehearsals/{id}/cancel` — Cancelar (creador, `ADMIN+`)
- `PUT /api/v1/rehearsals/{id}/responses/me` — Responder (participante)

### Notificaciones *(Pendiente — Fase 8)*
- `GET /api/v1/notifications` — Lista propia (propio)
- `POST /api/v1/notifications/{id}/read` — Marcar como leída (propio)
