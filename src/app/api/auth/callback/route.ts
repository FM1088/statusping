import { createServerClient } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    // Exchange the code - in production you'd use the proper auth flow with PKCE
    const _supabase = createServerClient();
  }

  return NextResponse.redirect(new URL('/dashboard', request.url));
}
