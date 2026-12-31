import React, { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";

const GiftIcon = ({ size = 22, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

const getToken = () => {
  try {
    let t = localStorage.getItem("unmaskr_guest_token");
    if (!t) { t = "guest-" + Math.random().toString(36).slice(2) + Date.now(); localStorage.setItem("unmaskr_guest_token", t); }
    return t;
  } catch (e) {
    return "guest-" + Math.random().toString(36).slice(2) + Date.now();
  }
};

const BAD_WORDS = [
  "sex","nude","naked","porn","xxx","dick","pussy","cock","boob","vagina","penis","horny","fuck","motherfucker","blowjob","cum","orgasm","masturbate","slut","whore","hoe","ashawo","tits","nipple",
  "shit","bullshit","bitch","bastard","asshole","ass","damn","crap","idiot","stupid","fool","foolish","moron","dumb","useless","ugly","retard","cunt","prick","twat","wanker","olodo","mumu","oloshi",
  "kill","murder","stab","rape","rapist","strangle","behead","slaughter","assassinate","kidnap","suicide","bomb","poison",
];
const BAD_PHRASES = ["go and die","go die","hope you die","you will die","shoot you","beat you up","hang yourself","cut yourself","hurt you"];
const SUB = { a:"[a@4]", e:"[e3]", i:"[i1!]", o:"[o0]", u:"u" };
const toPattern = (w) => w.replace(/(.)\1*/g, (run, c) => SUB[c] ? `${SUB[c]}{${run.length},}` : c === " " ? "\\s+" : `${c}{${run.length}}`);
const forms = (w) => {
  const last = w[w.length - 1];
  let f = `${toPattern(w)}(?:(?:${last})?(?:ed|er|ers|ing|in|y)|s|es)?`;
  if (last === "e") f += `|${toPattern(w.slice(0, -1))}(?:ing|ed|er|ers)`;
  return f;
};
const BAD_RE = new RegExp(`(^|[^a-z0-9])(${[...BAD_PHRASES.map(toPattern), ...BAD_WORDS.map(forms)].join("|")})(?![a-z0-9])`, "gi");
export const filterText = (text) => text.replace(BAD_RE, (m, before, word) => before + word.replace(/[aeiou@0134!]/gi, "*"));
const clean = filterText;

const nextDate = (month, day) => {
  const now = new Date();
  let d = new Date(now.getFullYear(), month, day, 0, 0, 0);
  if (d <= now) d = new Date(now.getFullYear() + 1, month, day, 0, 0, 0);
  return d;
};

const nthSunday = (year, month, n) => new Date(year, month, 1 + ((7 - new Date(year, month, 1).getDay()) % 7) + (n - 1) * 7);
const motheringSunday = (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day - 21);
};
const nextFrom = (fn) => {
  const y = new Date().getFullYear();
  const d = fn(y);
  return d > new Date() ? d : fn(y + 1);
};
const PRESETS = {
  christmas: { label: "Christmas Day", title: "Christmas Gifts", date: () => nextDate(11, 25) },
  newyear: { label: "New Year's Day", title: "New Year Gifts", date: () => nextDate(0, 1) },
  valentine: { label: "Valentine's Day", title: "Valentine Gifts", date: () => nextDate(1, 14) },
  mothering: { label: "Mothering Sunday", title: "Mothering Sunday Gifts", date: () => nextFrom(motheringSunday) },
  mothers: { label: "Mother's Day", title: "Mother's Day Gifts", date: () => nextFrom((y) => nthSunday(y, 4, 2)) },
  children: { label: "Children's Day", title: "Children's Day Gifts", date: () => nextDate(4, 27) },
  fathers: { label: "Father's Day", title: "Father's Day Gifts", date: () => nextFrom((y) => nthSunday(y, 5, 3)) },
  girlfriends: { label: "Girlfriend's Day", title: "Girlfriend's Day Gifts", date: () => nextDate(7, 1) },
  independence: { label: "Independence Day", title: "Independence Day Gifts", date: () => nextDate(9, 1) },
  boyfriends: { label: "Boyfriend's Day", title: "Boyfriend's Day Gifts", date: () => nextDate(9, 3) },
  birthday: { label: "My birthday", title: "Birthday Gifts", date: null },
  graduation: { label: "My graduation", title: "Graduation Gifts", date: null },
  custom: { label: "Other date", title: "My Gift Box", date: null },
};

const fmtDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

const useNow = () => {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), 1000); return () => clearInterval(t); }, []);
  return n;
};

