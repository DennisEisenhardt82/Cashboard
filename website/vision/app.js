"use strict";

// x/y/w = Lage auf dem 800×1213-Board · ideas = übersetzte Vorschläge aus der Vorlage
const CARDS = [
  { id:"home", crop:[490,40,310], title:"Zuhause & Familie", x:522, y:147, w:275,
    ideas:["Unser Zuhause absichern","Meine Eltern unterstützen","Stabilität für die Familie","Gemeinsame Familienzeit","Haus & Garten verschönern"] },
  { id:"spirit", crop:[430,865,280], title:"Inneres Wachstum", x:4, y:294, w:246,
    ideas:["Im Glauben wachsen","Regelmäßig in der Bibel lesen","Gebet & Besinnung","Dankbarkeit üben","Zeit für Stille"] },
  { id:"travel", crop:[410,440,390], title:"Reisen & Erlebnisse", x:562, y:390, w:235,
    ideas:["Neue Ziele entdecken","Ausruhen & Kraft tanken","Schöne Erinnerungen schaffen","Ein Familienurlaub","Ausflüge am Wochenende"] },
  { id:"career", crop:[0,462,320], title:"Beruf & Berufung", x:4, y:446, w:244,
    ideas:["Im Beruf überzeugen","Ein starkes Portfolio aufbauen","Wichtige Zertifikate abschließen","Mein Einkommen erhöhen","Neues dazulernen"] },
  { id:"money", crop:[0,690,320], title:"Finanzziele", x:14, y:662, w:288, dark:true,
    ideas:["Sparen & investieren","Schuldenfrei werden","Langfristig Vermögen aufbauen","Mehrere Einkommensquellen","Notgroschen auffüllen"] },
  { id:"health", crop:[430,660,370], title:"Gesundheit & Wohlbefinden", x:510, y:662, w:287,
    ideas:["Auf meine Gesundheit achten","Aktiv & voller Energie bleiben","Gesund essen","Genug Ruhe & Erholung","Zur Vorsorge gehen"] },
  { id:"creative", crop:[0,905,340], title:"Kreative Ziele", x:76, y:858, w:305,
    ideas:["Meine Bücher veröffentlichen","Digitale Produkte ausbauen","Meine Marke als Autor stärken","Online sichtbarer werden","Ein Hobby neu beleben"] },
  { id:"life", crop:[440,975,360], title:"Lifestyle & Freiheit", x:500, y:862, w:297, dark:true,
    ideas:["Mehr Balance & Flexibilität","Zeit für das Wesentliche","Nach eigenen Regeln leben","Ein Leben, das ich genieße","Weniger Bildschirmzeit"] }
];

// Ein Haken in der Mitte sitzt, wenn alle zugehörigen Karten komplett erledigt sind
const VALUES = [
  { name:"Wachstum",   cards:["spirit","career"] },
  { name:"Stabilität", cards:["home","money"] },
  { name:"Freiheit",   cards:["travel","life"] },
  { name:"Wirkung",    cards:["creative"] },
  { name:"Erfüllung",  cards:["health"] }
];

const ROWS = 4;
const $ = s => document.querySelector(s);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const title = id => CARDS.find(c => c.id === id).title;

// Zwei Speicherorte: in VisionBoard.exe eine Datei auf dem PC, auf der Website Supabase
// (derselbe Login wie im Cashboard, Handy und PC sehen denselben Stand).
const EXE = location.hostname === "127.0.0.1" && location.port === "47827";
let state, sb = null;

const rows = saved => Array.from({ length: ROWS }, (_, i) => ({ text: saved?.[i]?.text || "", done: !!saved?.[i]?.done }));
const status = text => $("#status").textContent = text;

function notice(html) {
  $("#notice").innerHTML = html;   // nur feste Texte aus diesem Programm
  $("#notice").hidden = false;
}

const script = src => new Promise((ok, fail) => document.head.append(el("script", { src, onload: ok, onerror: fail })));

async function connect() {
  await script("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js");
  await script("../config.js");
  const cfg = window.CASHBOARD_CONFIG;
  sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const { data } = await sb.auth.getSession();
  return !!data.session;
}

async function cloudCards() {
  const { data, error } = await sb.from("vision_cards").select("card,items");
  if (error) throw error;
  return Object.fromEntries(data.map(r => [r.card, r.items]));
}

