-- takip_istekleri tablosunu sunucu tarafındaki service_role istemcisinin kullanabilmesi için yetkilendir.
-- RLS açık kalır; istemci tarafına doğrudan tablo erişimi verilmez.
grant select, insert, update, delete on table public.takip_istekleri to service_role;
