-- Farklı kaynakların aynı başlığı kısa aralıklarla yeniden eklemesini
-- veritabanı seviyesinde ve eşzamanlı cron çalıştırmalarına karşı engeller.
create or replace function public.haber_baslik_anahtari(p_baslik text)
returns text
language sql
immutable
parallel safe
set search_path = public, pg_temp
as $$
  select regexp_replace(
    lower(
      translate(
        coalesce(p_baslik, ''),
        'İIıŞşĞğÜüÖöÇç',
        'iiissgguuoocc'
      )
    ),
    '[^a-z0-9]+',
    '',
    'g'
  );
$$;

create index if not exists haberler_baslik_anahtari_tarih_idx
  on public.haberler (public.haber_baslik_anahtari(baslik), created_at desc);

create or replace function public.haber_mukerrer_baslik_koruma()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_anahtar text;
  v_mevcut_id uuid;
  v_kaynak_adi text;
  v_yayinci text;
  v_yeni_kaynaklar jsonb;
begin
  v_anahtar := public.haber_baslik_anahtari(new.baslik);

  -- Çok kısa/genel başlıklar yanlış eşleşme üretmesin.
  if length(v_anahtar) < 18 then
    return new;
  end if;

  -- Aynı başlıktan eşzamanlı iki cron geçse bile tek kayıt yazılabilsin.
  perform pg_advisory_xact_lock(hashtextextended(v_anahtar, 0));

  select h.id
    into v_mevcut_id
  from public.haberler h
  where h.id is distinct from new.id
    and public.haber_baslik_anahtari(h.baslik) = v_anahtar
    and h.created_at >= now() - interval '36 hours'
  order by h.created_at asc
  limit 1
  for update;

  if v_mevcut_id is not null then
    -- Aynı haber başka bir yayıncıdan geldiyse ikinci kart açma;
    -- kaynak adını mevcut haberin kaynak listesine ekle.
    v_yeni_kaynaklar := case
      when jsonb_typeof(new.kaynaklar) = 'array' then new.kaynaklar
      else '[]'::jsonb
    end;

    update public.haberler h
    set kaynaklar = (
      select coalesce(jsonb_agg(to_jsonb(q.kaynak) order by q.kaynak), '[]'::jsonb)
      from (
        select distinct value as kaynak
        from jsonb_array_elements_text(
          (case when jsonb_typeof(h.kaynaklar) = 'array' then h.kaynaklar else '[]'::jsonb end)
          || v_yeni_kaynaklar
        ) as e(value)
      ) q
    )
    where h.id = v_mevcut_id;

    v_kaynak_adi := coalesce(
      v_yeni_kaynaklar ->> 0,
      nullif(regexp_replace(new.kaynak_url, '^https?://(www\.)?', ''), '')
    );
    v_yayinci := lower(regexp_replace(coalesce(v_kaynak_adi, 'ek-kaynak'), '[^a-z0-9]+', '', 'g'));

    if new.kaynak_url is not null
      and not exists (
        select 1 from public.haber_kaynaklari hk
        where hk.haber_id = v_mevcut_id
          and hk.orijinal_url = new.kaynak_url
      )
    then
      insert into public.haber_kaynaklari (
        haber_id, yayinci_kimligi, kaynak_adi, orijinal_url, sendikasyon, dogrulama_durumu
      )
      values (
        v_mevcut_id, v_yayinci, v_kaynak_adi, new.kaynak_url, true, 'yapilmadi'
      );
    end if;

    -- Aynı normalize başlık 36 saat içinde ikinci haber olarak eklenmez.
    return null;
  end if;

  return new;
end;
$$;

drop trigger if exists haberler_mukerrer_baslik_koruma on public.haberler;
create trigger haberler_mukerrer_baslik_koruma
before insert on public.haberler
for each row
execute function public.haber_mukerrer_baslik_koruma();
