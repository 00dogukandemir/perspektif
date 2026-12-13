'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [hata, setHata] = useState('');

  useEffect(() => {
    let iptal = false;

    async function tamamla() {
      try {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(
          (window.location.hash || '').replace(/^#/, '')
        );

        const hataKodu =
          params.get('error') || hashParams.get('error') || '';
        const hataAciklama =
          params.get('error_description') ||
          hashParams.get('error_description') ||
          '';

        if (hataKodu) {
          const mesaj =
            hataAciklama ||
            (hataKodu === 'access_denied'
              ? 'Google ile giriş iptal edildi.'
              : 'Google ile giriş tamamlanamadı.');
          if (!iptal) setHata(mesaj);
          // Kullanıcıyı ana sayfaya yönlendir, mesajı query ile taşı.
          setTimeout(() => {
            if (iptal) return;
            router.replace('/?authHata=' + encodeURIComponent(mesaj));
          }, 1500);
          return;
        }

        const code = params.get('code');
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          // Implicit akış: token'lar URL hash'inde; getSession otomatik okur.
          await supabase.auth.getSession();
        }

        if (iptal) return;
        router.replace('/');
      } catch (err) {
        const mesaj = err?.message || 'Giriş tamamlanamadı.';
        if (!iptal) setHata(mesaj);
        setTimeout(() => {
          if (iptal) return;
          router.replace('/?authHata=' + encodeURIComponent(mesaj));
        }, 1500);
      }
    }

    tamamla();
    return () => {
      iptal = true;
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center">
      <div className="max-w-sm space-y-3">
        {hata ? (
          <>
            <p className="text-sm font-semibold text-rose-500">{hata}</p>
            <p className="text-xs text-slate-400">Ana sayfaya yönlendiriliyorsunuz…</p>
          </>
        ) : (
          <p className="text-sm text-slate-300">Giriş tamamlanıyor…</p>
        )}
      </div>
    </div>
  );
}
