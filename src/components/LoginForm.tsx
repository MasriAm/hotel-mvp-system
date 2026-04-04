import { loginAction } from "@/lib/auth-actions";

/**
 * D1 - DESCRIBE: Username/password form that posts to the `loginAction` server action for `app_users` authentication.
 * D2 - DECIDE: Front desk needs a minimal, fast path to sign in during the live demo without OAuth complexity.
 * D3 - DESIGN: Fields `username` and `password` match `app_users.username` / `app_users.password`; Tailwind-only layout.
 */
export function LoginForm() {
  return (
    <form action={loginAction} className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="username" className="text-sm text-slate-300">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none ring-slate-500 focus:ring-2"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm text-slate-300">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none ring-slate-500 focus:ring-2"
        />
      </div>
      <button
        type="submit"
        className="rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white hover:bg-sky-500"
      >
        Sign in
      </button>
    </form>
  );
}
