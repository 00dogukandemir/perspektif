-- PERSPEKTİF — atomik API hız sınırı
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Okuma ve artırma tek işlemde yapılır; eşzamanlı istekler birbirini ezmez.

create or replace function public.api_hiz_siniri_arttir(
  p_anahtar text,
  p_sinir integer,
  p_pencere_ms bigint
)
returns table (asildi boolean, kalan_saniye integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_simdi timestamptz := now();
  v_kayit record;
  v_yeni_sayi integer;
begin
  delete from public.api_istek_sayaclari
   where pencere_baslangic < v_simdi - interval '2 hours';

  select * into v_kayit
    from public.api_istek_sayaclari
   where anahtar = p_anahtar
     and pencere_baslangic > v_simdi - (p_pencere_ms || ' milliseconds')::interval
   order by pencere_baslangic desc
   limit 1
   for update;

  if v_kayit is null then
    insert into public.api_istek_sayaclari (anahtar, pencere_baslangic, sayi)
    values (p_anahtar, v_simdi, 1)
    on conflict (anahtar, pencere_baslangic)
    do update set sayi = public.api_istek_sayaclari.sayi + 1
    returning sayi into v_yeni_sayi;

    return query select false, 0;
    return;
  end if;

  if v_kayit.sayi >= p_sinir then
    return query
      select true,
             greatest(
               1,
               ceil(extract(epoch from (
                 v_kayit.pencere_baslangic + (p_pencere_ms || ' milliseconds')::interval - v_simdi
               )))::int
             );
    return;
  end if;

  update public.api_istek_sayaclari
     set sayi = sayi + 1
   where anahtar = v_kayit.anahtar
     and pencere_baslangic = v_kayit.pencere_baslangic
   returning sayi into v_yeni_sayi;

  return query select false, 0;
end;
$$;

revoke all on function public.api_hiz_siniri_arttir(text, integer, bigint) from public;
grant execute on function public.api_hiz_siniri_arttir(text, integer, bigint) to service_role;