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

  // Gry: wymuszona kolejność (ID z Game Jolt), ukryte gry, własne opisy.
  pinned: [],
  hidden: [],
  descriptions: {
    1007505: "", // Ultimate Memes Night – dopisz opis
    700608: "Walka z Omega Spamtonem – fanowski bossfight inspirowany Deltarune.",
    608943: "", // Juniorsky Nightmare – dopisz opis
  },

  // Aktualności: ID postów, których nie chcesz pokazywać.
  hiddenPosts: [],
  // Ile postów/gier pokazać na stronie głównej.
  homePosts: 3,
  homeGames: 3,

  // Projekty, których (jeszcze) nie ma na Game Jolt. Wyczyść tablicę, by ukryć sekcję.
  upcoming: [
    {
      title: "Touhou Hoshinonazo",
      subtitle: "~ Mystery of the Magnificent Sky",
      kanji: "東方星の謎",
      text: "Fanowski shmup w świecie Touhou Project, tworzony w GameMakerze. Wyprawa ponad chmury Gensokyo, gdzie gwiazdy kryją tajemnicę.",
      points: [
        "Grywalne: Reimu, Marisa, Sanae i Sakuya",
        "6 etapów + Extra, kilka poziomów trudności",
        "Pasek marzeń i karty Overdrive po pokonaniu bossa",
        "Wersja polska i angielska",
      ],
      url: "", // link do strony gry na Game Jolt, gdy już powstanie
    },
  ],
};
