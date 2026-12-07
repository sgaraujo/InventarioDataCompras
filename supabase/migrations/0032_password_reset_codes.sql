-- Tabla para el flujo de "olvidé mi contraseña": guarda el código de
-- verificación (hasheado, nunca en texto plano) que se envía por correo.
-- Sin ninguna policy de RLS -- ni anon ni usuarios logueados pueden leer o
-- escribir aquí directo. Solo las Edge Functions (service_role) la tocan.
create table public.password_reset_codes (
  id bigint generated always as identity primary key,
  email text not null,
  codigo_hash text not null,
  expira_en timestamptz not null,
  usado boolean not null default false,
  intentos int not null default 0,
  creado_en timestamptz not null default now()
);

alter table public.password_reset_codes enable row level security;

-- Para buscar rápido el código vigente de un correo.
create index password_reset_codes_email_idx on public.password_reset_codes (email, creado_en desc);
