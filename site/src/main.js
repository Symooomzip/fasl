import "@fontsource/aref-ruqaa/latin-700.css"; import "@fontsource/amiri/latin-400.css"; import "@fontsource/amiri/latin-700.css"; import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/shantell-sans"; import "@fontsource-variable/alexandria"; import "@fontsource-variable/noto-naskh-arabic"; import "./style.css";
import { LAWS, FULL, WORDS, ABOUT, IDEAS } from "./words.js";

const SERVER = import.meta.env.VITE_SERVER ?? (import.meta.env.DEV ? "http://localhost:8788" : "https://fasl.m-fakir.workers.dev"), CODE = "https://github.com/Symooomzip/AI-Legal-Assistant-Moroccan-Law---RAG-based-System", DESK = "#0f5148";
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], main = $("#main"), esc = (t) => String(t).replace(/(\d)[ \u202f](?=\d{3}(?!\d))/g, "$1\u00a0").replace(/ (?=[?!:;»])/g, "\u00a0").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 900px)");
const kept = {}, once = (u) => kept[u] ??= fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }).catch((e) => { delete kept[u]; throw e; });
let lang = localStorage.lang ?? (/^ar/.test(navigator.language) ? "ar" : /^en/.test(navigator.language) ? "en" : "fr"), w = WORDS[lang], turn = 0, file = null;

const isAr = (t) => /[؀-ۿ]/.test(t), dir = (t) => isAr(t) ? 'dir="rtl" lang="ar"' : 'dir="ltr"', lawOf = (id) => id.split(" ")[0];
const date = (d) => new Date(d).toLocaleDateString({ fr: "fr-FR", ar: "ar-MA", en: "en-GB" }[lang], { day: "numeric", month: "long", year: "numeric" });
const desk = (c = DESK) => { document.body.classList.toggle("bare", c === DESK); document.body.style.setProperty("--c", c); $("meta[name=theme-color]").content = c; };
const say = (t) => { $("#say").textContent = t; };

function wire() {
  const f = $(".ask"), q = $("#q"), fit = () => { q.style.height = "auto"; q.style.height = `${q.scrollHeight}px`; q.dir = q.value ? (isAr(q.value) ? "rtl" : "ltr") : ""; }; q.oninput = fit; fit(); document.fonts.ready.then(() => q.isConnected && fit());
  q.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = (e) => { e.preventDefault(); const t = q.value.trim(); t.length < 4 ? q.focus() : question(t); };
}

// ---- the desk and its drawer of ten folders
function home(q = "") {
  desk(); file = null; main.className = "home"; document.title = w.title;
  main.innerHTML = `<section class="hero"><div class="say"><h1>${w.head}</h1><p class="sub">${w.sub}</p></div>
    <form class="ask"><label for="q">${w.field}</label><textarea id="q" rows="2" maxlength="400" placeholder="${w.hint}">${esc(q)}</textarea><div><p>${w.info}</p><button>${w.ask}</button></div></form>
    <div class="try"></div></section>
    <nav class="drawer" aria-label="${w.drawer}">${Object.entries(LAWS).map(([k, l], i) => `<a class="folder" href="#/${k}" data-law="${k}" style="--c:${l.c};--i:${i};--t:${i * 3 % 5};--m:${i % 3};--s:${i * 3 + 2 + i % 2}"><span class="papers"><u></u><u></u></span><span class="front"></span><span class="tab"><b>${l[lang]}</b><i></i></span><span class="slips"></span></a>`).join("")}</nav>`;
  wire();
  once("/laws/index.json").then((x) => $$(".folder").forEach((f) => $("i", f).textContent = x[f.dataset.law].count));
  if (!q) ideas();
}
// one pen drawing for each sticky note: the box you carry home, the cheque that bounces, the rent that goes up, a child between two parents
const PEN = {
  labour: "M12 36H72L67 68H17ZM34 49H50M30 36C30 24 25 17 17 14M30 28C33 19 40 15 47 16M54 36V20H67V36M58 26H63",
  commerce: "M42 12L88 5L92 31L46 38ZM49 19L66 16M50 26L60 24.500M68 28C71 22 73 31 76 25S81 27 85 23M6 68C12 44 22 44 28 68C32 54 39 54 43 66M36 60L43 67L50 60",
  home_lease: "M6 40L32 15L58 40M13 34V68H51V34M27 68V51H37V68M76 68V20M65 32L76 19L87 32",
  family: "M18 8a7 7 0 1 0 .1 0M18 22V46L10 69M18 46L26 69M18 31L41 49M78 8a7 7 0 1 0 .1 0M78 22V46L70 69M78 46L86 69M78 31L55 49M48 32a5.500 5.500 0 1 0 .1 0M48 43V57L43 69M48 57L53 69M41 49H55",
};
function ideas() {
  $(".try").innerHTML = `<h2>${w.try}</h2><ul>${IDEAS[lang].map(([k, q]) => `<li><button style="--c:${LAWS[k].c}"><span class="note"><span>${esc(q).replace(/\S*-\S+/g, "<i>$&</i>")}</span><svg viewBox="0 0 96 74" aria-hidden="true"><path pathLength="1" d="${PEN[k]}"/></svg></span></button></li>`).join("")}</ul>`;
  $$(".try button").forEach((b, i) => b.onclick = async () => {
    const me = turn, q = IDEAS[lang][i][1]; b.classList.add("off");
    const [at] = await Promise.all([once("/examples.json").then((x) => x.findIndex((e) => e.q === q), () => -1), new Promise((r) => setTimeout(r, calm.matches ? 0 : 380))]);
    if (me === turn) at < 0 ? question(q) : location.hash = `#/dossier/${at}`;
  });
}

