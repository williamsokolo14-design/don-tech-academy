import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DON TECH ACADEMY | Learn. Build. Innovate.",
    template: "%s | DON TECH ACADEMY"
  },
  description:
    "Build practical technology skills with DON TECH ACADEMY. Learn. Build. Innovate.",
  applicationName: "DON TECH ACADEMY"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
