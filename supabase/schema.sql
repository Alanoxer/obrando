-- =====================================================================
-- Obrando — esquema PostgreSQL para Supabase
-- Autenticación: Clerk (integración nativa con Supabase, el claim "sub"
-- del JWT es el ID de usuario de Clerk, por ejemplo "user_2abc...").
-- Ejecutar en el SQL Editor de Supabase, y luego seed.sql.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- 0. Funciones auxiliares
-- ---------------------------------------------------------------------

-- ID del usuario autenticado (Clerk). Es NULL si la petición es anónima.
create or replace function public.requesting_user_id()
returns text
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'sub', '')
$$;

create or replace function public.is_service_role()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'role', '') = 'service_role'
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- array_to_string() es STABLE, por eso no se puede usar en columnas generadas.
-- Este envoltorio es seguro marcarlo IMMUTABLE porque solo trabaja con text[].
create or replace function public.immutable_array_to_text(arr text[])
returns text
language sql
immutable
parallel safe
as $$
  select array_to_string(arr, ' ')
$$;

-- ---------------------------------------------------------------------
-- 1. Usuarios (espejo mínimo de Clerk, se sincroniza por webhook)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          text primary key,              -- ID de Clerk
  username    text,
  first_name  text,
  last_name   text,
  image_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. Catálogos: rubros y zonas
-- ---------------------------------------------------------------------
create table public.categories (
  id          smallint generated always as identity primary key,
  slug        text not null unique,
  name        text not null,
  group_name  text not null check (group_name in ('oficios', 'profesionales', 'empresas')),
  sort_order  smallint not null default 0,
  is_active   boolean not null default true
);

-- Jerarquía: país > provincia/jurisdicción > zona (barrio o partido).
-- Pensado para escalar a otros países sin cambiar el modelo.
create table public.zones (
  id            int generated always as identity primary key,
  slug          text not null unique,
  name          text not null,
  level         text not null check (level in ('country', 'province', 'area')),
  parent_id     int references public.zones (id),
  country_code  char(2) not null default 'AR'
);
create index zones_parent_idx on public.zones (parent_id);

