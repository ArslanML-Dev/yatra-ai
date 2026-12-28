import type { Metadata } from "next";
import { AuthCallback } from "@/features/account/components/AuthCallback";

export const metadata: Metadata = { title: "Signing you in — Yatranama", robots: { index: false } };

export default function AuthCallbackPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <AuthCallback />
    </div>
  );
}
