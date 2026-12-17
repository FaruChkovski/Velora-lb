import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { passwordResetTokenSchema } from "@/lib/validation/auth";

export const PASSWORD_RESET_TTL_MINUTES = 60;
export const PASSWORD_RESET_TTL_MS = PASSWORD_RESET_TTL_MINUTES * 60 * 1000;
/** Minimum gap between reset emails so the endpoint can't be used to spam a user. */
export const PASSWORD_RESET_COOLDOWN_MS = 60 * 1000;

/**
 * Tokens are 256 bits of CSPRNG entropy, so a fast SHA-256 hash is the right
 * choice (no brute-force risk, unlike human passwords): a database leak never
 * exposes usable reset links. The raw token only exists in the emailed URL.
 */
export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newResetToken(): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashPasswordResetToken(token),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  };
}

export type IssueResetTokenResult =
  | { status: "issued"; token: string; expiresAt: Date }
  | { status: "throttled" };

/**
 * Issues a fresh single-use token for a user. Any earlier tokens are deleted
 * so only the newest link works. Repeated requests within the cooldown window
 * are ignored (the previously sent link stays valid).
 */
export async function issuePasswordResetToken(
  userId: string,
): Promise<IssueResetTokenResult> {
  const latest = await prisma.passwordResetToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, expiresAt: true },
  });

  const now = Date.now();
  if (
    latest &&
    latest.expiresAt.getTime() > now &&
    now - latest.createdAt.getTime() < PASSWORD_RESET_COOLDOWN_MS
  ) {
    return { status: "throttled" };
  }

  const { token, tokenHash, expiresAt } = newResetToken();
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId } }),
    prisma.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    }),
  ]);

  return { status: "issued", token, expiresAt };
}

/**
 * Non-consuming validity check used by the /reset-password page before it
 * renders the form. Expired tokens are deleted lazily.
 */
export async function validatePasswordResetToken(
  token: string,
): Promise<{ valid: boolean; expiresAt?: Date }> {
  const parsed = passwordResetTokenSchema.safeParse(token);
  if (!parsed.success) return { valid: false };

  const tokenHash = hashPasswordResetToken(parsed.data);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, expiresAt: true },
  });
  if (!record) return { valid: false };

  if (record.expiresAt.getTime() <= Date.now()) {
    await prisma.passwordResetToken
      .deleteMany({ where: { id: record.id, expiresAt: { lte: new Date() } } })
      .catch(() => undefined);
    return { valid: false };
  }

  return { valid: true, expiresAt: record.expiresAt };
}
