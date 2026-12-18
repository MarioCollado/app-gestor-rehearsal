# Estado del Proyecto — Gestor de Ensayos Musicales

## 1. Fase actual

- **Fase actual:** Fase 2A — Backend de autenticación y usuarios (rama `dev`).
- **Hitos completados:**
  - Hito 1: estructura monorepo (`backend/`, `mobile/`, `docker/`, `docs/`), PostgreSQL 17 en Docker Compose, Spring Boot 4.2.0 + Flyway `V1__init.sql`, endpoint `/api/v1/health`, `GlobalExceptionHandler` (`ProblemDetail`), Expo SDK 58 con Expo Router, TanStack Query y Axios.
  - Correcciones de auditoría: Java 21 como versión objetivo (commit `6cfc826`), handlers de error y salud reforzados, guardrails y estado del proyecto.
  - Fase 2A (backend), en `main` desde el commit `bdd4c12`:
    - Migración `V2__auth_and_users.sql`: tablas `users` y `refresh_tokens`.
    - Registro, login, refresh con rotación de un solo uso y revocación de familia ante reutilización, logout.
    - `GET` y `PATCH /api/v1/users/me`, con validación IANA y contrato de confirmación de cambio de zona horaria.
    - Seguridad stateless con JWT Bearer, `401` y `403` en `application/problem+json`.
    - Hash de contraseñas con Argon2id.
    - Verificación: suite completa de backend (16 tests) en verde en tres ejecuciones consecutivas con JDK 21 y Testcontainers.

## 2. Tecnologías y versiones aprobadas

