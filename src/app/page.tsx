import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * D1 - DESCRIBE: Root URL sends authenticated users to the dashboard and everyone else to the login page.
 * D2 - DECIDE: Avoids a dead home page during the hackathon while middleware skips `/` for performance.
 * D3 - DESIGN: Server component; awaits `getSession()` then `redirect()`.
 */
export default async function Home() {
  const session = await getSession();
  if (session) {
    redirect("/dashboard");
  }
  redirect("/login");
}
