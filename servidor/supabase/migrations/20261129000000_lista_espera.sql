-- Lista de espera del sitio: correos de quienes piden el aviso de lanzamiento.
-- Nadie la lee ni la escribe desde afuera: solo la función "lista-espera" del servidor.

create table public.lista_espera (
  correo text primary key check (char_length(correo) <= 254),
  origen text,                                  -- de dónde vino (por ejemplo 'sitio', 'instagram')
  creado timestamptz not null default now()
);

alter table public.lista_espera enable row level security;
grant all on public.lista_espera to service_role;