async function load() {
  const saved = EXE ? await (await fetch("daten")).json() : await cloudCards();
  return Object.fromEntries(CARDS.map(c => [c.id, rows(saved[c.id])]));
}

// Die Fotos liegen nicht offen auf der Website, sondern im privaten Speicher
const SEASONS = { fruehling: "fruehling.jpg", sommer: "collage.jpg", herbst: "herbst.jpg", winter: "winter.jpg" };
const urls = {};

async function photo(name) {
  if (!urls[name]) {
    if (EXE) urls[name] = "img/" + name;
    else {
      const { data, error } = await sb.storage.from("vision").download(name);
      if (error) return null;
      urls[name] = URL.createObjectURL(data);
    }
  }
  return urls[name];
}

// Ohne den Knopf bleibt immer das Original. Die Wahl gilt pro Gerät.
const seasonsOn = () => { try { return localStorage.getItem("vision-seasons-on") === "1"; } catch (e) { return false; } };
const chosenSeason = () => { try { return localStorage.getItem("vision-season") || "auto"; } catch (e) { return "auto"; } };
const seasonToday = () => ["winter", "winter", "fruehling", "fruehling", "fruehling", "sommer", "sommer", "sommer",
  "herbst", "herbst", "herbst", "winter"][new Date().getMonth()];

async function showSeason() {
  const on = seasonsOn();
  $("#seasonBtn").setAttribute("aria-pressed", on);
  $("#season").hidden = !on;
  let season = !on ? "sommer" : chosenSeason() === "auto" ? seasonToday() : chosenSeason();
  let url = await photo(SEASONS[season]);
  $("#notice").hidden = true;
  if (!url) {
    notice(`Für diese Jahreszeit fehlt noch <b>${SEASONS[season]}</b> unter Storage → vision. Solange bleibt das Sommerbild.`);
    season = "sommer";
    url = await photo(SEASONS.sommer);
  }
  if (!url) return notice("Die Fotos fehlen noch: bitte in Supabase unter <b>Storage → vision</b> hochladen.");
  document.querySelector(".hero").src = url;
  document.documentElement.style.setProperty("--collage", `url("${url}")`);
  document.body.dataset.season = season;
}

async function loadPhotos() {
  $("#season").value = chosenSeason();
  await showSeason();
  const url = await photo("notizbuch.png");
  if (url) document.querySelectorAll("img[data-photo='notizbuch.png']").forEach(i => i.src = url);
}

$("#seasonBtn").addEventListener("click", () => {
  try { localStorage.setItem("vision-seasons-on", seasonsOn() ? "0" : "1"); } catch (e) {}
  showSeason();
});
$("#season").addEventListener("change", e => {
  try { localStorage.setItem("vision-season", e.target.value); } catch (err) {}
  showSeason();
});

let queue = Promise.resolve();
const waiting = new Map();   // Karte -> Timer, noch nicht gespeicherte Änderungen

// Auf der Website wird nur die geänderte Karte geschrieben, damit ihr euch nichts überschreibt
function save(id) {
  if (EXE) return write(id);
  clearTimeout(waiting.get(id));
  waiting.set(id, setTimeout(() => write(id), 600));
}

function write(id) {
  clearTimeout(waiting.get(id));
  waiting.delete(id);
  queue = queue.then(async () => {
    if (EXE) {
      const res = await fetch("daten", { method: "PUT", headers: { "X-VisionBoard": "1" }, body: JSON.stringify(state) });
      if (!res.ok) throw new Error(res.status);
    } else {
      const { error } = await sb.from("vision_cards").upsert({ card: id, items: state[id], updated_at: new Date().toISOString() });
      if (error) throw error;
    }
  }).then(() => status("Gespeichert ✓"),
          () => status(EXE ? "⚠ Nicht gespeichert: läuft VisionBoard.exe noch?" : "⚠ Nicht gespeichert: keine Verbindung?"));
}

// Änderungen vom anderen Gerät übernehmen
async function refresh() {
  if (EXE || !state) return;
  let saved;
  try { saved = await cloudCards(); } catch (e) { return; }
  for (const c of CARDS) {
    const node = document.getElementById("card-" + c.id);
    if (waiting.has(c.id) || node.contains(document.activeElement)) continue;   // hier wird gerade getippt
    state[c.id] = rows(saved[c.id]);
    fillRows(c.id);
  }
  update();
}

