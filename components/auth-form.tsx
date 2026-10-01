"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (normalized.includes("already registered") || normalized.includes("already been registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (normalized.includes("password") && (normalized.includes("weak") || normalized.includes("characters"))) {
    return "Choose a stronger password and try again.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "This account needs email confirmation before signing in.";
  }
  return "We couldn't complete that request. Check your details and try again.";
}

export function AuthForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isSignUp = mode === "signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setErrorMessage("Please enter your email.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage("Enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }
    if (isSignUp && password.length < 6) {
      setErrorMessage("Your password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
        });
        if (error) {
          setErrorMessage(friendlyAuthError(error.message));
        } else if (data.session) {
          router.replace(redirectTo);
          router.refresh();
        } else {
          setNotice("Your account was created, but no session was returned. Sign in if your account is ready, or check your email if confirmation is required.");
          setMode("signin");
          setPassword("");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          setErrorMessage(friendlyAuthError(error.message));
        } else if (data.session) {
          router.replace(redirectTo);
          router.refresh();
        } else {
          setErrorMessage("Sign in did not create a session. Please try again.");
        }
      }
    } catch {
      setErrorMessage("Authentication is temporarily unavailable. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 shadow-2xl shadow-black/30 sm:p-8">
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-400">Your NaijaFix account</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {isSignUp ? "Save your progress and keep your cases together." : "Sign in to continue to your NaijaFix workspace."}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-1" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={!isSignUp}
          onClick={() => { setMode("signin"); setErrorMessage(""); setNotice(""); }}
          className={`h-9 rounded-lg text-sm font-medium transition-colors ${!isSignUp ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignUp}
          onClick={() => { setMode("signup"); setErrorMessage(""); setNotice(""); }}
          className={`h-9 rounded-lg text-sm font-medium transition-colors ${isSignUp ? "bg-zinc-800 text-zinc-100" : "text-zinc-500 hover:text-zinc-200"}`}
        >
          Sign Up
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="auth-email" className="mb-2 block text-sm font-medium text-zinc-300">Email</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              disabled={isLoading}
              className="h-11 rounded-xl border-zinc-700 bg-zinc-950/70 pl-10 text-zinc-100 placeholder:text-zinc-600 focus-visible:border-blue-500 focus-visible:ring-blue-500/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-2 block text-sm font-medium text-zinc-300">Password</label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
            <Input
              id="auth-password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isSignUp ? "At least 6 characters" : "Your password"}
              disabled={isLoading}
              className="h-11 rounded-xl border-zinc-700 bg-zinc-950/70 pl-10 text-zinc-100 placeholder:text-zinc-600 focus-visible:border-blue-500 focus-visible:ring-blue-500/30"
            />
          </div>
        </div>

        {errorMessage && <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2.5 text-sm text-red-300">{errorMessage}</p>}
        {notice && <p role="status" className="rounded-lg border border-blue-500/20 bg-blue-500/5 px-3 py-2.5 text-sm text-blue-200">{notice}</p>}

        <Button type="submit" disabled={isLoading} className="h-11 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700">
          {isLoading ? (isSignUp ? "Creating account..." : "Signing in...") : (isSignUp ? "Create Account" : "Sign In")}
          {!isLoading && <ArrowRight className="ml-1 size-4" />}
        </Button>
      </form>
    </section>
  );
}