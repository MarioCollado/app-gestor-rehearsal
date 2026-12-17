# Gestor de Ensayos Musicales

Aplicación móvil para organizar grupos musicales, gestionar la disponibilidad de sus integrantes y coordinar ensayos. El diseño definitivo de referencia (v3) se encuentra en [DOC.txt](DOC.txt).

> **Estado actual:** Hito 1 — Infraestructura y estructura inicial del proyecto.

---

## 1. Estructura del repositorio

```text
app-gestor-rehearsal/
├── .env.example             # Variables de entorno de ejemplo (sin credenciales reales)
├── .gitignore
├── README.md
├── DOC.txt                  # Documento de diseño definitivo v3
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

> **Nota sobre el puerto 8080 en Windows:** si el puerto `8080` está ocupado por otro servicio de Windows, puedes cambiar `SERVER_PORT` en `.env` (por ejemplo `SERVER_PORT=8082`) o pasar `-Dspring-boot.run.arguments=--server.port=8082`.

Comprobación rápida:
- Health check: `http://localhost:8080/api/v1/health`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

### Ejecutar pruebas (Testcontainers + gestión de RAM)

En equipos con **8 GB de RAM**, detén el contenedor de PostgreSQL de desarrollo antes de lanzar las pruebas para evitar mantener dos instancias de PostgreSQL simultáneas en memoria:

```powershell
docker compose -f docker/docker-compose.yml stop
cd backend
.\mvnw.cmd test
```

Testcontainers levantará un contenedor efímero de `postgres:17-alpine`, aplicará Flyway (`V1__init.sql`), ejecutará las pruebas y lo destruirá al finalizar.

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
- `npm run format:check` — Comprobación de formato con Prettier.
- `npm run format` — Formatear archivos con Prettier.

> **Nota para pruebas futuras en dispositivo físico Android:** desde un teléfono, `localhost` apunta al propio teléfono, no al PC. En fases posteriores se configurará la IP local del PC (`EXPO_PUBLIC_API_URL`) o `adb reverse`.