// Textfelder wachsen mit (nicht jeder Browser kann das per CSS)
function grow() {
  document.querySelectorAll(".row textarea").forEach(t => {
    t.style.height = "auto";
    if (t.scrollHeight) t.style.height = t.scrollHeight + "px";
  });
}

function update() {
  grow();
  for (const c of CARDS) {
    const node = document.getElementById("card-" + c.id);
    node.querySelectorAll(".row").forEach((row, i) => {
      const item = state[c.id][i], filled = !!item.text.trim();
      if (!filled) item.done = false;
      const box = row.querySelector("input");
      box.checked = item.done;
      box.disabled = !filled;
      row.classList.toggle("blank", !filled);
    });
    node.classList.toggle("empty", state[c.id].every(i => !i.text.trim()));
    const goals = state[c.id].filter(i => i.text.trim());
    node.querySelector(".toggle small").textContent = goals.length ? `${goals.filter(i => i.done).length}/${goals.length}` : "";
  }
  let all = true;
  VALUES.forEach((v, n) => {
    // jede zugehörige Karte braucht mindestens ein Ziel, und alle Ziele müssen abgehakt sein
    const lists = v.cards.map(id => state[id].filter(i => i.text.trim()));
    const items = lists.flat(), done = items.filter(i => i.done).length;
    const ok = lists.every(l => l.length && l.every(i => i.done));
    const li = $("#values").children[n];
    li.classList.toggle("done", ok);
    li.querySelector("small").textContent = items.length ? `${done}/${items.length}` : "";
    li.querySelector(".box").setAttribute("aria-label", ok ? "erledigt" : "offen");
    all = all && ok;
  });
  $("#heart").classList.toggle("full", all);
  $("#heart").textContent = all ? "♥" : "♡";
}

function fillRows(id) {
  document.querySelectorAll(`#card-${id} textarea`).forEach((t, i) => t.value = state[id][i].text);
}

const phone = matchMedia("screen and (max-width:700px)");

