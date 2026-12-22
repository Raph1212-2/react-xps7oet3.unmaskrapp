const SITE = "https://unmaskr.site";

const RESERVED = [
  "landing", "signup", "login", "forgot", "terms", "privacy", "inbox", "send",
  "stats", "wallet", "games", "game-lobby", "game-quiz", "settings",
  "customization", "join", "join-quiz", "gifts", "gift",
];

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const PROMO = {
  title: "Unmaskr: say it without saying who you are",
  description: "Send and receive anonymous messages, unlock hints, and play games with your friends.",
  image: `${SITE}/og-promo.png`,
};

module.exports = function handler(req, res) {
  const { type = "", code = "", slug = "" } = req.query;
  let meta = { ...PROMO };
  let path = "/";

  const safeSlug = /^[A-Za-z0-9_-]{1,40}$/.test(slug) ? slug : "";
  const safeCode = /^[A-Za-z0-9-]{1,24}$/.test(code) ? code : "";

  if (type === "user" && safeSlug && !RESERVED.includes(safeSlug.toLowerCase())) {
    meta = {
      title: `Send @${safeSlug} an anonymous message`,
      description: "They'll never know it was you. Say something honest on Unmaskr.",
      image: `${SITE}/og-link.png`,
    };
    path = `/${safeSlug}`;
  } else if (type === "lobby" && safeCode) {
    meta = {
      title: "You're invited to a Mystery Lobby",
      description: "Think you know your friend best? Answer their questions and find out.",
      image: `${SITE}/og-games.png`,
    };
    path = `/join/${safeCode}`;
  } else if (type === "quiz" && safeCode) {
  } else if (type === "gift" && safeCode) {
    meta = {
      title: "Leave me a gift message on Unmaskr",
      description: "It stays locked until the big day. Send something kind.",
      image: `${SITE}/og-gift.png`,
    };
    path = `/gift/${safeCode}`;
    meta = {
      title: "Join a Quiz Clash on Unmaskr",
      description: "Free trivia battle with your friends. Highest score wins.",
      image: `${SITE}/og-games.png`,
    };
    path = `/join-quiz/${safeCode}`;
  }

  const url = `${SITE}${path}`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}" />
<link rel="canonical" href="${esc(url)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Unmaskr" />
<meta property="og:title" content="${esc(meta.title)}" />
<meta property="og:description" content="${esc(meta.description)}" />
<meta property="og:image" content="${esc(meta.image)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:url" content="${esc(url)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(meta.title)}" />
<meta name="twitter:description" content="${esc(meta.description)}" />
<meta name="twitter:image" content="${esc(meta.image)}" />
</head>
<body></body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(html);
};
