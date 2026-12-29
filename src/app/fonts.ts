import { Golos_Text, Roboto_Condensed } from "next/font/google";
import localFont from "next/font/local";

const golos = Golos_Text({ subsets: ["cyrillic", "latin", "latin-ext"], variable: "--font-golos", display: "swap" });
const condensed = Roboto_Condensed({ subsets: ["cyrillic", "latin", "latin-ext"], variable: "--font-condensed", display: "swap", weight: ["800"] });
// В Golos Text буквы Ğ и ğ нарисованы без дужки. Этот файл (2 КБ) собран из деталей того же шрифта и заменяет только их.
const breve = localFont({
  src: "./gbreve.woff2",
  variable: "--font-breve",
  weight: "400 900",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+11E-11F" }],
});

export const fontClass = `${golos.variable} ${condensed.variable} ${breve.variable}`;