// ---- a question. What the drawer shows is what the server is really doing: the laws it picks, then the articles it reads
async function question(q) {
  if (!/^#?\/?$/.test(location.hash)) history.pushState(null, "", "#/");
  const me = ++turn; home(q); main.classList.add("busy"); $(".ask button").disabled = true; $(".try").innerHTML = `<p class="step"></p>`;
  const step = (t) => { $(".step").textContent = t; say(t); }; step(w.s1); if (narrow.matches) $(".step").scrollIntoView({ block: "start" });
  let last, timer;
  try {
    const r = await fetch(`${SERVER}/ask`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q }) });
    if (!r.ok) last = { step: "error", ...(await r.json().catch(() => ({}))) };
    else {
      const stream = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buffer = "";
      for (;;) {
        const { value, done } = await stream.read(); if (me !== turn) { stream.cancel(); clearTimeout(timer); return; }
        const lines = (buffer + (value ?? "")).split("\n"); buffer = lines.pop();
        for (const l of lines.filter(Boolean)) {
          last = JSON.parse(l);
          if (last.step === "laws") last.laws.forEach((k) => $(`[data-law=${k}]`)?.classList.add("up"));
          if (last.step === "articles") { step(w.s2); timer = setTimeout(() => me === turn && step(w.s3), 3500); for (const a of last.articles) { const f = $(`[data-law=${a.law}]`); f.classList.add("up"); $(".slips", f).insertAdjacentHTML("beforeend", `<em>${esc(a.n)}</em>`); } }
        }
        if (done) break;
      }
    }
  } catch (e) { console.error(e); last = { step: "error", error: "broken" }; }
  clearTimeout(timer); if (me !== turn) return; if (last?.step !== "answer") return trouble(last?.error);
  const found = { ...last, q }; if (found.answered) await rise(lawOf(found.points[0].id)); if (me === turn) show(found);
}
function trouble(code) {
  main.classList.remove("busy"); $$(".folder").forEach((f) => { f.classList.remove("up"); $(".slips", f).textContent = ""; }); $(".ask button").disabled = false;
  const [h, p] = w.errors[code] ?? w.errors.broken; $(".try").innerHTML = `<div class="trouble" role="alert"><b>${h}</b><p>${p}</p></div>`;
}
async function rise(law) {
  const f = $(`[data-law=${law}]`); if (!f || calm.matches || document.hidden) return; const top = Math.min(f.getBoundingClientRect().top, innerHeight), d = document.createElement("div"); d.className = "rise"; d.style.setProperty("--c", LAWS[law].c); document.body.append(d);
  await Promise.race([d.animate([{ translate: `0 ${top}px` }, { translate: "0 0" }], { duration: 480, easing: "cubic-bezier(.6,0,.2,1)", fill: "both" }).finished, new Promise((r) => setTimeout(r, 700))]); setTimeout(() => d.remove(), 80);
}

