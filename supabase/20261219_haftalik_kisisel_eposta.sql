-- Haftalık kişisel analiz e-postaları: açık tercih ve gönderim tekilleştirme.
begin;
alter table public.bildirim_tercihleri
  add column if not exists haftalik_eposta boolean not null default false;

create table if not exists public.kullanici_haftalik_eposta_gonderimleri (
  user_id uuid not null references auth.users(id) on delete cascade,
  hafta_anahtari date not null,
  tercih_ozeti text not null,
  durum text not null default 'bekliyor' check (durum in ('bekliyor','gonderildi','basarisiz')),
  resend_id text,
  hata text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key (user_id, hafta_anahtari)
);
alter table public.kullanici_haftalik_eposta_gonderimleri enable row level security;
revoke all on public.kullanici_haftalik_eposta_gonderimleri from public, anon, authenticated;
grant all on public.kullanici_haftalik_eposta_gonderimleri to service_role;

create or replace function public.haftalik_eposta_hedeflerini_getir()
returns table (user_id uuid, email text)
language sql security definer
set search_path = pg_catalog, public, auth
as $function$
  select u.id, u.email::text
  from auth.users u
  join public.profiller p on p.id = u.id
  join public.bildirim_tercihleri b on b.user_id = u.id
  where b.haftalik_eposta is true
    and p.email_dogrulandi is true
    and u.email is not null
    and (u.banned_until is null or u.banned_until <= now());
$function$;
revoke all on function public.haftalik_eposta_hedeflerini_getir() from public, anon, authenticated;
grant execute on function public.haftalik_eposta_hedeflerini_getir() to service_role;

create or replace function public.haftalik_eposta_gonderimini_kilitle(
  p_user_id uuid, p_hafta_anahtari date, p_tercih_ozeti text
)
returns boolean
language plpgsql security definer
set search_path = pg_catalog, public
as $function$
declare v_kilitlendi boolean := false;
begin
  insert into public.kullanici_haftalik_eposta_gonderimleri (
    user_id, hafta_anahtari, tercih_ozeti, durum, created_at, updated_at
  ) values (p_user_id, p_hafta_anahtari, p_tercih_ozeti, 'bekliyor', now(), now())
  on conflict (user_id, hafta_anahtari) do update
    set tercih_ozeti = excluded.tercih_ozeti,
        durum = 'bekliyor', hata = null, updated_at = now()
    where public.kullanici_haftalik_eposta_gonderimleri.durum = 'basarisiz'
       or (public.kullanici_haftalik_eposta_gonderimleri.durum = 'bekliyor'
           and public.kullanici_haftalik_eposta_gonderimleri.updated_at < now() - interval '30 minutes')
  returning true into v_kilitlendi;
  return coalesce(v_kilitlendi, false);
end;
$function$;
revoke all on function public.haftalik_eposta_gonderimini_kilitle(uuid,date,text) from public, anon, authenticated;
grant execute on function public.haftalik_eposta_gonderimini_kilitle(uuid,date,text) to service_role;
commit;
