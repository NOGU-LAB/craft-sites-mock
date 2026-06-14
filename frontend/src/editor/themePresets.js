// テーマプリセット (フォント + アクセント色 + 見出し色 + 背景)。
// public ページ側 (renderer.py の DEFAULT_THEME) とキーを揃えている。
export const THEME_PRESETS = [
  {
    preset: "simple",
    name: "シンプル",
    font: "system-ui, -apple-system, 'Hiragino Sans', sans-serif",
    primary: "#1a73e8",
    heading: "#202124",
    bg: "#ffffff",
  },
  {
    preset: "classic",
    name: "クラシック",
    font: "Georgia, 'Times New Roman', 'Hiragino Mincho ProN', serif",
    primary: "#b8860b",
    heading: "#2b2b2b",
    bg: "#fcfbf7",
  },
  {
    preset: "modern",
    name: "モダン",
    font: "'Helvetica Neue', Arial, 'Hiragino Sans', sans-serif",
    primary: "#111111",
    heading: "#111111",
    bg: "#ffffff",
  },
  {
    preset: "vivid",
    name: "ビビッド",
    font: "'Trebuchet MS', 'Hiragino Sans', sans-serif",
    primary: "#e91e63",
    heading: "#311432",
    bg: "#fffafc",
  },
  {
    preset: "nature",
    name: "ナチュラル",
    font: "'Avenir Next', 'Hiragino Sans', sans-serif",
    primary: "#2e7d32",
    heading: "#1b3a23",
    bg: "#f6faf5",
  },
];
