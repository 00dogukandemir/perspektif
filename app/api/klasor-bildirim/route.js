import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Klasör takip bildirimi devre dışıdır.
//
// Klasör takibi kapatıldı; bu uç nokta takipçi listesine klasör adı ve
// sahibinin e-posta ön ekini gönderiyordu. Gizlilik modeli gereği kapalıdır.
function devreDisi() {
  return NextResponse.json(
    {
      error: 'Klasör bildirimi devre dışı: kişisel klasörler yalnızca sahibine görünür.',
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
