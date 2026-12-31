(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $("#app");
  const toastEl = $("#toast");
  const sheetRoot = $("#sheet-root");

  const DAYS = NSC.DAYS || 28;
  const SITE = NSC.SITE_NAME || "Jodie's No Sugar Challenge";

  const defaultState = () => ({
    user: null,
    day: 1,
    logs: {},
    posts: {},
    starterEmail: "",
  });

  const defaultLedger = () => ({
    waitlist: [],
    members: [],
    payments: [],
    starters: [],
  });

  let state = load();
  let toastTimer = null;
  let breathTimer = null;
  let breathLeft = 180;
  let menuOpen = false;
  let hintTimer = null;
  let hintIndex = 0;

  function load() {
    try {
      return { ...defaultState(), ...JSON.parse(localStorage.getItem(NSC.STORAGE_KEY) || "{}") };
    } catch {
      return defaultState();
    }
  }

  function save() {
    localStorage.setItem(NSC.STORAGE_KEY, JSON.stringify(state));
  }

  function loadLedger() {
    try {
      return { ...defaultLedger(), ...JSON.parse(localStorage.getItem(NSC.LEDGER_KEY) || "{}") };
    } catch {
      return defaultLedger();
    }
  }

  function saveLedger(ledger) {
    localStorage.setItem(NSC.LEDGER_KEY, JSON.stringify(ledger));
  }

  function upsert(list, item, key = "email") {
    const next = list.filter((row) => String(row[key]).toLowerCase() !== String(item[key]).toLowerCase());
    next.push(item);
    return next;
  }

  function addWaitlist(email, source) {
    const ledger = loadLedger();
    ledger.waitlist = upsert(ledger.waitlist, {
      email,
      source,
      at: new Date().toISOString(),
    });
    saveLedger(ledger);
  }

  function addMember(user, paid) {
    const ledger = loadLedger();
    ledger.members = upsert(ledger.members, {
      name: user.name,
      email: user.email,
      plan: user.plan,
      paid: Boolean(paid),
      at: new Date().toISOString(),
    });
    saveLedger(ledger);
  }

  function addPayment(user) {
    const plan = NSC.PLANS[user.plan] || NSC.PLANS.pass;
    if (!plan.amount) return;
    const ledger = loadLedger();
    ledger.payments.push({
      name: user.name,
      email: user.email,
      plan: user.plan,
      amount: plan.amount,
      at: new Date().toISOString(),
    });
    ledger.members = upsert(ledger.members, {
      name: user.name,
      email: user.email,
      plan: user.plan,
      paid: true,
      at: new Date().toISOString(),
    });
    saveLedger(ledger);
  }

  function money(value) {
    return `£${Number(value || 0).toFixed(2)}`;
  }

  async function sendAutoresponder(email, kind) {
    if (!NSC.FORM_EMAIL) return false;
    const copy = {
      waitlist: `You're on the waiting list for ${SITE}. The website launches on ${NSC.LAUNCH}. The 28-day challenge starts ${NSC.NEXT_START}.`,
      starter: `Here is your free starter kit for ${SITE}: the rules, the No Sugar List, and a printable tracker. The challenge starts ${NSC.NEXT_START}.`,
    };
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(NSC.FORM_EMAIL)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          kind,
          _subject: kind === "waitlist" ? "Waiting list signup" : "Starter kit request",
          _autoresponse: copy[kind] || copy.waitlist,
          message: `${kind} signup from ${email}`,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function theme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function setTheme(next) {
    document.documentElement.dataset.theme = next;
    localStorage.setItem("nsc-theme", next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "dark" ? "#0a0a0f" : "#fafbfa");
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  function route() {
    const hash = location.hash.replace(/^#/, "") || "/";
    const [path, query = ""] = hash.split("?");
    const parts = path.split("/").filter(Boolean);
    return { path: "/" + parts.join("/"), parts, query: new URLSearchParams(query) };
  }

  function go(path) {
    location.hash = path;
  }

  function cubesOut() {
    return Object.values(state.logs).filter((l) => l.status === "clean").length;
  }

  function todayLog() {
    return state.logs[state.day] || null;
  }

  function initials(name) {
    return name
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function cube3d() {
    return `<div class="cube-stage" aria-hidden="true">
      <div class="cube-float">
        <div class="cube-face face-front"></div>
        <div class="cube-face face-back"></div>
        <div class="cube-face face-right"></div>
        <div class="cube-face face-left"></div>
        <div class="cube-face face-top"></div>
        <div class="cube-face face-bottom"></div>
      </div>
      <div class="cube-shadow"></div>
    </div>`;
  }

  function progressRing(progress) {
    const circ = 741.4;
    const offset = circ * (1 - Math.min(Math.max(progress, 0), 1));
    return `<svg viewBox="0 0 268 268" aria-hidden="true">
      <circle cx="134" cy="134" r="118" fill="none" stroke="var(--ring-track)" stroke-width="8"></circle>
      <circle cx="134" cy="134" r="118" fill="none" stroke="var(--accent-2)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
    </svg>`;
  }

  function cubeGrid({ interactiveDay = null, lifting = false, checkable = false } = {}) {
    return `<div class="cube-box" role="${checkable ? "group" : "img"}" aria-label="A box of ${DAYS} sugar cubes, one for each day">
      ${Array.from({ length: DAYS }, (_, i) => {
        const n = i + 1;
        const log = state.logs[n];
        const gone = log?.status === "clean" || (interactiveDay == null && !checkable && n <= 8 && !state.user);
        const today = interactiveDay === n;
        const slip = log?.status === "slip";
        const cls = [
          "cube",
          gone ? "gone" : "",
          today ? "today" : "",
          slip ? "slip" : "",
          n === DAYS ? "day-last" : "",
          lifting && today ? "lifting" : "",
          checkable ? "checkable" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const label = n === DAYS ? `Day ${DAYS}` : n;
        if (checkable) {
          return `<button type="button" class="${cls}" data-check-day="${n}" aria-pressed="${Boolean(log)}">${label}</button>`;
        }
        return `<div class="${cls}">${label}</div>`;
      }).join("")}
    </div>`;
  }

  function landingCubes() {
    return `<div class="cube-box" role="img" aria-label="A box of ${DAYS} sugar cubes, one for each day, with the first eight taken out">
      ${Array.from({ length: DAYS }, (_, i) => {
        const n = i + 1;
        const gone = n <= 8;
        return `<div class="cube ${gone ? "gone" : ""} ${n === DAYS ? "day-last" : ""}">${n === DAYS ? `Day ${DAYS}` : n}</div>`;
      }).join("")}
    </div>`;
  }

  function checkedDays() {
    return Object.keys(state.logs).length;
  }

  function progressBar() {
    const done = checkedDays();
    const pct = Math.round((done / DAYS) * 100);
    return `<div class="progress-dock" aria-live="polite">
      <div class="progress-meta"><strong>${pct}%</strong><span>${done} of ${DAYS} days checked off</span></div>
      <div class="progress-line"><span style="width:${pct}%"></span></div>
    </div>`;
  }

  function socialWidgets() {
    return `<div class="socials" aria-label="Social media">
      ${(NSC.SOCIALS || [])
        .map(
          (item) => `<a class="social-widget" href="${item.href}" target="_blank" rel="noopener noreferrer">
            <span class="social-icon social-${item.id}" aria-hidden="true"></span>
            <span><strong>${item.label}</strong><em>${item.handle}</em></span>
          </a>`
        )
        .join("")}
    </div>`;
  }

  function priceAmount(plan, suffix = "") {
    if (!plan.was) return `<div class="amount">${plan.label}${suffix}</div>`;
    return `<div class="amount-row">
      <s class="was">${plan.was}</s>
      <div class="amount">${plan.label}${suffix}</div>
      <span class="save-tag">Launch offer</span>
    </div>`;
  }

  function icon(name) {
    const icons = {
      today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
      community: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="8" r="3"/><path d="M20 19v-1a3.5 3.5 0 0 0-2.5-3.3"/><path d="M16.5 5.2a3 3 0 0 1 0 5.6"/></svg>',
      library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z"/><path d="M8 20h11V7"/></svg>',
      rules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 7h11M8 12h11M8 17h11"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/></svg>',
      menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
      theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg>',
    };
    return icons[name] || "";
  }

  function brand(href = "#/") {
    return `<a class="brand" href="${href}">
      <img src="assets/logo.png?v=41" alt="" />
      <span>${SITE}</span>
    </a>`;
  }

  function portrait() {
    return `<figure class="portrait">
      <img src="assets/jodie.jpg?v=38" alt="Jodie Ofori, founder of Jodie's No Sugar Challenge" />
    </figure>`;
  }

  function themeButton() {
    return `<button class="theme-btn" data-action="theme" aria-label="Switch colour theme">${icon("theme")}</button>`;
  }

  function hintMarkup(hints) {
    const lines = hints
      .map(
        (hint, i) =>
          `<line class="hint-line hint-line-${hint.kind}" data-line="${i}" x1="${hint.lx}" y1="${hint.ly}" x2="${hint.x}" y2="${hint.y}"></line>`
      )
      .join("");
    const dots = hints
      .map(
        (hint, i) => `<button class="hint hint-${hint.kind}" data-hint="${i}" style="left:${hint.x}%;top:${hint.y}%" type="button" aria-label="${hint.label}. ${hint.note}">
          <span class="hint-dot"></span>
        </button>
        <div class="hint-label hint-label-${hint.kind}" data-label="${i}" style="left:${hint.lx}%;top:${hint.ly}%">
          <strong>${hint.label}</strong>
          <em>${hint.note}</em>
        </div>`
      )
      .join("");
    return `<svg class="hint-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${dots}`;
  }

  function foodPane({ kind, src, alt, hints, kicker, title }) {
    return `<figure class="food-pane food-pane-${kind} reveal" data-pane="${kind}">
      <div class="food-pane-media">
        <img src="${src}" alt="${alt}" />
        ${hintMarkup(hints)}
      </div>
      <figcaption>
        <div class="kicker ${kind === "bad" ? "bad-kicker" : "good-kicker"}">${kicker}</div>
        <strong>${title}</strong>
      </figcaption>
    </figure>`;
  }

  function foodStage() {
    return `<div class="food-stage">
      ${foodPane({
        kind: "good",
        src: "assets/fruits.jpg",
        alt: "Banana, apple, blueberries and orange",
        hints: NSC.FRUIT_HINTS,
        kicker: "Green hints · healthy",
        title: "Whole fruit stays in",
      })}
      <div class="food-pane-stack">
        ${foodPane({
          kind: "bad",
          src: "assets/donut.jpg",
          alt: "Pink iced donut with sprinkles",
          hints: NSC.DONUT_HINTS,
          kicker: "Red hints · leave it",
          title: "The donut is out",
        })}
        ${foodPane({
          kind: "bad",
          src: "assets/treats.jpg",
          alt: "Cola, chocolate cake and sweets",
          hints: NSC.TREAT_HINTS,
          kicker: "Red hints · leave these",
          title: "Cake, cola and sweets too",
        })}
      </div>
      <figcaption class="hint-legend">
        <div class="legend-good">
          <strong>Green hints · eat these</strong>
          <span>Apple, banana, berries, orange. Whole fruit stays in.</span>
        </div>
        <div class="legend-bad">
          <strong>Red hints · leave these</strong>
          <span>Donut, cake, cola, sweets. Junk food and added sugar are out.</span>
        </div>
      </figcaption>
    </div>`;
  }

  function foodBoard() {
    return `<div class="food-board">
      <article class="food-card good reveal">
        <img src="assets/fruits.jpg" alt="Apple, banana, blueberries and orange" />
        <div>
          <div class="kicker good-kicker">Reach for this</div>
          <h3>Protein, veg, fibre and fruit</h3>
          <p>Build the plate around protein, vegetables and fibre. Whole fruit stays in. Skip juice, smoothies from a carton, and anything with processed sugar.</p>
          <ul class="hint-pills">
            <li class="good">Apple</li>
            <li class="good">Berries</li>
            <li class="good">Banana</li>
            <li class="good">Orange</li>
          </ul>
        </div>
      </article>
      <article class="food-card bad reveal">
        <div class="treat-stack">
          <img class="float-donut" src="assets/donut.jpg" alt="Pink iced donut with sprinkles" />
          <img src="assets/treats.jpg" alt="Chocolate cake, fizzy drink and sweets" />
        </div>
        <div>
          <div class="kicker bad-kicker">Leave this</div>
          <h3>Junk food and added sugar sit out</h3>
          <p>Donuts, cake, biscuits, sweets, fizzy drinks and takeaway snacks. No processed sugar, no junk food.</p>
          <ul class="hint-pills">
            <li class="bad">Donut</li>
            <li class="bad">Cake</li>
            <li class="bad">Cola</li>
            <li class="bad">Sweets</li>
          </ul>
        </div>
      </article>
    </div>`;
  }

  function liveTicker() {
    const items = [
      "Maya checked in · day 9",
      "Tom walked past the office biscuits",
      "Priya packed lunch, no pudding",
      "Lewis logged a slip and stayed in",
      "Aisha used Craving SOS at 9pm",
      "40,000 people joined the last challenge",
    ];
    const row = items.map((item) => `<span>${item}</span>`).join("");
    return `<div class="live-ticker" aria-hidden="true"><div class="live-track">${row}${row}</div></div>`;
  }

  function swapStrip() {
    return `<div class="swap-strip">
      <a class="swap-chip good" href="#/app/library/swaps">
        <img src="assets/fruits.jpg" alt="" />
        <span><strong>Green · fruit</strong>Apple, berries, banana</span>
      </a>
      <a class="swap-chip bad" href="#/app/library/eating-out">
        <img src="assets/donut.jpg" alt="" />
        <span><strong>Red · leave it</strong>Donut, cake, biscuits</span>
      </a>
    </div>`;
  }

  function publicHeader() {
    return `<a class="skip" href="#rules">Skip to rules</a>
      <header class="site-header">
        <div class="wrap bar">
          ${brand("#/")}
          <nav class="nav desktop-only">
            <a href="#rules">Rules</a>
            <a href="#food">Food</a>
            <a href="#inside">What's Inside</a>
            <a href="#books">E-Book</a>
            <a href="#prices">Prices</a>
            ${themeButton()}
            <a class="btn btn-primary" href="#/login">Log in</a>
          </nav>
          <div class="header-tools">
            ${themeButton()}
            <button class="menu-btn" data-action="menu" aria-label="Open menu">${icon("menu")}</button>
          </div>
        </div>
        <div class="mobile-nav ${menuOpen ? "open" : ""}">
          <a href="#rules">Rules</a>
          <a href="#food">Food</a>
          <a href="#inside">What's Inside</a>
          <a href="#books">E-Book</a>
          <a href="#prices">Prices</a>
          <a href="#/waitlist">Waiting list</a>
          <a href="#/login">Log in</a>
        </div>
      </header>`;
  }

  function publicFooter() {
    return `<footer class="site-footer">
        <div class="wrap footer-stack">
          <div class="footer-social">
            <strong>Follow Jodie</strong>
            ${socialWidgets()}
          </div>
          <div class="bar">
            <span>${SITE} by Jodie Ofori. Not medical advice.</span>
            <span>
              <a href="#rules">Community guidelines</a>
              <a href="#/waitlist">Waiting list</a>
              <a href="#/admin">Admin</a>
              <a href="#/login">Log in</a>
            </span>
          </div>
        </div>
      </footer>`;
  }

  function renderLanding() {
    document.body.classList.remove("app-mode");
    const pass = NSC.PLANS.pass;
    const club = NSC.PLANS.club;
    app.innerHTML = `
      ${publicHeader()}

      <section class="hero">
        <div class="wrap hero-copy">
          <div class="kicker live-kicker"><span class="live-dot"></span> ${NSC.NEXT_START} to ${NSC.CHALLENGE_END} · ${DAYS} days</div>
          <h1>${SITE}</h1>
          <p class="lede">No processed sugar. No junk food. Healthy plates, 10k steps, and a check-in every day. If you slip, you're still in.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/waitlist">Join the waiting list</a>
            <a class="text-link" href="#rules">Read the Rules</a>
          </div>
          <p class="hero-meta">Website launches ${NSC.LAUNCH}. Challenge starts ${NSC.NEXT_START}.</p>
          <div class="hero-stats">
            <div><strong data-count="40000">0</strong><span>people last time</span></div>
            <div><strong data-count="${DAYS}">0</strong><span>days, one box</span></div>
            <div><strong data-count="6">0</strong><span>rules, free to read</span></div>
          </div>
        </div>
        <div class="wrap hero-food">
          ${foodStage()}
        </div>
      </section>

      ${liveTicker()}

      <section class="section" id="rules">
        <div class="wrap rules-grid">
          <div>
            <h2>The rules</h2>
            <p style="margin-top:16px;max-width:24em">Same for everyone, free to read, no login needed. Screenshot them and send them to whoever's doing it with you.</p>
            <p class="muted" style="margin-top:18px;max-width:26em;font-size:15px">Diabetic, pregnant, on medication, or have a history of disordered eating? Speak to your GP before you start.</p>
          </div>
          <ol class="rule-list glass">
            ${NSC.RULES.map((r) => `<li><span class="n">${r.n}</span><div><h3>${r.title}</h3><p>${r.text}</p></div></li>`).join("")}
          </ol>
        </div>
      </section>

      <section class="section" id="food">
        <div class="wrap">
          <div class="kicker">What to eat</div>
          <h2>Protein, veg and fibre. Leave the junk.</h2>
          <p class="section-lede">Whole fruit is the healthy hint. Donuts, cake, biscuits, fizzy drinks and other junk food are the ones to leave.</p>
          ${foodBoard()}
        </div>
      </section>

      <section class="section" id="inside">
        <div class="wrap">
          <h2>What you get when you're inside</h2>
          <div class="cards-3">
            <article class="card"><h3>28 Day Tracking</h3><p>Check each day off as you go. A progress line at the bottom shows how far through the challenge you are.</p></article>
            <article class="card"><h3>The community</h3><p>Talk on the website: daily check-in, accountability groups, and a craving SOS space. A Telegram group can be linked too if you want both.</p></article>
            <article class="card"><h3>The Library</h3><p>The meal book, UK supermarket swaps, a label-reading guide, and what to order when you're eating out.</p></article>
          </div>
        </div>
      </section>

      <section class="section ritual-band">
        <div class="wrap hero-grid">
          <div>
            <div class="kicker">Your ${DAYS}-day box</div>
            <h2>One cube out for every sugar-free day</h2>
            <p class="section-lede">The ritual stays simple. Check in, take a cube out, walk your 10k, and keep going even if you slip.</p>
          </div>
          <div class="hero-visual">
            <div class="ritual-card">
              <div class="ring-wrap">
                ${progressRing(8 / DAYS)}
                ${cube3d()}
              </div>
            </div>
            ${landingCubes()}
          </div>
        </div>
      </section>

      <section class="section" id="books">
        <div class="wrap">
          <div class="kicker">E-Book</div>
          <h2>Take the books with you</h2>
          <p class="section-lede">Two products. Links can be swapped when Jodie sends the final store pages.</p>
          <div class="ebook-grid">
            ${NSC.EBOOKS.map(
              (book) => `<article class="card ebook-card">
                <figure class="book-cover">
                  <img src="${book.cover}" alt="${book.title} cover" />
                </figure>
                <div>
                  <h3>${book.title}</h3>
                  <p class="muted" style="margin-top:10px">${book.text}</p>
                  <div class="amount-row" style="margin-top:14px">
                    <s class="was">${book.was}</s>
                    <div class="amount" style="font-size:32px">${book.price}</div>
                    <span class="save-tag">Sale</span>
                  </div>
                  <a class="btn btn-primary" style="margin-top:16px" href="${book.href}" target="_blank" rel="noopener noreferrer">Open ${book.title}</a>
                </div>
              </article>`
            ).join("")}
          </div>
          <div class="card" style="margin-top:20px">
            <h3>Just want to start?</h3>
            <p class="muted" style="margin-top:6px">Get the rules, the No Sugar List, and a printable tracker by email, free.</p>
            <form class="email-row" data-form="starter">
              <label class="field">Email address
                <input type="email" name="email" required placeholder="you@email.com" />
              </label>
              <button class="btn btn-ghost" type="submit">Send me the starter kit</button>
            </form>
          </div>
        </div>
      </section>

      <section class="section" id="prices">
        <div class="wrap">
          <h2>Pick how you want to do it</h2>
          <p class="section-lede">Launch prices. The crossed-out amounts are the usual rates.</p>
          <div class="price-grid">
            <article class="price">
              <h3>Free</h3>
              <div class="amount">£0</div>
              <ul><li>The Rules</li><li>The No Sugar List</li><li>Printable Tracker</li></ul>
              <a class="btn btn-ghost" href="#books">Get the starter kit</a>
            </article>
            <article class="price featured">
              <h3>Challenge Pass</h3>
              ${priceAmount(pass, ` <span style="font-family:var(--font);font-size:16px;font-weight:500;color:var(--muted)">once</span>`)}
              <ul>
                <li>All 28 days in the community</li>
                <li>Daily check-ins and tracker</li>
                <li>The No Sugar Meal e-book</li>
                <li>A live kick-off with Jodie</li>
              </ul>
              <a class="btn btn-primary" href="#/join?plan=pass">Join this challenge</a>
            </article>
            <article class="price">
              <h3>The Club</h3>
              ${priceAmount(club, ` <span style="font-family:var(--font);font-size:16px;font-weight:500;color:var(--muted)">a month</span>`)}
              <ul>
                <li>Full Library and Community</li>
                <li>Access to Events</li>
                <li>Every challenge, all year</li>
                <li>Cancel whenever you like</li>
              </ul>
              <a class="btn btn-ghost" href="#/join?plan=club">Join the Club</a>
            </article>
          </div>
        </div>
      </section>

      <section class="section" id="waitlist">
        <div class="wrap waitlist-band glass">
          <div>
            <div class="kicker">Waiting list</div>
            <h2>Get access when the site launches</h2>
            <p class="section-lede">Leave your email. You'll get a confirmation now, then a note on ${NSC.LAUNCH} when the website opens.</p>
          </div>
          <form class="stack" data-form="waitlist">
            <label class="field">Email address
              <input type="email" name="email" required placeholder="you@email.com" />
            </label>
            <button class="btn btn-primary" type="submit">Join the waiting list</button>
          </form>
        </div>
      </section>

      <section class="section" id="know">
        <div class="wrap">
          <div class="kicker">Before you start</div>
          <h2>10 things worth knowing</h2>
          <p class="section-lede">Giving up sugar is simpler with a few truths in your pocket. Fruit stays. Added sugar goes.</p>
          <div class="know-grid">
            ${NSC.TEN_THINGS.map(
              (item) => `<article class="know-card reveal">
                <span>${item.n}</span>
                <h3>${item.title}</h3>
                <p>${item.text}</p>
              </article>`
            ).join("")}
          </div>
        </div>
      </section>

      <section class="section" id="journey">
        <div class="wrap">
          <div class="kicker">Your quit journey</div>
          <h2>Support at every stage</h2>
          <p class="section-lede">Whether you are thinking about it, ready to start, or already in, there is a next step.</p>
          <div class="journey-grid">
            ${NSC.JOURNEY.map(
              (item) => `<article class="card journey-card reveal">
                <div class="kicker">${item.kicker}</div>
                <h3>${item.title}</h3>
                <p>${item.text}</p>
                <a class="btn btn-soft" href="${item.href}">${item.cta}</a>
              </article>`
            ).join("")}
          </div>
        </div>
      </section>

      <section class="section" id="timeline">
        <div class="wrap">
          <div class="kicker">What happens when you quit</div>
          <h2>The sooner you start, the sooner it changes</h2>
          <div class="timeline">
            ${NSC.TIMELINE.map(
              (item, i) => `<article class="timeline-item reveal">
                <div class="timeline-n">${String(i + 1).padStart(2, "0")}</div>
                <div>
                  <div class="kicker">${item.when}</div>
                  <h3>${item.title}</h3>
                  <p>${item.text}</p>
                </div>
              </article>`
            ).join("")}
          </div>
        </div>
      </section>

      <section class="section" id="stories">
        <div class="wrap">
          <div class="kicker">From the last challenge</div>
          <h2>People doing it too</h2>
          <p class="section-lede">Words from people who finished the last challenge.</p>
          <div class="story-grid">
            ${NSC.STORIES.map(
              (story) => `<article class="story-card reveal">
                <div class="story-mark" aria-hidden="true">“</div>
                <blockquote>
                  <p class="story-lead">${story.lead}</p>
                  <p>${story.text}</p>
                </blockquote>
                <footer class="story-who">
                  <span class="story-avatar" aria-hidden="true">${story.initials}</span>
                  <div>
                    <strong>${story.name}</strong>
                    <span>Last challenge</span>
                  </div>
                </footer>
              </article>`
            ).join("")}
          </div>
        </div>
      </section>

      <section class="section" id="jodie">
        <div class="wrap about">
          ${portrait()}
          <div class="about-copy">
            <div class="kicker">The founder</div>
            <h2>Hi, I'm Jodie</h2>
            <p>Why I started: I wanted a simple 28-day reset with clear rules, proper food, and people doing it at the same time.</p>
          </div>
        </div>
      </section>

      ${publicFooter()}
    `;
  }

  function renderAuth(mode, plan = "pass") {
    document.body.classList.remove("app-mode");
    const joining = mode === "join";
    const chosen = NSC.PLANS[plan] || NSC.PLANS.pass;
    app.innerHTML = `
      <div class="auth-shell">
        <form class="auth-card glass" data-form="${joining ? "join" : "login"}">
          ${brand("#/")}
          <h1>${joining ? "Join the challenge" : "Welcome back"}</h1>
          <p class="muted">${joining ? `${DAYS} days. Check in once a day. If you slip, you're still in.` : "Log in to open your box, the community and the library."}</p>
          ${joining ? `<p class="join-price">${chosen.was ? `<s>${chosen.was}</s> ` : ""}${chosen.label}${plan === "club" ? " a month" : ""} · ${chosen.name}</p>` : ""}
          <div class="stack">
            ${joining ? `<label class="field">First name<input name="name" required placeholder="Jodie" /></label>` : ""}
            <label class="field">Email address<input type="email" name="email" required placeholder="you@email.com" /></label>
            ${joining ? `<input type="hidden" name="plan" value="${plan}" />` : ""}
            <button class="btn btn-primary btn-block" type="submit">${joining ? `Pay ${chosen.label} and start day 1` : "Log in"}</button>
            <button class="btn btn-soft btn-block" type="button" data-action="demo">Preview day 9</button>
            <a class="muted" href="#/" style="text-align:center">Back to the homepage</a>
            <a class="muted" href="#/waitlist" style="text-align:center">Join the waiting list first</a>
          </div>
        </form>
      </div>
    `;
  }

  function appChrome(tab, body) {
    document.body.classList.add("app-mode");
    const tabs = ["Today", "Community", "Library", "Rules"];
    const name = state.user?.name || "You";
    app.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar">
          ${brand("#/app/today")}
          <nav class="side-nav">
            ${tabs
              .map(
                (item) =>
                  `<button type="button" data-tab="${item.toLowerCase()}" aria-pressed="${tab === item.toLowerCase()}">${icon(item.toLowerCase())}${item}</button>`
              )
              .join("")}
          </nav>
          <div class="sidebar-foot">
            <div class="muted" style="padding:0 10px;font-size:13px">${name} · Day ${state.day}</div>
            ${themeButton()}
            <button class="btn btn-ghost" data-action="logout">Log out</button>
          </div>
        </aside>
        <div class="app-frame">
          <header class="app-top">
            <div class="wrap bar">
              ${brand("#/app/today")}
              <div style="display:flex;gap:8px;align-items:center">
                ${themeButton()}
                <button class="btn btn-ghost" data-action="logout" style="min-height:40px;padding:8px 14px">Log out</button>
              </div>
            </div>
          </header>
          <main class="app-main">${body}</main>
        </div>
      </div>
      <nav class="tabbar" aria-label="App">
        ${tabs
          .map(
            (item) =>
              `<button type="button" data-tab="${item.toLowerCase()}" aria-pressed="${tab === item.toLowerCase()}">${icon(item.toLowerCase())}${item}</button>`
          )
          .join("")}
      </nav>
    `;
  }

  function moodControls() {
    const log = todayLog() || state.pendingMood || {};
    return Object.entries(NSC.MOODS)
      .map(([name, opts]) => {
        return `<div class="mood-group">
          <div class="label">${name}</div>
          <div class="seg">
            ${opts
              .map(
                (label) =>
                  `<button type="button" data-mood="${name}" data-value="${label}" aria-pressed="${log[name] === label}">${label}</button>`
              )
              .join("")}
          </div>
        </div>`;
      })
      .join("");
  }

  function insightBits() {
    const logs = Object.values(state.logs);
    if (!logs.length) return "";
    const last = logs[logs.length - 1];
    return `<div class="insight-card">
      <h2>What's changing</h2>
      <div class="insight-row">
        <div><span class="muted">Energy</span><strong>${last.Energy || "—"}</strong></div>
        <div><span class="muted">Sleep</span><strong>${last.Sleep || "—"}</strong></div>
        <div><span class="muted">Cravings</span><strong>${last.Cravings || "—"}</strong></div>
      </div>
    </div>`;
  }

  function renderToday() {
    const log = todayLog();
    const out = cubesOut();
    const message = !log
      ? `${out} cube${out === 1 ? "" : "s"} out so far. How did today go?`
      : log.status === "clean"
        ? `That's ${out} cube${out === 1 ? "" : "s"} out of the box. See you tomorrow.`
        : `Logged. You're still in, and tomorrow is day ${Math.min(state.day + 1, DAYS)}.`;

    appChrome(
      "today",
      `<div class="today-grid">
        <div class="stack">
          <div>
            <div class="kicker">Daily ritual</div>
            <h1 class="page-title">Day ${state.day}</h1>
            <p class="page-sub">${message}</p>
          </div>
          <div class="ritual-card">
            <div class="ring-wrap">
              ${progressRing(out / DAYS)}
              ${cube3d()}
            </div>
          </div>
          ${cubeGrid({ interactiveDay: state.day })}
          ${swapStrip()}
          ${
            log
              ? `<button class="btn btn-primary btn-block" data-action="next-day">${state.day >= DAYS ? "Challenge complete" : "Continue to tomorrow"}</button>`
              : `<div class="check-row">
                  <button class="btn btn-primary" data-action="clean">No sugar today</button>
                  <button class="btn btn-ghost" data-action="slip">I slipped, still in</button>
                </div>`
          }
          <button class="btn ${log?.steps || state.pendingSteps ? "btn-soft" : "btn-ghost"} btn-block" data-action="steps">${log?.steps || state.pendingSteps ? "10k steps logged" : "I hit 10k steps"}</button>
          <div class="stats-strip glass">
            <div><strong>${out}</strong><span class="muted">Cubes out</span></div>
            <div><strong>${state.day} / ${DAYS}</strong><span class="muted">Challenge day</span></div>
            <div><strong>${Object.values(state.logs).filter((l) => l.steps).length}</strong><span class="muted">10k days</span></div>
          </div>
        </div>
        <div class="stack">
          <div class="card mood-card">
            <h2>How do you feel?</h2>
            ${moodControls()}
          </div>
          ${insightBits()}
          <div class="sos-card">
            <h2>Craving right now?</h2>
            <p>Tell the group before you give in. Cravings are easier with company.</p>
            <button class="btn btn-primary" data-action="sos">Open Craving SOS</button>
          </div>
        </div>
      </div>`
    );
  }

  function threadPosts(id) {
    const base = NSC.THREADS.find((t) => t.id === id)?.posts || [];
    return [...base, ...(state.posts[id] || [])];
  }

  function renderCommunity(id) {
    if (!id) {
      appChrome(
        "community",
        `<h1 class="page-title">Community</h1>
        <p class="page-sub">Talk here on the website. Check each day off as you finish it. A Telegram group can be linked later if you want both.</p>
        ${
          NSC.TELEGRAM_URL
            ? `<a class="btn btn-soft" style="margin-top:16px" href="${NSC.TELEGRAM_URL}" target="_blank" rel="noopener noreferrer">Open the Telegram group</a>`
            : ""
        }
        <div class="card" style="margin-top:24px">
          <h2>Check off each day</h2>
          <p class="muted" style="margin:8px 0 16px">Tap a day when you complete it. Tap again if you slipped. A third tap clears it.</p>
          ${cubeGrid({ interactiveDay: state.day, checkable: true })}
        </div>
        <div class="card" style="margin-top:16px;padding:8px 24px">
          ${NSC.THREADS.map(
            (t) => `<div class="thread">
              <div>
                <h2>${t.id === "checkin" ? `Day ${state.day} check-in` : t.title}</h2>
                <p>${t.text}</p>
              </div>
              <button class="btn btn-soft" data-thread="${t.id}">${t.cta}</button>
            </div>`
          ).join("")}
        </div>
        ${progressBar()}`
      );
      return;
    }

    const thread = NSC.THREADS.find((t) => t.id === id);
    if (!thread) return go("/app/community");
    const title = thread.id === "checkin" ? `Day ${state.day} check-in` : thread.title;
    const members = thread.members
      ? `<div class="members">${thread.members
          .map((m) => {
            const status = m.name === "You" ? todayLog()?.status || "pending" : m.status;
            return `<div class="member ${status}"><span class="dot"></span>${m.name}<div class="muted" style="font-size:13px">${status === "pending" ? "Not yet" : status === "clean" ? "No sugar" : "Slipped"}</div></div>`;
          })
          .join("")}</div>`
      : "";

    appChrome(
      "community",
      `<button class="back" data-go="/app/community">← Community</button>
      <h1 class="page-title" style="font-size:40px">${title}</h1>
      <p class="page-sub">${thread.text}</p>
      <div class="card" style="margin-top:22px">
        ${members}
        ${threadPosts(id)
          .map(
            (p) => `<article class="post">
              <div class="avatar">${initials(p.name)}</div>
              <div>
                <div class="meta"><strong>${p.name}</strong><span>${p.time}</span></div>
                <p>${p.text}</p>
              </div>
            </article>`
          )
          .join("")}
        <form class="composer" data-form="post" data-thread="${id}">
          <textarea name="text" required placeholder="Say it in one line."></textarea>
          <button class="btn btn-primary" type="submit">Post</button>
        </form>
      </div>
      ${progressBar()}`
    );
  }

  function renderLibrary(id) {
    if (!id) {
      appChrome(
        "library",
        `<h1 class="page-title">Library</h1>
        <div class="library-grid" style="margin-top:24px">
          ${NSC.LIBRARY.map(
            (b) => `<article class="lib-card">
              ${b.cover ? `<img class="lib-cover" src="${b.cover}" alt="${b.title} cover" />` : ""}
              <div class="kicker">${b.kicker}</div>
              <h2>${b.title}</h2>
              <p>${b.text}</p>
              <button class="btn btn-primary" data-lib="${b.id}">${b.cta}</button>
            </article>`
          ).join("")}
        </div>`
      );
      return;
    }

    const page = NSC.LIBRARY_PAGES[id];
    if (!page) return go("/app/library");
    const tracker =
      id === "tracker"
        ? `<div class="print-box">${cubeGrid({ interactiveDay: state.day })}
            <button class="btn btn-primary" style="margin-top:16px" data-action="print">Print tracker</button></div>`
        : "";
    const replays =
      id === "replays"
        ? page.sections
            .map(
              (s) => `<article class="card" style="margin-top:12px">
                <h2>${s.h}</h2>
                <p class="muted" style="margin:8px 0 14px">${s.p}</p>
                <button class="btn btn-soft" data-action="watch">Play replay</button>
              </article>`
            )
            .join("")
        : page.sections.map((s) => `<section><h2>${s.h}</h2><p>${s.p}</p></section>`).join("");

    appChrome(
      "library",
      `<button class="back" data-go="/app/library">← Library</button>
      <article class="article card">
        <h1 class="page-title" style="font-size:40px">${page.title}</h1>
        <p class="page-sub">${page.intro}</p>
        ${tracker || `<div style="margin-top:24px">${replays}</div>`}
      </article>`
    );
  }

  function renderRules() {
    appChrome(
      "rules",
      `<h1 class="page-title">The rules</h1>
      <ol class="rule-list glass" style="margin-top:24px">
        ${NSC.RULES.map((r) => `<li><span class="n">${r.n}</span><div><h3>${r.title}</h3><p>${r.text}</p></div></li>`).join("")}
      </ol>
      <div class="card" style="margin-top:20px">
        <h2>In the community</h2>
        <p class="muted" style="margin-top:8px">Be kind. No weight or calorie talk, no selling, no medical advice. If something worries you, report it and we'll look at it.</p>
        <p class="muted" style="margin-top:12px">Diabetic, pregnant, on medication, or have a history of disordered eating? Speak to your GP before you start.</p>
      </div>`
    );
  }

  function openSheet(html) {
    sheetRoot.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet">${html}</div>`;
  }

  function closeSheet() {
    sheetRoot.innerHTML = "";
    clearInterval(breathTimer);
  }

  function openSos() {
    breathLeft = 180;
    openSheet(`<div class="sheet" data-sheet>
      <div class="handle"></div>
      <div class="kicker">Craving SOS</div>
      <h2>Give it three minutes</h2>
      <p class="lead">Breathe slowly. Most sugar cravings fade before the biscuit tin is open.</p>
      <div class="breath"><strong id="breath-time">03:00</strong></div>
      <div class="stack">
        <button class="btn btn-primary btn-block" data-go="/app/community/sos" data-action="close-sheet">Tell the group</button>
        <button class="btn btn-soft btn-block" data-action="close-sheet">I'm okay now</button>
      </div>
    </div>`);
    clearInterval(breathTimer);
    breathTimer = setInterval(() => {
      breathLeft -= 1;
      const el = $("#breath-time");
      if (!el) return clearInterval(breathTimer);
      const m = String(Math.floor(Math.max(breathLeft, 0) / 60)).padStart(2, "0");
      const s = String(Math.max(breathLeft, 0) % 60).padStart(2, "0");
      el.textContent = `${m}:${s}`;
      if (breathLeft <= 0) {
        clearInterval(breathTimer);
        toast("Craving passed. Nice work.");
      }
    }, 1000);
  }

  function renderWaitlist() {
    document.body.classList.remove("app-mode");
    app.innerHTML = `
      ${publicHeader()}
      <section class="section">
        <div class="wrap waitlist-page">
          <div class="kicker">Waiting list</div>
          <h1 class="page-title">Get access on launch day</h1>
          <p class="page-sub">The website opens on ${NSC.LAUNCH}. Leave your email and we'll confirm you're on the list, then write again when the doors open. The challenge itself starts ${NSC.NEXT_START} and runs to ${NSC.CHALLENGE_END}.</p>
          <form class="card stack" data-form="waitlist" style="margin-top:24px;max-width:32em">
            <label class="field">Email address
              <input type="email" name="email" required placeholder="you@email.com" />
            </label>
            <button class="btn btn-primary" type="submit">Join the waiting list</button>
          </form>
        </div>
      </section>
      ${publicFooter()}
    `;
  }

  function adminUnlocked() {
    return sessionStorage.getItem("nsc-admin") === "1";
  }

  function renderAdmin() {
    document.body.classList.remove("app-mode");
    if (!adminUnlocked()) {
      app.innerHTML = `
        ${publicHeader()}
        <div class="auth-shell">
          <form class="auth-card glass" data-form="admin">
            ${brand("#/")}
            <h1>Admin</h1>
            <p class="muted">Signups, emails, payments and the total amount collected.</p>
            <div class="stack">
              <label class="field">Admin PIN<input type="password" name="pin" required placeholder="Enter PIN" /></label>
              <button class="btn btn-primary btn-block" type="submit">Open the dashboard</button>
              <a class="muted" href="#/" style="text-align:center">Back to the homepage</a>
            </div>
          </form>
        </div>
      `;
      return;
    }

    const ledger = loadLedger();
    const paid = ledger.payments || [];
    const total = paid.reduce((sum, row) => sum + Number(row.amount || 0), 0);
    const emails = [
      ...ledger.waitlist.map((row) => row.email),
      ...ledger.members.map((row) => row.email),
      ...ledger.starters.map((row) => row.email),
    ];
    const uniqueEmails = [...new Set(emails.map((email) => String(email).toLowerCase()))];

    app.innerHTML = `
      ${publicHeader()}
      <section class="section">
        <div class="wrap">
          <div class="kicker">Admin</div>
          <h1 class="page-title">Challenge backend</h1>
          <p class="page-sub">This dashboard reads signups stored in this browser. Add Jodie's inbox in the site settings so waiting-list emails also arrive by autoresponder.</p>
          <div class="admin-stats">
            <article class="card"><strong>${ledger.waitlist.length}</strong><span>Waiting list</span></article>
            <article class="card"><strong>${ledger.members.length}</strong><span>Signed up</span></article>
            <article class="card"><strong>${paid.length}</strong><span>Paid</span></article>
            <article class="card"><strong>${money(total)}</strong><span>Amount</span></article>
          </div>
          <div class="card" style="margin-top:20px">
            <h2>Emails</h2>
            <p class="muted" style="margin:8px 0 12px">${uniqueEmails.length} unique address${uniqueEmails.length === 1 ? "" : "es"}</p>
            <ul class="email-list">
              ${uniqueEmails.length ? uniqueEmails.map((email) => `<li>${email}</li>`).join("") : "<li>No emails yet.</li>"}
            </ul>
          </div>
          <div class="card" style="margin-top:16px">
            <h2>Waiting list</h2>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Email</th><th>Source</th><th>When</th></tr></thead>
                <tbody>
                  ${
                    ledger.waitlist.length
                      ? ledger.waitlist
                          .map((row) => `<tr><td>${row.email}</td><td>${row.source || "waitlist"}</td><td>${new Date(row.at).toLocaleString("en-GB")}</td></tr>`)
                          .join("")
                      : `<tr><td colspan="3">Nobody on the waiting list yet.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
          <div class="card" style="margin-top:16px">
            <h2>Payments</h2>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Email</th><th>Plan</th><th>Amount</th><th>When</th></tr></thead>
                <tbody>
                  ${
                    paid.length
                      ? paid
                          .map((row) => `<tr><td>${row.name}</td><td>${row.email}</td><td>${row.plan}</td><td>${money(row.amount)}</td><td>${new Date(row.at).toLocaleString("en-GB")}</td></tr>`)
                          .join("")
                      : `<tr><td colspan="5">No payments yet.</td></tr>`
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
      ${publicFooter()}
    `;
  }

  function requireUser() {
    if (!state.user) {
      go("/login");
      return false;
    }
    return true;
  }

  function render() {
    const { parts, query } = route();
    menuOpen = false;
    closeSheet();

    if (parts[0] === "login") return renderAuth("login");
    if (parts[0] === "join") return renderAuth("join", query.get("plan") || "pass");
    if (parts[0] === "waitlist") return renderWaitlist();
    if (parts[0] === "admin") return renderAdmin();

    if (parts[0] === "app") {
      if (!requireUser()) return;
      if (parts[1] === "community") return renderCommunity(parts[2]);
      if (parts[1] === "library") return renderLibrary(parts[2]);
      if (parts[1] === "rules") return renderRules();
      return renderToday();
    }

    renderLanding();
    watchReveal();
    startLiving();
    if (["#food", "#know", "#rules", "#journey", "#timeline", "#inside", "#books", "#prices", "#stories", "#waitlist"].includes(location.hash)) {
      const id = location.hash.slice(1);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }));
    } else {
      window.scrollTo(0, 0);
    }
  }

  function setActiveHint(index) {
    const hints = [...document.querySelectorAll(".food-pane .hint")];
    if (!hints.length) return;
    hints.forEach((hint, i) => {
      const on = i === index;
      hint.classList.toggle("active", on);
      const pane = hint.closest(".food-pane");
      pane?.querySelector(`[data-label="${hint.dataset.hint}"]`)?.classList.toggle("active", on);
      pane?.querySelector(`[data-line="${hint.dataset.hint}"]`)?.classList.toggle("active", on);
    });
  }

  function startLiving() {
    clearInterval(hintTimer);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hints = [...document.querySelectorAll(".food-pane .hint")];
    if (hints.length) {
      hintIndex = 0;
      setActiveHint(0);
      if (!reduce) {
        hintTimer = setInterval(() => {
          hintIndex = (hintIndex + 1) % hints.length;
          setActiveHint(hintIndex);
        }, 2200);
      } else {
        hints.forEach((_, i) => {
          document.querySelectorAll(".food-pane .hint")[i]?.classList.add("active");
        });
        document.querySelectorAll(".hint-label, .hint-line").forEach((el) => el.classList.add("active"));
      }
    }

    const stage = document.querySelector(".food-stage");
    stage?.addEventListener("pointerenter", () => clearInterval(hintTimer));
    stage?.addEventListener("pointerleave", () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const liveHints = [...document.querySelectorAll(".food-pane .hint")];
      if (!liveHints.length) return;
      hintTimer = setInterval(() => {
        hintIndex = (hintIndex + 1) % liveHints.length;
        setActiveHint(hintIndex);
      }, 2200);
    });

    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = Number(el.dataset.count);
      if (reduce) {
        el.textContent = target.toLocaleString("en-GB");
        return;
      }
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1100, 1);
        const value = Math.round(target * (1 - Math.pow(1 - p, 3)));
        el.textContent = value.toLocaleString("en-GB");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function watchReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 }
    );
    items.forEach((el) => io.observe(el));
  }

  function startDemo() {
    state.user = { name: "Alex", email: "alex@example.com", plan: "pass" };
    state.day = 9;
    state.logs = { ...NSC.DEMO_LOGS };
    save();
    go("/app/today");
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a, [data-action]");
    if (!t) return;

    if (t.dataset.action === "menu") {
      menuOpen = !menuOpen;
      $(".mobile-nav")?.classList.toggle("open", menuOpen);
      return;
    }
    if (t.dataset.action === "theme") {
      setTheme(theme() === "dark" ? "light" : "dark");
      render();
      return;
    }
    if (t.dataset.action === "buy-ebook") {
      toast("E-book checkout is ready for payments.");
      return;
    }
    if (t.dataset.action === "demo") return startDemo();
    if (t.dataset.action === "logout") {
      state.user = null;
      save();
      go("/");
      return;
    }
    if (t.dataset.tab) return go(`/app/${t.dataset.tab}`);
    if (t.dataset.go) {
      closeSheet();
      return go(t.dataset.go);
    }
    if (t.dataset.thread) return go(`/app/community/${t.dataset.thread}`);
    if (t.dataset.lib) return go(`/app/library/${t.dataset.lib}`);
    if (t.dataset.mood) {
      const log = todayLog();
      if (log) {
        log[t.dataset.mood] = t.dataset.value;
        state.logs[state.day] = log;
      } else {
        state.pendingMood = { ...(state.pendingMood || {}), [t.dataset.mood]: t.dataset.value };
      }
      save();
      render();
      return;
    }
    if (t.dataset.action === "clean" || t.dataset.action === "slip") {
      const status = t.dataset.action;
      const moods = { ...(state.pendingMood || {}) };
      state.logs[state.day] = {
        status,
        Energy: moods.Energy || null,
        Sleep: moods.Sleep || null,
        Cravings: moods.Cravings || null,
        steps: Boolean(state.pendingSteps || state.logs[state.day]?.steps),
      };
      state.pendingMood = {};
      state.pendingSteps = false;
      save();
      render();
      $(".cube.today")?.classList.add("lifting");
      setTimeout(() => render(), 420);
      toast(status === "clean" ? "Cube out. See you tomorrow." : "Logged. You're still in.");
      return;
    }
    if (t.dataset.action === "steps") {
      const log = todayLog();
      if (log) {
        log.steps = !log.steps;
        state.logs[state.day] = log;
      } else {
        state.pendingSteps = !state.pendingSteps;
      }
      save();
      render();
      toast((todayLog()?.steps || state.pendingSteps) ? "10k steps logged." : "Steps cleared.");
      return;
    }
    if (t.dataset.checkDay) {
      const n = Number(t.dataset.checkDay);
      if (n > state.day) {
        toast("That day hasn't started yet.");
        return;
      }
      const current = state.logs[n];
      if (!current) state.logs[n] = { status: "clean" };
      else if (current.status === "clean") state.logs[n] = { ...current, status: "slip" };
      else delete state.logs[n];
      save();
      render();
      return;
    }
    if (t.dataset.action === "next-day") {
      if (state.day < DAYS) {
        state.day += 1;
        save();
        render();
      } else {
        toast("28 days done. The box is empty.");
      }
      return;
    }
    if (t.dataset.action === "sos") return openSos();
    if (t.dataset.action === "close-sheet") {
      if (e.target !== t && e.target.closest("[data-sheet]")) return;
      closeSheet();
      return;
    }
    if (t.dataset.action === "print") return window.print();
    if (t.dataset.action === "watch") return toast("Replay player coming next.");
    if (t.classList.contains("hint")) {
      const hints = [...document.querySelectorAll(".food-pane .hint")];
      hintIndex = hints.indexOf(t);
      setActiveHint(hintIndex);
      clearInterval(hintTimer);
      return;
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target;
    e.preventDefault();
    const data = new FormData(form);

    if (form.dataset.form === "starter") {
      const email = String(data.get("email") || "");
      state.starterEmail = email;
      const ledger = loadLedger();
      ledger.starters = upsert(ledger.starters, { email, at: new Date().toISOString() });
      saveLedger(ledger);
      save();
      form.reset();
      sendAutoresponder(email, "starter");
      toast("Starter kit sent. Check your inbox.");
      return;
    }
    if (form.dataset.form === "waitlist") {
      const email = String(data.get("email") || "");
      addWaitlist(email, "waitlist");
      form.reset();
      sendAutoresponder(email, "waitlist");
      toast("You're on the waiting list. We'll write when the site launches.");
      return;
    }
    if (form.dataset.form === "admin") {
      if (String(data.get("pin") || "") === NSC.ADMIN_PIN) {
        sessionStorage.setItem("nsc-admin", "1");
        renderAdmin();
      } else {
        toast("That PIN is not right.");
      }
      return;
    }
    if (form.dataset.form === "join" || form.dataset.form === "login") {
      const email = String(data.get("email") || "");
      const name = String(data.get("name") || email.split("@")[0] || "Friend");
      state.user = { name, email, plan: String(data.get("plan") || "pass") };
      if (form.dataset.form === "join") {
        state.day = 1;
        state.logs = {};
        addPayment(state.user);
      } else {
        addMember(state.user, false);
      }
      save();
      go("/app/today");
      return;
    }
    if (form.dataset.form === "post") {
      const id = form.dataset.thread;
      const text = String(data.get("text") || "").trim();
      if (!text) return;
      state.posts[id] = state.posts[id] || [];
      state.posts[id].push({
        name: state.user?.name || "You",
        day: state.day,
        time: "Just now",
        text,
      });
      save();
      render();
    }
  });

  setTheme(theme());
  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "#/";
  render();
})();
