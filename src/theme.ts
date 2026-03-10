/**
 * Catppuccin Mocha — https://catppuccin.com/palette
 *
 * Paleta completa del tema Catppuccin Mocha para usar en toda la TUI.
 * Importar este objeto en cualquier pantalla o componente.
 */
export const theme = {
  // ── Base ────────────────────────────────────────────────────────────────────
  base: "#1e1e2e",      // fondo principal (Crust)
  mantle: "#181825",    // fondo ligeramente más oscuro
  crust: "#11111b",     // fondo más profundo

  // ── Surface ─────────────────────────────────────────────────────────────────
  surface0: "#313244",  // cajas / paneles
  surface1: "#45475a",  // bordes sutiles
  surface2: "#585b70",  // elementos deshabilitados

  // ── Overlay ──────────────────────────────────────────────────────────────────
  overlay0: "#6c7086",  // texto muy apagado
  overlay1: "#7f849c",  // texto apagado
  overlay2: "#9399b2",  // texto secundario

  // ── Text ────────────────────────────────────────────────────────────────────
  text: "#cdd6f4",      // texto principal
  subtext0: "#a6adc8",  // texto secundario
  subtext1: "#bac2de",  // texto terciario

  // ── Accent colors ───────────────────────────────────────────────────────────
  lavender: "#b4befe",  // acento principal (lavanda)
  blue: "#89b4fa",      // azul
  sapphire: "#74c7ec",  // zafiro
  sky: "#89dceb",       // celeste
  teal: "#94e2d5",      // verde agua
  green: "#a6e3a1",     // verde (éxito / completado)
  yellow: "#f9e2af",    // amarillo (activo / advertencia)
  peach: "#fab387",     // melocotón
  maroon: "#eba0ac",    // granate
  red: "#f38ba8",       // rojo
  mauve: "#cba6f7",     // malva
  pink: "#f5c2e7",      // rosa
  flamingo: "#f2cdcd",  // flamingo
  rosewater: "#f5e0dc", // rosa agua

  // ── Semantic tokens ──────────────────────────────────────────────────────────
  userAccent: "#cba6f7", // acento del usuario: bubble + composer (mauve)
} as const;

export type Theme = typeof theme;
