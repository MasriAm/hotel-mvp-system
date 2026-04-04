import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hotel Management MVP",
  description: "Front desk and operations dashboard",
};

/**
 * D1 - DESCRIBE: Root HTML shell loading Poppins, global tokens, and Material Icons Round for `MaterialIcon`.
 * D2 - DECIDE: Single font stack + one icon webfont keeps bundle lean versus per-route icon packs.
 * D3 - DESIGN: `bg-gray-50` canvas; `antialiased`; round glyph set matches premium SaaS dashboards.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Round"
        />
      </head>
      <body className="min-h-full flex flex-col bg-gray-50 font-sans text-gray-900">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            classNames: {
              toast:
                "border border-gray-200 bg-white font-sans text-gray-900 shadow-lg",
              success:
                "border-emerald-200 bg-emerald-50 text-emerald-950",
              error: "border-rose-200 bg-rose-50 text-rose-950",
              info: "border-cyan-200 bg-cyan-50 text-cyan-950",
            },
          }}
        />
      </body>
    </html>
  );
}