function buildCard(c) {
  const node = el("section", { className: "card" + (c.dark ? " dark" : ""), id: "card-" + c.id });
  node.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px`;
  const body = el("div", { className: "body" });
  for (let i = 0; i < ROWS; i++) {
    const row = el("div", { className: "row" });
    const box = el("input", { type: "checkbox", ariaLabel: "erledigt" });
    const text = el("textarea", { rows: 1, maxLength: 44, value: state[c.id][i].text,
      placeholder: i === 0 ? c.ideas[0] + " …" : "Mein Ziel …", ariaLabel: `${c.title}, Ziel ${i + 1}` });
    box.addEventListener("change", () => { state[c.id][i].done = box.checked; update(); save(c.id); });
    text.addEventListener("input", () => { state[c.id][i].text = text.value.replace(/\n/g, " "); update(); save(c.id); });
    text.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });
    row.append(box, text);
    body.append(row);
  }
  const more = el("button", { type: "button", className: "suggest", textContent: "☰ Vorschläge" });
  more.addEventListener("click", () => openPicker(c));
  body.append(more);
  // Am Handy: eigenes Bild, und die Ziele klappen beim Antippen auf
  const pic = el("div", { className: "pic" });
  const [x, y, w] = c.crop, h = w * 9 / 16;
  pic.style.backgroundSize = `${80000 / w}% auto`;
  pic.style.backgroundPosition = `${x / (800 - w) * 100}% ${y / (1213 - h) * 100}%`;
  const toggle = el("button", { type: "button", className: "toggle" });
  toggle.append(el("span", { textContent: c.title }), el("small"));
  const flip = () => {
    toggle.setAttribute("aria-expanded", node.classList.toggle("open"));
    grow();
  };
  toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", flip);
  pic.addEventListener("click", flip);
  const sync = () => toggle.disabled = !phone.matches;   // am PC ist immer alles offen
  phone.addEventListener("change", () => { sync(); grow(); });
  sync();
  const head = el("h2");
  head.append(toggle);
  node.append(pic, head, body);
  return node;
}

function openPicker(c) {
  $("#pickerTitle").textContent = c.title;
  const list = $("#pickerList");
  const draw = () => {
    const full = state[c.id].every(i => i.text.trim());
    list.replaceChildren(...c.ideas.map(idea => {
      const at = state[c.id].findIndex(i => i.text === idea);
      const box = el("input", { type: "checkbox", checked: at >= 0, disabled: at < 0 && full });
      box.addEventListener("change", () => {
        const rows = state[c.id];
        if (box.checked) rows[rows.findIndex(i => !i.text.trim())] = { text: idea, done: false };
        else rows[at] = { text: "", done: false };
        fillRows(c.id); update(); save(c.id); draw();
      });
      const label = el("label");
      label.append(box, idea);
      return label;
    }));
  };
  draw();
  $("#picker").showModal();
}

function fit() {
  const scale = Math.min(1.25, (document.documentElement.clientWidth - 24) / 800);
  document.documentElement.style.setProperty("--scale", scale.toFixed(3));
}

$("#values").append(...VALUES.map(v => {
  const li = el("li", { title: "Hakt sich ab, wenn erledigt: " + v.cards.map(title).join(" + ") });
  li.append(el("span", { className: "box", role: "img" }), v.name, el("small"));
  return li;
}));
// Eigene Sprüche im Programm: kein fremder Dienst, kaum Datenverbrauch
const QUOTES = [
  // Zen und Buddhismus
  "Atme. Dieser Moment gehört dir.",
  "Lass los, was schwer ist.",
  "In der Ruhe liegt deine Kraft.",
  "Sei hier, nicht schon bei morgen.",
  "Auch der Lotus wächst aus dem Schlamm.",
  "Ein stiller Geist sieht klarer.",
  "Jeder Atemzug ist ein neuer Anfang.",
  // Familie
  "Zuhause ist da, wo ihr zusammen seid.",
  "Du hältst so vieles liebevoll zusammen.",
  "Kinderlachen ist das schönste Mantra.",
  "Gemeinsame Zeit ist der größte Schatz.",
  // Glück
  "Das Glück wohnt in kleinen Momenten.",
  "Dankbarkeit macht aus wenig viel.",
  "Dein Lächeln macht den Tag heller.",
  "Heute darfst du einfach glücklich sein.",
  // Liebe
  "Du wirst geliebt, genau so wie du bist.",
  "Liebe wächst, wenn man sie teilt.",
  "Sei so sanft zu dir wie zu anderen.",
  "Schön, dass es dich gibt.",
  // Finanzen
  "Jeder gesparte Euro ist ein Stück Ruhe.",
  "Kleine Beträge füllen große Töpfe.",
  "Wer weiß, was genug ist, ist reich.",
  "Heute gespart, morgen gelassen.",
  "Geduld lässt auch Erspartes wachsen."
];
let quote = "";

// Online: zufälliger Spruch (nie zweimal derselbe hintereinander), offline: der Titel
function showQuote() {
  const online = navigator.onLine;
  const others = QUOTES.filter(q => q !== quote);
  quote = online ? others[Math.floor(Math.random() * others.length)] : "";
  $("#quote").textContent = quote || "Mein nächstes Level";
  $("#next").classList.toggle("quoting", online);
  $("#quote").classList.toggle("fresh");   // Einblenden neu starten
}
$("#next").addEventListener("click", showQuote);
addEventListener("online", showQuote);
addEventListener("offline", showQuote);
setInterval(showQuote, 30000);
showQuote();

$("#printBtn").addEventListener("click", () => window.print());
addEventListener("resize", fit);
addEventListener("beforeprint", grow);
fit();
// Beim Verlassen nichts verlieren, beim Zurückkommen den neuesten Stand holen
document.addEventListener("visibilitychange", () => {
  if (document.hidden) [...waiting.keys()].forEach(write);
  else refresh();
});

async function start() {
  if (!EXE) {
    $("#back").hidden = false;
    if (!await connect()) return notice(`Bitte zuerst <a href="../">im Cashboard anmelden</a> und dann wieder hierher.`);
  }
  loadPhotos();
  state = await load();
  $("#cards").append(...CARDS.map(buildCard));
  update();
  document.fonts.ready.then(grow);
  if (!EXE) sb.channel("vision").on("postgres_changes", { event: "*", schema: "public", table: "vision_cards" }, refresh).subscribe();
}
start().catch(e => {
  console.error(e);
  notice("Das Vision Board konnte nicht geladen werden. Ist <b>supabase/vision.sql</b> schon ausgeführt und das Internet an?");
});
