"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Pencil, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import UserMenu from "@/components/usermenu";
import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";

const activityData = {
  totalCases: 0,
  activeCases: 0,
  resolvedCases: 0,
};

function getProfileData(user: ReturnType<typeof useAuth>["user"]) {
  const metadataName = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const name = typeof metadataName === "string" && metadataName.trim()
    ? metadataName.trim()
    : user?.email?.split("@")[0] || "NaijaFix User";
  const memberSince = user?.created_at
    ? new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(user.created_at))
    : "Unavailable";

  return {
    name,
    email: user?.email ?? "Email unavailable",
    phone: user?.phone ?? "",
    memberSince,
    status: user?.email_confirmed_at ? "Active" : "Email not confirmed",
  };
}

function ProfileHeader({ name, email }: { name: string; email: string }) {
  return (
    <section className="flex flex-col items-center px-6 pb-9 pt-7 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
      <div className="flex size-24 shrink-0 items-center justify-center rounded-full border border-blue-400/20 bg-blue-500/10 text-2xl font-semibold text-blue-300 ring-8 ring-blue-500/[0.04]">
        {name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
      </div>
      <div className="mt-5 sm:mt-0">
        <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-xs font-medium text-zinc-400">
          <UserRound className="size-3.5" /> NaijaFix Account
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">{name}</h1>
        <p className="mt-1 text-sm text-zinc-400">{email}</p>
      </div>
    </section>
  );
}

function InformationRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-zinc-800/70 py-4 last:border-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center sm:gap-5">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="min-w-0 text-sm font-medium text-zinc-200">{children}</dd>
    </div>
  );
}

function ActivityOverview() {
  const stats = [
    { label: "Total Cases", value: activityData.totalCases },
    { label: "Active Cases", value: activityData.activeCases },
    { label: "Resolved Cases", value: activityData.resolvedCases },
  ];

  return (
    <section aria-labelledby="activity-title">
      <div className="mb-4">
        <h2 id="activity-title" className="text-lg font-semibold text-zinc-100">Your NaijaFix Activity</h2>
        <p className="mt-1 text-sm text-zinc-500">A snapshot of your cases</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
            <p className="text-sm text-zinc-400">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-zinc-100">{stat.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState(() => getProfileData(user));
  const [draft, setDraft] = useState({ name: profile.name, phone: profile.phone });
  const [isEditing, setIsEditing] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const [signOutNotice, setSignOutNotice] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  const startEditing = () => {
    setDraft({ name: profile.name, phone: profile.phone });
    setProfileNotice("");
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraft({ name: profile.name, phone: profile.phone });
    setIsEditing(false);
    setProfileNotice("");
  };

  const saveChanges = () => {
    const name = draft.name.trim();
    const phone = draft.phone.trim();
    if (!name || !phone) {
      setProfileNotice("Name and phone number are required.");
      return;
    }
    setProfile((current) => ({ ...current, name, phone }));
    setIsEditing(false);
    setProfileNotice("Changes are saved for this view only; profile persistence is not configured.");
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    setIsSigningOut(false);
    if (error) {
      setSignOutNotice("We couldn't sign you out. Please try again.");
      return;
    }
    router.replace("/login");
    router.refresh();
  };

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-50 selection:bg-blue-500/30">
      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-100">
          <span className="size-6 rounded-md bg-blue-600" />
          NaijaFix
        </Link>
        <div className="flex items-center gap-6 text-sm font-medium text-zinc-400">
          <Link href="/cases" className="transition-colors hover:text-zinc-50">Cases</Link>
          <UserMenu />
        </div>
      </nav>

      <div className="mx-auto w-full max-w-4xl px-5 pb-14 sm:px-6">
        <div className="mb-6">
          <Link href="/cases" className="inline-flex items-center text-sm text-zinc-400 transition-colors hover:text-zinc-100">
            <ArrowLeft className="mr-2 size-4" /> Back to Cases
          </Link>
        </div>

        <div className="mb-7 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/35">
          <ProfileHeader name={profile.name} email={profile.email} />
        </div>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(250px,0.8fr)]">
            <section aria-labelledby="personal-title" className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 id="personal-title" className="text-lg font-semibold text-zinc-100">Personal Information</h2>
                  <p className="mt-1 text-sm text-zinc-500">Manage the details associated with your account.</p>
                </div>
                {!isEditing && (
                  <Button onClick={startEditing} variant="outline" size="sm" className="shrink-0 border-zinc-700 bg-transparent text-zinc-200 hover:bg-zinc-800">
                    <Pencil /> Edit Profile
                  </Button>
                )}
              </div>

              <dl>
                <InformationRow label="Full Name">
                  {isEditing ? (
                    <Input aria-label="Full Name" autoComplete="name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="h-10 rounded-lg border-zinc-700 bg-zinc-950/70 text-zinc-100 focus-visible:border-blue-500 focus-visible:ring-blue-500/30" />
                  ) : profile.name}
                </InformationRow>
                <InformationRow label="Email">{profile.email}</InformationRow>
                <InformationRow label="Phone Number">
                  {isEditing ? (
                    <Input aria-label="Phone Number" type="tel" autoComplete="tel" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} className="h-10 rounded-lg border-zinc-700 bg-zinc-950/70 text-zinc-100 focus-visible:border-blue-500 focus-visible:ring-blue-500/30" />
                  ) : profile.phone || "Not added"}
                </InformationRow>
              </dl>

              {isEditing && (
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" onClick={cancelEditing} className="border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800">Cancel</Button>
                  <Button onClick={saveChanges} className="bg-blue-600 text-white hover:bg-blue-700"><Check /> Save Changes</Button>
                </div>
              )}
              {profileNotice && <p role="status" className={`mt-4 text-sm ${profileNotice.includes("required") ? "text-amber-300" : "text-emerald-400"}`}>{profileNotice}</p>}
            </section>

            <section aria-labelledby="account-title" className="rounded-2xl border border-zinc-800 bg-zinc-900/35 p-5 sm:p-6">
              <div className="mb-4">
                <h2 id="account-title" className="text-lg font-semibold text-zinc-100">Account Information</h2>
                <p className="mt-1 text-sm text-zinc-500">Your NaijaFix account details.</p>
              </div>
              <dl className="space-y-4">
                <div>
                  <dt className="text-xs text-zinc-500">Account Email</dt>
                  <dd className="mt-1 break-all text-sm font-medium text-zinc-200">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Member Since</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-200">{profile.memberSince}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Account Status</dt>
                  <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                    <ShieldCheck className="size-4" /> {profile.status}
                  </dd>
                </div>
              </dl>
            </section>
        </div>

        <div className="mt-9">
          <ActivityOverview />
        </div>

        <section className="mt-9 flex flex-col gap-4 border-t border-zinc-800/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Account Actions</h2>
            <p className="mt-1 text-sm text-zinc-500">Manage your NaijaFix account.</p>
          </div>
          <Button
            variant="outline"
            className="w-full border-red-500/30 bg-transparent text-red-300 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-200 sm:w-auto"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </Button>
        </section>
        {signOutNotice && <p role="status" className="mt-3 text-right text-sm text-zinc-500">{signOutNotice}</p>}
      </div>
    </main>
  );
}