// ---- an open folder
const mark = (t, marks) => { let at = 0, out = ""; for (const m of [...marks].sort((a, b) => a.from - b.from)) if (m.from >= at) { out += `${esc(t.slice(at, m.from))}<mark>${esc(t.slice(m.from, m.to))}</mark>`; at = m.to; } return out + esc(t.slice(at)); };
function sheet(a, l, index, point) {
  const source = index[a.law][l], marks = (point?.marks ?? []).filter((m) => m.lang === l), place = (l === "fr" ? a.place_fr : a.place)?.at(-1), page = l === "fr" ? a.page_fr : a.page, pdf = /\.pdf$/.test(source.url);
  return `<article class="sheet law"><header><div><p>${FULL[a.law][lang]}</p><h2>${w.article(a.n)}</h2></div>${marks.length ? `<div class="stamp"><b>${w.stamp[0]}</b><span>${w.stamp[1]}</span></div>` : ""}${a.fr ? `<div class="pick" role="group">${["ar", "fr"].map((v) => `<button data-l="${v}" aria-pressed="${v === l}">${w[v]}</button>`).join("")}</div>` : ""}</header>
    <div class="text" tabindex="0" ${l === "ar" ? 'dir="rtl" lang="ar"' : 'dir="ltr" lang="fr"'}>${place ? `<p class="place">${esc(place)}</p>` : ""}${a[l].map((t, i) => `<p>${mark(t, marks.filter((m) => m.p === i))}</p>`).join("")}</div>
    <footer><div>${l === "fr" ? `<p${a.old ? ' class="warn"' : ""}>${a.old ? w.old : w.auth}</p>` : ""}<p>${w.version(date(source.date))}. <a href="${esc(encodeURI(source.url))}${pdf && page ? `#page=${page}` : ""}" target="_blank" rel="noopener">${w.pdf(pdf ? page : 0)}</a>${point ? ` <a href="#/${a.law}/${a.n}">${w.read}</a>` : ""}</p></div></footer></article>`;
}
async function show(a) {
  const me = turn, index = await once("/laws/index.json"); if (me !== turn) return; file = a; main.className = "file"; document.title = `${a.q} | Fasl`;
  const label = `<div class="label"><h1 ${dir(a.q)}>${esc(a.q)}</h1></div>`;
  if (!a.answered) {
    desk(); main.innerHTML = `${label}<section class="sheet empty"><h2>${w.none}</h2><p>${w.noneSub}</p>${a.missing ? `<p ${dir(a.missing)}>${esc(a.missing)}</p>` : ""}<a class="again" href="#/">${w.again}</a></section>`;
  } else {
    main.innerHTML = `${label}<div class="pages"><section class="sheet answer"><h2>${w.answer}</h2><ol>${a.points.map((p, i) => `<li><button data-i="${i}" ${dir(p.text)}><span>${esc(p.text)}</span><em style="--c:${LAWS[lawOf(p.id)].c}" dir="auto">${w.article(p.id.split(" ")[1])}</em></button></li>`).join("")}</ol>
      ${a.missing ? `<h3>${w.missing}</h3><p ${dir(a.missing)}>${esc(a.missing)}</p>` : ""}${a.refused ? `<p class="thrown">${w.thrown(a.refused)}</p>` : ""}<p class="small">${a.saved ? w.seen : w.live} ${w.lawyer}</p><a class="again" href="#/">${w.again}</a></section><div class="right"></div></div>`;
    const right = $(".right"), buttons = $$(".answer li > button"); let now = 0;
    const pick = (i, l, jump = true) => {
      const p = a.points[i], x = a.articles.find((v) => v.id === p.id); now = i; desk(LAWS[x.law].c); buttons.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); right.innerHTML = sheet(x, l ?? p.marks[0].lang, index, p);
      (narrow.matches ? buttons[i].parentElement : $(".pages")).append(right); $$(".pick button", right).forEach((b) => b.onclick = () => { pick(now, b.dataset.l, false); $(`.pick [data-l=${b.dataset.l}]`).focus(); });
      const m = $("mark", right), t = $(".text", right); if (jump && m && t.scrollHeight > t.clientHeight) t.scrollTop = m.offsetTop - 70;
    };
    buttons.forEach((b, i) => b.onclick = () => pick(i)); narrow.onchange = () => right.isConnected && pick(now); pick(0);
  }
  scrollTo(0, 0); main.focus({ preventScroll: true }); say(a.answered ? w.answer : w.none);
}

