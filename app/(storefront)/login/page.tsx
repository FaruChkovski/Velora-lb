import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeCallbackUrl } from "@/lib/auth-redirect";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your Velora account to track orders and save your favourite frames.",
};

type LoginSearchParams = {
  callbackUrl?: string | string[];
  reset?: string | string[];
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Avoid bouncing back to an auth page after a successful sign-in. */
function sanitizeCallback(value: string | undefined): string {
  const safe = safeCallbackUrl(value, "/");
  const path = safe.split(/[?#]/, 1)[0];
  if (
    path === "/login" ||
    path.startsWith("/login/") ||
    path === "/forgot-password" ||
    path === "/reset-password" ||
    path.startsWith("/reset-password/")
  ) {
    return "/";
  }
  return safe;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;
  const callbackUrl = sanitizeCallback(firstValue(params.callbackUrl));
  const resetSuccess = firstValue(params.reset) === "success";

  return (
    <AuthCard>
      <LoginForm callbackUrl={callbackUrl} resetSuccess={resetSuccess} />
    </AuthCard>
  );
}
