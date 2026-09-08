import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  const { caseId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  const { role, content } = (body ?? {}) as {
    role?: unknown;
    content?: unknown;
  };

  if (
    !isNonEmptyString(role) ||
    (role !== 'user' && role !== 'assistant') ||
    !isNonEmptyString(content)
  ) {
    return NextResponse.json(
      {
        error:
          "role must be 'user' or 'assistant', and content must be a non-empty string.",
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('case_messages')
    .insert({ case_id: caseId, role, content })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}