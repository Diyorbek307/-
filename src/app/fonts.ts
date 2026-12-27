import { Golos_Text, Roboto_Condensed } from "next/font/google";

const golos = Golos_Text({ subsets: ["cyrillic"], variable: "--font-golos", display: "swap" });
const condensed = Roboto_Condensed({ subsets: ["cyrillic"], variable: "--font-condensed", display: "swap", weight: ["800"] });

export const fontClass = `${golos.variable} ${condensed.variable}`;
