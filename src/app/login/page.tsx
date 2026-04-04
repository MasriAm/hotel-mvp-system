import { LoginForm } from "@/components/LoginForm";

type Search = { error?: string };

/**
 * D1 - DESCRIBE: Public sign-in screen that shows optional query errors and posts credentials to `loginAction`.
 * D2 - DECIDE: Everyone hits this before any staff UI; errors must surface when credentials or server config fail.
 * D3 - DESIGN: Centered layout; reads `searchParams.error`; renders `LoginForm` below the alert.
 */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-white">Staff sign in</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in with your app_users username and password.
          </p>
        </div>
        {params.error ? (
          <div
            className="rounded-md border border-red-500/50 bg-red-950/50 px-3 py-2 text-sm text-red-100"
            role="alert"
          >
            {params.error}
          </div>
        ) : null}
        <LoginForm />
      </div>
    </div>
  );
}
