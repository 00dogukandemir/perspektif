import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';

export async function POST(request) {
  try {
    const subscription = await request.json();
    const supabase = getServiceSupabase();

    const { error } = await supabase.from('aboneler').upsert(
      {
        endpoint: subscription.endpoint,
        keys: subscription.keys,
      },
      { onConflict: 'endpoint' }
    );

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
