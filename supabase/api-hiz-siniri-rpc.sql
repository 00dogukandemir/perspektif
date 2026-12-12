-- PERSPEKTİF — atomik API hız sınırı
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Sayaç tek INSERT ... ON CONFLICT ifadesiyle artırılır. İlk kayıt yokken
-- eşzamanlı gelen istekler de aynı satırı kilitler; hiçbir istek limit dışında
-- kalmaz. Karar, artırmadan sonra dönen gerçek sayı ile verilir.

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
  v_baslangic timestamptz;
  v_yeni_sayi integer;
  v_kalan integer;
begin
  delete from public.api_istek_sayaclari
   where pencere_baslangic < v_simdi - interval '2 hours';

  select s.pencere_baslangic
    into v_baslangic
    from public.api_istek_sayaclari s
   where s.anahtar = p_anahtar
     and s.pencere_baslangic > v_simdi - (p_pencere_ms || ' milliseconds')::interval
   order by s.pencere_baslangic desc
   limit 1;

  if v_baslangic is null then
    v_baslangic := v_simdi;
  end if;

  insert into public.api_istek_sayaclari (anahtar, pencere_baslangic, sayi)
  values (p_anahtar, v_baslangic, 1)
  on conflict (anahtar, pencere_baslangic)
  do update set sayi = public.api_istek_sayaclari.sayi + 1
  returning sayi into v_yeni_sayi;

  if v_yeni_sayi > p_sinir then
    v_kalan := greatest(
      1,
      ceil(extract(epoch from (
        v_baslangic + (p_pencere_ms || ' milliseconds')::interval - v_simdi
      )))::int
    );
    return query select true, v_kalan;
    return;
  end if;

  return query select false, 0;
end;
$$;

revoke all on function public.api_hiz_siniri_arttir(text, integer, bigint) from public;
grant execute on function public.api_hiz_siniri_arttir(text, integer, bigint) to service_role;
