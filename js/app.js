(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const app = $("#app");
  const toastEl = $("#toast");
  const sheetRoot = $("#sheet-root");

  const defaultState = () => ({
    user: null,
    day: 1,
    logs: {},
    posts: {},
    starterEmail: "",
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

  function cubeGrid({ interactiveDay = null, lifting = false } = {}) {
    return `<div class="cube-box" role="img" aria-label="A box of 22 sugar cubes, one for each day">
      ${Array.from({ length: 22 }, (_, i) => {
        const n = i + 1;
        const log = state.logs[n];
        const gone = log?.status === "clean" || (interactiveDay == null && n <= 8 && !state.user);
        const today = interactiveDay === n;
        const slip = log?.status === "slip";
        const cls = [
          "cube",
          gone ? "gone" : "",
          today ? "today" : "",
          slip ? "slip" : "",
          n === 22 ? "day22" : "",
          lifting && today ? "lifting" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return `<div class="${cls}">${n === 22 ? "Day 22" : n}</div>`;
      }).join("")}
    </div>`;
  }

  function landingCubes() {
    return `<div class="cube-box" role="img" aria-label="A box of 22 sugar cubes, one for each day, with the first eight taken out">
      ${Array.from({ length: 22 }, (_, i) => {
        const n = i + 1;
        const gone = n <= 8;
        return `<div class="cube ${gone ? "gone" : ""} ${n === 22 ? "day22" : ""}">${n === 22 ? "Day 22" : n}</div>`;
      }).join("")}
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

  function portrait() {
    return `<figure class="portrait">
      <img src="assets/jodie.jpg" alt="Jodie Ofori, founder of the No Sugar Challenge" />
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
          <span>Donut, cake, cola, sweets. Added sugar is out.</span>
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
          <h3>Fruit is the sweet swap</h3>
          <p>Apples, berries, bananas, oranges. Eat the fruit. Skip the juice, the smoothie shop, and anything poured from a carton.</p>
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
          <h3>Donuts and the rest of the tin</h3>
          <p>Iced donuts, cake, biscuits, sweets and fizzy drinks. If it was made sweet, it sits this challenge out.</p>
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

  function renderLanding() {
    document.body.classList.remove("app-mode");
    app.innerHTML = `
      <a class="skip" href="#rules">Skip to rules</a>
      <header class="site-header">
        <div class="wrap bar">
          <a class="brand" href="#/">No Sugar Challenge</a>
          <nav class="nav desktop-only">
            <a href="#food">Food</a>
            <a href="#know">10 things</a>
            <a href="#journey">Journey</a>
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
          <a href="#food">Food</a>
          <a href="#know">10 things</a>
          <a href="#journey">Journey</a>
          <a href="#prices">Prices</a>
          <a href="#/login">Log in</a>
        </div>
      </header>

      <section class="hero">
        <div class="wrap hero-copy">
          <div class="kicker live-kicker"><span class="live-dot"></span> Daily ritual · 22 days</div>
          <h1>Quit sugar for 22 days, with people doing it too</h1>
          <p class="lede">Check in every day, get help when a craving hits, and take one more cube out of the box. More than 40,000 of you joined the last one.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#prices">Join the next challenge</a>
            <a class="text-link" href="#food">See what to eat</a>
          </div>
          <p class="hero-meta">Next start date: ${NSC.NEXT_START}</p>
          <div class="hero-stats">
            <div><strong data-count="40000">0</strong><span>people last time</span></div>
            <div><strong data-count="22">0</strong><span>days, one box</span></div>
            <div><strong data-count="4">0</strong><span>rules, free to read</span></div>
          </div>
        </div>
        <div class="wrap hero-food">
          ${foodStage()}
        </div>
      </section>

      ${liveTicker()}

      <section class="section" id="food">
        <div class="wrap">
          <div class="kicker">What to eat</div>
          <h2>Green for fruit. Red for the donut.</h2>
          <p class="section-lede">Whole fruit is the healthy hint. Donuts, cake, biscuits and fizzy drinks are the ones to leave.</p>
          ${foodBoard()}
        </div>
      </section>

      <section class="section ritual-band">
        <div class="wrap hero-grid">
          <div>
            <div class="kicker">Your 22-day box</div>
            <h2>One cube out for every sugar-free day</h2>
            <p class="section-lede">The ritual stays simple. Check in, take a cube out, and keep going even if you slip.</p>
          </div>
          <div class="hero-visual">
            <div class="ritual-card">
              <div class="ring-wrap">
                ${progressRing(8 / 22)}
                ${cube3d()}
              </div>
            </div>
            ${landingCubes()}
          </div>
        </div>
      </section>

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

      <section class="section" id="inside">
        <div class="wrap">
          <h2>What you get when you're inside</h2>
          <div class="cards-3">
            <article class="card"><h3>Your 22-day box</h3><p>Every sugar-free day takes a cube out. You also note energy, sleep and cravings, so you can see what's changing.</p></article>
            <article class="card"><h3>The community</h3><p>A daily check-in thread, small accountability groups, and a craving SOS space for the 9pm wobble.</p></article>
            <article class="card"><h3>The library</h3><p>E-books, UK supermarket swaps, a label-reading guide, and what to order when you're eating out.</p></article>
          </div>
        </div>
      </section>

      <section class="section" id="books">
        <div class="wrap book-row">
          <div class="book">
            <small>Jodie Ofori</small>
            <strong>The No Sugar Book</strong>
            <span>22 days. Four rules. One box.</span>
          </div>
          <div>
            <h2>The No Sugar e-book</h2>
            <p class="muted" style="margin-top:16px;max-width:32em">The book behind the challenge. Buy it on its own and read it at your own pace, or get it included with a Challenge Pass.</p>
            <div class="hero-actions">
              <button class="btn btn-primary" data-action="buy-ebook">Buy the e-book, £10</button>
            </div>
            <div style="margin-top:28px;padding-top:24px;border-top:1px solid var(--line)">
              <h3>Just want to start?</h3>
              <p class="muted" style="margin-top:6px">Get the rules, a printable tracker and a swap list by email, free.</p>
              <form class="email-row" data-form="starter">
                <label class="field">Email address
                  <input type="email" name="email" required placeholder="you@email.com" />
                </label>
                <button class="btn btn-ghost" type="submit">Send me the starter kit</button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section class="section" id="prices">
        <div class="wrap">
          <h2>Pick how you want to do it</h2>
          <div class="price-grid">
            <article class="price">
              <h3>Free</h3>
              <div class="amount">£0</div>
              <ul><li>The rules</li><li>Printable tracker</li><li>Swap list by email</li></ul>
              <a class="btn btn-ghost" href="#books">Get the starter kit</a>
            </article>
            <article class="price featured">
              <h3>Challenge Pass</h3>
              <div class="amount">£15 <span style="font-family:var(--font);font-size:16px;font-weight:500;color:var(--muted)">once</span></div>
              <ul><li>All 22 days in the community</li><li>Daily check-ins and tracker</li><li>The No Sugar e-book</li><li>A live kick-off with Jodie</li></ul>
              <a class="btn btn-primary" href="#/join?plan=pass">Join this challenge</a>
            </article>
            <article class="price">
              <h3>The Club</h3>
              <div class="amount">£9 <span style="font-family:var(--font);font-size:16px;font-weight:500;color:var(--muted)">a month</span></div>
              <ul><li>Every challenge, all year</li><li>The full library</li><li>A monthly live with Jodie</li><li>Cancel whenever you like</li></ul>
              <a class="btn btn-ghost" href="#/join?plan=club">Join the Club</a>
            </article>
          </div>
        </div>
      </section>

      <section class="section" id="stories">
        <div class="wrap">
          <div class="kicker">From the last challenge</div>
          <h2>People doing it too</h2>
          <div class="cards-3">
            ${NSC.STORIES.map(
              (story) => `<article class="card story-card reveal">
                <p>${story.text}</p>
                <strong>${story.name}</strong>
              </article>`
            ).join("")}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap about">
          ${portrait()}
          <div>
            <h2>Hi, I'm Jodie</h2>
            <p style="margin-top:16px;font-size:20px;max-width:28em">I gave up added sugar for 22 days and my sleep, skin and afternoons changed. I built this so nobody has to do it alone.</p>
          </div>
        </div>
      </section>

      <footer class="site-footer">
        <div class="wrap bar">
          <span>No Sugar Challenge by Jodie Ofori. Not medical advice.</span>
          <span>
            <a href="#rules">Community guidelines</a>
            <a href="#rules">Privacy</a>
            <a href="#rules">Terms and refunds</a>
            <a href="#/login">Work with me</a>
          </span>
        </div>
      </footer>
    `;
  }

  function renderAuth(mode, plan = "pass") {
    document.body.classList.remove("app-mode");
    const joining = mode === "join";
    app.innerHTML = `
      <div class="auth-shell">
        <form class="auth-card glass" data-form="${joining ? "join" : "login"}">
          <a class="brand" href="#/">No Sugar Challenge</a>
          <h1>${joining ? "Join the challenge" : "Welcome back"}</h1>
          <p class="muted">${joining ? "22 days. Check in once a day. If you slip, you're still in." : "Log in to open your box, the community and the library."}</p>
          <div class="stack">
            ${joining ? `<label class="field">First name<input name="name" required placeholder="Jodie" /></label>` : ""}
            <label class="field">Email address<input type="email" name="email" required placeholder="you@email.com" /></label>
            ${joining ? `<input type="hidden" name="plan" value="${plan}" />` : ""}
            <button class="btn btn-primary btn-block" type="submit">${joining ? "Start day 1" : "Log in"}</button>
            <button class="btn btn-soft btn-block" type="button" data-action="demo">Preview day 9</button>
            <a class="muted" href="#/" style="text-align:center">Back to the homepage</a>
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
          <a class="brand" href="#/app/today">No Sugar Challenge</a>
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
              <a class="brand" href="#/app/today">No Sugar Challenge</a>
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
        : `Logged. You're still in, and tomorrow is day ${Math.min(state.day + 1, 22)}.`;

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
              ${progressRing(out / 22)}
              ${cube3d()}
            </div>
          </div>
          ${cubeGrid({ interactiveDay: state.day })}
          ${swapStrip()}
          ${
            log
              ? `<button class="btn btn-primary btn-block" data-action="next-day">${state.day >= 22 ? "Challenge complete" : "Continue to tomorrow"}</button>`
              : `<div class="check-row">
                  <button class="btn btn-primary" data-action="clean">No sugar today</button>
                  <button class="btn btn-ghost" data-action="slip">I slipped, still in</button>
                </div>`
          }
          <div class="stats-strip glass">
            <div><strong>${out}</strong><span class="muted">Cubes out</span></div>
            <div><strong>${state.day} / 22</strong><span class="muted">Challenge day</span></div>
            <div><strong>${Object.values(state.logs).filter((l) => l.status === "slip").length}</strong><span class="muted">Slips logged</span></div>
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
        <div class="card" style="margin-top:24px;padding:8px 24px">
          ${NSC.THREADS.map(
            (t) => `<div class="thread">
              <div>
                <h2>${t.id === "checkin" ? `Day ${state.day} check-in` : t.title}</h2>
                <p>${t.text}</p>
              </div>
              <button class="btn btn-soft" data-thread="${t.id}">${t.cta}</button>
            </div>`
          ).join("")}
        </div>`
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
      </div>`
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
    if (["#food", "#know", "#rules", "#journey", "#timeline", "#inside", "#books", "#prices", "#stories"].includes(location.hash)) {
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
      };
      state.pendingMood = {};
      save();
      render();
      $(".cube.today")?.classList.add("lifting");
      setTimeout(() => render(), 420);
      toast(status === "clean" ? "Cube out. See you tomorrow." : "Logged. You're still in.");
      return;
    }
    if (t.dataset.action === "next-day") {
      if (state.day < 22) {
        state.day += 1;
        save();
        render();
      } else {
        toast("22 days done. The box is empty.");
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
      state.starterEmail = String(data.get("email") || "");
      save();
      form.reset();
      toast("Starter kit sent. Check your inbox.");
      return;
    }
    if (form.dataset.form === "join" || form.dataset.form === "login") {
      const email = String(data.get("email") || "");
      const name = String(data.get("name") || email.split("@")[0] || "Friend");
      state.user = { name, email, plan: String(data.get("plan") || "pass") };
      if (form.dataset.form === "join") {
        state.day = 1;
        state.logs = {};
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
