"use client";

import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import UserMenu from "@/components/usermenu";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    setIsSigningOut(false);
    if (error) {
      setErrorMessage("We couldn't sign you out. Please try again.");
      return;
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-50 selection:bg-blue-500/30">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-100">
          <span className="size-6 rounded-md bg-blue-600" /> NaijaFix
        </Link>
        <div className="flex items-center gap-6 text-sm font-medium text-zinc-400">
          <Link href="/cases" className="transition-colors hover:text-zinc-50">Cases</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="mx-auto w-full max-w-3xl px-5 pb-14 sm:px-6">
        <Link href="/profile" className="mb-6 inline-flex items-center text-sm text-zinc-400 transition-colors hover:text-zinc-100">
          <ArrowLeft className="mr-2 size-4" /> Back to Profile
        </Link>
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-400">Account</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">Settings</h1>
          <p className="mt-2 text-sm text-zinc-400">Your sign-in details are managed by your NaijaFix account.</p>
          <div className="mt-6 flex items-center gap-3 border-t border-zinc-800 pt-5">
            <Mail className="size-4 text-zinc-500" />
            <div className="min-w-0">
              <p className="text-xs text-zinc-500">Account email</p>
              <p className="mt-1 break-all text-sm font-medium text-zinc-200">{user?.email}</p>
            </div>
          </div>
          <div className="mt-6 border-t border-zinc-800 pt-5">
            <Button onClick={handleSignOut} disabled={isSigningOut} variant="outline" className="border-red-500/30 bg-transparent text-red-300 hover:bg-red-500/10 hover:text-red-200">
              {isSigningOut ? "Signing out..." : "Sign Out"}
            </Button>
            {errorMessage && <p role="alert" className="mt-3 text-sm text-red-300">{errorMessage}</p>}
          </div>
        </section>
      </div>
    </main>
  );
}