import type { Metadata } from "next";
import { Alfa_Slab_One, Bebas_Neue, Fraunces, Permanent_Marker } from "next/font/google";
import CoronationProvider from "./(poster)/CoronationProvider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT", "WONK"],
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});

const display = Alfa_Slab_One({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-display",
});

const condensed = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-condensed",
});

const marker = Permanent_Marker({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  variable: "--font-marker",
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
      <body className={`${fraunces.variable} ${display.variable} ${condensed.variable} ${marker.variable}`}>
        <CoronationProvider>{children}</CoronationProvider>
      </body>
    </html>
  );
}
