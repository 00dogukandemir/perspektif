-- PERSPEKTİF365: Uygulama seviyesinde e-posta doğrulaması.
-- Supabase Auth oturumu açık kalır; doğrulama yalnızca yorum yazma iznini belirler.
begin;

do $migration$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiller'
       and column_name = 'email_dogrulandi'
  ) then
    -- İlk eklemede mevcut hesaplar doğrulanmış kabul edilir.
    alter table public.profiller
      add column email_dogrulandi boolean not null default true;
  end if;
end;
$migration$;

-- Bundan sonra açılacak hesaplar doğrulanmamış başlar.
alter table public.profiller alter column email_dogrulandi set default false;

create or replace function public.profil_yetki_kilidi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  -- İstek bağlamında kullanıcı yoksa (SQL Editor / service role) profil trigger'ı müdahale etmez.
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.onayli := false;
    new.rol := 'okuyucu';
    new.email_dogrulandi := false;
    return new;
  end if;
  new.onayli := old.onayli;
  new.rol := old.rol;
  new.email_dogrulandi := old.email_dogrulandi;
  return new;
end;
$function$;

create or replace function public.perspektif_yeni_auth_profili()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_ad text;
  v_alanlar text[];
  v_eposta_dogrulandi boolean;
begin
  v_ad := coalesce(
    nullif(trim(new.raw_user_meta_data->>'ad_soyad'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Okuyucu'
  );
  if jsonb_typeof(new.raw_user_meta_data->'uzmanlik_alanlari') = 'array' then
    select coalesce(array_agg(value), '{}'::text[]) into v_alanlar
      from jsonb_array_elements_text(new.raw_user_meta_data->'uzmanlik_alanlari');
  else
    v_alanlar := '{}'::text[];
  end if;

  v_eposta_dogrulandi := coalesce(new.app_metadata->>'provider', '') = 'google' and new.email_confirmed_at is not null;
  insert into public.profiller (
    id, ad_soyad, meslek, unvan, kurum, uzmanlik_alanlari, email_dogrulandi
  ) values (
    new.id, v_ad, nullif(new.raw_user_meta_data->>'meslek', ''),
    nullif(new.raw_user_meta_data->>'unvan', ''), nullif(new.raw_user_meta_data->>'kurum', ''),
    v_alanlar, v_eposta_dogrulandi
  )
  on conflict (id) do update set ad_soyad = case
    when nullif(trim(public.profiller.ad_soyad), '') is null then excluded.ad_soyad
    else public.profiller.ad_soyad end;
  return new;
end;
$function$;

create table if not exists public.email_dogrulama_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.email_dogrulama_tokens enable row level security;
revoke all on public.email_dogrulama_tokens from public, anon, authenticated;
grant all on public.email_dogrulama_tokens to service_role;

create or replace function public.email_dogrulamayi_tamamla(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_user_id uuid;
begin
  update public.email_dogrulama_tokens
     set used_at = now()
   where token_hash = p_token_hash
     and used_at is null
     and expires_at > now()
  returning user_id into v_user_id;

  if v_user_id is null then return null; end if;
  update public.profiller set email_dogrulandi = true where id = v_user_id;
  return v_user_id;
end;
$function$;

revoke all on function public.email_dogrulamayi_tamamla(text) from public, anon, authenticated;
grant execute on function public.email_dogrulamayi_tamamla(text) to service_role;

drop policy if exists "Kullanici kendi yorumunu yazar" on public.haber_yorumlari;
drop policy if exists "Kullanici yorum ekleyebilir" on public.haber_yorumlari;
create policy "Yalnizca e-postasi dogrulanmis kullanici yorum yazar"
  on public.haber_yorumlari for insert to authenticated
  with check (
    auth.uid() = user_id and exists (
      select 1 from public.profiller p
       where p.id = auth.uid() and p.email_dogrulandi is true
    )
  );

commit;
