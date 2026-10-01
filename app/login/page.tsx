import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeDestination(value?: string) {
  return value?.startsWith("/") && !value.startsWith("//") && !value.startsWith("/login")
    ? value
    : "/cases";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const [{ redirectTo }, supabase] = await Promise.all([
    searchParams,
    createSupabaseServerClient(),
  ]);
  const destination = safeDestination(redirectTo);
  const { data: { user } } = await supabase.auth.getUser();

  if (user) redirect(destination);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#09090b] px-5 py-10 text-zinc-50 selection:bg-blue-500/30">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.12),transparent_68%)]" />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center">
        <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-100">
          <span className="size-6 rounded-md bg-blue-600" /> NaijaFix
        </Link>
        <AuthForm redirectTo={destination} />
        <Link href="/" className="mt-6 text-sm text-zinc-500 transition-colors hover:text-zinc-300">Back to home</Link>
      </div>
    </main>
  );
}