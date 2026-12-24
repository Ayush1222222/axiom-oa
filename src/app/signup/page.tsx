import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create your account | AxiomOA" };

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect("/");

  return <AuthForm mode="signup" />;
}
