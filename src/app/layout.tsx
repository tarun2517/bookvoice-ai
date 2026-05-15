import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookVoice AI",
  description: "Convert PDF books into chapter-wise audio learning content."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