-- ---------------------------------------------------------------------
-- 3. Datos de contacto (separados para poder restringir su visibilidad)
-- ---------------------------------------------------------------------
create table public.contact_details (
  owner_id    text primary key,
  phone       text check (phone ~ '^\+?[0-9]{8,15}$'),
  whatsapp    text check (whatsapp ~ '^\+?[0-9]{8,15}$'),
  email       text,
  website     text,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. Profesionales / contratistas (el "portafolio" público)
-- ---------------------------------------------------------------------
create table public.pro_profiles (
  id                uuid primary key default gen_random_uuid(),
  owner_id          text not null unique,    -- un perfil profesional por usuario
  slug              text not null unique,
  display_name      text not null check (char_length(display_name) between 2 and 100),
  kind              text not null default 'independiente' check (kind in ('independiente', 'empresa')),
  headline          text check (char_length(headline) <= 140),
  description       text check (char_length(description) <= 5000),
  years_experience  smallint check (years_experience between 0 and 70),
  team_size         smallint check (team_size between 1 and 10000),
  pricing_type      text not null default 'a_convenir'
                    check (pricing_type in ('a_convenir', 'por_hora', 'por_dia', 'por_m2', 'por_obra', 'desde')),
  price_from        numeric(12, 2) check (price_from >= 0),
  currency          char(3) not null default 'ARS',
  availability      text not null default 'consultar'
                    check (availability in ('inmediata', 'esta_semana', 'este_mes', 'consultar')),
  availability_note text check (char_length(availability_note) <= 200),
  free_quote        boolean not null default false,   -- presupuesto sin cargo
  emergency_service boolean not null default false,   -- urgencias 24 h
  main_zone_id      int references public.zones (id),
  avatar_url        text,
  cover_url         text,
  education         jsonb not null default '[]'::jsonb,
  status            text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  verified          boolean not null default false,   -- solo lo cambia el equipo de Obrando
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  search            tsvector generated always as (
    to_tsvector('spanish',
      coalesce(display_name, '') || ' ' || coalesce(headline, '') || ' ' || coalesce(description, ''))
  ) stored
);
create index pro_profiles_search_idx on public.pro_profiles using gin (search);
create index pro_profiles_status_idx on public.pro_profiles (status, created_at desc);
create index pro_profiles_zone_idx   on public.pro_profiles (main_zone_id);

create table public.pro_categories (
  pro_id       uuid not null references public.pro_profiles (id) on delete cascade,
  category_id  smallint not null references public.categories (id),
  is_primary   boolean not null default false,
  primary key (pro_id, category_id)
);
create index pro_categories_cat_idx on public.pro_categories (category_id);

-- Zonas donde el profesional acepta trabajar (cobertura)
create table public.pro_zones (
  pro_id   uuid not null references public.pro_profiles (id) on delete cascade,
  zone_id  int not null references public.zones (id),
  primary key (pro_id, zone_id)
);
create index pro_zones_zone_idx on public.pro_zones (zone_id);

-- ---------------------------------------------------------------------
-- 5. Candidatos (personas que buscan trabajo en construcción)
-- ---------------------------------------------------------------------
create table public.candidate_profiles (
  id                uuid primary key default gen_random_uuid(),
  owner_id          text not null unique,
  slug              text not null unique,
  display_name      text not null check (char_length(display_name) between 2 and 100),
  headline          text check (char_length(headline) <= 140),
  summary           text check (char_length(summary) <= 5000),    -- presentación
  years_experience  smallint check (years_experience between 0 and 70),
  experience        jsonb not null default '[]'::jsonb,           -- [{empresa, puesto, desde, hasta, descripcion}]
  education         jsonb not null default '[]'::jsonb,
  skills            text[] not null default '{}',
  availability      text not null default 'inmediata'
                    check (availability in ('inmediata', '2_semanas', '1_mes', 'empleado')),
  job_types         text[] not null default '{}',                 -- full-time, part-time, por_obra, freelance
  desired_pay_min   numeric(12, 2) check (desired_pay_min >= 0),
  pay_frequency     text check (pay_frequency in ('hora', 'dia', 'semana', 'quincena', 'mes', 'a_convenir')),
  has_own_tools     boolean not null default false,
  has_vehicle       boolean not null default false,
  can_travel        boolean not null default false,
  main_zone_id      int references public.zones (id),
  avatar_url        text,
  cv_path           text,                                         -- archivo PDF en bucket privado "cvs"
  status            text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  search            tsvector generated always as (
    to_tsvector('spanish',
      coalesce(display_name, '') || ' ' || coalesce(headline, '') || ' ' ||
      coalesce(summary, '') || ' ' || coalesce(public.immutable_array_to_text(skills), ''))
  ) stored
);
create index candidate_profiles_search_idx on public.candidate_profiles using gin (search);
create index candidate_profiles_status_idx on public.candidate_profiles (status, created_at desc);
create index candidate_profiles_zone_idx   on public.candidate_profiles (main_zone_id);

create table public.candidate_categories (
  candidate_id  uuid not null references public.candidate_profiles (id) on delete cascade,
  category_id   smallint not null references public.categories (id),
  is_primary    boolean not null default false,
  primary key (candidate_id, category_id)
);
create index candidate_categories_cat_idx on public.candidate_categories (category_id);

-- ---------------------------------------------------------------------
-- 6. Ofertas de empleo (publicadas por contratistas y empresas)
-- ---------------------------------------------------------------------
create table public.job_offers (
  id               uuid primary key default gen_random_uuid(),
  owner_id         text not null,
  slug             text not null unique,
  title            text not null check (char_length(title) between 5 and 120),
  description      text not null check (char_length(description) <= 5000),
  requirements     text check (char_length(requirements) <= 2000),
  category_id      smallint references public.categories (id),
  zone_id          int references public.zones (id),
  location_text    text check (char_length(location_text) <= 160),  -- referencia de la obra
  job_type         text not null default 'por_obra'
                   check (job_type in ('full-time', 'part-time', 'por_obra', 'freelance')),
  pay_min          numeric(12, 2) check (pay_min >= 0),
  pay_max          numeric(12, 2) check (pay_max >= 0),
  pay_frequency    text check (pay_frequency in ('hora', 'dia', 'semana', 'quincena', 'mes', 'a_convenir')),
  positions        smallint not null default 1 check (positions between 1 and 500),
  start_date       date,
  duration_text    text check (char_length(duration_text) <= 80),   -- "3 meses", "hasta terminar la obra"
  status           text not null default 'open' check (status in ('open', 'paused', 'closed')),
  expires_at       timestamptz default (now() + interval '45 days'),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (pay_max is null or pay_min is null or pay_max >= pay_min),
  search           tsvector generated always as (
    to_tsvector('spanish',
      coalesce(title, '') || ' ' || coalesce(description, '') || ' ' || coalesce(requirements, ''))
  ) stored
);
create index job_offers_search_idx on public.job_offers using gin (search);
create index job_offers_listing_idx on public.job_offers (status, category_id, zone_id, created_at desc);
create index job_offers_owner_idx   on public.job_offers (owner_id);

-- ---------------------------------------------------------------------
-- 7. Credenciales: matrículas, certificados, estudios, seguros
-- ---------------------------------------------------------------------
create table public.credentials (
  id             uuid primary key default gen_random_uuid(),
  owner_id       text not null,
  kind           text not null check (kind in ('matricula', 'certificado', 'estudio', 'seguro')),
  title          text not null check (char_length(title) <= 120),
  issuer         text check (char_length(issuer) <= 120),
  number         text check (char_length(number) <= 60),
  issued_year    smallint check (issued_year between 1950 and 2100),
  document_path  text,                       -- archivo en bucket privado "credentials"
  verified_at    timestamptz,                -- solo lo setea el equipo de Obrando
  created_at     timestamptz not null default now()
);
create index credentials_owner_idx on public.credentials (owner_id);

-- ---------------------------------------------------------------------
-- 8. Portafolio de trabajos (fotos de obras realizadas)
-- ---------------------------------------------------------------------
create table public.portfolio_items (
  id            uuid primary key default gen_random_uuid(),
  pro_id        uuid references public.pro_profiles (id) on delete cascade,
  candidate_id  uuid references public.candidate_profiles (id) on delete cascade,
  title         text not null check (char_length(title) <= 120),
  description   text check (char_length(description) <= 2000),
  completed_on  date,
  zone_id       int references public.zones (id),
  images        text[] not null default '{}' check (coalesce(array_length(images, 1), 0) <= 8),
  position      smallint not null default 0,
  created_at    timestamptz not null default now(),
  check (num_nonnulls(pro_id, candidate_id) = 1)
);
create index portfolio_pro_idx       on public.portfolio_items (pro_id, position);
create index portfolio_candidate_idx on public.portfolio_items (candidate_id, position);

-- ---------------------------------------------------------------------
-- 9. Mensajería y notificaciones
-- ---------------------------------------------------------------------
-- Una conversación cuelga de un perfil profesional, un candidato o una oferta.
-- initiator = quien escribe primero; owner = dueño de la publicación.
create table public.conversations (
  id               uuid primary key default gen_random_uuid(),
  subject_type     text not null check (subject_type in ('professional', 'candidate', 'job')),
  subject_id       uuid not null,
  initiator_id     text not null,
  owner_id         text not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  last_message_at  timestamptz,
  unique (subject_type, subject_id, initiator_id),
  check (initiator_id <> owner_id)
);
create index conversations_initiator_idx on public.conversations (initiator_id, updated_at desc);
create index conversations_owner_idx     on public.conversations (owner_id, updated_at desc);

create table public.messages (
  id               bigint generated always as identity primary key,
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  sender_id        text not null,
  body             text not null check (char_length(body) between 1 and 4000),
  kind             text not null default 'text' check (kind in ('text', 'system')),
  created_at       timestamptz not null default now(),
  read_at          timestamptz
);
create index messages_conv_idx   on public.messages (conversation_id, created_at);
create index messages_unread_idx on public.messages (conversation_id) where read_at is null;

create table public.notifications (
  id               bigint generated always as identity primary key,
  user_id          text not null,
  type             text not null default 'new_message',
  title            text not null,
  body             text,
  conversation_id  uuid references public.conversations (id) on delete cascade,
  created_at       timestamptz not null default now(),
  read_at          timestamptz
);
create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

-- ---------------------------------------------------------------------
-- 10. Favoritos y denuncias
-- ---------------------------------------------------------------------
create table public.favorites (
  user_id       text not null,
  subject_type  text not null check (subject_type in ('professional', 'candidate', 'job')),
  subject_id    uuid not null,
  created_at    timestamptz not null default now(),
  primary key (user_id, subject_type, subject_id)
);

create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   text not null,
  subject_type  text not null check (subject_type in ('professional', 'candidate', 'job', 'message')),
  subject_id    text not null,
  reason        text not null check (reason in ('spam', 'estafa', 'contenido_inapropiado', 'datos_falsos', 'otro')),
  details       text check (char_length(details) <= 1000),
  status        text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at    timestamptz not null default now()
);

