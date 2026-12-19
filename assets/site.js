/* Wspólny skrypt wszystkich podstron. Strona wybierana atrybutem <body data-page="...">. */
(() => {
  const C = window.CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const GJ_ICON = '<svg class="gj-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>';
  const YT_ICON = '<svg class="gj-mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9L15.5 12z"/></svg>';
  const STATUS_LABEL = { finished: "Ukończona", wip: "W produkcji", devlog: "Devlog", canceled: "Anulowana" };
  const RATING_LABEL = { everyone: "Dla wszystkich", teen: "Nastolatki", mature: "Dla dorosłych", none: "Bez oceny" };
  const CONTENT_LABEL = {
    cartoon_violence: "Przemoc kreskówkowa", fantasy_violence: "Przemoc fantasy", realistic_violence: "Realistyczna przemoc",
    bloodshed: "Krew", sexual_violence: "Przemoc seksualna", alcohol: "Alkohol", drugs: "Narkotyki", tobacco: "Tytoń",
    nudity: "Nagość", sexual_themes: "Treści seksualne", language: "Wulgaryzmy", humor: "Humor dla dorosłych", gambling: "Hazard",
  };
  const ratingOf = (g) => g.maturity?.rating || "none";
  const platformsOf = (g) => (g.platforms?.length ? g.platforms : ["Brak plików"]);
  const GJ_PROFILE = `https://gamejolt.com/@${C.gamejoltUser}`;
  const DEFAULT_AVATAR = "https://m.gjcdn.net/user-avatar/200/4952852-qwqiaagj-v4.webp";
  const page = document.body.dataset.page;

  const PAGES = [
    { id: "home", href: "./", label: "Start" },
    { id: "gry", href: "gry.html", label: "Gry" },
    { id: "aktualnosci", href: "aktualnosci.html", label: "Aktualności" },
    { id: "o-studiu", href: "o-studiu.html", label: "O studiu" },
  ];

  /* ---------- nagłówek i stopka ---------- */
  function chrome() {
    const nav = document.createElement("nav");
    nav.innerHTML = `<div class="wrap">
      <a class="brand" href="./"><img class="js-avatar" alt="" src="${DEFAULT_AVATAR}"><span>${esc(C.studioName)}</span></a>
      <div class="links">
        ${PAGES.map((p) => `<a class="${p.id === (page === "gra" ? "gry" : page) ? "active keep" : ""}" href="${p.href}"${p.id === (page === "gra" ? "gry" : page) ? ' aria-current="page"' : ""}>${p.label}</a>`).join("")}
        <a class="keep" href="${GJ_PROFILE}" target="_blank" rel="noopener">Game Jolt ↗</a>
      </div></div>`;
    document.body.prepend(nav);
    const canvas = document.createElement("canvas");
    canvas.id = "stars"; canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const footer = document.createElement("footer");
    footer.innerHTML = `<div class="wrap">
      <span>© ${new Date().getFullYear()} ${esc(C.studioName)} · ${PAGES.map((p) => `<a href="${p.href}">${p.label}</a>`).join(" · ")}</span>
      <span class="updated" id="updated"></span></div>`;
    document.body.append(footer);
    document.querySelectorAll("[data-cfg]").forEach((el) => { const v = C[el.dataset.cfg]; if (typeof v === "string") el.textContent = v; });
    const pageTitle = document.title;
    document.title = page === "home" ? `${C.studioName} – niezależne gry` : `${pageTitle} – ${C.studioName}`;
  }

  /* ---------- dane ---------- */
  async function getJson(file) {
    try {
      const r = await fetch(file, { cache: "no-cache" });
      if (!r.ok) throw 0;
      return await r.json();
    } catch { return null; }
  }

  function prepGames(data) {
    const order = { finished: 0, devlog: 1, wip: 1, canceled: 3 };
    return (data?.games || [])
      .filter((g) => !C.hidden.includes(g.id))
      .sort((a, b) => {
        const pa = C.pinned.indexOf(a.id), pb = C.pinned.indexOf(b.id);
        if (pa !== -1 || pb !== -1) return (pa === -1 ? 1e9 : pa) - (pb === -1 ? 1e9 : pb);
        return (order[a.status] ?? 2) - (order[b.status] ?? 2) || b.follower_count - a.follower_count;
      });
  }
  const prepPosts = (data) => (data?.posts || []).filter((p) => !C.hiddenPosts.includes(p.id)).sort((a, b) => b.published - a.published);

  const fmtDate = (ms) => new Date(ms).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });

  /* ---------- renderowanie ---------- */
  const gamePage = (g) => `gra.html?id=${g.id}`;
  const gameDesc = (g) => C.descriptions[g.id] || g.description || "";

  function gameCard(g, newsCount) {
    const desc = gameDesc(g);
    const chips = [...(g.platforms || []), g.maturity?.rating ? RATING_LABEL[g.maturity.rating] : "", g.follower_count ? `♥ ${g.follower_count}` : "", newsCount ? `📰 ${newsCount}` : ""].filter(Boolean);
    const canceled = g.status === "canceled";
    return `<a class="card ${canceled ? "canceled" : ""}" href="${gamePage(g)}">
      <div class="thumb">
        ${g.thumbnail ? `<img loading="lazy" src="${esc(g.thumbnail)}" alt="" onerror="this.remove()">` : ""}
        <span class="badge s-${esc(g.status)}">${STATUS_LABEL[g.status] || "Gra"}</span>
      </div>
      <div class="body">
        <h3>${esc(g.title)}</h3>
        ${desc ? `<p class="desc">${esc(desc)}</p>` : ""}
        ${chips.length ? `<div class="meta">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>` : ""}
      </div>
      <div class="play"><span>Zobacz grę</span><span>→</span></div>
    </a>`;
  }

  function renderGames(el, games, posts, limit) {
    const counts = {};
    posts.forEach((p) => { if (p.game) counts[p.game.id] = (counts[p.game.id] || 0) + 1; });
    const list = limit ? games.slice(0, limit) : games;
    el.innerHTML = list.length ? list.map((g) => gameCard(g, counts[g.id])).join("") : '<p class="empty">Na razie brak gier – zajrzyj wkrótce!</p>';
  }

  function postCard(p, avatar, compact, noTag) {
    const long = (p.text || "").length > (compact ? 220 : 500);
    const where = p.game
      ? `<a class="tag" href="gra.html?id=${p.game.id}" title="Strona gry">🎮 ${esc(p.game.title)}</a>`
      : `<a class="tag profile" href="aktualnosci.html?gra=profil">✦ Profil studia</a>`;
    return `<article class="post">
      <div class="p-body">
        <div class="p-top"><img src="${esc(avatar)}" alt="">${noTag ? "" : where}<time datetime="${new Date(p.published).toISOString()}">${fmtDate(p.published)}</time></div>
        <p class="text ${long || compact ? "clamp" : ""}">${esc(p.text) || "<em>Post bez tekstu</em>"}</p>
        <div class="p-foot">
          ${p.likes ? `<span>♥ ${p.likes}</span>` : ""}${p.comments ? `<span>💬 ${p.comments}</span>` : ""}
          <a href="${esc(p.url)}" target="_blank" rel="noopener">${p.has_article ? "Czytaj artykuł" : long ? "Czytaj dalej" : "Zobacz na Game Jolt"} ↗</a>
        </div>
      </div>
      ${p.image ? `<a class="p-img" href="${esc(p.url)}" target="_blank" rel="noopener" tabindex="-1"><img loading="lazy" src="${esc(p.image)}" alt="" onerror="this.parentNode.remove()"></a>` : ""}
    </article>`;
  }

  function renderFeed(el, posts, avatar, compact, noTag, emptyText) {
    el.innerHTML = posts.length ? posts.map((p) => postCard(p, avatar, compact, noTag)).join("") : `<p class="empty">${emptyText || "Brak postów w tej kategorii."}</p>`;
  }

  function renderUpcoming(el) {
    const list = C.upcoming || [];
    const section = el.closest("section");
    if (!list.length) { section?.remove(); return; }
    el.innerHTML = list.map((p) => `
      <article class="featured">
        <div class="art"><div class="kanji">${esc(p.kanji || p.title)}</div></div>
        <div class="info">
          <span class="badge s-soon" style="position:static">W produkcji</span>
          <h3>${esc(p.title)}</h3>
          ${p.subtitle ? `<p class="en">${esc(p.subtitle)}</p>` : ""}
          <p style="color:#d9d6ff;margin:0">${esc(p.text)}</p>
          ${p.points?.length ? `<ul>${p.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
          ${p.url ? `<div style="margin-top:22px"><a class="btn btn-gj" href="${esc(p.url)}" target="_blank" rel="noopener">${GJ_ICON}Obserwuj projekt</a></div>` : ""}
        </div>
      </article>`).join('<div style="height:22px"></div>');
  }

  function renderSocials(el) {
    el.innerHTML = C.socials.map((s) =>
      `<a class="btn ${s.gj ? "btn-gj" : s.yt ? "btn-yt" : "btn-ghost"}" href="${esc(s.url)}" target="_blank" rel="noopener">${s.gj ? GJ_ICON : s.yt ? YT_ICON : ""}${esc(s.label)}</a>`).join("");
  }

  function applyProfile(p) {
    if (!p) return;
    if (p.avatar) document.querySelectorAll(".js-avatar").forEach((i) => (i.src = p.avatar));
    const banner = $("#hero-banner");
    if (banner && p.header) banner.style.backgroundImage = `url("${p.header}")`;
    const f = $("#stat-followers"); if (f && p.follower_count != null) f.textContent = p.follower_count;
  }

  /* ---------- filtr gier ---------- */
  function gamesPage(games, posts) {
    const GROUPS = [
      { key: "status", param: "status", label: "Status", of: (g) => [g.status], name: (v) => STATUS_LABEL[v] || v },
      { key: "platform", param: "platforma", label: "Platforma", of: platformsOf, name: (v) => v },
      { key: "rating", param: "wiek", label: "Kategoria wiekowa", of: (g) => [ratingOf(g)], name: (v) => RATING_LABEL[v] || v },
    ];
    const ORDER = { status: ["finished", "wip", "devlog", "canceled"], rating: ["everyone", "teen", "mature", "none"] };
    const params = new URLSearchParams(location.search);
    const sel = {};
    GROUPS.forEach((gr) => {
      const values = [...new Set(games.flatMap(gr.of))];
      const ord = ORDER[gr.key];
      gr.values = ord ? values.sort((a, b) => ord.indexOf(a) - ord.indexOf(b)) : values.sort();
      const want = params.get(gr.param);
      sel[gr.key] = gr.values.includes(want) ? want : "all";
    });
    const bar = $("#game-filters"), grid = $("#games");
    if (GROUPS.every((gr) => gr.values.length < 2)) $("#filters-box").remove();
    const matches = (g, skip) => GROUPS.every((gr) => gr.key === skip || sel[gr.key] === "all" || gr.of(g).includes(sel[gr.key]));

    function show() {
      if (!bar.isConnected) { renderGames(grid, games, posts); return; }
      bar.innerHTML = GROUPS.filter((gr) => gr.values.length > 1).map((gr) => {
        const base = games.filter((g) => matches(g, gr.key));
        const btn = (v, label) => {
          const n = v === "all" ? base.length : base.filter((g) => gr.of(g).includes(v)).length;
          return `<button class="filter" data-g="${gr.key}" data-v="${esc(v)}" aria-pressed="${sel[gr.key] === v}"${n ? "" : " disabled"}>${esc(label)}<span class="n">${n}</span></button>`;
        };
        return `<div class="filter-group" role="group" aria-label="${gr.label}"><span class="filter-label">${gr.label}</span>
          ${btn("all", "Wszystkie")}${gr.values.map((v) => btn(v, gr.name(v))).join("")}</div>`;
      }).join("");
      const active = GROUPS.filter((gr) => sel[gr.key] !== "all").map((gr) => gr.name(sel[gr.key]));
      $("#filter-summary").innerHTML = active.length
        ? active.map((a) => `<span class="chip on">${esc(a)}</span>`).join("") + `<button class="clear" id="clear-filters" type="button">Wyczyść</button>`
        : '<span class="hint">wszystkie gry</span>';
      const list = games.filter((g) => matches(g));
      renderGames(grid, list, posts);
      if (!list.length) grid.innerHTML = '<p class="empty">Żadna gra nie pasuje do wybranych filtrów. <button class="filter" id="reset">Wyczyść filtry</button></p>';
      const url = new URL(location.href);
      GROUPS.forEach((gr) => (sel[gr.key] === "all" ? url.searchParams.delete(gr.param) : url.searchParams.set(gr.param, sel[gr.key])));
      history.replaceState(null, "", url);
    }
    document.addEventListener("click", (e) => {
      if (e.target.closest("#reset, #clear-filters")) { e.preventDefault(); GROUPS.forEach((gr) => (sel[gr.key] = "all")); show(); return; }
      const b = e.target.closest("#game-filters .filter"); if (!b || b.disabled) return;
      sel[b.dataset.g] = b.dataset.v; show();
    });
    show();
  }

  /* ---------- podstrona gry ---------- */
  function gamePageView(games, posts, avatar) {
    const id = Number(new URLSearchParams(location.search).get("id"));
    const g = games.find((x) => x.id === id);
    const root = $("#game");
    if (!g) {
      root.innerHTML = `<div class="wrap page-hero"><h1>Nie ma takiej gry</h1>
        <p class="lead">Ta gra nie istnieje albo została ukryta.</p>
        <div class="cta" style="margin-top:24px"><a class="btn btn-ghost" href="gry.html">← Wszystkie gry</a></div></div>`;
      document.title = `Nie znaleziono – ${C.studioName}`;
      return;
    }
    document.title = `${g.title} – ${C.studioName}`;
    const desc = gameDesc(g);
    const own = posts.filter((p) => p.game?.id === g.id);
    const canceled = g.status === "canceled";
    const banner = g.header || g.thumbnail;
    root.innerHTML = `
      <header class="game-hero">
        ${banner ? `<div class="game-banner ${g.header ? "" : "blur"}" style="background-image:url('${esc(banner)}')"></div>` : ""}
        <div class="wrap">
          <a class="back" href="gry.html">← Wszystkie gry</a>
          <div class="game-head">
            <div class="game-cover">${g.thumbnail ? `<img src="${esc(g.thumbnail)}" alt="${esc(g.title)}" onerror="this.remove()">` : ""}</div>
            <div class="game-info">
              <span class="badge s-${esc(g.status)}" style="position:static">${STATUS_LABEL[g.status] || "Gra"}</span>
              <h1>${esc(g.title)}</h1>
              <div class="meta">
                ${(g.platforms || []).map((x) => `<span class="chip">${esc(x)}</span>`).join("")}
                ${g.maturity?.rating ? `<span class="chip rating r-${g.maturity.rating}">${RATING_LABEL[g.maturity.rating]}</span>` : ""}
                ${g.follower_count ? `<span class="chip">♥ ${g.follower_count} obserwujących</span>` : ""}
                ${own.length ? `<span class="chip">📰 ${own.length} ${own.length === 1 ? "post" : own.length < 5 ? "posty" : "postów"}</span>` : ""}
              </div>
              <div class="cta" style="margin-top:22px">
                <a class="btn btn-gj" href="${esc(g.url)}" target="_blank" rel="noopener">${GJ_ICON}${canceled ? "Zobacz na Game Jolt" : "Zagraj na Game Jolt"}</a>
              </div>
            </div>
          </div>
        </div>
      </header>
      <section>
        <div class="wrap game-cols">
          <div>
            <h2>O grze</h2>
            ${desc ? `<p class="game-desc">${esc(desc)}</p>` : '<p class="sub">Opis pojawi się wkrótce.</p>'}
            ${g.tags?.length ? `<div class="meta" style="margin-top:18px">${g.tags.map((t) => `<span class="chip">#${esc(t)}</span>`).join("")}</div>` : ""}
            ${g.maturity?.content?.length ? `<p class="content-note">Zawiera: ${g.maturity.content.map((c) => esc(CONTENT_LABEL[c] || c)).join(", ")}</p>` : ""}
          </div>
          <div>
            <div class="head-row"><h2>Aktualności gry</h2>${own.length ? `<a class="news-all" href="aktualnosci.html?gra=${g.id}">Wszystkie →</a>` : ""}</div>
            <div class="feed compact" id="game-feed"></div>
          </div>
        </div>
      </section>
      <section>
        <div class="wrap">
          <h2>Inne gry studia</h2>
          <p class="sub">Sprawdź też pozostałe projekty.</p>
          <div class="grid" id="other-games"></div>
        </div>
      </section>`;
    renderFeed($("#game-feed"), own.slice(0, 5), avatar, true, true, "Ta gra nie ma jeszcze postów.");
    const others = games.filter((x) => x.id !== g.id);
    if (others.length) renderGames($("#other-games"), others, posts, 3);
    else $("#other-games").closest("section").remove();
  }

  /* ---------- filtr aktualności ---------- */
  function newsPage(posts, games, avatar) {
    const feed = $("#feed"), bar = $("#filters");
    const titleOf = new Map(games.map((g) => [g.id, g.title]));
    const groups = new Map();
    posts.forEach((p) => {
      const key = p.game ? String(p.game.id) : "profil";
      const label = p.game ? titleOf.get(p.game.id) || p.game.title : "Profil studia";
      if (!groups.has(key)) groups.set(key, { label, n: 0 });
      groups.get(key).n++;
    });
    const opts = [["all", "Wszystkie", posts.length], ...[...groups].map(([k, v]) => [k, v.label, v.n])];
    let current = new URLSearchParams(location.search).get("gra") || "all";
    if (!opts.some((o) => o[0] === current)) current = "all";

    function show() {
      bar.innerHTML = opts.map(([k, label, n]) =>
        `<button class="filter" data-k="${esc(k)}" aria-pressed="${k === current}">${esc(label)}<span class="n">${n}</span></button>`).join("");
      const list = current === "all" ? posts : posts.filter((p) => (p.game ? String(p.game.id) : "profil") === current);
      renderFeed(feed, list, avatar, false);
      const url = new URL(location.href);
      current === "all" ? url.searchParams.delete("gra") : url.searchParams.set("gra", current);
      history.replaceState(null, "", url);
    }
    bar.addEventListener("click", (e) => {
      const b = e.target.closest(".filter"); if (!b) return;
      current = b.dataset.k; show();
    });
    show();
  }

  /* ---------- start ---------- */
  async function init() {
    chrome();
    const socials = $("#socials"); if (socials) renderSocials(socials);
    const about = $("#about-text"); if (about) about.innerHTML = C.about.map((t) => `<p>${esc(t)}</p>`).join("");
    const upcoming = $("#upcoming"); if (upcoming) renderUpcoming(upcoming);

    const [gData, pData] = await Promise.all([getJson("games.json"), getJson("posts.json")]);
    if (!gData && !pData) {
      document.querySelectorAll("#games, #feed").forEach((el) => (el.innerHTML = '<p class="empty">Nie udało się wczytać danych z Game Jolt. Odśwież stronę za chwilę.</p>'));
    }
    applyProfile(gData?.profile);
    const avatar = gData?.profile?.avatar || DEFAULT_AVATAR;
    const games = prepGames(gData), posts = prepPosts(pData);
    const sg = $("#stat-games"); if (sg) sg.textContent = games.length;
    const sp = $("#stat-posts"); if (sp) sp.textContent = posts.length;

    if (page === "home") {
      renderGames($("#games"), games, posts, C.homeGames);
      renderFeed($("#feed"), posts.slice(0, C.homePosts), avatar, true);
    } else if (page === "gry") {
      gamesPage(games, posts);
    } else if (page === "gra") {
      gamePageView(games, posts, avatar);
    } else if (page === "aktualnosci") {
      newsPage(posts, games, avatar);
    }
    const upd = pData?.updated || gData?.updated;
    if (upd) $("#updated").textContent = "Dane z Game Jolt: " + new Date(upd).toLocaleDateString("pl-PL");
    stars();
  }

  /* ---------- gwiaździste tło ---------- */
  function stars() {
    const c = $("#stars"), ctx = c.getContext("2d");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let list = [];
    function resize() {
      c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio;
      const n = Math.round((innerWidth * innerHeight) / 6000);
      list = Array.from({ length: n }, () => ({
        x: Math.random() * c.width, y: Math.random() * c.height,
        r: (Math.random() * 1.2 + 0.3) * devicePixelRatio, p: Math.random() * Math.PI * 2,
        s: 0.5 + Math.random() * 1.5, gold: Math.random() < 0.12,
      }));
    }
    function draw(t) {
      ctx.clearRect(0, 0, c.width, c.height);
      for (const s of list) {
        const a = reduce ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(s.p + t * 0.0006 * s.s));
        ctx.fillStyle = s.gold ? `rgba(255,226,122,${a})` : `rgba(235,235,255,${a})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      if (!reduce) requestAnimationFrame(draw);
    }
    addEventListener("resize", resize); resize(); requestAnimationFrame(draw);
  }

  init();
})();
