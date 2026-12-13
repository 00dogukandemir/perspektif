-- Gizli profiller aramada bulunabilir olmalı.
-- Ad ve kullanıcı adı görünür kalır; profil içeriği ve diğer alanlar gizli kalır.
create or replace view public.profiller_herkese_acik as
select
  p.id,
  p.ad_soyad,
  p.handle,
  p.onayli,
  p.gizli_profil,
  p.created_at,
  p.updated_at,
  case when p.id = auth.uid() then p.gizlilik else '{}'::jsonb end as gizlilik,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'avatar')::boolean, false))
       then p.avatar_url end as avatar_url,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'bio')::boolean, false))
       then p.bio end as bio,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'meslek')::boolean, false))
       then p.meslek end as meslek,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'meslek')::boolean, false))
       then p.unvan end as unvan,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'kurum')::boolean, false))
       then p.kurum end as kurum,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'uzmanliklar')::boolean, false))
       then p.uzmanlik_alanlari end as uzmanlik_alanlari
from public.profiller p;

grant select on public.profiller_herkese_acik to anon, authenticated, service_role;