const countdown = (iso, now) => {
  let s = Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60);
  return { d, h, m, s: s % 60 };
};

const Tiles = ({ target, now }) => {
  const c = countdown(target, now);
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {[["d", "days"], ["h", "hrs"], ["m", "min"], ["s", "sec"]].map(([k, l]) => (
        <div key={k} style={{ flex: 1, background: "rgba(255,255,255,0.08)", borderRadius: 12, padding: "10px 0", textAlign: "center" }}>
          <div className="syne" style={{ fontSize: "1.4rem", fontWeight: 800, color: "white" }}>{String(c[k]).padStart(2, "0")}</div>
          <div style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.08em" }}>{l}</div>
        </div>
      ))}
    </div>
  );
};

const linkFor = (code) => `${window.location.origin}/gift/${code}`;

export function GiftBoxScreen({ goTo, userId, ui }) {
  const { Btn, Inp, Icons, AppNav, Modal, Tag } = ui;
  const now = useNow();
  const [boxes, setBoxes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [preset, setPreset] = useState("christmas");
  const [custom, setCustom] = useState("");
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [openBox, setOpenBox] = useState(null);
  const [gifts, setGifts] = useState([]);
  const [giftsLoading, setGiftsLoading] = useState(false);
  const [giftsErr, setGiftsErr] = useState("");
  const [copied, setCopied] = useState("");

  const load = async () => {
    if (!userId) { setLoading(false); return; }
    setLoading(true); setErr("");
    const { data, error } = await supabase.rpc("get_my_gift_boxes");
    if (error) { console.error("get_my_gift_boxes failed:", error); setErr(error.message || "Couldn't load your gift boxes."); }
    else setBoxes(data || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [userId]);

  const create = async () => {
    setFormErr("");
    const d = !PRESETS[preset].date ? new Date(custom) : PRESETS[preset].date();
    if (!d || isNaN(d.getTime())) { setFormErr("Pick a date and time."); return; }
    if (d.getTime() <= Date.now()) { setFormErr("That time has already passed."); return; }
    setSaving(true);
    const { error } = await supabase.rpc("create_gift_box", {
      p_title: title.trim() || PRESETS[preset].title,
      p_unlock_at: d.toISOString(),
    });
    setSaving(false);
    if (error) {
      const m = error.message || "";
      setFormErr(
        m.includes("too_many_boxes") ? "You can have up to 5 gift boxes."
        : m.includes("date_too_far") ? "Pick a date within the next year."
        : "Couldn't create the box. Please try again.");
      return;
    }
    setCreating(false); setTitle(""); setCustom(""); load();
  };

  const copyLink = (code) => {
    navigator.clipboard?.writeText(linkFor(code));
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  };

  const shareLink = async (b) => {
    const url = linkFor(b.code);
    const text = "Leave me a gift message on Unmaskr. I can only open it on the big day.";
    try {
      if (navigator.share) { await navigator.share({ title: "Unmaskr Gift Box", text, url }); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`, "_blank");
  };

  const openGifts = async (b) => {
    setOpenBox(b); setGifts([]); setGiftsErr(""); setGiftsLoading(true);
    const { data, error } = await supabase.rpc("get_gift_messages", { p_box_id: b.id });
    setGiftsLoading(false);
    if (error) {
      setGiftsErr(error.message?.includes("still_locked") ? "This box isn't unlocked yet." : "Couldn't open your gifts. Please try again.");
      return;
    }
    setGifts(data || []);
  };

  const removeBox = async (b) => {
    if (!window.confirm("Delete this gift box and every gift in it? This can't be undone.")) return;
    const { error } = await supabase.rpc("delete_gift_box", { p_box_id: b.id });
    if (!error) load();
  };

  return (
    <div style={{ minHeight: "100vh", background: "#fafaf8" }}>
      <AppNav goTo={goTo} active="none" userId={userId} />
      <div style={{ maxWidth: 600, margin: "0 auto", padding: "32px 20px" }}>
        <div className="fadeUp">
          <Tag text="Gift Box" />
          <h2 className="syne" style={{ fontSize: "1.8rem", fontWeight: 800, marginBottom: 8 }}>Gifts you can only open on the day</h2>
          <p style={{ color: "#666", fontSize: "0.9rem", fontWeight: 300, lineHeight: 1.7, marginBottom: 24 }}>
            Share your link. People leave you a message, and every message stays locked until the date you pick.
          </p>
        </div>

        {!userId && (
          <div style={{ textAlign: "center", padding: "32px 20px", background: "white", borderRadius: 16, border: "1px solid rgba(0,0,0,0.08)" }}>
            <p style={{ marginBottom: 16, color: "#666" }}>Log in to create your gift box.</p>
            <Btn onClick={() => goTo("login")}>Log in</Btn>
          </div>
        )}

        {userId && !creating && (
          <Btn onClick={() => setCreating(true)} style={{ width: "100%", marginBottom: 20, padding: "15px" }}>
            <Icons.plus s={16} c="white" />Create a gift box
          </Btn>
        )}

        {userId && creating && (
          <div className="popIn" style={{ background: "white", borderRadius: 20, padding: "22px", border: "1.5px solid #0e0e0e", marginBottom: 20 }}>
            <p className="syne" style={{ fontWeight: 700, marginBottom: 14 }}>New gift box</p>
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "#aaa", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 10 }}>Opens on</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {Object.entries(PRESETS).map(([k, p]) => (
                <button key={k} onClick={() => setPreset(k)} style={{ padding: "9px 14px", borderRadius: 50, fontSize: "0.82rem", border: `1.5px solid ${preset === k ? "#0e0e0e" : "rgba(0,0,0,0.1)"}`, background: preset === k ? "#0e0e0e" : "white", color: preset === k ? "white" : "#555", cursor: "pointer" }}>{p.label}</button>
              ))}
            </div>
            {!PRESETS[preset].date && <Inp type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} style={{ marginBottom: 14 }} />}
            <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "#aaa", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 10 }}>Name (optional)</label>
            <Inp placeholder={PRESETS[preset].title} value={title} onChange={(e) => setTitle(e.target.value.slice(0, 60))} />
            {formErr && <p style={{ color: "#ef4444", fontSize: "0.82rem", marginTop: 10 }}>{formErr}</p>}
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <Btn outline onClick={() => { setCreating(false); setFormErr(""); }} style={{ flex: 1 }}>Cancel</Btn>
              <Btn onClick={create} disabled={saving} style={{ flex: 1 }}>{saving ? "Creating..." : "Create"}</Btn>
            </div>
          </div>
        )}

        {loading && userId && <p style={{ textAlign: "center", color: "#aaa", padding: "24px 0" }}>Loading...</p>}
        {err && <p style={{ color: "#ef4444", fontSize: "0.85rem", padding: "12px 14px", background: "#fff5f5", border: "1px solid #fca5a5", borderRadius: 12, marginBottom: 16 }}>{err}</p>}
        {userId && !loading && !err && boxes.length === 0 && !creating && (
          <p style={{ textAlign: "center", color: "#aaa", padding: "24px 0", fontSize: "0.9rem" }}>No gift boxes yet. Create one and share the link.</p>
        )}

        {boxes.map((b) => {
          const unlocked = b.unlocked || new Date(b.unlock_at).getTime() <= now;
          const n = Number(b.gift_count);
          return (
            <div key={b.id} className="fadeUp" style={{ background: "#0e0e0e", borderRadius: 20, padding: "22px", marginBottom: 16, color: "white" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#ff5c3a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><GiftIcon size={20} color="white" /></div>
                <div style={{ minWidth: 0 }}>
                  <p className="syne" style={{ fontWeight: 800, fontSize: "1.05rem" }}>{b.title}</p>
                  <p style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.5)", marginTop: 2 }}>{unlocked ? "Ready to open" : `Opens ${fmtDate(b.unlock_at)}`}</p>
                </div>
              </div>
              {!unlocked && <Tiles target={b.unlock_at} now={now} />}
              <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.65)", margin: "14px 0 16px" }}>{n} gift{n === 1 ? "" : "s"} {unlocked ? "waiting for you" : "locked inside"}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {unlocked ? (
                  <Btn onClick={() => openGifts(b)} style={{ background: "#ff5c3a", flex: 1 }} disabled={n === 0}>{n === 0 ? "Nothing to open" : "Open gifts"}</Btn>
                ) : (
                  <>
                    <button onClick={() => copyLink(b.code)} style={{ flex: 1, padding: "11px 14px", borderRadius: 50, border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "white", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                      <Icons.copy s={14} c="white" />{copied === b.code ? "Copied!" : "Copy link"}
                    </button>
                    <button onClick={() => shareLink(b)} style={{ flex: 1, padding: "11px 14px", borderRadius: 50, border: "none", background: "#ff5c3a", color: "white", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                      <Icons.share s={14} c="white" />Share
                    </button>
                  </>
                )}
              </div>
              <p onClick={() => removeBox(b)} style={{ marginTop: 14, textAlign: "center", fontSize: "0.75rem", color: "rgba(255,255,255,0.35)", cursor: "pointer" }}>Delete this box</p>
            </div>
          );
        })}
      </div>

      {openBox && (
        <Modal onClose={() => setOpenBox(null)}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#ff5c3a", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><GiftIcon size={24} color="white" /></div>
            <p className="syne" style={{ fontWeight: 800, fontSize: "1.2rem" }}>{openBox.title}</p>
          </div>
          {giftsLoading && <p style={{ textAlign: "center", color: "#aaa" }}>Unwrapping...</p>}
          {giftsErr && <p style={{ textAlign: "center", color: "#ef4444", fontSize: "0.88rem" }}>{giftsErr}</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {gifts.map((g) => (
              <div key={g.id} style={{ background: "#f8f8f6", borderRadius: 14, padding: "16px 18px" }}>
                <p style={{ fontSize: "0.98rem", lineHeight: 1.65, color: "#0e0e0e", whiteSpace: "pre-wrap" }}>{g.body}</p>
                <p style={{ fontSize: "0.75rem", color: "#aaa", marginTop: 8 }}>From {g.sender_name || "Anonymous"} · {new Date(g.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
          <button onClick={() => setOpenBox(null)} style={{ width: "100%", marginTop: 20, padding: "14px", borderRadius: 12, border: "none", background: "#f0efec", cursor: "pointer", fontSize: "0.88rem", fontWeight: 500 }}>Close</button>
        </Modal>
      )}
    </div>
  );
}

export function GiftSendScreen({ goTo, code, ui, userId }) {
  const { Btn, Inp, Icons, LogoFull } = ui;
  const now = useNow();
  const [box, setBox] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [msg, setMsg] = useState("");
  const [sign, setSign] = useState(false);
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const MAX = 300;

  useEffect(() => {
    let cancelled = false;
    supabase.rpc("get_gift_box_public", { p_code: code }).then(({ data, error }) => {
      if (cancelled) return;
      const row = Array.isArray(data) ? data[0] : null;
      if (error || !row) setNotFound(true); else setBox(row);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [code]);

  const send = async () => {
    if (honeypot) { setSent(true); return; }
    setErr(""); setSending(true);
    const { error } = await supabase.rpc("send_gift", {
      p_code: code,
      p_text: clean(msg.trim()),
      p_sender_name: sign && name.trim() ? clean(name.trim()) : null,
      p_token: getToken(),
    });
    setSending(false);
    if (error) {
      const m = error.message || "";
      setErr(
        m.includes("rate_limited") ? "You're sending gifts a little too fast. Please wait a bit and try again."
        : m.includes("box_closed") ? "This gift box has already been unwrapped."
        : m.includes("box_full") ? "This gift box is full."
        : "Something went wrong. Please try again.");
      return;
    }
    setSent(true);
  };

  const shell = (children) => (
    <div style={{ minHeight: "100vh", background: "#fafaf8" }}>
      <div style={{ padding: "18px 28px", borderBottom: "1px solid rgba(0,0,0,0.07)" }}><LogoFull height={24} /></div>
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "40px 24px" }}>{children}</div>
    </div>
  );

  if (loading) return shell(<p style={{ textAlign: "center", color: "#aaa" }}>Loading...</p>);
  if (notFound) return shell(
    <div style={{ textAlign: "center" }}>
      <h2 className="syne" style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: 8 }}>Gift box not found</h2>
      <p style={{ color: "#888", marginBottom: 24, fontWeight: 300 }}>This link may be wrong, or the box was deleted.</p>
      <Btn onClick={() => goTo("landing")}>Go to Unmaskr</Btn>
    </div>
  );

  const opened = !box.accepting || new Date(box.unlock_at).getTime() <= now;
  const wide = { width: "100%", justifyContent: "center", padding: "15px" };

  if (sent) return shell(
    <div className="popIn" style={{ textAlign: "center" }}>
      <div style={{ width: 72, height: 72, borderRadius: "50%", background: "#ff5c3a", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}><GiftIcon size={32} color="white" /></div>
      <h2 className="syne" style={{ fontSize: "1.8rem", fontWeight: 800, marginBottom: 10 }}>Gift wrapped</h2>
      <p style={{ color: "#888", lineHeight: 1.7, marginBottom: 28, fontWeight: 300 }}>
        @{box.owner_username} can open it on {fmtDate(box.unlock_at)}. Not a minute sooner.
      </p>
      {userId ? (
        <Btn onClick={() => goTo("inbox")} style={wide}>Back to home</Btn>
      ) : (
        <>
          <Btn onClick={() => goTo("signup")} style={wide}>Sign up</Btn>
          <Btn outline onClick={() => goTo("login")} style={{ ...wide, marginTop: 10 }}>Sign in</Btn>
          <Btn outline onClick={() => goTo("landing")} style={{ ...wide, marginTop: 10 }}>Back to home</Btn>
        </>
      )}
      <p style={{ marginTop: 16, fontSize: "0.85rem", color: "#aaa", cursor: "pointer" }} onClick={() => { setSent(false); setMsg(""); }}>Send another</p>
    </div>
  );

  return shell(
    <>
      <div className="fadeUp" style={{ background: "#0e0e0e", borderRadius: 20, padding: "26px 22px", color: "white", textAlign: "center", marginBottom: 20 }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#ff5c3a", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><GiftIcon size={26} color="white" /></div>
        <h2 className="syne" style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: 4 }}>{box.title}</h2>
        <p style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.6)", marginBottom: 18 }}>for @{box.owner_username}</p>
        {opened ? (
          <p style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.7)" }}>This box has already been unwrapped.</p>
        ) : (
          <>
            <Tiles target={box.unlock_at} now={now} />
            <p style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.45)", marginTop: 12 }}>Opens {fmtDate(box.unlock_at)}</p>
          </>
        )}
      </div>

      {!opened && (
        <div className="fadeUp1" style={{ background: "white", borderRadius: 20, padding: "24px 22px", border: "1px solid rgba(0,0,0,0.08)" }}>
          <label style={{ fontSize: "0.8rem", fontWeight: 600, color: "#aaa", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 10 }}>Your gift message</label>
          <textarea placeholder={`Write something for @${box.owner_username}...`} value={msg} onChange={(e) => e.target.value.length <= MAX && setMsg(e.target.value)} rows={4} style={{ width: "100%", padding: "14px 16px", borderRadius: 14, border: "1.5px solid rgba(0,0,0,0.1)", background: "#fafaf8", fontSize: "0.95rem", resize: "none", lineHeight: 1.6 }} />
          <div style={{ textAlign: "right", fontSize: "0.75rem", color: msg.length > MAX * 0.85 ? "#ff5c3a" : "#ccc", marginTop: 4 }}>{msg.length}/{MAX}</div>

          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            {[["Stay anonymous", false], ["Sign with my name", true]].map(([l, v]) => (
              <button key={l} onClick={() => setSign(v)} style={{ flex: 1, padding: "10px", borderRadius: 50, fontSize: "0.82rem", border: `1.5px solid ${sign === v ? "#0e0e0e" : "rgba(0,0,0,0.1)"}`, background: sign === v ? "#0e0e0e" : "white", color: sign === v ? "white" : "#555", cursor: "pointer" }}>{l}</button>
            ))}
          </div>
          {sign && <Inp placeholder="Your name" value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} style={{ marginTop: 12 }} />}

          <div style={{ marginTop: 16, padding: "12px 14px", background: "#f8f8f6", borderRadius: 12, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0, cursor: "pointer" }} />
            <p style={{ fontSize: "0.82rem", color: "#666", lineHeight: 1.6 }}>I accept the <span style={{ color: "#ff5c3a", textDecoration: "underline", cursor: "pointer", fontWeight: 500 }} onClick={() => window.open(window.location.origin + "/terms", "_blank")}>Terms & Conditions</span>.</p>
          </div>

          <input type="text" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} autoComplete="off" tabIndex={-1} aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />

          {err && <p style={{ color: "#ef4444", fontSize: "0.82rem", marginTop: 12 }}>{err}</p>}
          <Btn onClick={send} disabled={!msg.trim() || !agree || sending || (sign && !name.trim())} style={{ width: "100%", marginTop: 16, padding: "15px" }}>
            <GiftIcon size={16} color="white" />{sending ? "Wrapping..." : "Send gift"}
          </Btn>
          <p style={{ textAlign: "center", marginTop: 12, fontSize: "0.78rem", color: "#ccc", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}><Icons.lock s={12} c="#ccc" />Locked until the date above. Nobody can read it early.</p>
        </div>
      )}
    </>
  );
}
