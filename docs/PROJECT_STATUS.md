# Estado del Proyecto — Gestor de Ensayos Musicales

Rama de trabajo: `dev`. `main` no se toca sin autorización explícita.
Diseño de referencia: [DOC.txt](../DOC.txt) (**Diseño definitivo v3**). Reglas de arquitectura: [ARCHITECTURE_GUARDRAILS.md](ARCHITECTURE_GUARDRAILS.md).

## 1. Estado actual

| Bloque | Backend | Móvil | Verificación |
|---|---|---|---|
| Autenticación y usuarios (2A/2B) | Hecho | Hecho (registro, login, sesión con SecureStore) | Tests 16/16 en verde (×3). Móvil verificado por el usuario |
| Grupos e invitaciones (3A) | Hecho | Hecho | Móvil verificado por el usuario |
| Roles y gestión de miembros (3B) | Hecho | Hecho | Móvil verificado por el usuario |
| Disponibilidad y coincidencias (calendario, corte 1) | Hecho | Hecho (semana de disponibilidad, calendario del grupo) | Pendiente en móvil |
| Ensayos: proponer, responder, cancelar, modificar (If-Match) | Hecho | Hecho (proponer, responder, cancelar, modificar) | Pendiente en móvil |
| Ensayos confirmados resaltados en el calendario del grupo | Sin cambios (usa `GET .../rehearsals`) | Hecho | Pendiente en móvil |
| Calendario personal (ensayos de todos mis grupos) | Hecho (`GET /api/v1/me/rehearsals`) | Hecho (pantalla "Mi calendario") | Pendiente en móvil |
| Notificaciones de ensayos (lectura y marcar como leída) | Hecho (V6) | Hecho (pantalla "Notificaciones", contador en inicio) | Pendiente en móvil |
| Cambio de zona horaria con confirmación (diseño 3.4) | Hecho (impacto real: reglas y excepciones en modo INTERVALS) | Hecho (pantalla "Mi perfil") | Pendiente en móvil |
| Perfil: foto, fecha de nacimiento (edad) y género (V7) | Hecho (foto en BD, JPEG/PNG de hasta 2 MB) | Hecho (foto con expo-image-picker, edad, género) | Pendiente en móvil |

**Importante:** el backend de los bloques de disponibilidad, ensayos, calendario personal y notificaciones se ha escrito sin compilar con Maven en el sandbox (sin acceso a Maven Central ni a Docker). Antes de dar nada por cerrado hay que ejecutar `.\mvnw.cmd clean spring-boot:run "-Dspring-boot.run.profiles=local"` en Windows y comprobar que las migraciones V4, V5 y V6 se aplican.

## 2. Tecnologías y versiones

| Área | Tecnología y versión |
|---|---|
| Backend | Java 21 LTS, Spring Boot `4.2.0`, Maven Wrapper `3.10.2` |
| Migraciones y BD | PostgreSQL `17` (`postgres:17-alpine`), Flyway `12.11.0` |
| Seguridad | Spring Security (JWT Bearer stateless), `jjwt` `0.13.0`, BouncyCastle `1.87` (Argon2id) |
| Persistencia | Spring Data JPA (Hibernate `7.4.15.Final`), `ddl-auto: validate` |
| Documentación API | `springdoc-openapi` `3.3.0` (desactivado en `prod`) |
| Pruebas backend | JUnit 5, Mockito, Spring Boot Test, Testcontainers `2.0.5` |
| Móvil | Expo SDK `58`, React Native `0.88.2`, **React `19.3.1` (fijo: `react-dom` lo exige)**, Expo Router `~58.1.1`, TypeScript, TanStack Query, Axios, React Hook Form + Zod, SecureStore |

## 3. Decisiones cerradas

Todas las decisiones de diseño están en [DOC.txt](../DOC.txt). Las que se han tomado durante la implementación:

