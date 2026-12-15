import test from 'node:test';
import assert from 'node:assert/strict';

import { abonelikleriTerciheGoreFiltrele } from '../lib/bildirimler.js';

function fakeSupabase(tercihler) {
  return {
    from() {
      return {
        select() {
          return {
            in: async (_column, ids) => ({
              data: tercihler.filter((t) => ids.includes(t.user_id)),
            }),
          };
        },
      };
    },
  };
}

const abone = { id: 'sub-1', user_id: 'user-1', endpoint: 'https://push.example/1' };
const temelTercih = {
  user_id: 'user-1',
  konular: [],
  aktorler: [],
  kritik: true,
  sabah: true,
};

test('sabah brifingi aktör ve konu filtrelerinden bağımsız gönderilir', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    konular: ['ekonomi'],
    aktorler: ['Donald Trump'],
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'sabah',
  });
  assert.deepEqual(sonuc, [abone]);
});

test('sabah bildirimi kapalıysa brifing gönderilmez', async () => {
  const supabase = fakeSupabase([{ ...temelTercih, sabah: false }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'sabah',
  });
  assert.deepEqual(sonuc, []);
});

test('seçilen aktör haberde yoksa kritik bildirim gönderilmez', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    aktorler: ['Donald Trump'],
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'kritik',
    aktorler: ['Vladimir Putin'],
  });
  assert.deepEqual(sonuc, []);
});

test('seçilen aktör haberde varsa kritik bildirim gönderilir', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    aktorler: ['Donald Trump'],
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'kritik',
    aktorler: ['Donald Trump'],
  });
  assert.deepEqual(sonuc, [abone]);
});

test('konu ve aktör birlikte seçildiyse ikisi de eşleşmelidir', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    konular: ['siyaset'],
    aktorler: ['Donald Trump'],
  }]);

  const yalnizKonuEslesiyor = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'kritik',
    konu: 'siyaset',
    aktorler: ['Vladimir Putin'],
  });
  assert.deepEqual(yalnizKonuEslesiyor, []);

  const ikisiEslesiyor = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'kritik',
    konu: 'siyaset',
    aktorler: ['Donald Trump'],
  });
  assert.deepEqual(ikisiEslesiyor, [abone]);
});

test('kritik bildirim tercihi kapalıysa eşleşme olsa da gönderilmez', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    kritik: false,
    aktorler: ['Donald Trump'],
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'kritik',
    aktorler: ['Donald Trump'],
  });
  assert.deepEqual(sonuc, []);
});

test('aktör takibi yalnızca seçilen aktörle eşleşen kullanıcılara gider', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    aktorler: ['Donald Trump'],
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'takip',
    aktorler: ['Vladimir Putin', 'Donald Trump'],
    sadeceAktorTakibi: true,
  });
  assert.deepEqual(sonuc, [abone]);
});


test('öngörü sonuç bildirimi konu ve aktör tercihlerinden bağımsız gönderilir', async () => {
  const supabase = fakeSupabase([{
    ...temelTercih,
    konular: ['ekonomi'],
    aktorler: ['Avrupa Birliği'],
    kritik: false,
  }]);
  const sonuc = await abonelikleriTerciheGoreFiltrele(supabase, [abone], {
    tur: 'ongoru',
    aktorler: ['Donald Trump'],
  });
  assert.deepEqual(sonuc, [abone]);
});
