import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import Shell from "../components/site/Shell";
import "./globals.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap"
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap"
});

export const metadata = {
  title: "Araki Hideki",
  description:
    "Independent practice of Araki Hideki, Kumamoto. Business systems, web and mobile products, APIs, and automation since 2007. Correspondence in English, and in French when useful. Japan, UTC+9.",
  icons: { icon: "/favicon.svg" }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