// ---- leafing through one law
const flat = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ًͯ-ٕـ]/g, "").replace(/ى/g, "ي").replace(/ة/g, "ه");
async function law(k, n) {
  const me = turn, [index, all] = await Promise.all([once("/laws/index.json"), once(`/laws/${k}.json`)]); if (me !== turn) return; desk(LAWS[k].c); main.className = "browse"; document.title = `${FULL[k][lang]} | Fasl`;
  main.innerHTML = `<div class="label"><h1>${FULL[k][lang]}</h1><p>${w.count(all.length)}. ${w.version(date(index[k].ar.date))}.</p></div><div class="pages"><section class="sheet list"><label class="unseen" for="f">${w.find}</label><input id="f" type="search" placeholder="${w.find}" autocomplete="off"><ul></ul><button class="more" hidden>${w.more}</button></section><div class="right"></div></div><a class="again" href="#/">${w.back}</a>`;
  const ul = $(".list ul"), f = $("#f"), more = $(".more"); let hits = all, shown = 0, now;
  const row = (a) => { const t = ((lang !== "ar" && a.fr) || a.ar).find((v) => v.trim()) ?? ""; return `<li><a href="#/${k}/${a.n}" data-n="${a.n}"${a.n === now ? ' aria-current="true"' : ""}><b>${a.n}</b><span ${dir(t)}>${esc(t.slice(0, 110))}</span></a></li>`; };
  const next = () => { ul.insertAdjacentHTML("beforeend", hits.slice(shown, shown += 60).map(row).join("")); more.hidden = shown >= hits.length; };
  const fill = () => { const v = flat(f.value.trim()); hits = !v ? all : /^\d/.test(v) ? [...all.filter((a) => a.n === v), ...all.filter((a) => a.n !== v && a.n.startsWith(v))] : all.filter((a) => (a.flat ??= flat([...a.ar, ...(a.fr ?? [])].join(" "))).includes(v)); shown = 0; ul.innerHTML = hits.length ? "" : `<li class="nothing">${w.nothing}</li>`; next(); };
  const open = (n, l) => {
    const a = all.find((v) => v.n === n); if (!a) return; now = n; $(".right").innerHTML = sheet({ ...a, law: k }, l ?? (a.fr && !a.old && lang !== "ar" ? "fr" : "ar"), index); $$(".pick button").forEach((b) => b.onclick = () => { open(n, b.dataset.l); $(`.pick [data-l=${b.dataset.l}]`).focus(); });
    $$("[data-n]", ul).forEach((e) => e.dataset.n === n ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current"));
  };
  main.law = `${k} ${lang}`; main.go = (n) => { open(n); if (!$(`[data-n="${n}"]`, ul)) { f.value = n; fill(); } if (narrow.matches) $(".right").scrollIntoView(); };
  f.oninput = fill; more.onclick = next; fill(); scrollTo(0, 0); all.some((a) => a.n === n) ? main.go(n) : open(all[0].n);
}

async function about() {
  const me = turn, index = await once("/laws/index.json"), t = ABOUT[lang]; if (me !== turn) return; desk(); main.className = "about"; document.title = `${t.h} | Fasl`; scrollTo(0, 0);
  const cell = (x) => x ? `<a href="${esc(encodeURI(x.url))}" target="_blank" rel="noopener">${date(x.date)}</a>` : t.none;
  main.innerHTML = `<h1>${t.h}</h1><p class="lead">${t.intro}</p><table class="sheet"><thead><tr>${t.table.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${Object.keys(LAWS).map((k) => `<tr><th scope="row"><a href="#/${k}" style="--c:${LAWS[k].c}">${FULL[k][lang]}</a></th><td data-h="${t.table[1]}">${cell(index[k].ar)}</td><td data-h="${t.table[2]}">${cell(index[k].fr)}</td></tr>`).join("")}</tbody></table>
    ${t.parts.map(([h, ps]) => `<section><h2>${h}</h2>${ps.map((p) => `<p>${p}</p>`).join("")}</section>`).join("")}
    <section class="exam"><h2>${t.test}</h2><p>${t.testIntro}</p><dl>${t.rows.map(([h, n, of], i) => `<div><dt>${h}</dt><dd><span class="bar${i ? "" : " before"}"><i style="width:${n / of * 100}%"></i></span><b dir="ltr">${n}/${of}</b></dd></div>`).join("")}</dl><p>${t.after}</p></section><p class="who">${t.who} <a href="${CODE}" target="_blank" rel="noopener">${t.code}</a></p>`;
}

async function route() {
  turn++; w = WORDS[lang]; const [a, b] = decodeURIComponent(location.hash).replace(/^#\/?/, "").split("/"), html = document.documentElement; html.lang = lang; html.dir = lang === "ar" ? "rtl" : "ltr"; $("#how").textContent = w.how;
  $$("#langs button").forEach((e) => e.setAttribute("aria-pressed", e.dataset.l === lang));
  try {
    if (a === "sources") return await about();
    if (a === "dossier") { const me = turn, x = (await once("/examples.json"))[b]; if (x && me === turn) { if (x.answered) await rise(lawOf(x.points[0].id)); if (me === turn) await show({ ...x, saved: true }); return; } }
    if (LAWS[a]) { if (main.classList.contains("browse") && main.law === `${a} ${lang}`) return b && main.go(b); const me = turn; await rise(a); if (me === turn) await law(a, b); return; }
  } catch (e) { console.error(e); }
  home();
}
$$("#langs button").forEach((e) => e.onclick = () => { const open = main.classList.contains("file") && !file?.saved && file; lang = localStorage.lang = e.dataset.l; if (!open) return route(); turn++; w = WORDS[lang]; document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; $("#how").textContent = w.how; $$("#langs button").forEach((b) => b.setAttribute("aria-pressed", b === e)); show(open); });
addEventListener("hashchange", route); route();
