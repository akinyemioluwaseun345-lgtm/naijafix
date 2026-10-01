"use client";

import { useState, useRef, useEffect } from "react";
import { MoreHorizontal, User, Settings, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { user, signOut } = useAuth();

  // Close dropdown if user clicks outside of it
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError("");
    const error = await signOut();
    setIsSigningOut(false);
    if (error) {
      setSignOutError("We couldn't sign you out. Please try again.");
      return;
    }
    setIsOpen(false);
    router.replace("/login");
    router.refresh();
  };

  if (!user) return null;

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="text-zinc-400 hover:text-zinc-50 transition-colors flex items-center justify-center p-2 rounded-full hover:bg-zinc-900/50"
      >
        <MoreHorizontal className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl py-1 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          
          <div className="px-4 py-3 border-b border-zinc-800/50 mb-1">
            <p className="text-sm font-medium text-zinc-200">My Account</p>
            <p className="text-xs text-zinc-500 truncate">{user.email}</p>
          </div>

          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            <User className="w-4 h-4 mr-3 text-zinc-500" /> 
            Profile
          </Link>

          <Link
            href="/settings"
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            <Settings className="w-4 h-4 mr-3 text-zinc-500" /> 
            Settings
          </Link>

          <div className="border-t border-zinc-800/50 my-1"></div>
          
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full flex items-center px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-900 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-4 h-4 mr-3 text-red-500/70" /> 
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
          {signOutError && <p role="alert" className="px-4 py-2 text-xs text-red-300">{signOutError}</p>}
        </div>
      )}
    </div>
  );
}