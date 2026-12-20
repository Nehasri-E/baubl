"use client";

/**
 * Auth context.
 *
 * Local mode: pick a demo account or create one (stored in localStorage).
 * AWS mode:   replace the internals with Cognito (aws-amplify/auth) but keep this same
 *             `useAuth()` surface so no page needs to change.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { signOut as cognitoSignOut } from "aws-amplify/auth";
import { awsMode } from "./aws-config";
import { getAwsUser } from "./aws-auth";
import { AwsAuthDialog } from "@/components/shell/aws-auth-dialog";
import { toast } from "./store/toast";
import { useEditor } from "./store/editor";
import { SEED_USERS } from "./seed";
import { uid } from "./ids";
import type { Role, User } from "./types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SESSION_KEY, USERS_KEY, loadUsers } from "./demo-users";

interface AuthContextValue {
  user: User | null;
  /** False until we've checked storage on the client. */
  ready: boolean;
  signOut: () => void;
  /** Opens the sign-in dialog. Returns nothing; observe `user` for the result. */
  openAuth: (reason?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; reason?: string }>({ open: false });

  useEffect(() => {
    if (awsMode) {
      void getAwsUser().then(setUser).catch(err => toast(err instanceof Error ? err.message : "AWS sign-in unavailable.")).finally(() => setReady(true));
      return;
    }
    const id = window.localStorage.getItem(SESSION_KEY);
    setUser(id ? (loadUsers().find((u) => u.id === id) ?? null) : null);
    setReady(true);
  }, []);

  const signIn = useCallback((u: User) => {
    if (!awsMode) window.localStorage.setItem(SESSION_KEY, u.id);
    setUser(u);
    setDialog({ open: false });
  }, []);

  const signOut = useCallback(async () => {
    try {
      if (awsMode) await cognitoSignOut();
      else window.localStorage.removeItem(SESSION_KEY);
      useEditor.getState().reset();
      // A single navigation clears cached pages and avoids competing owner redirects.
      window.location.replace("/");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Sign-out failed.");
    }
  }, []);

  const openAuth = useCallback((reason?: string) => setDialog({ open: true, reason }), []);

  const value = useMemo(
    () => ({ user, ready, signOut, openAuth }),
    [user, ready, signOut, openAuth],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {awsMode ? <AwsAuthDialog open={dialog.open} reason={dialog.reason} onClose={() => setDialog({ open: false })} onSignIn={signIn} /> : <AuthDialog
        open={dialog.open}
        reason={dialog.reason}
        onClose={() => setDialog({ open: false })}
        onSignIn={signIn}
      />}
    </AuthContext.Provider>
  );
}

function AuthDialog({
  open,
  reason,
  onClose,
  onSignIn,
}: {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSignIn: (u: User) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("CUSTOMER");
  const [users, setUsers] = useState<User[]>(SEED_USERS);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setUsers(loadUsers());
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  function create(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed.includes("@") || !/\p{L}/u.test(trimmed)) return toast("Use a name with letters, without an email address.");
    if (loadUsers().some(u => u.name.toLowerCase() === trimmed.toLowerCase())) return toast("That profile already exists. Pick it above.");
    const u: User = {
      id: "u-" + uid().slice(0, 8),
      name: trimmed,
      email: `demo-${uid().slice(0, 8)}@example.com`,
      role,
    };
    const extra = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]") as User[];
    window.localStorage.setItem(USERS_KEY, JSON.stringify([...extra, u]));
    setName("");
    onSignIn(u);
  }

  const customers = users.filter((u) => u.role === "CUSTOMER");
  const vendors = users.filter((u) => u.role === "VENDOR");

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="sticker m-auto w-[min(92vw,30rem)] p-0 backdrop:bg-dusk/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-6">
        <h2 className="text-3xl">Sign in</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {reason ?? "Pick an account to continue."}
        </p>

        <AccountGroup title="Customers" users={customers} onPick={onSignIn} />
        <AccountGroup title="Vendors" users={vendors} onPick={onSignIn} />

        <form onSubmit={create} className="mt-5 border-t-2 border-ink/15 pt-4">
          <p className="text-sm font-semibold">Or create a demo profile</p>
          <div className="mt-2 flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Display name"
              maxLength={60}
              required
              pattern="[^@]+"
              title="Enter a display name without an @ sign"
              autoComplete="off"
              aria-label="Your name"
              className="sticker-flat h-10 min-w-0 flex-1 px-3 text-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-berry"
            />
            <div role="radiogroup" aria-label="Account type" className="flex">
              {(["CUSTOMER", "VENDOR"] as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={role === r}
                  onClick={() => setRole(r)}
                  className={cn(
                    "h-10 border-2 border-ink px-3 text-sm font-semibold first:rounded-l-[10px] last:rounded-r-[10px] last:border-l-0",
                    role === r ? "bg-ink text-paper" : "bg-paper",
                  )}
                >
                  {r === "CUSTOMER" ? "Customer" : "Vendor"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-ink-soft">
              Local demo only. Use a nickname. No email or password needed.
            </p>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              Create demo profile
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

function AccountGroup({
  title,
  users,
  onPick,
}: {
  title: string;
  users: User[];
  onPick: (u: User) => void;
}) {
  return (
    <div className="mt-4">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {users.map((u) => (
          <li key={u.id}>
            <Button size="sm" onClick={() => onPick(u)}>
              {u.name}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
