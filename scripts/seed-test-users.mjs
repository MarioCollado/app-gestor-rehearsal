// Crea cuentas ficticias y datos de prueba en el backend LOCAL, recorriendo la API real.
// Uso (Node 18+):  node scripts/seed-test-users.mjs
// Variables opcionales:
//   API_URL       por defecto http://localhost:8082 (solo localhost; otra URL exige ALLOW_REMOTE=1)
//   TEST_USERS    número de cuentas (por defecto 6)
//   STRESS_SLOTS  si > 0, prueba cuántas franjas acepta un mismo día y de disponibilidad
// Las cuentas son de prueba: contraseñas sencillas y solo para localhost.
// Se imprimen en tu terminal y se guardan en tu carpeta personal, fuera del repositorio.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const API = (process.env.API_URL ?? 'http://localhost:8082').replace(/\/$/, '');
const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(API);
if (!isLocal && process.env.ALLOW_REMOTE !== '1') {
  console.error('Solo se permite localhost. Para otra URL define ALLOW_REMOTE=1 (nunca contra producción).');
  process.exit(1);
}

const USERS = Number(process.env.TEST_USERS ?? 6);
const STRESS_SLOTS = Number(process.env.STRESS_SLOTS ?? 0);
const RUN = Date.now().toString(36);
// Las contraseñas son fijas (Prueba<n>2026) y los correos prueba<n>@test.local, para escribirlos en el móvil.
const NAMES = ['Lucía', 'Marcos', 'Ana', 'Pablo', 'Irene', 'Diego', 'Sara', 'Hugo', 'Nora', 'Álvaro'];
const INSTRUMENTS = ['VOICE', 'GUITAR_ELECTRIC', 'BASS', 'DRUMS', 'KEYBOARD', 'SAXOPHONE'];

async function api(method, path, { token, body } = {}) {
  const res = await fetch(`${API}/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status} ${data?.detail ?? data?.title ?? ''}`.trim());
  }
  return data;
}

const rnd = (n) => Math.floor(Math.random() * n);
const pickOne = (arr) => arr[rnd(arr.length)];
const password = () => randomBytes(12).toString('base64url');

