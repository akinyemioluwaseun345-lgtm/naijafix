
import { NextResponse } from "next/server";

import { supabaseAdmin } from "@/lib/supabase-admin";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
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
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const { role, content } = (body ?? {}) as {
    role?: unknown;
    content?: unknown;
  };

  // Only these two roles are allowed to reach the database.
  const safeRole =
    role === "assistant"
      ? "assistant"
      : role === "user"
        ? "user"
        : null;

  const safeContent = isNonEmptyString(content)
    ? content.trim()
    : "";

  // Reject invalid or empty messages before touching Supabase.
  if (!safeRole || !safeContent) {
    return NextResponse.json(
      {
        error:
          "role must be 'user' or 'assistant', and content must be a non-empty string.",
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("case_messages")
    .insert({
      case_id: caseId,
      role: safeRole,
      content: safeContent,
    })
    .select()
    .single();

  if (error) {
    // Full database error stays on the server for engineering/debugging.
    console.error("Failed to insert case message:", {
      caseId,
      role: safeRole,
      error,
    });

    // Do not expose the raw Supabase/Postgres error to the user.
    return NextResponse.json(
      {
        error: "We couldn't save your message right now. Please try again.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(data, { status: 201 });
}