-- Fase 2 (presupuestos): un cliente publica "necesito arreglar X" y los
-- profesionales responden. Se deja el diseño para más adelante:
--   quote_requests (id, owner_id, category_id, zone_id, description, images, status, created_at)
--   quote_responses (id, request_id, pro_id, message, estimated_price, created_at)

-- ---------------------------------------------------------------------
-- 11. Triggers
-- ---------------------------------------------------------------------

-- updated_at automático
do $$
declare t text;
begin
  foreach t in array array['profiles', 'contact_details', 'pro_profiles', 'candidate_profiles', 'job_offers']
  loop
    execute format(
      'create trigger trg_%1$s_updated before update on public.%1$I
         for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- Campos que solo puede tocar el equipo (service role)
create or replace function public.protect_pro_verified()
returns trigger
language plpgsql
as $$
begin
  if not public.is_service_role() then
    if tg_op = 'INSERT' then
      new.verified := false;
    else
      new.verified := old.verified;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_pro_profiles_protect
  before insert or update on public.pro_profiles
  for each row execute function public.protect_pro_verified();

create or replace function public.protect_credential_verified()
returns trigger
language plpgsql
as $$
begin
  if not public.is_service_role() then
    if tg_op = 'INSERT' then
      new.verified_at := null;
    else
      new.verified_at := old.verified_at;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_credentials_protect
  before insert or update on public.credentials
  for each row execute function public.protect_credential_verified();

-- Al insertar un mensaje: actualiza la conversación y notifica al otro
-- participante (una sola notificación sin leer por conversación, para no spamear).
create or replace function public.on_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipient    text;
  v_sender_name  text;
begin
  update public.conversations
     set last_message_at = new.created_at,
         updated_at      = now()
   where id = new.conversation_id
  returning case when initiator_id = new.sender_id then owner_id else initiator_id end
       into v_recipient;

  if new.kind = 'text' and v_recipient is not null then
    if not exists (
      select 1 from public.notifications n
       where n.user_id = v_recipient
         and n.conversation_id = new.conversation_id
         and n.read_at is null
    ) then
      select coalesce(username, first_name) into v_sender_name
        from public.profiles where id = new.sender_id;

      insert into public.notifications (user_id, type, title, body, conversation_id)
      values (
        v_recipient,
        'new_message',
        'Nuevo mensaje de ' || coalesce(v_sender_name, 'un usuario'),
        left(new.body, 120),
        new.conversation_id
      );
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_messages_after_insert
  after insert on public.messages
  for each row execute function public.on_message_insert();

-- ---------------------------------------------------------------------
-- 12. Funciones RPC (se llaman desde el servidor con el usuario logueado)
-- ---------------------------------------------------------------------

-- Inicia (o recupera) una conversación sobre una publicación. Valida en el
-- servidor quién es el dueño: el cliente nunca decide con quién habla.
create or replace function public.start_conversation(p_subject_type text, p_subject_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user   text := public.requesting_user_id();
  v_owner  text;
  v_conv   uuid;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  if p_subject_type = 'professional' then
    select owner_id into v_owner from public.pro_profiles
     where id = p_subject_id and status = 'published';
  elsif p_subject_type = 'candidate' then
    select owner_id into v_owner from public.candidate_profiles
     where id = p_subject_id and status = 'published';
  elsif p_subject_type = 'job' then
    select owner_id into v_owner from public.job_offers
     where id = p_subject_id and status = 'open';
  else
    raise exception 'invalid_subject';
  end if;

  if v_owner is null then
    raise exception 'subject_not_found';
  end if;
  if v_owner = v_user then
    raise exception 'cannot_message_yourself';
  end if;

  insert into public.conversations (subject_type, subject_id, initiator_id, owner_id)
  values (p_subject_type, p_subject_id, v_user, v_owner)
  on conflict (subject_type, subject_id, initiator_id) do nothing;

  select id into v_conv from public.conversations
   where subject_type = p_subject_type
     and subject_id = p_subject_id
     and initiator_id = v_user;

  return v_conv;
end;
$$;

-- Marca como leídos los mensajes (y notificaciones) de una conversación
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user text := public.requesting_user_id();
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  if not exists (
    select 1 from public.conversations c
     where c.id = p_conversation_id and v_user in (c.initiator_id, c.owner_id)
  ) then
    raise exception 'access_denied';
  end if;

  update public.messages
     set read_at = now()
   where conversation_id = p_conversation_id
     and sender_id <> v_user
     and read_at is null;

  update public.notifications
     set read_at = now()
   where conversation_id = p_conversation_id
     and user_id = v_user
     and read_at is null;
end;
$$;

revoke all on function public.start_conversation(text, uuid)   from public, anon;
revoke all on function public.mark_conversation_read(uuid)     from public, anon;
grant execute on function public.start_conversation(text, uuid) to authenticated;
grant execute on function public.mark_conversation_read(uuid)   to authenticated;

-- ---------------------------------------------------------------------
-- 13. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.zones                enable row level security;
alter table public.contact_details      enable row level security;
alter table public.pro_profiles         enable row level security;
alter table public.pro_categories       enable row level security;
alter table public.pro_zones            enable row level security;
alter table public.candidate_profiles   enable row level security;
alter table public.candidate_categories enable row level security;
alter table public.job_offers           enable row level security;
alter table public.credentials          enable row level security;
alter table public.portfolio_items      enable row level security;
alter table public.conversations        enable row level security;
alter table public.messages             enable row level security;
alter table public.notifications        enable row level security;
alter table public.favorites            enable row level security;
alter table public.reports              enable row level security;

-- Catálogos: lectura pública
create policy categories_read on public.categories for select to anon, authenticated using (is_active);
create policy zones_read      on public.zones      for select to anon, authenticated using (true);

-- profiles: solo usuarios logueados (se necesita para mostrar nombres en el chat).
-- Escritura únicamente desde el webhook de Clerk con service role.
create policy profiles_read on public.profiles for select to authenticated using (true);

-- Profesionales: públicos (conviene para SEO) mientras estén publicados
create policy pro_read on public.pro_profiles for select to anon, authenticated
  using (status = 'published' or owner_id = public.requesting_user_id());
create policy pro_insert on public.pro_profiles for insert to authenticated
  with check (owner_id = public.requesting_user_id());
create policy pro_update on public.pro_profiles for update to authenticated
  using (owner_id = public.requesting_user_id())
  with check (owner_id = public.requesting_user_id());
create policy pro_delete on public.pro_profiles for delete to authenticated
  using (owner_id = public.requesting_user_id());

create policy pro_cat_read on public.pro_categories for select to anon, authenticated
  using (exists (select 1 from public.pro_profiles p where p.id = pro_id));
create policy pro_cat_write on public.pro_categories for all to authenticated
  using (exists (select 1 from public.pro_profiles p where p.id = pro_id and p.owner_id = public.requesting_user_id()))
  with check (exists (select 1 from public.pro_profiles p where p.id = pro_id and p.owner_id = public.requesting_user_id()));

create policy pro_zones_read on public.pro_zones for select to anon, authenticated
  using (exists (select 1 from public.pro_profiles p where p.id = pro_id));
create policy pro_zones_write on public.pro_zones for all to authenticated
  using (exists (select 1 from public.pro_profiles p where p.id = pro_id and p.owner_id = public.requesting_user_id()))
  with check (exists (select 1 from public.pro_profiles p where p.id = pro_id and p.owner_id = public.requesting_user_id()));

-- Candidatos: contienen datos personales, solo los ven usuarios logueados
create policy cand_read on public.candidate_profiles for select to authenticated
  using (status = 'published' or owner_id = public.requesting_user_id());
create policy cand_insert on public.candidate_profiles for insert to authenticated
  with check (owner_id = public.requesting_user_id());
create policy cand_update on public.candidate_profiles for update to authenticated
  using (owner_id = public.requesting_user_id())
  with check (owner_id = public.requesting_user_id());
create policy cand_delete on public.candidate_profiles for delete to authenticated
  using (owner_id = public.requesting_user_id());

create policy cand_cat_read on public.candidate_categories for select to authenticated
  using (exists (select 1 from public.candidate_profiles c where c.id = candidate_id));
create policy cand_cat_write on public.candidate_categories for all to authenticated
  using (exists (select 1 from public.candidate_profiles c where c.id = candidate_id and c.owner_id = public.requesting_user_id()))
  with check (exists (select 1 from public.candidate_profiles c where c.id = candidate_id and c.owner_id = public.requesting_user_id()));

-- Ofertas de empleo: públicas mientras estén abiertas y no vencidas
create policy job_read on public.job_offers for select to anon, authenticated
  using (
    (status = 'open' and (expires_at is null or expires_at > now()))
    or owner_id = public.requesting_user_id()
  );
create policy job_insert on public.job_offers for insert to authenticated
  with check (owner_id = public.requesting_user_id());
create policy job_update on public.job_offers for update to authenticated
  using (owner_id = public.requesting_user_id())
  with check (owner_id = public.requesting_user_id());
create policy job_delete on public.job_offers for delete to authenticated
  using (owner_id = public.requesting_user_id());

-- Contacto: solo usuarios logueados, y solo de quien tiene algo publicado
create policy contact_read on public.contact_details for select to authenticated
  using (
    owner_id = public.requesting_user_id()
    or exists (select 1 from public.pro_profiles p       where p.owner_id = contact_details.owner_id and p.status = 'published')
    or exists (select 1 from public.candidate_profiles c where c.owner_id = contact_details.owner_id and c.status = 'published')
    or exists (select 1 from public.job_offers j         where j.owner_id = contact_details.owner_id and j.status = 'open')
  );
create policy contact_insert on public.contact_details for insert to authenticated
  with check (owner_id = public.requesting_user_id());
create policy contact_update on public.contact_details for update to authenticated
  using (owner_id = public.requesting_user_id())
  with check (owner_id = public.requesting_user_id());

-- Credenciales: visibles si el dueño tiene un perfil publicado
create policy cred_read on public.credentials for select to anon, authenticated
  using (
    owner_id = public.requesting_user_id()
    or exists (select 1 from public.pro_profiles p where p.owner_id = credentials.owner_id and p.status = 'published')
    or (public.requesting_user_id() is not null and exists (
         select 1 from public.candidate_profiles c where c.owner_id = credentials.owner_id and c.status = 'published'))
  );
create policy cred_write on public.credentials for all to authenticated
  using (owner_id = public.requesting_user_id())
  with check (owner_id = public.requesting_user_id());

-- Portafolio
create policy portfolio_read on public.portfolio_items for select to anon, authenticated
  using (
    (pro_id is not null and exists (
       select 1 from public.pro_profiles p
        where p.id = portfolio_items.pro_id
          and (p.status = 'published' or p.owner_id = public.requesting_user_id())))
    or (candidate_id is not null and public.requesting_user_id() is not null and exists (
       select 1 from public.candidate_profiles c
        where c.id = portfolio_items.candidate_id
          and (c.status = 'published' or c.owner_id = public.requesting_user_id())))
  );
create policy portfolio_write on public.portfolio_items for all to authenticated
  using (
    (pro_id is not null and exists (
       select 1 from public.pro_profiles p where p.id = portfolio_items.pro_id and p.owner_id = public.requesting_user_id()))
    or (candidate_id is not null and exists (
       select 1 from public.candidate_profiles c where c.id = portfolio_items.candidate_id and c.owner_id = public.requesting_user_id()))
  )
  with check (
    (pro_id is not null and exists (
       select 1 from public.pro_profiles p where p.id = portfolio_items.pro_id and p.owner_id = public.requesting_user_id()))
    or (candidate_id is not null and exists (
       select 1 from public.candidate_profiles c where c.id = portfolio_items.candidate_id and c.owner_id = public.requesting_user_id()))
  );

-- Conversaciones: solo participantes. Se crean únicamente con start_conversation().
create policy conv_read on public.conversations for select to authenticated
  using (public.requesting_user_id() in (initiator_id, owner_id));

-- Mensajes: solo participantes pueden leer y escribir
create policy msg_read on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversations c
     where c.id = messages.conversation_id
       and public.requesting_user_id() in (c.initiator_id, c.owner_id)));
