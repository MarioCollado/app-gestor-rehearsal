# Estado del Proyecto — Gestor de Ensayos Musicales

Rama de trabajo: `dev`. `main` no se toca sin autorización explícita.
Diseño de referencia: [DOC.txt](../DOC.txt) (**Diseño definitivo v3**). Reglas de arquitectura: [ARCHITECTURE_GUARDRAILS.md](ARCHITECTURE_GUARDRAILS.md).

## 0. Mensaje de estado (24/12/2026)

- **Funcional:** grupos, amigos con aceptación, invitaciones por código y QR, disponibilidad con colores por día, sugerencias para agendar (bloques de 4 h, horario 09:00–22:00), prioridad por grupo con aviso de choques, color compartido por grupo (elegido al crear y cambiable por OWNER/ADMIN), notificaciones, recuperación de contraseña y borrado de cuenta.
- **Verificado:** backend con 43 pruebas en verde en Windows (incluidas las de Testcontainers). Móvil con 20 pruebas de Jest en verde y comprobaciones de tipos y lint.
- **En curso:** pulido de estilos. El tema oscuro con halos y colores de grupo está aplicado a tokens y a las pantallas; faltan efectos de brillo y fundidos, y revisar en dispositivo el destello blanco al cambiar de pantalla (la ventana nativa ya sigue el tema de la app).
- **Pendiente de decisión:** si el color de cada grupo es compartido por todos sus miembros (requiere campo en backend) o personal.
- **Pendiente de despliegue:** el móvil sigue apuntando a `localhost`. Falta desplegar backend y base de datos para la beta.
- **Git:** trabajo en `dev`. `main` **no** se ha actualizado; requiere autorización explícita.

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
| Amigos con aceptación (solicitud PENDING → ACCEPTED; solicitud recíproca acepta sola) | Hecho (V9, V10; solo se pide a quien comparte grupo activo) | Hecho (pantalla "Amigos", ver perfil de miembro) | Pendiente en móvil |
| Invitar amigos al crear grupo y añadirlos después (+ en miembros, solo OWNER/ADMIN) | Hecho (estado INVITED; hay que aceptar) | Hecho (aceptar/rechazar en "Mis grupos") | Pendiente en móvil |
| Invitación por QR (mostrar y escanear código de 16 caracteres) | Sin cambios (usa códigos de invitación) | Hecho (`react-native-qrcode-svg`, `expo-camera`) | Pendiente en móvil |
| Etiquetas de instrumentos y fotos ampliables al pulsar | Sin cambios | Hecho | Pendiente en móvil |
| Recuperación de contraseña por código (15 min, 5 intentos) | Hecho (V12; SMTP fuera de `local`, log del código en `local`) | Hecho (pantallas de recuperación) | Pendiente en móvil |
| Eliminar cuenta (anonimiza datos, bloquea si es OWNER de grupo activo) | Hecho | Hecho (pantalla "Eliminar cuenta") | Pendiente en móvil |
| Sugerencias para agendar (franjas comunes de los que han declarado) | Hecho (`GET .../availability/matches` resta ensayos ya agendados) | Hecho (tarjeta en "Agendar un ensayo") | Pendiente en móvil |
| Colores por día en "Mi disponibilidad" (libre, parcial, ocupado, sin declarar) | Hecho (`GET /api/v1/availability/days`) | Hecho (franja de 14 días en Mi perfil) | Pendiente en móvil |
| Notificaciones de amistad e invitaciones a grupo (V13) | Hecho (FRIEND_REQUEST, FRIEND_ACCEPTED, BAND_INVITATION) | Hecho (pantalla "Notificaciones") | Pendiente en móvil |
| Color compartido por grupo (V15, `PUT /api/v1/bands/{id}/color`) | Hecho | Hecho (selector al crear y en la pantalla del grupo, solo OWNER/ADMIN) | Pendiente de probar en dispositivo |
| Script de cuentas de prueba (solo `localhost`, contraseñas en la terminal) | Sin cambios (`scripts/seed-test-users.mjs`) | n/a | Pendiente de ejecutar |

**Verificado:** `.\mvnw.cmd clean test` en Windows (23/12/2026): BUILD SUCCESS, 29 tests, 0 fallos, migraciones V1–V15 aplicadas (la V15 aún no está verificada con Maven), Testcontainers PostgreSQL 17 operativo con Docker Desktop de 4 GB.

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
- **Memoria de Docker Desktop:** con 1,9 GB los tests de Testcontainers (PostgreSQL 17) no arrancan. Con `memory=4GB` en `%USERPROFILE%\.wslconfig` y `wsl --shutdown` se ejecutan bien. No añadir esperas ni desactivar tests.
- **Avatar:** la corrección de subida de foto (`apiClient.put`) está pendiente de confirmar en dispositivo.
- **Sin notificaciones push:** solo dentro de la app.

## 5. Próximas tareas

1. **Verificación en Windows:** `git pull origin dev`, `node scripts/seed-test-users.mjs` y después probar con dos cuentas amistades, invitaciones, QR, sugerencias, colores de disponibilidad y notificaciones.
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
| `7b3702d` | Color compartido por grupo (V15) |
| `226f0f4` | Móvil: foto, edad y género en Mi perfil |
| `b3f1d46` | Móvil: pantalla de notificaciones y contador en inicio |
| `4bf2d6f` | Documentación de estado actualizada |
