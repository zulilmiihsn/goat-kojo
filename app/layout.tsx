import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import "./globals.css";

const garamond = EB_Garamond({ 
  subsets: ["latin"],
  weight: "700",
  display: "swap",
});

const title = "Joel Kojo — The GOAT";
const description =
  "Poster interaktif buatan fans Indonesia untuk merayakan gol Joel Kojo di Piala Asia 2023.";

export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: "Zul Ilmi Ihsan" }],
  openGraph: { title, description, type: "website", locale: "id_ID" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={garamond.className}>{children}</body>
    </html>
  );
}