create policy msg_insert on public.messages for insert to authenticated
  with check (
    sender_id = public.requesting_user_id()
    and kind = 'text'
    and exists (
      select 1 from public.conversations c
       where c.id = messages.conversation_id
         and public.requesting_user_id() in (c.initiator_id, c.owner_id)));

-- Notificaciones: cada usuario ve y marca las suyas. Las crea el trigger.
create policy notif_read on public.notifications for select to authenticated
  using (user_id = public.requesting_user_id());
create policy notif_update on public.notifications for update to authenticated
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());
revoke update on public.notifications from authenticated;
grant  update (read_at) on public.notifications to authenticated;

-- Favoritos y denuncias
create policy fav_all on public.favorites for all to authenticated
  using (user_id = public.requesting_user_id())
  with check (user_id = public.requesting_user_id());
create policy report_insert on public.reports for insert to authenticated
  with check (reporter_id = public.requesting_user_id());
create policy report_read on public.reports for select to authenticated
  using (reporter_id = public.requesting_user_id());

-- ---------------------------------------------------------------------
-- 14. Realtime (chat y notificaciones en vivo; Realtime respeta las políticas RLS)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.messages, public.notifications;

-- ---------------------------------------------------------------------
-- 15. Storage
--   portfolio   -> público (fotos de obras y avatares)
--   credentials -> privado (matrículas, certificados)
--   cvs         -> privado (hojas de vida en PDF)
-- Convención: la primera carpeta del path es el ID de usuario de Clerk,
-- por ejemplo  portfolio/user_2abc/obra-1/foto.jpg
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true),
       ('credentials', 'credentials', false),
       ('cvs', 'cvs', false)
on conflict (id) do nothing;

create policy storage_portfolio_write on storage.objects for all to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = public.requesting_user_id())
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = public.requesting_user_id());

create policy storage_private_owner on storage.objects for all to authenticated
  using (bucket_id in ('credentials', 'cvs') and (storage.foldername(name))[1] = public.requesting_user_id())
  with check (bucket_id in ('credentials', 'cvs') and (storage.foldername(name))[1] = public.requesting_user_id());
