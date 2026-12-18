// Pobiera profil i listę gier z Game Jolt i zapisuje je do games.json.
// Uruchamiane przez GitHub Actions (patrz .github/workflows/deploy.yml),
// można też odpalić lokalnie:  node scripts/update-gamejolt.mjs
// Jeśli Game Jolt nie odpowie, plik games.json zostaje bez zmian.

import { readFile, writeFile } from "node:fs/promises";

const USER = process.env.GAMEJOLT_USER || "PlayandTutoYTPl";
const OUT = new URL("../games.json", import.meta.url);
const API = "https://gamejolt.com/site-api/web";

const STATUS = { 1: "finished", 2: "wip", 3: "canceled", 4: "devlog" };

async function getJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "studio-site-updater (github.com/PlayandTuto/studio)", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} dla ${url}`);
  const data = await res.json();
  return data.payload ?? data;
}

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
  let title = String(g.title ?? "").trim();
  let status = STATUS[g.development_status] ?? "wip";
  // Gry z dopiskiem [Cancelled]/[Anulowane] w tytule traktujemy jako anulowane.
  const tag = title.match(/^\[(cancel+ed|anulowan[aey])\]\s*/i);
  if (tag) { status = "canceled"; title = title.slice(tag[0].length); }
  const thumb = g.thumbnail_media_item?.mediaserver_url || g.img_thumbnail || "";
  return {
    id: g.id,
    title,
    url: `https://gamejolt.com/games/${g.slug}/${g.id}`,
    thumbnail: thumb,
    status,
    platforms: platforms(g.compatibility),
    follower_count: g.follower_count ?? 0,
    description: "",
  };
}

async function main() {
  let previous = {};
  try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch {}

  const [profilePayload, gamesPayload] = await Promise.all([
    getJson(`${API}/profile/@${USER}`),
    getJson(`${API}/library/games/developer/@${USER}`),
  ]);

  const u = profilePayload.user ?? gamesPayload.user ?? {};
  const rawGames = gamesPayload.games ?? [];
  if (!Array.isArray(rawGames)) throw new Error("Nieoczekiwany format odpowiedzi Game Jolt (brak listy gier)");

  // Zachowaj ręcznie dopisane opisy z poprzedniej wersji pliku.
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

  await writeFile(OUT, JSON.stringify(data, null, 2) + "\n");
  console.log(`Zapisano ${games.length} gier dla @${data.profile.username}.`);
}

main().catch((err) => {
  console.warn("Nie udało się pobrać danych z Game Jolt, zostawiam games.json bez zmian:", err.message);
});
