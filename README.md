# Gestor de Ensayos Musicales

Aplicación móvil para organizar grupos musicales, gestionar la disponibilidad de sus integrantes y coordinar ensayos. El diseño definitivo de referencia (v3) se encuentra en [DOC.txt](DOC.txt).

> **Estado actual:** funcionalidades principales implementadas (grupos, amigos, invitaciones con QR, disponibilidad, sugerencias para agendar, prioridades entre grupos y notificaciones). En fase de pulido de diseño y pruebas con usuarios. Backend verificado con 43 pruebas en verde; el móvil tiene 20 pruebas unitarias. Detalle en [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

---

## 1. Estructura del repositorio

```text
app-gestor-rehearsal/
├── .env.example             # Variables de entorno de ejemplo (sin credenciales reales)
├── .gitignore
├── README.md
├── DOC.txt                  # Documento de diseño definitivo v3
├── scripts/
│   └── seed-test-users.mjs  # Cuentas de prueba (solo localhost; credenciales en tu terminal)
├── docker/
│   └── docker-compose.yml   # PostgreSQL 17 con volumen persistente
├── docs/
│   ├── architecture.md      # Arquitectura modular, reglas DST y roadmap
│   ├── database.md          # Modelo de datos de referencia
│   └── api.md               # Contratos REST /api/v1
├── backend/                 # Java 21 + Spring Boot 4.2.0 + Flyway + Maven Wrapper
└── mobile/                  # React Native + Expo SDK 58 + TypeScript + Expo Router
```

---

## 2. Requisitos previos (Windows)

- **Docker Desktop** con WSL2 habilitado.
- **Java JDK 21 LTS** (Eclipse Temurin 21) con `JAVA_HOME` configurado.
- **Node.js 22 LTS** y `npm`.
- **DBeaver** (opcional, para inspeccionar PostgreSQL).
- **Git**.

---

## 3. Configuración inicial

1. El archivo `.env` **debe existir** en la raíz del proyecto y contener la contraseña local real de PostgreSQL (copia `.env.example` a `.env` si aún no existe y ajusta `POSTGRES_PASSWORD`):

```powershell
Copy-Item .env.example .env
```

---

## 4. Base de datos local (PostgreSQL 17 en Docker)

Arrancar PostgreSQL:

```powershell
docker compose --env-file .env -f docker/docker-compose.yml up -d
```

Comprobar estado:

```powershell
docker compose --env-file .env -f docker/docker-compose.yml ps
```

Detener PostgreSQL (conservando los datos del volumen):

```powershell
docker compose -f docker/docker-compose.yml stop
```

### Conexión desde DBeaver

- **Host:** `localhost`
- **Puerto:** `5432`
- **Base de datos:** `rehearsals_db` (valor de `POSTGRES_DB` en `.env`)
- **Usuario:** `rehearsals_user` (valor de `POSTGRES_USER` en `.env`)
- **Contraseña:** valor de `POSTGRES_PASSWORD` en `.env`

---

## 5. Backend (Spring Boot 4.2.0)

### Arrancar en local

Con PostgreSQL levantado en Docker:

```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

> **Nota sobre el puerto 8080 en Windows:** si el puerto `8080` está ocupado por otro servicio de Windows (en este equipo lo está), usa `SERVER_PORT=8082` en `.env` o pasa `-Dspring-boot.run.arguments=--server.port=8082`. Las URLs de abajo y la app deben usar ese mismo puerto.

Comprobación rápida:
- Health check: `http://localhost:8080/api/v1/health`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### Ejecutar pruebas (Testcontainers)

```powershell
cd backend
.\mvnw.cmd clean test
```

Testcontainers levanta un PostgreSQL 17 efímero, aplica todas las migraciones Flyway (V1–V14), ejecuta las pruebas y lo destruye al terminar. Son 43 pruebas.

Para ejecutar solo algunas clases, entre comillas (PowerShell separa los argumentos por comas si no):

```powershell
.\mvnw.cmd test "-Dtest=MatchServiceSubtractTest,BandMemberPriorityTest"
```

> **Memoria de Docker Desktop:** con menos de 4 GB, el contenedor de PostgreSQL no arranca a tiempo y los tests de integración fallan por timeout. Asigna al menos 4 GB en `%USERPROFILE%\.wslconfig` (`[wsl2]` / `memory=4GB`), ejecuta `wsl --shutdown` y reinicia Docker Desktop. No añadas esperas ni desactives tests para compensarlo.

---

## 6. Aplicación móvil (Expo SDK 58)

Instalar dependencias (primera vez):

```powershell
cd mobile
npm install
```

Arrancar el servidor Metro:

```powershell
cd mobile
npx expo start
```

Comandos útiles en `mobile/`:

- `npm run typecheck` — Verificación de tipos TypeScript (`tsc --noEmit`).
- `npm run lint` — Análisis estático con ESLint.
- `npm test` — Pruebas unitarias con Jest (sugerencias, contraste y colores de grupo).
- `npm run format:check` — Comprobación de formato con Prettier.
- `npm run format` — Formatear archivos con Prettier.

> **Dependencias:** no ejecutes `npm audit fix --force` (bajaría Expo a una versión anterior) ni aceptes "Fix dependencies" de `expo install --check`. Las vulnerabilidades pendientes son de herramientas de build y de la librería del QR; se revisan periódicamente.

> **Nota para pruebas futuras en dispositivo físico Android:** desde un teléfono, `localhost` apunta al propio teléfono, no al PC. En fases posteriores se configurará la IP local del PC (`EXPO_PUBLIC_API_URL`) o `adb reverse`.

---

## 7. Cuentas de prueba (solo local)

Con el backend en marcha en `localhost`:

```powershell
node scripts/seed-test-users.mjs
```

- Crea usuarios ficticios (`prueba<n>@test.local`), grupos, amistades, ensayos y disponibilidades de ejemplo.
- Solo acepta `localhost`; para otro host hace falta `ALLOW_REMOTE=1` de forma explícita.
- Las contraseñas se muestran en tu terminal y se guardan en un fichero de tu carpeta personal (permisos 0600). **Nunca se escriben en el repositorio ni en el chat.**

---

## 8. Documentación de referencia

- [DOC.txt](DOC.txt): diseño definitivo v3.
- [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md): estado por bloque, pendientes y verificación.
- [docs/architecture.md](docs/architecture.md), [docs/database.md](docs/database.md), [docs/api.md](docs/api.md).

