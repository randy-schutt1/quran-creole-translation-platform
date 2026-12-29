import { BookOpen, Library, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loginAction } from "@/lib/actions/auth";
import { booksSignInEnabled } from "@/lib/auth/books";
import { SUPABASE_AUTH_ENABLED } from "@/lib/auth/supabase-auth";
import { MagicLinkForm } from "@/components/shared/magic-link-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; to?: string }>;
}) {
  const { error, to } = await searchParams;
  return (
    <main className="min-h-screen grid place-items-center bg-gradient-to-br from-haiti-blue via-haiti-navy to-haiti-deepest text-white p-6">
      <div className="w-full max-w-md">
        {/* Logo + title */}
        <div className="text-center mb-8">
          <div
            className="mx-auto h-14 w-14 rounded-full grid place-items-center ring-2 ring-white/25 shadow-[0_2px_12px_rgba(212,175,55,0.45)] mb-4"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 55%, #9C7A1F 100%)",
            }}
          >
            <BookOpen className="h-7 w-7 text-haiti-navy" strokeWidth={2.25} />
          </div>
          <h1 className="text-2xl font-semibold leading-tight">
            Haitian Creole<br />Qur&apos;an Meanings
          </h1>
          <p className="text-[12.5px] uppercase tracking-wider text-white/55 mt-2">
            Translation Review Platform
          </p>
        </div>

        {/* Card */}
        <div className="rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur-sm p-6 shadow-pop">
          <h2 className="text-sm font-semibold flex items-center gap-2 mb-1">
            <Lock className="h-4 w-4 text-gold" /> Reviewer Sign-In
          </h2>
          <p className="text-[12.5px] text-white/70 mb-5">
            Enter the shared review password to continue.
          </p>

          <form action={loginAction} className="space-y-3">
            {to === "books" && <input type="hidden" name="to" value="books" />}
            <Input
              type="text"
              name="displayName"
              required
              autoFocus
              autoComplete="name"
              placeholder="Your name (for audit log)"
              className="bg-white text-ink placeholder:text-muted"
              maxLength={80}
            />
            <Input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              className="bg-white text-ink placeholder:text-muted"
            />
            {error && (
              <p className="text-[12.5px] text-red-200 bg-red-500/20 ring-1 ring-red-300/40 rounded-md px-3 py-2">
                {error === "rate"
                  ? "Too many attempts. Wait a few minutes and try again."
                  : error === "books"
                    ? "The book platform did not answer. Sign in here."
                    : "Incorrect password."}
              </p>
            )}
            <Button type="submit" className="w-full">
              Sign In
            </Button>
          </form>

          {booksSignInEnabled() && (
            <a
              href="/auth/from-books"
              className="mt-3 flex min-h-10 items-center justify-center gap-2 rounded-md bg-white/10 px-4 text-sm font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/20"
            >
              <Library className="h-4 w-4" /> Use my book platform sign-in
            </a>
          )}

          {SUPABASE_AUTH_ENABLED && (
            <>
              <div className="my-5 flex items-center gap-3 text-[11px] text-white/45">
                <span className="flex-1 h-px bg-white/15" />
                or
                <span className="flex-1 h-px bg-white/15" />
              </div>
              <h3 className="text-sm font-semibold mb-2 text-white/90">Magic link sign-in</h3>
              <MagicLinkForm />
            </>
          )}
        </div>

        <p className="text-center text-[11.5px] text-white/45 mt-6">
          Internal scholarly review platform. Not a public reader.
        </p>
      </div>
    </main>
  );
}
