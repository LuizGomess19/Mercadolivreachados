import { NextResponse } from 'next/server';
import { pingSupabase } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Chamado diariamente pelo Vercel Cron (vercel.json) para o Supabase gratuito não pausar por inatividade.
export async function GET() {
  const ok = await pingSupabase();
  return NextResponse.json(
    { ok, verificadoEm: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
