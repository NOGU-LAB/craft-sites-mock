// バックエンド API クライアント。fetch をラップするだけの薄い層。

const API_ORIGIN = "http://127.0.0.1:8000";
const BASE_URL = `${API_ORIGIN}/api`;
const JSON_HEADERS = { "Content-Type": "application/json" };

export async function listPages() {
  const res = await fetch(`${BASE_URL}/pages`);
  return res.json();
}

export async function getPage(slug) {
  const res = await fetch(`${BASE_URL}/pages/${slug}`);
  if (!res.ok) return null;
  return res.json();
}

export async function createPage(title) {
  const res = await fetch(`${BASE_URL}/pages`, {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify({ title }),
  });
  return res.json();
}

// payload: { title, content, meta_description, og_image, lang } の部分集合
export async function updatePage(id, payload) {
  const res = await fetch(`${BASE_URL}/pages/${id}`, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  return res.json();
}

// 公開 (クロール可能) ページ・sitemap の URL
export const publicPageUrl = (slug) => `${API_ORIGIN}/p/${slug}`;
export const sitemapUrl = () => `${API_ORIGIN}/sitemap.xml`;

// --- サイト設定 (サイト名 / テーマ) ---
export async function getSite() {
  const res = await fetch(`${BASE_URL}/site`);
  return res.json();
}

export async function updateSite(payload) {
  const res = await fetch(`${BASE_URL}/site`, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function deletePage(id) {
  const res = await fetch(`${BASE_URL}/pages/${id}`, { method: "DELETE" });
  return res.json();
}
