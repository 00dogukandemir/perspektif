-- PERSPEKTİF — yönetim ve uzman onayı
-- Bu dosyayı Supabase → SQL Editor içinde bir kez çalıştırın.
-- Dosyayı yeniden çalıştırmak güvenlidir: tüm adımlar "if not exists" ile korunur.

-- 0) Haber okunma sayacı ve haftalık analiz ek alanları
alter table public.haberler
  add column if not exists okunma_sayisi integer not null default 0;

alter table public.haftalik_analiz
  add column if not exists nabiz jsonb,
  add column if not exists aktorler jsonb default '[]'::jsonb,
  add column if not exists senaryolar jsonb default '[]'::jsonb,
  add column if not exists takvim jsonb default '[]'::jsonb;

-- Okuma sayacını tek adımda artırır. Anonim okuyucu da çağırabilir;
-- doğrudan güncelleme yetkisi verilmez.
create or replace function public.haber_okunma_arttir(p_haber_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  yeni integer;
begin
  update public.haberler
    set okunma_sayisi = coalesce(okunma_sayisi, 0) + 1
    where id = p_haber_id
    returning okunma_sayisi into yeni;
  return coalesce(yeni, 0);
end;
$$;

grant execute on function public.haber_okunma_arttir(uuid) to anon, authenticated, service_role;

-- 1) Profillere onay ve rol kolonları
alter table public.profiller
  add column if not exists onayli boolean not null default false;

alter table public.profiller
  add column if not exists rol text not null default 'okuyucu';

alter table public.profiller
  drop constraint if exists profiller_rol_bicim;
alter table public.profiller
  add constraint profiller_rol_bicim check (rol in ('okuyucu', 'uzman', 'admin'));

create index if not exists profiller_onayli_idx on public.profiller (onayli);

-- 2) Site ayarları (duyuru şeridi vb.)
create table if not exists public.site_ayarlari (
  anahtar text primary key,
  deger text not null default '',
  guncellendi timestamptz not null default now()
);

alter table public.site_ayarlari enable row level security;

drop policy if exists "Site ayarlari herkese acik" on public.site_ayarlari;
create policy "Site ayarlari herkese acik"
  on public.site_ayarlari for select
  using (true);

grant select on public.site_ayarlari to anon, authenticated, service_role;
grant insert, update, delete on public.site_ayarlari to service_role;

-- 3) İlk yöneticiyi atayın (kendinizi admin yapın).
-- Önce siteye 00dogukandemir@gmail.com ile giriş yapın: profiller satırı
-- girişten sonra oluşur. Bu adres yoksa 4. bölümdeki notu okuyun.
update public.profiller
  set rol = 'admin', onayli = true
  where id = (select id from auth.users where email = '00dogukandemir@gmail.com');

-- Kontrol: bu sorgu bir satır ve rol = admin dönmelidir.
select p.id, p.ad_soyad, p.rol, p.onayli, u.email
  from public.profiller p
  join auth.users u on u.id = p.id
  where u.email = '00dogukandemir@gmail.com';

-- Bir satır dönmezse profil henüz oluşmamıştır: önce siteye giriş yapın,
-- sonra bu dosyayı yeniden çalıştırın. Başka bir hesapla giriş yaptıysanız
-- yukarıdaki e-posta adresini değiştirin.

-- Notlar:
-- * Uzman şerhi yayınlama yetkisi uygulama tarafında iki koşula bağlıdır:
--   akademik kimlik (meslek = 'Akademisyen' veya akademik unvan) ve onayli = true.
-- * Onay ve rol değişiklikleri yalnızca /api/yonetim rotasındaki service role
--   istemcisiyle yapılır; tarayıcıdan doğrudan yazılamaz.
-- * Yayınlanmış şerhlerin okunması mevcut kurulum.sql politikalarıyla çalışır.

-- ---------------------------------------------------------------
-- 4) Veritabanı düzeyinde yetki kilitleri
--    Arayüz engeli tek başına yetmez: kullanıcı Supabase'e doğrudan istek
--    atarak kendini onaylı yapabilir ya da şerhini yayınlayabilir.
--    Aşağıdaki fonksiyon ve tetikleyiciler bunu engeller.
-- ---------------------------------------------------------------

-- Onaylı akademisyen mi? (auth.uid() üzerinden okur)
create or replace function public.uzman_serhi_yetkisi_var()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select
      p.onayli is true
      and (
        p.meslek = 'Akademisyen'
        or p.unvan in ('Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.')
      )
    from public.profiller p
    where p.id = auth.uid()
  ), false);
$$;

revoke all on function public.uzman_serhi_yetkisi_var() from public;
grant execute on function public.uzman_serhi_yetkisi_var() to authenticated, service_role;

-- Profil tetikleyicisi: onay ve rol alanlarını yalnızca sunucu (service role)
-- değiştirebilir. İstemci yeni değer gönderirse eski değer korunur.
create or replace function public.profil_yetki_kilidi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SQL Editor bir kullanıcı oturumu taşımaz: auth.role() burada null döner.
  -- Sunucu (service role) ve SQL Editor yazabilir; tarayıcı istemcisi yazamaz.
  if auth.role() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.onayli := false;
    new.rol := 'okuyucu';
    return new;
  end if;

  new.onayli := old.onayli;
  new.rol := old.rol;
  return new;
end;
$$;

drop trigger if exists profil_yetki_kilidi_tetik on public.profiller;
create trigger profil_yetki_kilidi_tetik
  before insert or update on public.profiller
  for each row execute function public.profil_yetki_kilidi();

-- Şerh tetikleyicisi: yayınlamak (herkese_acik = true) için onaylı akademik
-- kimlik şarttır. Yazar adı ve unvanı da profilden yazılır; taklit engellenir.
create or replace function public.serh_yayin_kapisi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ad text;
  v_unvan text;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.herkese_acik is true then
    if not public.uzman_serhi_yetkisi_var() then
      raise exception 'Uzman şerhi yalnızca onaylı akademisyen hesapları tarafından yayınlanabilir.'
        using errcode = '42501';
    end if;

    select p.ad_soyad, p.unvan
      into v_ad, v_unvan
      from public.profiller p
     where p.id = new.user_id;

    new.yazar_adi := coalesce(v_ad, new.yazar_adi);
    new.yazar_unvan := coalesce(v_unvan, new.yazar_unvan);
  end if;

  return new;
end;
$$;

drop trigger if exists serh_yayin_kapisi_tetik on public.kullanici_kayitlari;
create trigger serh_yayin_kapisi_tetik
  before insert or update of herkese_acik on public.kullanici_kayitlari
  for each row execute function public.serh_yayin_kapisi();

-- Onay kaldırılınca yayındaki şerhler de kapanır.
create or replace function public.onay_kaldirilinca_serhleri_gizle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.onayli is false and old.onayli is true then
    update public.kullanici_kayitlari
       set herkese_acik = false
     where user_id = new.id
       and herkese_acik = true;
  end if;
  return new;
end;
$$;

drop trigger if exists onay_kaldirilinca_serhleri_gizle_tetik on public.profiller;
create trigger onay_kaldirilinca_serhleri_gizle_tetik
  after update of onayli on public.profiller
  for each row execute function public.onay_kaldirilinca_serhleri_gizle();

-- Site ayarları yalnızca sunucudan yazılır.
revoke insert, update, delete on public.site_ayarlari from anon, authenticated;

-- Not: Bu dosyayı mevcut bir kurulumda çalıştırmak güvenlidir; politika ve
-- tetikleyiciler "if not exists / or replace" mantığıyla yeniden tanımlanır.
