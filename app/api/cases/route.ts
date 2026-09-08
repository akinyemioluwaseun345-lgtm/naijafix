import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  const { category, title, description } = (body ?? {}) as {
    category?: unknown;
    title?: unknown;
    description?: unknown;
  };

  if (
    !isNonEmptyString(category) ||
    !isNonEmptyString(title) ||
    !isNonEmptyString(description)
  ) {
    return NextResponse.json(
      {
        error:
          'category, title, and description are all required and must be non-empty strings.',
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('cases')
    .insert({ category, title, description })
    .select()
    .single();

  if (error) {
    const status = error.code === '42501' ? 403 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json(data, { status: 201 });
}

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('cases')
    .select('id, category, title, status, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 200 });
}