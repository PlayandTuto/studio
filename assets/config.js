/* =====================================================================
   KONFIGURACJA STRONY – wszystko, co zmieniasz ręcznie, jest tutaj.
   Gry i aktualności pobierają się same z Game Jolt (games.json, posts.json).
   ===================================================================== */
window.CONFIG = {
  studioName: "PlayandTuto Studio",
  tagline: "Tworzę gry niezależne, fangry i bullet-hell – od pomysłu, przez grafikę i muzykę, po ostatni bug. Wszystkie projekty znajdziesz na Game Jolt.",
  gamejoltUser: "PlayandTutoYTPl",

  // Tekst na podstronie „O studiu” (każdy element tablicy to osobny akapit).
  about: [
    "PlayandTuto Studio to jednoosobowe studio – sam projektuję, programuję, rysuję i testuję. Robię gry, w które sam chciałbym zagrać: szybkie, kolorowe i z charakterem.",
    "Masz pytanie, pomysł albo znalazłeś błąd? Napisz do mnie na Game Jolt.",
  ],

  // Linki na podstronie „O studiu” i w stopce.
  socials: [
    { label: "Game Jolt", url: "https://gamejolt.com/@PlayandTutoYTPl", gj: true },
    { label: "GitHub", url: "https://github.com/PlayandTuto" },
    // { label: "YouTube", url: "https://youtube.com/@TwojKanal" },
  ],

  // Gry: wymuszona kolejność (ID z Game Jolt), ukryte gry.
  // Opisy pobierają się z Game Jolt; wpis w „descriptions” je nadpisuje (pusty = opis z Game Jolt).
  pinned: [],
  hidden: [],
  descriptions: {
    1007505: "", // Ultimate Memes Night
    700608: "", // Omega Spamton
    608943: "", // Juniorsky Nightmare
  },

  // Aktualności: ID postów, których nie chcesz pokazywać.
  hiddenPosts: [],
  // Ile postów/gier pokazać na stronie głównej.
  homePosts: 3,
  homeGames: 3,
};
