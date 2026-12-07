import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

// Arayüzde yapılandırma eksikse görünür bir uyarı gösterebilmek için.
export const supabaseYapilandirildi = Boolean(supabaseUrl && supabaseAnonKey);

const gecerliUrl = /^https?:\/\//i.test(supabaseUrl)
  ? supabaseUrl
  : 'https://yapilandirilmadi.supabase.co';

// İstemci tarafında modül yüklenirken hata fırlatmak derlemeyi kıracağı için
// geçersiz ama zararsız bir istemci oluşturuyoruz; gerçek kontrol arayüzde.
export const supabase = createClient(
  gecerliUrl,
  supabaseAnonKey || 'yapilandirilmadi'
);

/**
 * Sunucu tarafı (service role) istemcisi.
 * Anahtar yoksa sessizce "boş istemci" döndürmek yerine açık hata verir.
 */
export const getServiceSupabase = () => {
  if (!/^https?:\/\//i.test(supabaseUrl) || !supabaseServiceKey) {
    throw new Error(
      'Supabase sunucu yapılandırması eksik: NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlanmalı.'
    );
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
};
