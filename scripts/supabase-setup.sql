-- Preparación del esquema en Supabase (ejecutar una sola vez en el SQL Editor).
-- Flyway crea las tablas al arrancar el backend; este script solo crea el esquema
-- dedicado. Usar un esquema distinto de "public" evita que la API automática de
-- Supabase (PostgREST) exponga las tablas de la app.

CREATE SCHEMA IF NOT EXISTS rehearsals;

-- Por seguridad, anon y authenticated no pueden ver ni tocar el esquema.
REVOKE ALL ON SCHEMA rehearsals FROM anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA rehearsals FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA rehearsals REVOKE ALL ON TABLES FROM anon, authenticated;
