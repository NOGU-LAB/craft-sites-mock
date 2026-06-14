// サイト共通ヘッダー (Google Sites のヘッダーナビ相当)。
// サイト名 + 全ページへのナビゲーションを表示する。Craft のノードではなく
// サイトの「外枠 (chrome)」なので、編集対象にはならない。
export function SiteHeader({ siteName, pages, currentSlug, theme, onNav }) {
  return (
    <header
      className="site-header"
      style={{ borderBottom: `3px solid ${theme.primary}` }}
    >
      <div className="site-header-inner">
        <span className="site-name" style={{ color: theme.heading }}>
          {siteName}
        </span>
        <nav className="site-nav">
          {pages.map((p) => {
            const active = p.slug === currentSlug;
            return (
              <a
                key={p.id}
                onClick={() => onNav(p.slug)}
                className={active ? "active" : ""}
                style={
                  active
                    ? { color: theme.primary, borderBottomColor: theme.primary }
                    : undefined
                }
              >
                {p.title}
              </a>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
