import Link from "next/link";
import { loginAction } from "@/lib/auth-actions";
import { MaterialIcon } from "@/components/MaterialIcon";
import { BTN_PRIMARY_CYAN, CARD_SHELL, INPUT_FIELD } from "@/lib/ui-classes";

/**
 * D1 - DESCRIBE: Renders the staff sign-in card—username and password fields that POST unchanged to `loginAction`, plus optional error alert.
 * D2 - DECIDE: Visual polish must not alter how credentials reach the server; same action and field names preserve working auth.
 * D3 - DESIGN: `CARD_SHELL` bento card; cyan focus on inputs; `MaterialIcon` brand mark; `BTN_PRIMARY_CYAN` submit.
 */
export function LoginForm({ error }: { error?: string }) {
  return (
    <div className="w-full max-w-md">
      <form
        action={loginAction}
        className={`${CARD_SHELL} p-10 shadow-2xl shadow-gray-200/40`}
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div
            className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"
            aria-hidden
          >
            <MaterialIcon name="apartment" className="!text-4xl" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 md:text-[1.75rem]">
            Grand Oryx Operations
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Sign in with your staff username and password.
          </p>
        </div>

        {error ? (
          <div
            className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <div className="space-y-5">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="username"
              className="text-sm font-medium text-gray-700"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              className={`${INPUT_FIELD} px-4 py-3`}
              placeholder="your.username"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="password"
              className="text-sm font-medium text-gray-700"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={`${INPUT_FIELD} px-4 py-3`}
              placeholder="••••••••"
            />
          </div>
        </div>

        <button type="submit" className={`${BTN_PRIMARY_CYAN} mt-8 w-full py-3`}>
          Sign in
        </button>

        <div className="mt-8 border-t border-gray-100 pt-8 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
            Guests
          </p>
          <Link
            href="/book"
            className="mt-3 inline-flex w-full items-center justify-center rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-sm ring-1 ring-gray-900/5 transition-all hover:border-cyan-200 hover:bg-cyan-50/60"
          >
            Book now
          </Link>
        </div>
      </form>
    </div>
  );
}
