-- Okunma sayacı RPC'sini tarayıcı rollerinden kapat.
-- Artık yalnızca IP hız sınırı uygulayan /api/haber-okunma sunucu rotası çağırır.
revoke all on function public.haber_okunma_arttir(uuid) from public;
revoke all on function public.haber_okunma_arttir(uuid) from anon;
revoke all on function public.haber_okunma_arttir(uuid) from authenticated;
grant execute on function public.haber_okunma_arttir(uuid) to service_role;
