"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <div className="flex w-full flex-col justify-center px-8 sm:px-16 lg:w-1/2">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2">
            <Sun className="h-8 w-8 text-primary" />
            <div>
              <p className="text-lg font-semibold text-navy">Zenrise</p>
              <p className="text-xs text-slate-500">Operations Suite</p>
            </div>
          </div>

          <h1 className="mb-6 text-2xl font-semibold text-navy">Welcome back</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-navy">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-navy">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="rounded border-slate-300 text-primary focus:ring-primary" defaultChecked />
              Remember me
            </label>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Signing in…" : "Login"}
            </button>

            <p className="text-center text-sm text-slate-500">
              <a href="#" className="hover:text-primary">
                Forgot password?
              </a>
            </p>
          </form>
        </div>
      </div>

      <div className="hidden w-1/2 items-center justify-center bg-navy-900 lg:flex">
        <div className="text-center text-white">
          <Sun className="mx-auto mb-4 h-24 w-24 text-primary" />
          <p className="text-xl font-semibold">Powering Solar Operations</p>
        </div>
      </div>
    </div>
  );
}
