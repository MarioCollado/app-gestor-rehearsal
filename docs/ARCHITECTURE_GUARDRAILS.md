# Reglas Permanentes de Arquitectura (Guardrails)

Estas 16 reglas rigen todo el desarrollo del proyecto **app-gestor-rehearsal** y no deben vulnerarse en ninguna fase:

1. **Fuente de verdad:** [DOC.txt](../DOC.txt) (Diseño definitivo v3) junto con las dos decisiones finales cerradas es la única fuente de verdad de modelo, reglas de negocio y contratos.
2. **Monolito modular:** mantener los 9 módulos (`common`, `auth`, `users`, `bands`, `invitations`, `availability`, `rehearsals`, `calendar`, `notifications`) sin introducir microservicios, Kubernetes, Nx ni Turborepo.
3. **Stack aprobado:** Java 21 LTS, Spring Boot 4.2.0, PostgreSQL 17, Flyway y Expo SDK 58; no actualizar versiones mayores/menores sin verificación y aprobación.
4. **Propiedad de la seguridad:** Spring Boot es el único responsable de autenticación, autorización y lógica de negocio; no usar Supabase Auth ni su API automática.
5. **Versionado de API:** todos los endpoints viven bajo `/api/v1`, en `camelCase`.
6. **Errores normalizados:** responder errores en formato `application/problem+json` (`ProblemDetail`) con un campo `code` estable y respetando el código HTTP semántico (400, 401, 403, 404, 405, 409, 415, 500).
7. **Esquema gestionado por Flyway:** prohibido modificar la base de datos manualmente o usar `ddl-auto` para generar esquema; todo cambio de esquema pasa por migraciones SQL versionadas.
8. **Convenciones de tipos en BD:** `UUID` v4 generado en aplicación, `TIMESTAMPTZ` para ensayos/auditoría, `VARCHAR` + `CHECK` para enums (sin enums nativos de PostgreSQL), `SMALLINT` en minutos (`0–1440`, múltiplos de 15) para disponibilidad y `DATE` local del usuario.
9. **Semántica de disponibilidad:** `excepción > regla semanal > UNKNOWN`; `UNAVAILABLE` cuenta como declarado; `UNKNOWN` nunca equivale a libre.
10. **Tratamiento conservador de DST:** huecos de primavera al instante de transición (descartando duración cero); horas ambiguas de otoño a la primera ocurrencia; duración mínima medida en tiempo real transcurrido.
11. **Separación en coincidencias:** `fullGroupMatch.available` nunca puede ser `true` si falta alguna declaración; `declaredOverlap` lleva siempre `scope: "DECLARED_MEMBERS"`.
12. **Concurrencia en ensayos:** bloqueo pesimista de fila en responder/modificar/cancelar y bloqueo optimista (`version` + `If-Match`).
13. **Decisiones finales inmutables:** modificar fecha/hora de un ensayo `CONFIRMED` reinicia todas las respuestas (incluido el creador), mantiene la fotografía y vuelve a `PROPOSED`; si un miembro sale/es expulsado y todas las respuestas restantes son `ACCEPTED`, pasa a `CONFIRMED`.
14. **Sin credenciales reales en Git:** `.env` nunca se versiona; `.env.example` y configuraciones solo contienen marcadores seguros.
15. **Pruebas verificables y honestas:** nunca desactivar Flyway ni simular pruebas para forzar un verde; el algoritmo temporal/coincidencias debe probarse sin depender del contexto Spring.
16. **Alcance incremental por hitos:** no adelantar funcionalidades de fases posteriores sin autorización explícita.
