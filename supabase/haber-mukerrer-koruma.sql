-- Farklı kaynakların aynı başlığı kısa aralıklarla yeniden eklemesini
-- veritabanı seviyesinde ve eşzamanlı cron çalıştırmalarına karşı engeller.
create or replace function public.haber_baslik_anahtari(p_baslik text)
returns text
language sql
immutable
parallel safe
set search_path = public, pg_temp
as $$
  select lower(
    regexp_replace(
      translate(
        coalesce(p_baslik, ''),
        'İIıŞşĞğÜüÖöÇç',
        'iiissgguuoocc'
      ),
      '[^a-z0-9]+',
      '',
      'g'
    )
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
begin
  v_anahtar := public.haber_baslik_anahtari(new.baslik);

  -- Çok kısa/genel başlıklar yanlış eşleşme üretmesin.
  if length(v_anahtar) < 18 then
    return new;
  end if;

  -- Aynı başlıktan eşzamanlı iki cron geçse bile tek kayıt yazılabilsin.
  perform pg_advisory_xact_lock(hashtextextended(v_anahtar, 0));

  if exists (
    select 1
    from public.haberler h
    where h.id is distinct from new.id
      and public.haber_baslik_anahtari(h.baslik) = v_anahtar
      and h.created_at >= now() - interval '36 hours'
  ) then
    -- INSERT/UPSERT satırını sessizce atla; diğer adayların kaydı sürsün.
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
