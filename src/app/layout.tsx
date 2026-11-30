import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusFixIt — Property Damage Reporting",
  description: "Report and track damaged campus property in under a minute.",
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem('theme');
    if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (localStorage.getItem('campusfixit_reduced_motion') === 'true') {
      root.classList.add('reduce-motion');
    }
    if (localStorage.getItem('campusfixit_high_contrast') === 'true') {
      root.classList.add('high-contrast');
    }
    if (localStorage.getItem('campusfixit_text_scale') === 'large') {
      root.setAttribute('data-text-scale', 'large');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