- Modificar fecha u hora de un ensayo `CONFIRMED` reinicia todas las respuestas a `PENDING` (incluido el creador), conserva la foto de participantes y devuelve el ensayo a `PROPOSED`.
- Si un miembro sale o es expulsado, sus respuestas en ensayos `PROPOSED` se marcan con `removed_at` y se recalcula el estado. Si todas las activas están `ACCEPTED`, pasa a `CONFIRMED`; si no quedan activas, se cancela.
- Modificación de ensayos: cabecera `If-Match` obligatoria con la versión (`428` si falta, `412 VERSION_MISMATCH` si ha cambiado). Solo modifican el creador, un ADMIN o el OWNER.
- Concurrencia de ensayos: bloqueo pesimista de la fila en responder, modificar y cancelar, más `@Version`.
- Invitaciones: código de 16 caracteres (~80 bits) guardado como SHA-256, caducidad 7 días, máximo 20 pendientes por grupo, canje atómico.
- Un solo OWNER activo por grupo (índice único parcial). La transferencia baja primero al OWNER anterior (`saveAndFlush`) y luego sube al nuevo.
- Disponibilidad: prioridad excepción > regla semanal > sin declarar. Franjas en minutos, múltiplos de 15. Horarios de DST resueltos en `AvailabilityCore` (hueco → instante de transición; solape → primer instante).
- Coincidencias: ventana de ±1 día por zona horaria de cada miembro, intersección solo entre quienes han declarado, duración mínima del grupo, rango máximo 90 días.
- Calendario personal y del grupo: las horas se muestran en la zona del dispositivo. El calendario personal envía esa zona al backend para agrupar los días igual.
- Notificaciones: se generan dentro de la misma transacción que el cambio. Tipos: `REHEARSAL_CONFIRMED`, `REHEARSAL_CANCELLED`, `REHEARSAL_MODIFIED`, `PARTICIPANT_LEFT`. No hay push (fase 8).
- Perfil: fecha de nacimiento (edad calculada en la zona del usuario, entre 13 y 120 años) y género `MALE`/`FEMALE`/`OTHER`. La foto se guarda en PostgreSQL (JPEG o PNG validados por cabecera, máximo 2 MB) y solo la ven el propio usuario y quienes comparten un grupo activo con él.
- Cambio de zona horaria: solo cuentan como impacto las reglas y excepciones en modo `INTERVALS`, porque sus franjas son horas locales. `ALL_DAY` y `UNAVAILABLE` se refieren a días locales y no cambian.
- Access token de 15 minutos; refresh token opaco con rotación de un solo uso y revocación de familia ante reutilización.

## 4. Problemas conocidos y pendientes

- **Verificación de Maven pendiente** para V4, V5 y V6 y para todo el código de ensayos y disponibilidad (ver sección 1).
- **Tests de concurrencia escritos, sin ejecutar:** registro simultáneo con el mismo email y rotación simultánea de refresh (`AuthConcurrencyIntegrationTest`). Requieren Testcontainers: ejecutar en Windows. Falta la respuesta concurrente a un ensayo.
- **Restricción de solapes de disponibilidad:** el servicio valida los solapes, pero falta la restricción `btree_gist` en BD.
- **Puerto 8080 en Windows** ocupado por un proceso del sistema. Backend local en `8082` con el perfil `local`. No liberar el puerto automáticamente.
- **Expo:** no aceptar "Fix dependencies" en `npx expo install --check` (baja React y deja `node_modules` roto).
- **npm audit:** 3 vulnerabilidades moderadas. No ejecutar `npm audit fix --force` sin aprobación.
- **Memoria (8 GB RAM):** detener `rehearsals-postgres` antes de `.\mvnw.cmd test` con Testcontainers.

## 5. Próximas tareas

1. **Verificación en Windows:** `git pull origin dev`, arrancar el backend (migra V4–V6), probar con dos cuentas el flujo completo de ensayos, calendario del grupo, calendario personal y notificaciones.
2. Corregir lo que aparezca en esa verificación.
3. Ejecutar `AuthConcurrencyIntegrationTest`, `AvailabilityTimezoneImpactProviderTest` y `AvatarServiceTest` y añadir el test de respuesta concurrente a un ensayo.
5. Actualizar la documentación de API si cambia algún contrato.
6. Merge `dev` → `main` cuando el usuario lo autorice.

## 6. Fuera de alcance por ahora

- Notificaciones push y tokens de dispositivo (fase 8).
- Verificación de email y recuperación de contraseña (antes de publicar).
- CI/CD.

## 7. Commits relevantes en `dev`

| Commit | Contenido |
|---|---|
| `938a87f` | PATCH de ensayo con `If-Match` |
| `4ac2bb7` | Notificaciones de ensayos (V6, endpoints) |
| `9d67a5f` | Notificación insertada sin SELECT previo (`Persistable`) |
| `c3db7e4` | Móvil: modificar ensayo con `If-Match` |
| `08771c9` | Backend: calendario personal de ensayos |
| `9afa4f6` | Móvil: ensayos confirmados resaltados y calendario personal |
| `259fd2a` | JWT con HS256 explícito y test de la cabecera |
| `5a356dd` | `canModify` en el detalle del ensayo |
| `018ae64` | Tests de DST y franjas en `AvailabilityCore` |
| `127c354` | Móvil: botón Modificar según `canModify` |
| `f359b8c` | Auth vía `UserService`, hash de relleno en login, sin contraseña generada, tests de concurrencia |
| `0de1768` | Cambio de zona con impacto real |
| `d037d66` | Móvil: pantalla Mi perfil con confirmación de zona |
| `54729ca` | Perfil: foto, fecha de nacimiento y género (V7) |
| `226f0f4` | Móvil: foto, edad y género en Mi perfil |
| `b3f1d46` | Móvil: pantalla de notificaciones y contador en inicio |
| `4bf2d6f` | Documentación de estado actualizada |
