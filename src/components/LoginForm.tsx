import { loginAction } from "@/lib/auth-actions";

/**
 * D1 - DESCRIBE: Renders the staff sign-in card—username and password fields that POST unchanged to `loginAction`, plus optional error alert.
 * D2 - DECIDE: Visual polish must not alter how credentials reach the server; same action and field names preserve working auth.
 * D3 - DESIGN: White elevated card, `rounded-3xl`, indigo focus rings on inputs, slate primary CTA; `error` prop shows inline alert only when present.
 */
export function LoginForm({ error }: { error?: string }) {
  return (
    <div className="w-full max-w-md">
      <form
        action={loginAction}
        className="rounded-3xl bg-white p-10 shadow-2xl shadow-gray-200/50 ring-1 ring-gray-100/80"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div
            className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700"
            aria-hidden
          >
            <HotelMarkIcon className="h-8 w-8" />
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
              className="w-full rounded-xl border-0 bg-gray-50 px-4 py-3 text-gray-900 outline-none ring-1 ring-transparent transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-600"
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
              className="w-full rounded-xl border-0 bg-gray-50 px-4 py-3 text-gray-900 outline-none ring-1 ring-transparent transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-indigo-600"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button
          type="submit"
          className="mt-8 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2"
        >
          Sign in
        </button>
      </form>
    </div>
  );
}

/**
 * D1 - DESCRIBE: Inline SVG mark of a stylized hotel facade for brand recognition above the form fields.
 * D2 - DECIDE: A lightweight vector avoids external assets and keeps the login bundle self-contained for the demo.
 * D3 - DESIGN: `currentColor` stroke/fill so the parent sets `text-indigo-700`; 24×24 viewBox scales with `className`.
 */
function HotelMarkIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M6 28V12l10-6 10 6v16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 28V14.5L16 10l7 4.5V28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path
        d="M14 18h4M14 22h4M14 26h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="7" r="2" fill="currentColor" opacity="0.35" />
    </svg>
  );
}