/** Fecha futura en hora local, devuelta como ISO (la app trabaja en UTC internamente). */
function at(daysAhead, hour, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Intervalos aleatorios no solapados, en minutos del día y múltiplos de 15. */
function randomIntervals(count) {
  const slots = [];
  let cursor = 8 * 60;
  for (let i = 0; i < count && cursor < 22 * 60; i++) {
    const start = cursor + rnd(4) * 15;
    const end = Math.min(start + (2 + rnd(4)) * 60, 1440);
    if (end - start < 60) break;
    slots.push({ startMinute: start, endMinute: end });
    cursor = end + 60;
  }
  return slots;
}

const log = (...args) => console.log(...args);
const report = { accounts: 0, bands: 0, rehearsals: 0, responses: 0, rules: 0, errors: [] };

async function main() {
  log(`Backend: ${API}   Run: ${RUN}   Cuentas: ${USERS}`);

  // 1. Cuentas con perfil e instrumentos
  const accounts = [];
  for (let i = 0; i < USERS; i++) {
    // Correo y contraseña fáciles de escribir en el móvil: prueba1@test.local / Prueba12026
    const email = `prueba${i + 1}@test.local`;
    const pass = `Prueba${i + 1}2026`;
    const name = `${NAMES[i % NAMES.length]} (prueba)`;
    let auth;
    try {
      auth = await api('POST', '/auth/register', {
        body: { email, password: pass, displayName: name, timezone: 'Europe/Madrid' },
      });
    } catch (err) {
      // Ya existe de una ejecución anterior: entramos con la misma contraseña.
      if (!String(err.message).includes('409')) throw err;
      auth = await api('POST', '/auth/login', { body: { email, password: pass } });
    }
    const token = auth.accessToken;
    const userId = auth.user.id;
    const instruments = [pickOne(INSTRUMENTS), pickOne(INSTRUMENTS)].filter((v, idx, arr) => arr.indexOf(v) === idx);
    await api('PUT', '/users/me/instruments', { token, body: { instruments } });
    accounts.push({ email, password: pass, name, token, userId });
    report.accounts++;
  }
  const [owner, ...others] = accounts;

  // 2. Grupo principal: todos entran por invitación (un código por persona)
  const bandA = await api('POST', '/bands', {
    token: owner.token,
    body: { name: `Grupo pruebas ${RUN}`, timezone: 'Europe/Madrid' },
  });
  report.bands++;
  for (const member of others) {
    const invite = await api('POST', `/bands/${bandA.id}/invitations`, { token: owner.token });
    await api('POST', '/invitations/redeem', { token: member.token, body: { code: invite.code } });
  }

  // 3. Amistades: solicitudes aceptadas y una pendiente
  const pairs = [[0, 1], [2, 3]];
  for (const [a, b] of pairs) {
    if (accounts[b]) {
      await api('PUT', `/friends/${accounts[b].userId}`, { token: accounts[a].token });
      await api('POST', `/friends/${accounts[a].userId}/accept`, { token: accounts[b].token });
    }
  }
  if (accounts[4]) {
    await api('PUT', `/friends/${accounts[4].userId}`, { token: accounts[0].token }); // queda pendiente
  }

  // 4. Segundo grupo creado con un amigo invitado (debe aceptar)
  if (others[0]) {
    const bandB = await api('POST', '/bands', {
      token: owner.token,
      body: { name: `Grupo con amigo ${RUN}`, timezone: 'Europe/Madrid', friendIds: [others[0].userId] },
    });
    report.bands++;
    await api('POST', `/band-offers/${bandB.id}/accept`, { token: others[0].token });
  }

  // 5. Ensayos: tres días, dos franjas el mismo día
  const rehearsalDays = [2, 5, 9];
  for (const day of rehearsalDays) {
    for (const [h1, h2] of [[14, 16], [19, 21]]) {
      const created = await api('POST', `/bands/${bandA.id}/rehearsals`, {
        token: owner.token,
        body: { startsAt: at(day, h1), endsAt: at(day, h2), location: 'Local de pruebas', description: 'Datos de prueba' },
      });
      report.rehearsals++;
      for (const member of others) {
        const status = pickOne(['ACCEPTED', 'ACCEPTED', 'DECLINED']);
        await api('PUT', `/rehearsals/${created.id}/responses/me`, { token: member.token, body: { status } });
        report.responses++;
      }
    }
  }

  // 6. Disponibilidad semanal distinta por persona
  for (const account of accounts) {
    for (let dow = 1; dow <= 7; dow++) { // 1 = lunes, 7 = domingo
      const roll = rnd(10);
      if (roll < 2) {
        await api('PUT', `/availability/rules/${dow}`, { token: account.token, body: { mode: 'ALL_DAY', intervals: [] } });
      } else if (roll < 4) {
        await api('PUT', `/availability/rules/${dow}`, { token: account.token, body: { mode: 'UNAVAILABLE', intervals: [] } });
      } else {
        await api('PUT', `/availability/rules/${dow}`, {
          token: account.token,
          body: { mode: 'INTERVALS', intervals: randomIntervals(1 + rnd(3)) },
        });
      }
      report.rules++;
    }
  }

  // 7. Prueba de carga: cuántas franjas acepta un mismo día (opcional)
  const stress = { rehearsalSlotsOk: 0, rehearsalSlotsRejected: 0, availabilityOk: null };
  if (STRESS_SLOTS > 0) {
    for (let i = 0; i < STRESS_SLOTS; i++) {
      const startHour = 8 + i;
      try {
        await api('POST', `/bands/${bandA.id}/rehearsals`, {
          token: owner.token,
          body: { startsAt: at(14, startHour), endsAt: at(14, startHour, 45), location: 'Prueba de carga' },
        });
        stress.rehearsalSlotsOk++;
      } catch (err) {
        stress.rehearsalSlotsRejected++;
        report.errors.push(`Franja ${i + 1}: ${err.message}`);
      }
    }
    try {
      await api('PUT', '/availability/rules/7', {
        token: accounts[1].token,
        body: { mode: 'INTERVALS', intervals: randomIntervals(STRESS_SLOTS) },
      });
      stress.availabilityOk = true;
    } catch (err) {
      stress.availabilityOk = false;
      report.errors.push(`Disponibilidad con ${STRESS_SLOTS} franjas: ${err.message}`);
    }
  }

  // 8. Resumen y credenciales (solo en tu terminal y en tu carpeta personal)
  const file = join(homedir(), `rehearsals-test-accounts-${RUN}.json`);
  writeFileSync(
    file,
    JSON.stringify(
      accounts.map(({ email, password: pass, name }) => ({ name, email, password: pass })),
      null,
      2,
    ),
    { mode: 0o600 },
  );
  log('\nResumen:', JSON.stringify(report, null, 2));
  if (STRESS_SLOTS > 0) log('Prueba de carga:', JSON.stringify(stress, null, 2));
  log(`\nCuentas y contraseñas guardadas en: ${file}`);
  log('Grupo principal id:', bandA.id);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exitCode = 1;
});
