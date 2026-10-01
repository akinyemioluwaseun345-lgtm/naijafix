import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { assertSupabaseEnvironment, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

const protectedPages = ["/cases", "/workflow", "/profile", "/settings"];

function isWithinPath(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

function copySupabaseResponse(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  ["cache-control", "expires", "pragma"].forEach((header) => {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  });
  return target;
}

export async function proxy(request: NextRequest) {
  assertSupabaseEnvironment();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims && !error);
  const pathname = request.nextUrl.pathname;
  const isProtectedPage = protectedPages.some((route) => isWithinPath(pathname, route));
  const isProtectedApi =
    isWithinPath(pathname, "/api/cases") || pathname === "/api/ai/analyze";

  if (!isAuthenticated && isProtectedPage) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", `${pathname}${request.nextUrl.search}`);
    return copySupabaseResponse(supabaseResponse, NextResponse.redirect(loginUrl));
  }

  if (!isAuthenticated && isProtectedApi) {
    return copySupabaseResponse(
      supabaseResponse,
      NextResponse.json({ error: "Authentication required." }, { status: 401 })
    );
  }

  if (isAuthenticated && pathname === "/login") {
    const requestedDestination = request.nextUrl.searchParams.get("redirectTo");
    const destination =
      requestedDestination?.startsWith("/") &&
      !requestedDestination.startsWith("//") &&
      !requestedDestination.startsWith("/login")
        ? requestedDestination
        : "/cases";
    return copySupabaseResponse(
      supabaseResponse,
      NextResponse.redirect(new URL(destination, request.url))
    );
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/cases/:path*",
    "/workflow/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/api/cases/:path*",
    "/api/ai/analyze",
  ],
};