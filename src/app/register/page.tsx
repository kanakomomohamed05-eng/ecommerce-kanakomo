import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = {
  title: "Inscription",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-4 py-16">
      <Suspense fallback={<div className="text-sm text-zinc-400">Chargement...</div>}>
        <AuthForm mode="register" />
      </Suspense>
    </div>
  );
}
