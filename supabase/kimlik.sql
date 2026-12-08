-- PERSPEKTİF — Profil kimlik katmanı (avatar, bio, benzersiz @kullanıcıadı)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez; kolonları, kısıtları, indeksi ve avatar deposunu ekler.

-- ---------------------------------------------------------------
-- 1) Profil kolonları
-- ---------------------------------------------------------------
alter table public.profiller
  add column if not exists handle text,
  add column if not exists bio text,
  add column if not exists avatar_url text;

-- handle: 3-20 karakter, yalnızca küçük harf / rakam / alt çizgi
alter table public.profiller drop constraint if exists profiller_handle_bicim;
alter table public.profiller add constraint profiller_handle_bicim
  check (handle is null or handle ~ '^[a-z0-9_]{3,20}$');

-- bio: en fazla 160 karakter (arayüzde de sınırlı)
alter table public.profiller drop constraint if exists profiller_bio_uzunluk;
alter table public.profiller add constraint profiller_bio_uzunluk
  check (bio is null or char_length(bio) <= 160);

alter table public.profiller drop constraint if exists profiller_avatar_url_bicim;
alter table public.profiller add constraint profiller_avatar_url_bicim
  check (avatar_url is null or avatar_url ~* '^https?://');

-- Büyük/küçük harf duyarsız benzersizlik: "Ali" ile "ali" aynı kullanıcı adıdır.
create unique index if not exists profiller_handle_tekil
  on public.profiller (lower(handle))
  where handle is not null;

-- ---------------------------------------------------------------
-- 2) Mevcut profiller için kullanıcı adı türetme (isteğe bağlı ama önerilir)
--    Ad soyaddan okunabilir bir handle üretir; çakışmada sonuna sayı ekler.
--    Yalnızca handle boş olan satırlara dokunur.
-- ---------------------------------------------------------------
do $$
declare
  kayit record;
  temel text;
  aday text;
  ek int;
begin
  for kayit in
    select id, ad_soyad from public.profiller where handle is null or btrim(handle) = ''
  loop
    temel := lower(translate(coalesce(kayit.ad_soyad, ''),
                            'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU'));
    -- 'İ' küçültmesinin bıraktığı birleşik noktayı (U+0307) temizle
    temel := replace(temel, chr(775), '');
    temel := regexp_replace(temel, '[^a-z0-9]+', '_', 'g');
    temel := btrim(temel, '_');
    temel := left(temel, 16);

    if char_length(temel) < 3 then
      temel := 'okuyucu_' || left(replace(kayit.id::text, '-', ''), 4);
    end if;

    aday := temel;
    ek := 1;
    while exists (
      select 1 from public.profiller p
      where lower(p.handle) = aday and p.id <> kayit.id
    ) loop
      aday := left(temel, 15) || ek::text;
      ek := ek + 1;
    end loop;

    update public.profiller set handle = aday where id = kayit.id;
  end loop;
end $$;

-- ---------------------------------------------------------------
-- 3) Avatar deposu (Supabase Storage)
--    Dosya yolu: avatarlar/<kullanici_uuid>/avatar-<zaman>.<uzanti>
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatarlar', 'avatarlar', true)
on conflict (id) do update set public = true;

drop policy if exists "Avatarlar herkese acik" on storage.objects;
create policy "Avatarlar herkese acik"
  on storage.objects for select
  using (bucket_id = 'avatarlar');

drop policy if exists "Kullanici kendi avatarini yukler" on storage.objects;
create policy "Kullanici kendi avatarini yukler"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini gunceller" on storage.objects;
create policy "Kullanici kendi avatarini gunceller"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini siler" on storage.objects;
create policy "Kullanici kendi avatarini siler"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------
-- 4) İzinler
--    profiller için select/insert/update izinleri kurulum.sql içinde
--    verilmişti; yeni kolonlar aynı izinlerle yazılır.
-- ---------------------------------------------------------------
grant select, insert, update on public.profiller to authenticated, service_role;
