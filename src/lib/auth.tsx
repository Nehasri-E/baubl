"use client";

/**
 * Auth context, backed by Amazon Cognito. The sign-in / sign-up UI lives in
 * components/shell/aws-auth-dialog.tsx; every page only needs `useAuth()`.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signOut as cognitoSignOut } from "aws-amplify/auth";
import { getAwsUser } from "./aws-auth";
import { AwsAuthDialog } from "@/components/shell/aws-auth-dialog";
import { toast } from "./store/toast";
import { useEditor } from "./store/editor";
import type { User } from "./types";

interface AuthContextValue {
  user: User | null;
  /** False until the first session check has finished. */
  ready: boolean;
  signOut: () => void;
  /** Opens the sign-in dialog. Observe `user` for the result. */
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
    getAwsUser()
      .then(setUser)
      .catch((err) => toast(err instanceof Error ? err.message : "Sign-in is unavailable right now."))
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback((u: User) => {
    setUser(u);
    setDialog({ open: false });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await cognitoSignOut();
      useEditor.getState().reset();
      // One full navigation clears cached pages and avoids competing owner redirects.
      window.location.replace("/");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Sign-out failed.");
    }
  }, []);

  const openAuth = useCallback((reason?: string) => setDialog({ open: true, reason }), []);

  const value = useMemo(() => ({ user, ready, signOut, openAuth }), [user, ready, signOut, openAuth]);

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AwsAuthDialog
        open={dialog.open}
        reason={dialog.reason}
        onClose={() => setDialog({ open: false })}
        onSignIn={signIn}
      />
    </AuthContext.Provider>
  );
}