| Área | Tecnología y versión |
|---|---|
| Backend | Java 21 LTS (`Eclipse Temurin 21.0.13`), Spring Boot `4.2.0`, Maven Wrapper `3.10.2` |
| Migraciones y BD | PostgreSQL `17` (`postgres:17-alpine`), Flyway `12.11.0` (`spring-boot-starter-flyway` + `flyway-database-postgresql`) |
| Seguridad (Fase 2A) | `spring-boot-starter-security`, `jjwt` `0.13.0` (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`), `bcprov-jdk18on` `1.87` (requerido por Argon2 de Spring Security) |
| Persistencia (Fase 2A) | `spring-boot-starter-data-jpa` (Hibernate `7.4.15.Final`), `spring-boot-starter-validation` |
| Documentación API | `springdoc-openapi-starter-webmvc-ui` `3.3.0` |
| Pruebas Backend | JUnit 5, Mockito, Spring Boot Test, `spring-security-test`, Testcontainers `2.0.5` (`testcontainers-postgresql`, `testcontainers-junit-jupiter`) |
| Móvil | Expo SDK `58` (`~58.1.4`), React Native `0.88.2`, React `19.3.0`, Expo Router `~58.1.1`, TypeScript `~6.0.3`, TanStack Query `^5.108.7`, Axios `^1.22.0` |

Las versiones de jjwt y BouncyCastle existen en Maven Central. No aparecen etiquetadas como "latest" en las páginas consultadas.

## 3. Decisiones cerradas

Todas las decisiones arquitectónicas y de negocio están definidas en [DOC.txt](../DOC.txt) (**Diseño definitivo v3**), incluyendo las dos decisiones finales cerradas:
1. Modificar fecha u hora de un ensayo `CONFIRMED` reinicia todas las respuestas a `PENDING` (incluido el creador), mantiene la fotografía original de participantes y devuelve el ensayo a `PROPOSED`.
2. Si un miembro abandona o es expulsado del grupo, sus respuestas en ensayos `PROPOSED` se marcan con `removed_at` y, si todas las respuestas activas restantes son `ACCEPTED`, el ensayo pasa automáticamente a `CONFIRMED`.

Decisiones de la fase 2A:
- `POST /api/v1/auth/register` devuelve `201` con `accessToken`, `refreshToken`, `expiresIn` y `user`.
- Email duplicado: `409 EMAIL_ALREADY_EXISTS` (aceptado para la v1; se revisará al añadir la verificación de email).
- Hash de contraseñas: Argon2id. Parámetros de producción en `application.yml`; parámetros ligeros solo en `application-test.yml`.
- Access token de 15 minutos. Refresh token opaco de 32 bytes, guardado solo como hash SHA-256, con rotación de un solo uso.
- Cambio de zona horaria: el contrato `409 TIMEZONE_CHANGE_NOT_ACKNOWLEDGED` existe, pero el impacto siempre es cero hasta la fase 4 (disponibilidad).

## 4. Problemas conocidos

- **Fallo intermitente de Flyway en Testcontainers (auditoría, Problema 2):** el fallo original (cero migraciones aplicadas con Java 21) **no está identificado**. No se ha reproducido en las tres ejecuciones consecutivas de la suite completa posteriores a la fase 2A. No está resuelto por causa conocida; queda como vigilancia.
- **Pruebas de concurrencia pendientes:** no hay tests automáticos para registro simultáneo con el mismo email ni para refresh simultáneo con el mismo token. Las correcciones (`saveAndFlush` con captura de `DataIntegrityViolationException` y `UPDATE` condicional en la rotación) están aplicadas pero sin cobertura específica.
- **Límite entre módulos:** `AuthService` usa `UserRepository` directamente. El diseño dice que un módulo solo usa servicios de otro. Pendiente de decisión.
- **Enumeración por tiempo en el login:** si el email no existe, la respuesta llega sin calcular un hash. Riesgo bajo, pendiente de mitigación.
- **Contraseña generada en el log:** Spring imprime una contraseña aleatoria porque no hay `UserDetailsService` configurado. No se usa con JWT, pero genera ruido en el arranque.
- **Swagger y api-docs:** activos en `local` y `test`. Desactivados en `prod` (`application-prod.yml`).
- **Puerto `8080` en Windows:** en el equipo local puede estar ocupado por un proceso del sistema. Usar `SERVER_PORT` en `.env` o `--server.port=8082`.
- **Memoria (8 GB RAM):** antes de `.\mvnw.cmd test` con Testcontainers, detener el contenedor `rehearsals-postgres`.
- **Springdoc 3.3.0:** compatibilidad con Spring Boot `4.2.0` verificada en documentación, pendiente de confirmación final del usuario.

## 5. Próximas tareas

1. Añadir tests de concurrencia para registro y rotación de refresh.
2. Decidir y aplicar el límite entre `auth` y `users`.
3. Mitigar la enumeración por tiempo en el login y configurar el `UserDetailsService` para eliminar el aviso de contraseña generada.
4. Fase 2B (móvil): pantallas de registro, login y perfil; almacenamiento del refresh token en Expo SecureStore; cliente Axios con cabecera `Authorization` y renovación ante `401`.

## 6. Funcionalidades que todavía no deben implementarse

- Ningún código de las fases 3 a 10 (grupos, invitaciones, disponibilidad, coincidencias, ensayos, calendario, notificaciones, CI/CD).
- Verificación de email y recuperación de contraseña (antes de publicar, fuera de la v1).
- Notificaciones push.


## Fase 3A — grupos e invitaciones (en curso)

Implementado en backend y móvil (rama `dev`):

- Migración `V3__bands_and_invitations.sql`: `bands`, `band_members` (roles OWNER/ADMIN/MEMBER, un solo OWNER activo por grupo), `invitations` (código guardado como SHA-256, caducidad 7 días, máximo 20 pendientes por grupo).
- Endpoints: `POST/GET /api/v1/bands`, `GET /api/v1/bands/{id}`, `GET /api/v1/bands/{id}/members`, `POST /api/v1/bands/{id}/leave`, `POST /api/v1/bands/{id}/invitations`, `POST /api/v1/invitations/accept`.
- Canje de invitación: comprobación de membresía antes de consumir y consumo atómico (`UPDATE ... WHERE status = PENDING AND expires_at > now`).
- No miembros reciben 404 `BAND_NOT_FOUND`; acciones de admin sin rol suficiente reciben 403 `FORBIDDEN_ROLE`.
- Móvil: lista de grupos, crear, unirse con código, detalle con miembros, generación y compartir de invitación, salir del grupo.

Pendiente en 3B: editar grupo, expulsar miembros, cambiar roles, transferir propiedad, y tests de concurrencia del canje.

Verificación: `tsc`, `eslint` y `prettier` en móvil OK. Backend no compilado en el sandbox (sin acceso a Maven Central); requiere `.\mvnw.cmd clean test` en Windows.
