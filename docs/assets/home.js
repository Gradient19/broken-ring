(() => {
  const root = document.getElementById("br-crossroads");
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const reel = $(".reel"),
    cards = all(".reel .field"),
    selectors = all("[data-select]"),
    edges = all(".edge"),
    leaf = $(".leaf"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const say = (text) => {
    $(".voiced").textContent = text;
  };
  all("img").forEach((img) => (img.draggable = false));
  // Each entry includes the primary action and its destination.
  const sites = {
    westwatch: [
      "Settlement · The West",
      "Westwatch",
      "At the edge of the western forest, timber crews bring in crimsonwood. Guards take the logs east. This morning the town has another reason to gather. Tobias Beck is defending his title at the archery contest.",
      "Play a scene",
      "scene",
    ],
    frostharbor: [
      "Port · The North",
      "Frostharbor",
      "In the shadow of the dwarven mountains, a crowded port lives by trade. Ships bring the food that the highlands cannot grow. Local merchants pay the town guard, and the dwarves expect the gate roads to stay clear.",
      "See the sailor’s sketch",
      "charts",
    ],
    forest: [
      "Woodland · The West",
      "Western Forests",
      "West of Westwatch, the woodcutters follow the crimsonwood farther into the trees each season. The elves live deeper in the forest. For years the two shared the woods in peace. Now the sound of axes carries to elven homes.",
      "See the woodcutter’s sketch",
      "charts",
    ],
    south: [
      "Desert · The South",
      "Southern Wastes",
      "The mountains turn away from one another in the south. Through the gap, dunes stretch to the horizon. Travelers agree that the sand is moving north. Ask how fast and every traveler has a different answer.",
      "Compare the sketches",
      "charts",
    ],
    shop: [
      "Shop · Westwatch",
      "The Double Knot",
      "Alden Mercer runs the Double Knot. Before the archery contest, Marwen can buy up to two reserve shots here. They cost five GR apiece. Entering the contest itself is free.",
      "Meet Marwen",
      "character",
    ],
  };
  const facts = [
    [
      "frostharbor",
      "Frostharbor’s merchants pay the town guard. The dwarves let the port govern itself, but the roads to their gates must stay clear.",
    ],
    [
      "shop",
      "Entry to the Westwatch archery contest is free. At the Double Knot, five GR buys a reserve shot. Even a full purse will only buy you two.",
    ],
    [
      "westwatch",
      "Crimsonwood changes hands in Westwatch. The timber crews bring it in from the west, and guards take it east.",
    ],
    [
      "south",
      "Travelers returning from the Southern Wastes agree on one thing. The sands are creeping north. No two travelers agree on how fast.",
    ],
    [
      "forest",
      "The elves and woodcutters once shared the western forest in peace. Each year the logging crews venture a little farther west.",
    ],
    [
      "frostharbor",
      "Ore is plentiful in the northern mountains, but good farmland is scarce. Much of Frostharbor’s food arrives by sea.",
    ],
  ];
  const sketches = [
    [
      "The forest",
      "A woodcutter from Westwatch sets down the first trees. The ridge curves around the woods, leaving a gap in the south.",
      "westwatch",
    ],
    [
      "The coast",
      "A sailor from Frostharbor starts with the shoreline. Follow the peaks inland. Can you find the same gap?",
      "frostharbor",
    ],
  ];
  const wrap = (i) => (i + cards.length) % cards.length;
  const randomInt = (length) => Math.floor(Math.random() * length);
  let active = 0,
    motion = [],
    pointer = null,
    dx = 0,
    returnTo = null,
    view = "",
    place = "westwatch",
    filter = "all",
    fact = -1,
    bag = [],
    chart = 0,
    history = [],
    scene = 0,
    promise = 0,
    release = 0,
    previousPick = "";
  // Shared motion for direct selection, pointer gestures and trackpads.
  function cancelMotion() {
    const pending = motion;
    motion = [];
    pending.forEach((animation) => animation.cancel());
    cards.forEach((el) => {
      el.classList.remove("moving");
      el.style.removeProperty("transform");
    });
    reel.classList.remove("drag");
  }
  function move(el, x) {
    el.classList.add("moving");
    el.style.transform = "translate3d(" + x + "px,0,0)";
  }
  function showFeature(value, dir = 0, offset = 0) {
    const next = wrap(value),
      old = active,
      w = reel.clientWidth;
    const from = cards[old],
      to = cards[next];
    const step = dir || Math.sign(next - old);
    if (!leaf.hidden) closeLeaf(false);
    cancelMotion();
    pointer = null;
    dx = 0;
    const rehome = from.contains(document.activeElement);
    active = next;
    cards.forEach((card, i) => {
      card.inert = i !== next;
      if (i === next) selectors[i].setAttribute("aria-current", "true");
      else selectors[i].removeAttribute("aria-current");
    });
    if (rehome) selectors[next].focus({ preventScroll: true });
    if (old !== next) say(next + 1 + " of " + cards.length + " · " + selectors[next].textContent);
    if (!reduced.matches && from.animate && w && (old !== next || offset)) {
      const snap = old === next;
      const neighbor = snap ? cards[wrap(active + step)] : to;
      const slide = (el, x, y) => {
        el.classList.add("moving");
        return el.animate(
          [{ transform: "translate3d(" + x + "px,0,0)" }, { transform: "translate3d(" + y + "px,0,0)" }],
          { duration: snap ? 175 : 340, easing: "cubic-bezier(.22,.74,.27,1)", fill: "both" },
        );
      };
      const pair = [
        slide(from, offset, snap ? 0 : -step * w),
        slide(neighbor, step * w + offset, snap ? step * w : 0),
      ];
      motion = pair;
      Promise.all(pair.map((a) => a.finished))
        .then(() => {
          if (motion === pair) cancelMotion();
        })
        .catch(() => {});
    }
  }
  function stopPointer() {
    if (!pointer) return;
    const id = pointer.id;
    pointer = null;
    if (reel.hasPointerCapture(id)) reel.releasePointerCapture(id);
    dx = 0;
    cancelMotion();
  }
  reel.addEventListener("pointerdown", (e) => {
    if (!leaf.hidden || !e.isPrimary || e.button !== 0 || e.target.closest("button")) return;
    cancelMotion();
    dx = 0;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
    reel.setPointerCapture(e.pointerId);
  });
  reel.addEventListener("pointermove", (e) => {
    if (!pointer || pointer.id !== e.pointerId) return;
    const horizontal = e.clientX - pointer.x,
      vertical = e.clientY - pointer.y;
    if (!dx && Math.abs(vertical) > 8 && Math.abs(vertical) > Math.abs(horizontal)) {
      stopPointer();
      return;
    }
    if (!dx && Math.abs(horizontal) < 6) return;
    const w = reel.clientWidth;
    dx = Math.max(-w, Math.min(w, horizontal));
    reel.classList.add("drag");
    if (reduced.matches) return;
    move(cards[active], dx);
    move(cards[wrap(active + 1)], w + dx);
    move(cards[wrap(active - 1)], dx - w);
  });
  reel.addEventListener("pointerup", (e) => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dist = e.clientX - pointer.x,
      abs = Math.abs(dist),
      dy = Math.abs(e.clientY - pointer.y),
      step = dist < 0 ? 1 : -1;
    const pass =
      abs > dy * 1.12 &&
      (abs > Math.min(73, reel.clientWidth * 0.14) || (abs > 26 && e.timeStamp - pointer.t < 320));
    const offset = dx;
    stopPointer();
    if (pass || offset) showFeature(pass ? active + step : active, step, offset);
  });
  reel.addEventListener("pointercancel", stopPointer);
  reel.addEventListener("lostpointercapture", stopPointer);
  let wheelSum = 0,
    lastWheel = -500,
    latched = false;
  reel.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || !leaf.hidden || pointer) return;
      let delta = e.deltaX;
      if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(delta)) delta = e.deltaY;
      else if (Math.abs(delta) < Math.abs(e.deltaY) * 1.25) return;
      if (!delta) return;
      e.preventDefault();
      if (e.timeStamp - lastWheel > 160 || Math.sign(wheelSum) !== Math.sign(delta)) {
        latched = false;
        wheelSum = 0;
      }
      lastWheel = e.timeStamp;
      wheelSum += delta * (e.deltaMode === 1 ? 17 : e.deltaMode === 2 ? reel.clientWidth : 1);
      if (!latched && Math.abs(wheelSum) > 34) {
        latched = true;
        showFeature(active + Math.sign(wheelSum), Math.sign(wheelSum));
      }
    },
    { passive: false },
  );
  // Draw every fact once per shuffle, avoiding adjacent repeats.
  function roll() {
    if (!bag.length) bag = facts.map((_, i) => i);
    let available = bag.filter((k) => k !== fact && (fact < 0 || facts[k][0] !== facts[fact][0]));
    if (!available.length) available = bag;
    fact = available[randomInt(available.length)];
    bag.splice(bag.indexOf(fact), 1);
    $(".fact-text").textContent = facts[fact][1];
    $(".fact-location span").textContent = sites[facts[fact][0]][1];
  }
  function drawDirectory() {
    all("[data-filter]").forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter)),
    );
    all("[data-kind]").forEach((row) => (row.hidden = filter !== "all" && filter !== row.dataset.kind));
  }
  function drawPlace() {
    const [label, title, prose, action] = sites[place];
    $(".place .overline").textContent = label;
    $(".place h2").textContent = title;
    $(".place p").textContent = prose;
    $("[data-related] span").textContent = action;
  }
  function drawChart() {
    const [name, copy, where] = sketches[chart];
    all("[data-chart]").forEach((button) =>
      button.setAttribute("aria-pressed", String(+button.dataset.chart === chart)),
    );
    $("[data-sketch]").style.transform = chart ? "translateX(-50%)" : "translateX(0)";
    $("[data-sketch]").alt = chart ? "The sailor’s coastal sketch" : "The woodcutter’s forest sketch";
    $(".charts h2").textContent = name;
    $(".charts p").textContent = copy;
    $("[data-port] span").textContent = "Visit " + sites[where][1];
  }
  function drawScene() {
    const lines = [
      [
        "At the Breakfast Table",
        "You’re halfway through a slice of bread when someone asks the question you knew was coming. “So, Marwen, are you going to beat Tobias Beck this year?”",
        "What do you tell your family?",
        "“Save a spot for the prize.”",
        "“I’d like to make him nervous.”",
      ],
      [
        "One Practice Arrow",
        (promise
          ? "“Then give him a reason,” comes the reply."
          : "Your family clears a space on the shelf.") +
          " You collect your bow and reach the range. Tobias is watching. The ribbon beside you hangs still. The one by the target streams to the right.",
        "You have one practice shot.",
        "Wait for the far ribbon to drop.",
        "Aim a little left and shoot now.",
      ],
      [
        "At the Line",
        (release
          ? "The wind carries your arrow back toward the center. Tobias leans in to see where it landed."
          : "The ribbon falls. Your arrow lands a finger’s width from the center. Tobias checks the ribbon before he draws.") +
          (promise ? " You’ve got his attention." : " You think of that empty space on the shelf.") +
          " The call goes up for the first round.",
        "End of the preview",
        "Play again",
        "Explore Westwatch",
      ],
    ];
    const [title, prose, prompt, a, b] = lines[scene];
    $(".scene h2").textContent = title;
    $(".scene p").textContent = prose;
    $(".scene .prompt").textContent = prompt;
    $('[data-pick="0"] span').textContent = a;
    $('[data-pick="1"] span').textContent = b;
  }
  function choose(i) {
    if (scene === 0) {
      promise = i;
      scene = 1;
    } else if (scene === 1) {
      release = i;
      scene = 2;
    } else if (i === 0) {
      scene = 0;
    } else {
      openLeaf("place", "westwatch");
      return;
    }
    drawScene();
  }
  // Render the drill-down view without losing the originating slide.
  function renderLeaf() {
    all("[data-view]").forEach((p) => (p.hidden = p.dataset.view !== view));
    if (view === "directory") drawDirectory();
    if (view === "scene") drawScene();
    if (view === "place") drawPlace();
    if (view === "charts") drawChart();
    const prev = history.at(-1);
    const titles = {
      place: prev && sites[prev.place]?.[1],
      scene: "Scene",
      charts: "Map Room",
      directory: "Locations",
      character: "Marwen",
    };
    $(".back span").textContent = prev ? titles[prev.view] : selectors[active].textContent;
    $(".close").hidden = history.length === 0;
    $(".back").focus({ preventScroll: true });
    if (leaf.getBoundingClientRect().top < 0) leaf.scrollIntoView({ block: "start" });
    say($('[data-view="' + view + '"] h2').textContent);
  }
  function openLeaf(key, where) {
    if (leaf.hidden) {
      stopPointer();
      cancelMotion();
      returnTo = document.activeElement;
      history = [];
      reel.inert = true;
      edges.forEach((e) => (e.hidden = true));
      leaf.hidden = false;
    } else if (key === "directory") {
      history = [];
    } else history.push({ view, place, filter, scene, promise, release, chart });
    if (key === "place") place = where;
    if (key === "charts") chart = where === "frostharbor" ? 1 : 0;
    if (key === "scene") scene = 0;
    if (key === "directory") filter = "all";
    view = key;
    renderLeaf();
  }
  function closeLeaf(refocus = true) {
    leaf.hidden = true;
    view = "";
    reel.inert = false;
    edges.forEach((e) => (e.hidden = false));
    history = [];
    if (refocus)
      (returnTo && reel.contains(returnTo) ? returnTo : selectors[active]).focus({ preventScroll: true });
  }
  function goBack() {
    if (!history.length) {
      closeLeaf();
      return;
    }
    const previous = history.pop();
    ({ view, place, filter, scene, promise, release, chart } = previous);
    renderLeaf();
  }
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const data = button.dataset;
    if ("step" in data) {
      showFeature(active + Number(data.step), Number(data.step));
      return;
    }
    if ("select" in data) {
      showFeature(Number(data.select));
      return;
    }
    if (button.classList.contains("back")) {
      goBack();
      return;
    }
    if (button.classList.contains("close")) {
      closeLeaf();
      return;
    }
    if ("panel" in data) {
      openLeaf(data.panel);
      return;
    }
    if ("pick" in data) {
      choose(Number(data.pick));
      return;
    }
    if ("fact" in data) {
      roll();
      return;
    }
    if ("origin" in data) {
      openLeaf("place", facts[fact][0]);
      return;
    }
    if ("filter" in data) {
      filter = data.filter;
      drawDirectory();
      return;
    }
    if ("place" in data) {
      openLeaf("place", data.place);
      return;
    }
    if ("related" in data) {
      openLeaf(sites[place][4], place);
      return;
    }
    if ("chart" in data) {
      chart = Number(data.chart);
      drawChart();
      say($(".charts h2").textContent);
      return;
    }
    if ("port" in data) {
      openLeaf("place", sketches[chart][2]);
      return;
    }
    if ("randomPlace" in data) {
      const names = Object.keys(sites).filter((n) => n !== previousPick);
      previousPick = names[randomInt(names.length)];
      openLeaf("place", previousPick);
    }
  });
  root.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "Escape" && !leaf.hidden) {
      e.preventDefault();
      goBack();
      return;
    }
    if ((!leaf.hidden && !e.target.closest(".selector")) || !["ArrowLeft", "ArrowRight"].includes(e.key))
      return;
    const step = e.key === "ArrowRight" ? 1 : -1;
    e.preventDefault();
    showFeature(active + step, step);
    if (e.target.closest(".selector")) selectors[active].focus({ preventScroll: true });
  });
  // Preserve links from the English and Hungarian editions of the guide.
  function guideBookmarks() {
    if (
      /^#(prologue|the-known-realm|the-north|the-west|the-heartlands|the-east|the-south|fel|nyitany|az-ismert-vilag|eszak|nyugat|a-kozponti-videk|kelet|del)$/.test(
        location.hash,
      )
    )
      location.replace("world-guide.html" + location.hash);
  }
  guideBookmarks();
  window.addEventListener("hashchange", guideBookmarks);

  const dialog = document.querySelector("dialog"),
    search = dialog.querySelector("input");
  const results = dialog.querySelector(".results");
  // One directory powers the menu, library and search results.
  const entries = {
    guide: ["World Guide", "GST-001 · Free edition · Read or print", "world-guide.html"],
    realm: ["The Known Realm", "Five regions of the Ring", "world-guide.html#the-known-realm"],
    codex: ["Codex", "People, places and local lore"],
    adventure: ["A Morning in Westwatch", "Adventure · Playable preview"],
    library: ["Library", "Browse the free edition"],
    directory: ["Locations", "Explore the directory"],
    character: ["Marwen the Fox", "Character · Westwatch"],
    lore: ["Local lore", "A story from the Ring"],
    charts: ["Map Room", "Two travelers’ sketches"],
    ...Object.fromEntries(Object.entries(sites).map(([id, [label, name]]) => [id, [name, label]])),
  };
  for (const [region, keywords] of Object.entries({
    North: "Tharnoks, Frosthold and Easthold",
    West: "Westwatch and the forest",
    Heartlands: "The capital and the twin lakes",
    East: "The Vestrielle Sea",
    South: "The Southern Wastes",
  }))
    entries["region" + region] = ["The " + region, keywords, "world-guide.html#the-" + region.toLowerCase()];
  const panels = {
    menu: ["Broken Ring", ["guide", "codex", "adventure", "library"]],
    library: ["Library", ["guide", "adventure", "directory", "character", "charts"]],
    codex: ["Codex", ["directory", "character", "lore", "charts"]],
    search: ["Search Broken Ring", []],
  };
  function renderIndex(ids) {
    results.replaceChildren();
    if (!ids.length) results.textContent = "No match. Try “Westwatch” or “Marwen”.";
    for (const id of ids) {
      const [name, detail, url] = entries[id];
      const row = document.createElement(url ? "a" : "button");
      if (url) row.href = url;
      else if (panels[id]) row.dataset.open = id;
      else row.dataset.go = id;
      row.textContent = name;
      const small = document.createElement("small");
      small.textContent = detail;
      row.append(small);
      results.append(row);
    }
  }
  function searchIndex() {
    const term = search.value.trim().toLowerCase();
    const matches = Object.keys(entries).map((id) => {
      const [name, detail] = entries[id];
      const text = [
        detail,
        sites[id]?.[2],
        id === "regionNorth" ? "Dwarven mountains trade fishing" : null,
        id === "regionWest" ? "Lorienvale Crimson Forest elves elven Trythium crimsonwood Red Fleet timber woodcutters" : null,
        id === "regionHeartlands" ? "Elenvale Elyria Eastrach River Wonderhills gnomes Hillkin Eastern Burrowlands Royal Palace Grand Cathedral of the Eternal Light Spire of Measured Magic canals" : null,
        id === "regionEast" ? "Eastern Burrowlands Hillkin Harvest’s End Harvest's End Mariselle Red Fleet fishing harbour royal expedition purple line last gull" : null,
        id === "regionSouth" ? "Elenvale Devil’s Pass Devil's Pass Castle of Sand Waste Watchers Hollows Great Desert dunes" : null,
        id === "adventure" ? "Westwatch Prologue Marwen Tobias Beck archery contest" : null,
      ].join(" ");
      return { id, score: name.toLowerCase().includes(term) ? 0 : text.toLowerCase().includes(term) ? 1 : 2 };
    });
    renderIndex(
      matches
        .filter((m) => m.score < 2)
        .sort((a, b) => a.score - b.score)
        .slice(0, term ? 8 : 5)
        .map((m) => m.id),
    );
  }
  function displayPanel(id) {
    const [title, items] = panels[id];
    dialog.querySelector("h2").textContent = title;
    search.hidden = id !== "search";
    search.value = "";
    if (!search.hidden) searchIndex();
    else renderIndex(items);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (search.hidden ? dialog.querySelector(".dismiss") : search).focus();
  }
  function jump(id) {
    if (dialog.open) dialog.close();
    const index = { adventure: 0, character: 0, lore: 2, charts: 3 }[id] ?? 1;
    showFeature(index);
    if (id === "directory" || id === "character") openLeaf(id);
    else if (sites[id]) openLeaf("place", id);
    if (leaf.hidden) selectors[index].focus({ preventScroll: true });
    const area = $(".brs-page");
    area.scrollIntoView({
      block: area.offsetHeight > innerHeight ? "start" : "center",
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }
  search.addEventListener("input", searchIndex);
  dialog.querySelector(".dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  });
  document.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.open) displayPanel(button.dataset.open);
    if (button.dataset.go) jump(button.dataset.go);
  });

  roll();
})();
