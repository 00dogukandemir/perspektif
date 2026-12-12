import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Klasör takibi devre dışıdır.
//
// Kişisel klasörler artık yalnızca sahibine görünür. Klasör takibi bu
// gizlilik modelini koruyamadığı için (takipçi, takip eden kişiye başka bir
// kullanıcının klasör adını gösterir) uç nokta kapatıldı. Tablolar ve mevcut
// kayıtlar silinmez; yalnızca okuma/yazma durdurulur.
function devreDisi() {
  return NextResponse.json(
    {
      error: 'Klasör takibi devre dışı: kişisel klasörler yalnızca sahibine görünür.',
      devreDisi: true,
    },
    { status: 410 }
  );
}

export async function GET() {
  return devreDisi();
}

export async function POST() {
  return devreDisi();
}

export async function DELETE() {
  return devreDisi();
}
