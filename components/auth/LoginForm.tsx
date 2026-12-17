"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AuthPanel } from "@/components/AuthPanel";
import { toast } from "@/lib/toast";

const RESET_SUCCESS_MESSAGE =
  "Your password has been updated. Sign in with your new password.";

export function LoginForm({
  callbackUrl,
  resetSuccess,
}: {
  callbackUrl: string;
  resetSuccess: boolean;
}) {
  const router = useRouter();
  const { status } = useSession();
  const notifiedReset = useRef(false);

  useEffect(() => {
    if (!resetSuccess || notifiedReset.current) return;
    notifiedReset.current = true;
    toast.success(RESET_SUCCESS_MESSAGE);
  }, [resetSuccess]);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(callbackUrl);
    }
  }, [status, callbackUrl, router]);

  return (
    <AuthPanel
      callbackUrl={callbackUrl}
      notice={resetSuccess ? RESET_SUCCESS_MESSAGE : null}
      onSuccess={() => {
        router.replace(callbackUrl);
        router.refresh();
      }}
    />
  );
}
