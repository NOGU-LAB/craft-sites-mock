import { THEME_PRESETS } from "./themePresets.js";

// テーマ (フォント / カラー) とサイト名を編集するパネル。
// 変更は即座に親へ通知し、エディタと公開ページの両方に反映される。
export function ThemePanel({ siteName, theme, onChangeName, onChangeTheme }) {
  return (
    <div className="theme-panel">
      <h3>サイト名</h3>
      <input
        type="text"
        value={siteName}
        onChange={(e) => onChangeName(e.target.value)}
      />

      <h3>テーマ</h3>
      <div className="theme-presets">
        {THEME_PRESETS.map((t) => (
          <button
            key={t.preset}
            className={`theme-card ${theme.preset === t.preset ? "active" : ""}`}
            onClick={() => onChangeTheme(t)}
          >
            <span className="theme-swatch" style={{ background: t.primary }} />
            <span className="theme-name" style={{ fontFamily: t.font }}>
              {t.name}
            </span>
          </button>
        ))}
      </div>

      <h3>カスタマイズ</h3>
      <label>アクセント色</label>
      <input
        type="color"
        value={theme.primary}
        onChange={(e) => onChangeTheme({ ...theme, preset: "custom", primary: e.target.value })}
      />
      <label>見出し色</label>
      <input
        type="color"
        value={theme.heading}
        onChange={(e) => onChangeTheme({ ...theme, preset: "custom", heading: e.target.value })}
      />
      <label>背景色</label>
      <input
        type="color"
        value={theme.bg}
        onChange={(e) => onChangeTheme({ ...theme, preset: "custom", bg: e.target.value })}
      />
      <p className="hint">テーマは公開ページにも反映されます。</p>
    </div>
  );
}
