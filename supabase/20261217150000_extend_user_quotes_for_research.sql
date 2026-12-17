alter table public.kullanici_alintilari
  add column if not exists klasor text,
  add column if not exists profilde_goster boolean not null default false;

create index if not exists kullanici_alintilari_user_folder_created_idx
  on public.kullanici_alintilari (user_id, klasor, created_at desc);

comment on column public.kullanici_alintilari.klasor is
  'Kullanıcının haber klasörleriyle aynı adlandırmayı kullanan isteğe bağlı alıntı klasörü.';
comment on column public.kullanici_alintilari.profilde_goster is
  'Kullanıcı alıntıyı herkese açık profilinde sergilemeyi açıkça seçtiğinde true olur.';
