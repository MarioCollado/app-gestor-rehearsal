# Estado del Proyecto — Gestor de Ensayos Musicales

## 1. Fase actual

- **Fase actual:** Fase 1 — Infraestructura y estructura inicial del proyecto (**Hito 1**, cierre de correcciones de auditoría).
- **Hitos completados:**
  - Hito 1 base: estructura monorepo (`backend/`, `mobile/`, `docker/`, `docs/`), PostgreSQL 17 en Docker Compose, Spring Boot 4.2.0 + Flyway `V1__init.sql` (`SELECT 1;`), endpoint `/api/v1/health`, `GlobalExceptionHandler` (`ProblemDetail`), Expo SDK 58 con Expo Router, TanStack Query y Axios.

## 2. Tecnologías y versiones aprobadas

| Área | Tecnología y versión |
|---|---|
| Backend | Java 21 LTS (`Eclipse Temurin 21.0.13`), Spring Boot `4.2.0`, Maven Wrapper `3.10.2` |
| Migraciones y BD | PostgreSQL `17` (`postgres:17-alpine`), Flyway `12.11.0` (`spring-boot-starter-flyway` + `flyway-database-postgresql`) |
| Documentación API | `springdoc-openapi-starter-webmvc-ui` `3.3.0` |
| Pruebas Backend | JUnit 5, Mockito, Spring Boot Test, Testcontainers `2.0.5` (`testcontainers-postgresql`, `testcontainers-junit-jupiter`) |
| Móvil | Expo SDK `58` (`~58.1.4`), React Native `0.88.2`, React `19.3.0`, Expo Router `~58.1.1`, TypeScript `~6.0.3`, TanStack Query `^5.108.7`, Axios `^1.22.0` |

## 3. Decisiones cerradas

Todas las decisiones arquitectónicas y de negocio están definidas en [DOC.txt](../DOC.txt) (**Diseño definitivo v3**), incluyendo las dos decisiones finales cerradas:
1. Modificar fecha u hora de un ensayo `CONFIRMED` reinicia todas las respuestas a `PENDING` (incluido el creador), mantiene la fotografía original de participantes y devuelve el ensayo a `PROPOSED`.
2. Si un miembro abandona o es expulsado del grupo, sus respuestas en ensayos `PROPOSED` se marcan con `removed_at` y, si todas las respuestas activas restantes son `ACCEPTED`, el ensayo pasa automáticamente a `CONFIRMED`.

## 4. Problemas conocidos

- **Puerto `8080` en Windows:** en el equipo local de desarrollo el puerto `8080` puede estar ocupado por un proceso del sistema (`svchost`, PID `5192` observado); en ese caso el perfil `local` debe arrancarse en otro puerto mediante `SERVER_PORT` en `.env` o `--server.port=8082`.
- **Memoria (8 GB RAM):** antes de ejecutar `.\mvnw.cmd test` con Testcontainers, detener el contenedor de desarrollo `rehearsals-postgres` para no mantener dos instancias PostgreSQL simultáneas.
- **Springdoc 3.3.0:** verificado en documentación oficial como compatible con Spring Boot `4.2.0` (pendiente de confirmación final del usuario en el PASO 9).

## 5. Próximas tareas (Fase 2 — Autenticación y usuarios)

- Añadir `spring-boot-starter-security`, `spring-boot-starter-data-jpa` y `spring-boot-starter-validation`.
- Crear migraciones Flyway para `users` y `refresh_tokens`.
- Implementar registro, login, JWT de acceso (15 min), rotación de refresh tokens por familia y `GET/PATCH /api/v1/users/me` con confirmación de cambio de zona horaria.
- Implementar flujo de autenticación y almacenamiento en `Expo SecureStore` en `mobile/`.
