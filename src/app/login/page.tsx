import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in | AxiomOA" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const securityLogout = (await searchParams).reason === "security";
  // After a security sign-out the cookie may not be cleared yet, so stay and show the reason.
  if (!securityLogout && (await getCurrentUser())) redirect("/");

  // Password sign-in is only for the administrator, who exists in development or when these are set.
  const adminLink =
    process.env.NODE_ENV !== "production" ||
    Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

  return <AuthForm mode="signin" securityLogout={securityLogout} adminLink={adminLink} />;
}
