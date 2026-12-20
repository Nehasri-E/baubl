"use client";

import { useEffect, useRef, useState } from "react";
import {
  confirmResetPassword,
  confirmSignIn,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  signIn,
  signUp,
} from "aws-amplify/auth";
import { Button } from "@/components/ui/button";
import { getAwsUser } from "@/lib/aws-auth";
import { configureAws } from "@/lib/aws-config";
import type { Role, User } from "@/lib/types";
import { cn } from "@/lib/utils";

type Stage = "signin" | "signup" | "confirm" | "reset" | "resetConfirm" | "newPassword";

const TITLE: Record<Stage, string> = {
  signin: "Sign in",
  signup: "Create account",
  confirm: "Check your email",
  reset: "Reset password",
  resetConfirm: "Choose a new password",
  newPassword: "Choose a new password",
};

const PASSWORD_HINT = "At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.";

/** Cognito's raw messages are fine for most errors; these are the ones people actually hit. */
function friendly(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAuthorizedException": return "Wrong email or password.";
    case "UserNotFoundException": return "No account uses that email. Create one instead.";
    case "CodeMismatchException": return "That code isn't right. Check the latest email and try again.";
    case "ExpiredCodeException": return "That code has expired. Request a new one.";
    case "InvalidPasswordException": return PASSWORD_HINT;
    case "LimitExceededException":
    case "TooManyRequestsException": return "Too many attempts. Wait a few minutes and try again.";
    case "UserAlreadyAuthenticatedException": return "You're already signed in. Reload the page.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export function AwsAuthDialog({
  open,
  reason,
  onClose,
  onSignIn,
}: {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSignIn: (user: User) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState<Stage>("signin");
  const [role, setRole] = useState<Role>("CUSTOMER");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) {
      setStage("signin");
      setMessage("");
      dialog?.showModal();
    }
    if (!open && dialog?.open) {
      dialog.close();
      setPassword("");
      setCode("");
    }
  }, [open]);

  const username = email.trim().toLowerCase();

  function go(next: Stage, note = "") {
    setStage(next);
    setMessage(note);
    setCode("");
    setPassword("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await configureAws();

      if (stage === "signup") {
        try {
          const result = await signUp({
            username,
            password,
            options: {
              userAttributes: { email: username, preferred_username: name.trim(), "custom:role": role },
            },
          });
          if (result.isSignUpComplete) go("signin", "Account created. Sign in.");
          else go("confirm", `We sent a 6-digit code to ${username}. Enter it to finish.`);
        } catch (error) {
          if (error instanceof Error && error.name === "UsernameExistsException") {
            // Registered but never verified? Send a fresh code. Already verified? Point to sign-in.
            try {
              await resendSignUpCode({ username });
              go("confirm", "That email is already registered but not verified. We sent a new code.");
            } catch {
              go("signin", "That email already has an account. Sign in instead.");
            }
          } else throw error;
        }
      } else if (stage === "confirm") {
        await confirmSignUp({ username, confirmationCode: code.trim() });
        go("signin", "Email verified. Sign in to continue.");
      } else if (stage === "reset") {
        await resetPassword({ username });
        go("resetConfirm", "We emailed you a reset code.");
      } else if (stage === "resetConfirm") {
        await confirmResetPassword({ username, confirmationCode: code.trim(), newPassword: password });
        go("signin", "Password updated. Sign in.");
      } else {
        const result =
          stage === "newPassword"
            ? await confirmSignIn({ challengeResponse: password })
            : await signIn({ username, password });
        if (result.isSignedIn) {
          const user = await getAwsUser();
          if (!user) throw new Error("Sign-in didn't create a session. Try again.");
          setPassword("");
          onSignIn(user);
        } else if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
          await resendSignUpCode({ username });
          go("confirm", "Verify your email first. We sent a new code.");
        } else if (result.nextStep.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") {
          go("newPassword", "Choose a new password to continue.");
        } else if (result.nextStep.signInStep === "RESET_PASSWORD") {
          go("reset", "Reset your password to continue.");
        } else {
          throw new Error("This sign-in step isn't supported. Contact the project owner.");
        }
      }
    } catch (error) {
      setMessage(friendly(error));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    try {
      await resendSignUpCode({ username });
      setMessage("New code sent. Check your inbox and spam folder.");
    } catch (error) {
      setMessage(friendly(error));
    } finally {
      setBusy(false);
    }
  }

  const emailLocked = stage === "confirm" || stage === "resetConfirm" || stage === "newPassword";
  const wantsPassword = stage === "signin" || stage === "signup" || stage === "resetConfirm" || stage === "newPassword";
  const wantsCode = stage === "confirm" || stage === "resetConfirm";
  const field = "sticker-flat mt-1 h-10 w-full px-3 text-sm font-normal outline-offset-2 focus-visible:outline-2 focus-visible:outline-berry";

  const submitLabel =
    stage === "signin" ? "Sign in"
    : stage === "signup" ? (role === "VENDOR" ? "Create vendor account" : "Create account")
    : stage === "confirm" ? "Verify email"
    : stage === "reset" ? "Send reset code"
    : "Save password";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && !busy && onClose()}
      aria-label={TITLE[stage]}
      className="sticker m-auto w-[min(92vw,30rem)] p-6 backdrop:bg-dusk/60 backdrop:backdrop-blur-[2px]"
    >
      <h2 className="text-3xl">{TITLE[stage]}</h2>
      <p className="mt-2 text-sm text-ink-soft">
        {stage === "signup"
          ? "Free. You'll confirm your email with a 6-digit code."
          : stage === "signin"
            ? (reason ?? "Sign in to save trees and order from vendors.")
            : ""}
      </p>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {stage === "signup" && (
          <fieldset>
            <legend className="text-sm font-semibold">I want to</legend>
            <div role="radiogroup" aria-label="Account type" className="mt-1 grid grid-cols-2">
              {([
                ["CUSTOMER", "Design and order trees"],
                ["VENDOR", "Build trees for customers"],
              ] as [Role, string][]).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={role === r}
                  onClick={() => setRole(r)}
                  className={cn(
                    "border-2 border-ink px-3 py-2 text-left text-sm font-semibold first:rounded-l-[10px] last:rounded-r-[10px] last:border-l-0",
                    role === r ? "bg-ink text-paper" : "bg-paper hover:bg-brass/25",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <label className="block text-sm font-semibold">
          Email
          <input
            className={field}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy || emailLocked}
            autoComplete="email"
          />
        </label>

        {stage === "signup" && (
          <label className="block text-sm font-semibold">
            {role === "VENDOR" ? "Business name" : "Your name"}
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} autoComplete={role === "VENDOR" ? "organization" : "name"} />
          </label>
        )}

        {wantsCode && (
          <label className="block text-sm font-semibold">
            Verification code
            <input className={field} value={code} onChange={(e) => setCode(e.target.value)} required inputMode="numeric" autoComplete="one-time-code" />
          </label>
        )}

        {wantsPassword && (
          <label className="block text-sm font-semibold">
            {stage === "resetConfirm" || stage === "newPassword" ? "New password" : "Password"}
            <input
              className={field}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={stage === "signin" ? "current-password" : "new-password"}
            />
            {stage !== "signin" && <span className="mt-1 block text-xs font-normal text-ink-soft">{PASSWORD_HINT}</span>}
          </label>
        )}

        {message && <p role="status" className="rounded-lg bg-brass/30 p-3 text-sm">{message}</p>}

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>
          {busy ? "Please wait…" : submitLabel}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {(stage === "signin" || stage === "signup") && (
          <button type="button" disabled={busy} className="font-semibold underline underline-offset-4 hover:text-berry" onClick={() => go(stage === "signin" ? "signup" : "signin")}>
            {stage === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
          </button>
        )}
        {stage === "signin" && (
          <button type="button" disabled={busy} className="underline underline-offset-4 hover:text-berry" onClick={() => go("reset")}>
            Forgot password?
          </button>
        )}
        {stage === "confirm" && (
          <button type="button" disabled={busy} className="underline underline-offset-4 hover:text-berry" onClick={resend}>
            Send a new code
          </button>
        )}
        {stage !== "signin" && stage !== "signup" && (
          <button type="button" disabled={busy} className="underline underline-offset-4 hover:text-berry" onClick={() => go("signin")}>
            Back to sign in
          </button>
        )}
      </div>
    </dialog>
  );
}
