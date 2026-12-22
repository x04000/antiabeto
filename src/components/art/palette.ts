import type { Hue } from "@shared/catalog.ts";

export const INK = "#171717";
export const PAPER = "#FFFDF8";
export const CREAM = "#F5F0E6";
export const FOREST = "#17251D";
export const PINE = "#263D30";
export const BERRY = "#D75C4D";
export const GOLD = "#E6C878";

/** Illustration tints. Derived from the brand palette, never new hues. */
export const HUES: Record<Hue, { main: string; light: string; dark: string }> = {
  berry: { main: BERRY, light: "#F4CFC8", dark: "#A93C2F" },
  gold: { main: GOLD, light: "#F7EDCF", dark: "#B8923A" },
  pine: { main: "#4F7D61", light: "#D3E3D6", dark: PINE },
  cream: { main: "#E4D7BC", light: "#F8F3E8", dark: "#B9A884" },
};

export const ART_FONT = "'Bricolage Grotesque Variable', 'Arial Narrow', Arial, sans-serif";
