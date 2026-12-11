"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

export type RegisterResult = { ok: true } | { ok: false; error: string };

/**
 * Creates a Credentials user (the Prisma adapter never creates credential
 * accounts itself). Duplicate emails get a generic message.
 */
export async function registerWithCredentials(
  name: string,
  email: string,
  password: string,
): Promise<RegisterResult> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) return { ok: false, error: "Please enter your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < 6) {
    return { ok: false, error: "Password should be at least 6 characters." };
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });
    if (existing) {
      return { ok: false, error: "An account with this email already exists." };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        role: "CUSTOMER",
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
