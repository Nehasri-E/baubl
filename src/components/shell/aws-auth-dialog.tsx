"use client";

import { useEffect, useRef, useState } from "react";
import { signUp, signIn, confirmSignUp, resendSignUpCode, resetPassword, confirmResetPassword } from "aws-amplify/auth";
import { configureAws } from "@/lib/aws-config";
import { getAwsUser } from "@/lib/aws-auth";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";

type Stage = "signin" | "signup" | "confirm" | "reset" | "resetConfirm" | "newPassword";
export function AwsAuthDialog({ open, reason, onClose, onSignIn }: {
  open: boolean; reason?: string; onClose: () => void; onSignIn: (user: User) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState<Stage>("signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) { setStage("signin"); setMessage(""); dialog?.showModal(); }
    if (!open && dialog?.open) { dialog.close(); setPassword(""); setCode(""); }
  }, [open]);
  const username = email.trim().toLowerCase();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage("");
    try {
      await configureAws();
      if (stage === "signup") {
        const result = await signUp({ username, password, options: { userAttributes: { email: username, preferred_username: name.trim() } } });
        setStage(result.isSignUpComplete ? "signin" : "confirm");
        setMessage(result.isSignUpComplete ? "Account created. Sign in." : "Enter the code sent to your email.");
      } else if (stage === "confirm") {
        await confirmSignUp({ username, confirmationCode: code.trim() });
        setCode(""); setStage("signin"); setMessage("Email verified. Sign in.");
      } else if (stage === "reset") {
        await resetPassword({ username }); setStage("resetConfirm"); setMessage("Enter the reset code sent to your email.");
      } else if (stage === "resetConfirm") {
        await confirmResetPassword({ username, confirmationCode: code.trim(), newPassword: password });
        setStage("signin"); setCode(""); setPassword(""); setMessage("Password reset. Sign in.");
      } else {
        const result = stage === "newPassword"
          ? await import("aws-amplify/auth").then(m => m.confirmSignIn({ challengeResponse: password }))
          : await signIn({ username, password });
        if (result.isSignedIn) {
          const user = await getAwsUser();
          if (!user) throw new Error("Sign-in did not establish a session.");
          setPassword(""); onSignIn(user);
        } else if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
          await resendSignUpCode({ username }); setStage("confirm"); setMessage("Verify your email first.");
        } else if (result.nextStep.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") {
          setPassword(""); setStage("newPassword"); setMessage("Choose a new password.");
        } else if (result.nextStep.signInStep === "RESET_PASSWORD") {
          setStage("reset");
        } else throw new Error("This sign-in challenge is not supported in the prototype. Contact the deployment owner.");
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Authentication failed."); }
    finally { setBusy(false); }
  }
  const wantsPassword = ["signin", "signup", "resetConfirm", "newPassword"].includes(stage);
  const inputClass = "sticker-flat h-10 w-full px-3 text-sm";
  return <dialog ref={ref} onClose={onClose} onClick={e => e.target === ref.current && !busy && onClose()}
    className="sticker m-auto w-[min(92vw,30rem)] p-6 backdrop:bg-dusk/60 backdrop:backdrop-blur-[2px]">
    <h2 className="text-3xl">{stage === "signup" ? "Create account" : stage === "confirm" ? "Verify email" : stage.startsWith("reset") ? "Reset password" : "Sign in"}</h2>
    <p className="mt-2 text-sm text-ink-soft">{reason ?? "Use your Baubl account. Vendor access is granted by the project administrator."}</p>
    <form onSubmit={submit} className="mt-4 space-y-3">
      <label className="block text-sm">Email<input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={busy || stage === "confirm" || stage === "resetConfirm" || stage === "newPassword"} autoComplete="email" /></label>
      {stage === "signup" && <label className="block text-sm">Name<input className={inputClass} value={name} onChange={e => setName(e.target.value)} required maxLength={100} /></label>}
      {(stage === "confirm" || stage === "resetConfirm") && <label className="block text-sm">Verification code<input className={inputClass} value={code} onChange={e => setCode(e.target.value)} required autoComplete="one-time-code" /></label>}
      {wantsPassword && <label className="block text-sm">Password<input className={inputClass} type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete={stage === "signin" ? "current-password" : "new-password"} /></label>}
      {message && <p role="status" className="text-sm">{message}</p>}
      <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "Please wait…" : stage === "signin" ? "Sign in" : stage === "signup" ? "Create customer account" : "Continue"}</Button>
    </form>
    <div className="mt-3 flex flex-wrap gap-3 text-sm">
      <button disabled={busy} className="underline" onClick={() => { setStage(stage === "signin" ? "signup" : "signin"); setMessage(""); setCode(""); setPassword(""); }}>{stage === "signin" ? "Create account" : "Back to sign in"}</button>
      {stage === "signin" && <button disabled={busy} className="underline" onClick={() => { setStage("reset"); setMessage(""); }}>Forgot password?</button>}
      {stage === "confirm" && <button disabled={busy} className="underline" onClick={async () => {
        setBusy(true); try { await resendSignUpCode({ username }); setMessage("New verification code sent."); }
        catch (error) { setMessage(error instanceof Error ? error.message : "Could not resend code."); }
        finally { setBusy(false); }
      }}>Resend code</button>}
    </div>
  </dialog>;
}
