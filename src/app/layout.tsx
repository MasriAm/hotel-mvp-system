import type { Metadata } from "next";
import { Poppins } from "next/font/google";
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
      </body>
    </html>
  );
}
