// Pobiera z Game Jolt profil, gry i posty, a potem zapisuje games.json i posts.json.
// Uruchamiane przez GitHub Actions (.github/workflows/deploy.yml),
// można też lokalnie:  node scripts/update-gamejolt.mjs
// Jeśli Game Jolt nie odpowie, dany plik zostaje bez zmian.

import { readFile, writeFile } from "node:fs/promises";

const USER = process.env.GAMEJOLT_USER || "PlayandTutoYTPl";
const GAMES_OUT = new URL("../games.json", import.meta.url);
const POSTS_OUT = new URL("../posts.json", import.meta.url);
const API = "https://gamejolt.com/site-api/web";
const MAX_PAGES = 30; // 10 postów na stronę → do 300 postów

const STATUS = { 1: "finished", 2: "wip", 3: "canceled", 4: "devlog" };
const CANCEL_TAG = /^\[(cancel+ed|anulowan[aey])\]\s*/i;

async function getJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "studio-site-updater (github.com/PlayandTuto/studio)", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} dla ${url}`);
  const data = await res.json();
  return data.payload ?? data;
}

async function readOld(file) {
  try { return JSON.parse(await readFile(file, "utf8")); } catch { return {}; }
}

const cleanTitle = (t) => String(t ?? "").trim().replace(CANCEL_TAG, "");
const gameUrl = (g) => `https://gamejolt.com/games/${g.slug}/${g.id}`;

function platforms(c = {}) {
  const out = [];
  if (c.os_windows || c.os_windows_64) out.push("Windows");
  if (c.os_mac || c.os_mac_64) out.push("macOS");
  if (c.os_linux || c.os_linux_64) out.push("Linux");
  if (c.os_other) out.push("Inne");
  if (c.type_html || c.type_flash || c.type_unity || c.type_applet || c.type_silverlight) out.push("Przeglądarka");
  if (c.type_rom) out.push("ROM");
  return out;
}

function mapGame(g) {
  const raw = String(g.title ?? "").trim();
  return {
    id: g.id,
    title: cleanTitle(raw),
    url: gameUrl(g),
    thumbnail: g.thumbnail_media_item?.mediaserver_url || g.img_thumbnail || "",
    status: CANCEL_TAG.test(raw) ? "canceled" : STATUS[g.development_status] ?? "wip",
    platforms: platforms(g.compatibility),
    follower_count: g.follower_count ?? 0,
    description: "",
  };
}

function mapPost(p) {
  const media = (p.media || [])[0];
  return {
    id: p.id,
    url: p.url || `https://gamejolt.com/p/${p.slug}`,
    published: p.published_on || p.added_on,
    text: String(p.leadStr ?? "").trim(),
    has_article: !!p.has_article,
    image: media ? media.mediaserver_url || media.img_url || null : null,
    likes: p.like_count ?? 0,
    comments: p.comment_count ?? 0,
    game: p.game ? { id: p.game.id, title: cleanTitle(p.game.title), url: gameUrl(p.game) } : null,
  };
}

// Pobiera kolejne strony kanału postów, aż skończą się nowe wpisy.
async function fetchFeed(path) {
  const posts = new Map();
  let scrollId = null;
  for (let i = 0; i < MAX_PAGES; i++) {
    const qs = scrollId ? `?scrollId=${encodeURIComponent(scrollId)}&scrollDirection=from` : "";
    const payload = await getJson(`${API}/posts/fetch/${path}${qs}`);
    const items = payload.items || [];
    let added = 0;
    for (const it of items) {
      const p = it.action_resource_model;
      if (!p || ["draft", "removed", "temp"].includes(p.status)) continue;
      if (p.user?.username && p.user.username.toLowerCase() !== USER.toLowerCase()) continue;
      if (!posts.has(p.id)) { posts.set(p.id, mapPost(p)); added++; }
    }
    const last = items.at(-1)?.scroll_id;
    if (!added || !last || last === scrollId || items.length < (payload.perPage || 10)) break;
    scrollId = last;
  }
  return [...posts.values()];
}

async function updateGames() {
  const previous = await readOld(GAMES_OUT);
  const [profilePayload, gamesPayload] = await Promise.all([
    getJson(`${API}/profile/@${USER}`),
    getJson(`${API}/library/games/developer/@${USER}`),
  ]);
  const u = profilePayload.user ?? gamesPayload.user ?? {};
  const rawGames = gamesPayload.games;
  if (!Array.isArray(rawGames)) throw new Error("Nieoczekiwany format odpowiedzi Game Jolt (brak listy gier)");

  const oldById = new Map((previous.games ?? []).map((g) => [g.id, g]));
  const games = rawGames.map(mapGame).map((g) => ({ ...g, description: oldById.get(g.id)?.description ?? "" }));

  const data = {
    updated: new Date().toISOString(),
    profile: {
      id: u.id,
      username: u.username ?? USER,
      display_name: u.display_name ?? u.username ?? USER,
      url: `https://gamejolt.com/@${u.username ?? USER}`,
      avatar: u.img_avatar ?? previous.profile?.avatar ?? "",
      header: u.header_media_item?.mediaserver_url ?? previous.profile?.header ?? "",
      follower_count: u.follower_count ?? 0,
    },
    games,
  };
  await writeFile(GAMES_OUT, JSON.stringify(data, null, 2) + "\n");
  console.log(`games.json: ${games.length} gier.`);
  return games;
}

async function updatePosts(games) {
  const all = new Map();
  // Posty z profilu…
  for (const p of await fetchFeed(`user/@${USER}`)) all.set(p.id, p);
  // …oraz devlogi publikowane tylko na stronach gier (jeśli Game Jolt je udostępni).
  for (const g of games) {
    try {
      for (const p of await fetchFeed(`game/${g.id}`)) if (!all.has(p.id)) all.set(p.id, p);
    } catch (e) {
      console.warn(`Pominięto kanał gry ${g.title}: ${e.message}`);
    }
  }
  const posts = [...all.values()].sort((a, b) => b.published - a.published);
  if (!posts.length) throw new Error("Game Jolt nie zwrócił żadnych postów");
  await writeFile(POSTS_OUT, JSON.stringify({ updated: new Date().toISOString(), posts }, null, 2) + "\n");
  console.log(`posts.json: ${posts.length} postów.`);
}

let games = [];
try { games = await updateGames(); }
catch (e) { console.warn("Nie udało się pobrać gier, zostawiam games.json:", e.message); games = (await readOld(GAMES_OUT)).games ?? []; }
try { await updatePosts(games); }
catch (e) { console.warn("Nie udało się pobrać postów, zostawiam posts.json:", e.message); }
