(async () => {
  const scriptUrl = document.currentScript.src;
  const selector = "._1TGl52GwsFQg3CXUYvThP-";

  const shortcut = Number(document.currentScript.dataset.appid);
  const inline = document.currentScript.dataset.previewContent;
  let content;
  if (inline) {
    content = JSON.parse(document.getElementById(inline).textContent);
  } else {
    const response = await fetch(new URL("theme-assets.json", scriptUrl), { cache: "no-store", credentials: "omit" });
    if (!response.ok) throw Error("Local theme content: " + response.status);
    content = await response.json();
  }
  for (const [key, uri] of Object.entries(content.images)) {
    if (/^art[a-f0-9]{16}$/.test(key) && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(uri))
      document.documentElement.style.setProperty("--gta6-" + key, 'url("' + uri + '")');
  }

  // CSS module names from the medium-image featured event in this Steam client.
  const classes = {
    card: "UVeN0kaD3zv1feMj_mMw5 _1AYE16384J_ecLpN0sEYc5 By7D93oEZkZtBeg23NDoR _3xi-HLpFVHaakihoqhQ_6C cnf-feature",
    featured: "_1WdC0YUP8FT0dYWZ-QIVZL",
    link: "_1HZy7BvOZuPT8feUwadL4W",
    contents: "_2gv3EsHSu5dMQyMqaz-W9t",
    picture: "ddB5GVHCwLezhshXUMCNL",
    text: "_3dJ4Bq6Msivz5-UIHzSEQu",
    type: "_1ujzuoxGhLunHZQqHAqRgg",
    date: "ElNfQSVSKeMaOVHygQ4Nh",
    headline: "_1gljEIuhbsQpFCWuVhdKTJ",
    summary: "Ru7OBQzSxqIo3jIsbtV9g"
  };
  function add(parent, className, text, tag = "div") {
    const el = document.createElement(tag);
    el.className = className;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  let newsStatus = "正在从 Gitee 加载文章…";
  // Newswire article IDs survive feed migrations and changes to a headline's URL slug.
  const newswireArtwork = new Map([
    ["39akk424a9oo53", "launch"],
    ["759127o57o8148", "merch"],
    ["178ok8411a55o5", "deluxe"],
    ["k4a8955a93o747", "album"],
    ["89834o94713o21", "preload"],
    ["o39o87a435a25a", "festival"],
    ["39ak81277255o9", "gallery"],
    ["k4ak9okk485712", "schedule"],
    ["39ak8a12395591", "score"],
    ["517572321a549a", "trailer"],
    ["o3982oa93a23k4", "radio"],
    ["759875393o5253", "collection"],
    ["9k2a49ook82o57", "box"],
    ["7599a881942544", "announcealbum"],
    ["4k138k8okkk483", "longlook"],
    ["5171972o3ak5oa", "preorders"],
    ["3928aaa9471o3a", "trailer2"],
    ["8978kok9385a82", "trailer1"],
    ["9k2kaa1o3297k9", "longlook"],
    ["517oa135328155", "preorders"],
  ]);
  function newsArtwork(url) {
    const path = new URL(url).pathname.split("/");
    return path[1] === "newswire" && path[2] === "article" ? newswireArtwork.get(path[3]) : undefined;
  }

  const channels = [
    { id: "official", label: "新闻", items: [] },
    { id: "cnf", label: "Larp", statsKey: "cnf", items: [], sourceLabel: "GTA HUB" },
    { id: "amd", label: "LarpAMD", statsKey: "larp-amd", items: [], sourceLabel: "GitHub" },
    { id: "rv", label: "ReVictory", statsKey: "revictory-rdna3", items: [], sourceLabel: "GitHub" },
    { id: "darner", label: "Darner", statsKey: "darner", items: [], sourceLabel: "GTA HUB" }
  ];
  const metrics = content.bundledMetrics;
  function showMetrics(parent, channel) {
    if (!channel.statsKey) return;
    const box = add(parent, "cnf-portwatch", "", "section");
    box.setAttribute("aria-label", "PortWatch 项目统计");
    const table = add(box, "", "", "table");
    const labels = add(add(table, "", "", "thead"), "", "", "tr");
    const source = add(labels, "", "", "th");
    source.scope = "col";
    const site = add(source, "", "PortWatch VI", "a");
    site.href = "https://portwatch-vi.xyz/lab/#stats/" + channel.statsKey;
    site.target = "_blank";
    site.rel = "noopener noreferrer";
    for (const label of ["帧率", "完成度评分", "渲染保真度", "报告数"]) add(labels, "", label, "th").scope = "col";
    const body = add(table, "", "", "tbody");
    function paint() {
      body.replaceChildren();
      const fmt = (n, unit, scale = 1) => n === null ? "—" : Number((n * scale).toFixed(1)) + unit;
      for (const mode of ["on", "off"]) {
        const m = metrics.builds[channel.statsKey][mode];
        const row = add(body, "", "", "tr");
        add(row, "", mode === "on" ? "光追开" : "光追关", "th").scope = "row";
        for (const v of [fmt(m.fps, " FPS"), fmt(m.score, "%"), fmt(m.render, "%", 100), fmt(m.reports, "")]) add(row, "", v, "td");
      }
    }
    paint();

  }

  const controlsSelector = ".lO1IF132jJ1gc9yz2HYvV";
  const inlineBarSelector = "._1U7LKpx70kEsz3jJwAFOi-";
  const detailsViews = new Map();

  function overviewId(element) {
    const key = Object.keys(element).find(k => k.startsWith("__reactFiber$"));
    for (let fiber = element[key]; fiber; fiber = fiber.return) {
      const id = fiber.memoizedProps?.overview?.appid;
      if (id != null) return Number(id);
    }
  }

  function infoGlyph(parent, path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(ns, "path");
    shape.setAttribute("d", path);
    shape.setAttribute("fill-rule", "evenodd");
    svg.append(shape);
    parent.append(svg);
  }

  function buildGameInfo(id) {
    const panel = document.createElement("section");
    panel.className = "cnf-game-info _25oBZpa3dUcMw8QAsa2u67 _2QAgOXmzdXYGH8vI6S2sHw _3yfoeR7q8sXXS2UyFcIK1K";
    panel.id = id;
    panel.inert = true;
    panel.style.height = "0px";
    panel.setAttribute("aria-label", "Grand Theft Auto VI 游戏信息");
    const card = add(panel, "_2jPMy2QZr8bWi6yrk5ZzHA");
    const grid = add(card, "_37mmOlZM_8n5yJAG5CHiW7");
    const portrait = add(grid, "_1Id6ZFEUVa5PKEMIvSg4nE");
    const cover = add(portrait, "_3JzkHhrsBKThuVrwsu3Q7T", "", "img");
    cover.alt = "Grand Theft Auto VI 封面";
    cover.loading = "lazy";
    cover.src = "/customimages/" + shortcut + "p.jpg";
    const sectionClass = "_1uS70KI6ZbUE94jUB27ioB ";
    const description = add(grid, sectionClass + "_2AMl0koRXkR77BaY7Sa3Ie");
    add(description, "_3GkV1NVDKuXYTLyRt2Uirz", "在罪恶城，杰森和露西娅原以为这次买卖十拿九稳。一次失手却将他们卷入横跨雷奥奈达州的犯罪阴谋。想要活着脱身，两人只能把后背交给彼此。");
    const facts = add(grid, sectionClass + "_3cntzF30xAuwn1ARWJjvCb");
    for (const [label, value] of [
      ["开发者", "Rockstar Games"], ["发行商", "Rockstar Games"],
      ["系列", "Grand Theft Auto"], ["主机发行日期", "2026年11月19日"]
    ]) {
      const row = add(facts, "_1OWQ9x11PhUMMRAfAu4d_4");
      add(row, "_1vYL2q-91QLy-FBzntE7E5", label + "：", "span");
      add(row, "izVv8jajo7mehdAkZozAK", value, "span");
    }
    const features = add(grid, sectionClass + "nkIX48cHLbjc0eaP5CNmM");
    for (const [name, icon] of [
      ["单人游戏", "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm-8 18v-2a7 7 0 0 1 7-6h2a7 7 0 0 1 7 6v2Z"],
      ["键盘和鼠标", "M2 5h20v14H2Zm2 3v2h2V8Zm4 0v2h2V8Zm4 0v2h2V8Zm4 0v2h2V8ZM5 12v2h2v-2Zm4 0v2h2v-2Zm4 0v2h2v-2Zm4 0v2h2v-2ZM7 16v1h10v-1Z"],
      ["支持手柄", "M7 6h10c2 0 3 2 4 5l1 5c1 4-2 6-5 2l-2-2H9l-2 2c-3 4-6 2-5-2l1-5c1-3 2-5 4-5Zm-1 3v2H4v2h2v2h2v-2h2v-2H8V9Zm9 3a1 1 0 1 0 2 0 1 1 0 1 0-2 0Zm3-2a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z"]
    ]) {
      const row = add(features, "cnf-info-feature");
      infoGlyph(row, icon);
      add(row, "", name, "span");
    }
    add(panel, "_1FXWy2UilVZIppT-PetDWw").setAttribute("aria-hidden", "true");
    return panel;
  }

  function sizeInfoPanel(panel) {
    panel.style.height = (panel.inert ? 0 : panel.firstElementChild.offsetHeight + 10) + "px";
  }

  function setInfoButton(button, expanded) {
    button.setAttribute("aria-expanded", String(expanded));
    button.title = expanded ? "收起游戏信息" : "显示游戏信息";
    button.classList.toggle("fyJia4DC2A-H5pIR9DD87", expanded);
  }

  const playContainer = "._1FnJ6dPuknQFQ2RTpKTI16";
  const playAction = "._3ydigb6zZAjJ0JCDgHwSYA";
  let deviceMenuSerial = 0;

  function attachDeviceMenu(host) {
    const arrow = add(host, "_2AzIX5kl9k6JnxLfR5H4kX _2q-gZ3XJzlvSGHSF-GvSmi cnf-device-toggle", "", "button");
    arrow.type = "button";
    arrow.title = "选择启动设备";
    arrow.setAttribute("aria-label", arrow.title);
    arrow.setAttribute("aria-haspopup", "menu");
    arrow.setAttribute("aria-expanded", "false");
    infoGlyph(arrow, "M1 8h22l-11 8z");
    const menu = add(host, "cnf-device-menu");
    menu.id = "cnf-device-menu-" + (++deviceMenuSerial);
    menu.popover = "auto";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "启动设备");
    arrow.setAttribute("aria-controls", menu.id);
    arrow.popoverTargetElement = menu;
    const local = add(menu, "cnf-device-item", "", "button");
    local.type = "button";
    local.setAttribute("role", "menuitemradio");
    local.setAttribute("aria-checked", "true");
    infoGlyph(local, "M2 13l2-2 5 5L20 3l2 2L9 21z");
    add(local, "", "此设备", "span");
    const dismiss = () => { if (menu.matches(":popover-open")) menu.hidePopover(); };
    menu.addEventListener("beforetoggle", event => {
      const open = event.newState === "open";
      arrow.setAttribute("aria-expanded", String(open));
      if (open) {
        const rect = host.getBoundingClientRect();
        const width = Math.min(innerWidth, Math.max(200, rect.width + 8));
        menu.style.width = width + "px";
        menu.style.left = Math.max(0, Math.min(rect.left, innerWidth - width)) + "px";
        menu.style.top = (rect.bottom + 40 <= innerHeight ? rect.bottom : Math.max(0, rect.top - 40)) + "px";
        window.addEventListener("scroll", dismiss, true);
        window.addEventListener("resize", dismiss);
      } else {
        window.removeEventListener("scroll", dismiss, true);
        window.removeEventListener("resize", dismiss);
      }
    });
    menu.addEventListener("toggle", () => {
      if (menu.matches(":popover-open")) local.focus({preventScroll:true});
    });
    arrow.addEventListener("keydown", event => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        menu.showPopover();
      }
    });
    local.addEventListener("click", () => {
      dismiss();
      arrow.focus({preventScroll:true});
    });
    const observer = new ResizeObserver(() => { if (!arrow.offsetWidth) dismiss(); });
    observer.observe(arrow);
    return { arrow, menu, remove() {
      dismiss();
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
      observer.disconnect();
      arrow.remove();
      menu.remove();
    }};
  }

  function syncDeviceMenus(view, inline, groups) {
    const hosts = new Set(inline.querySelectorAll(playContainer));
    for (const group of groups) {
      const sticky = group.closest("._2L3s2nzh7yCnNESfI5_dN1");
      if (sticky && overviewId(group) === shortcut)
        sticky.querySelectorAll(playContainer).forEach(host => hosts.add(host));
    }
    for (const [host, control] of view.devices) {
      if (!hosts.has(host) || control.arrow.parentElement !== host || control.menu.parentElement !== host) {
        control.remove();
        view.devices.delete(host);
      }
    }
    for (const host of hosts) {
      if (!view.devices.has(host) && host.querySelector(":scope > " + playAction))
        view.devices.set(host, attachDeviceMenu(host));
    }
  }

  function syncGameInfo(feed, groups) {
    const view = detailsViews.get(feed);
    const root = feed.closest("._27RcNu8aXKBpYkHcNNrt-X");
    const inline = root?.querySelector(":scope > " + inlineBarSelector);
    if (!inline) return;
    syncDeviceMenus(view, inline, groups);
    if (inline.nextElementSibling !== view.panel) inline.after(view.panel);
    for (const [group, button] of view.buttons) {
      if (!group.isConnected || !group.contains(button) ||
          (!inline.contains(group) && overviewId(group) !== shortcut)) {
        button.remove();
        view.buttons.delete(group);
      }
    }
    for (const group of groups) {
      const sticky = !inline.contains(group);
      if (sticky && (!group.closest("._2L3s2nzh7yCnNESfI5_dN1") || overviewId(group) !== shortcut)) continue;
      if (view.buttons.has(group) || group.querySelector(".cnf-info-toggle, ._2gGgI00oCzQMaVMNSioK4f")) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "_3qDWQGB0rtwM3qpXTb11Q- cnf-info-toggle";
      button.setAttribute("aria-controls", view.panel.id);
      button.setAttribute("aria-label", "游戏信息");
      setInfoButton(button, !view.panel.inert);
      infoGlyph(button, "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm-1.25 8.5h2.5v7h-2.5Zm0-4h2.5V9h-2.5Z");
      button.addEventListener("click", () => {
        const panel = view.panel;
        const expanded = panel.inert;
        panel.inert = !expanded;
        panel.classList.toggle("_3yfoeR7q8sXXS2UyFcIK1K", !expanded);
        panel.classList.toggle("_3s6_6sN8LyrlTHc_z6VfNU", expanded);
        sizeInfoPanel(panel);
        for (const control of view.buttons.values()) setInfoButton(control, expanded);
        if (sticky && expanded) panel.scrollIntoView({block:"center"});
      });
      const favorite = group.querySelector("._21hXW2oDD7zvNsoOaW7Yob");
      const anchor = [...group.children].find(child => child.contains(favorite));
      group.insertBefore(button, anchor ?? null);
      view.buttons.set(group, button);
    }
  }


  const mountedBars = new Map();
  let feedSerial = 0;
  function render(panel) {
    const feed = add(panel, "cnf-feed", "", "section");
    const bar = add(feed, "_3-V8vjmrwuJM6Ws3tsjFJj cnf-channel-bar");
    const barBody = add(bar, "_25f0fX6qbgdB7O_lMrbhCN cnf-channel-surface");
    const links = add(barBody, "DgVQapkBmhAW6oPY5rPZo cnf-channel-links");
    links.setAttribute("role", "tablist");
    links.setAttribute("aria-label", "新闻栏目");
    const columns = panel.closest(".OhSdLYuggDtBcWjYP0j_9");
    // Steam draws the notes column separately. Put the switcher above both columns.
    if (columns) columns.prepend(bar);
    mountedBars.set(feed, bar);
    const content = add(feed, "cnf-channel-content");
    content.setAttribute("role", "tabpanel");
    const uid = "cnf-news-" + (++feedSerial);
    content.id = uid;
    const infoPanel = buildGameInfo(uid + "-info");
    const infoResize = new ResizeObserver(() => sizeInfoPanel(infoPanel));
    infoResize.observe(infoPanel.firstElementChild);
    detailsViews.set(feed, { panel: infoPanel, infoResize, buttons: new Map(), devices: new Map() });
    syncGameInfo(feed, document.querySelectorAll(controlsSelector));
    const buttons = channels.map((channel, index) => {
      const item = add(links, "_7k4qmaN8SUMvv6u-L81uk");
      const button = add(item, "DY4_wSF8h9T5o46hO5I9V", "", "button");
      const face = add(button, "_1b6LYWVijW-9E4YV0keDWZ", "", "span");
      add(face, "_2sNDjgK9EWiPLdNGkjun-w", channel.label, "span");
      button.type = "button";
      button.id = uid + "-" + channel.id;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", uid);
      button.addEventListener("click", () => select(index));
      button.addEventListener("keydown", event => {
        const destination = { ArrowLeft: (index + channels.length - 1) % channels.length, ArrowRight: (index + 1) % channels.length, Home: 0, End: channels.length - 1 }[event.key];
        if (destination == null) return;
        event.preventDefault();
        buttons[destination].focus();
        select(destination);
      });
      return button;
    });
    function select(index) {
      const channel = channels[index];
      if (content.dataset.channel === channel.id) return;
      buttons.forEach((button, i) => {
        button.setAttribute("aria-selected", String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      content.dataset.channel = channel.id;
      content.setAttribute("aria-labelledby", buttons[index].id);
      content.replaceChildren();
      populate(content, channel);
    }
    select(0);
  }

  function populate(feed, channel) {
    const items = channel.items;
    if (!items.length) {
      add(feed, "cnf-activity-heading", newsStatus, "p").setAttribute("role", "status");
      return;
    }
    const featured = items[0];
    article(feed, featured, true, channel);
    add(feed, "cnf-activity-heading", channel.id === "official" ? "动态" : "历史版本", "h2");

    let currentDate, group;
    for (const story of items) {
      if (story === featured) continue;
      if (story.date !== currentDate) {
        currentDate = story.date;
        group = add(feed, "S2Fu9HxHCA5MaCLGrN2ib cnf-day", "", "section");
        const label = add(group, "_19LfMT7PFWg2xHOqNjR99q", "", "h3");
        const date = add(label, "", dateLabel(currentDate), "time");
        date.dateTime = currentDate;
        add(label, "_3pcPRPvuGH7hEM33zLknZO");
      }
      article(group, story, false, channel);
    }
  }

  function dateLabel(value) {
    const [year, month, day] = value.split("-").map(Number);
    return year + "年" + month + "月" + day + "日";
  }

  let activeReader = null;

  function libraryViewport(link) {
    for (let el = link.parentElement; el && el !== document.body; el = el.parentElement) {
      if (/(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY) &&
          el.clientHeight > 180 && el.scrollHeight > el.clientHeight + 1) return el;
    }
    return null;
  }

  const rockstarProfiles = [
    ["X", "https://x.com/RockstarGames", "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"],
    ["Instagram", "https://www.instagram.com/rockstargames/", "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"],
    ["YouTube", "https://www.youtube.com/rockstargames", "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"],
    ["Facebook", "https://www.facebook.com/rockstargames", "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"],
    ["Twitch", "https://www.twitch.tv/rockstargames", "M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"],
    ["Discord", "https://discord.gg/rockstargames", "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"]
  ];

  function newsLink(parent, label, url, className) {
    const link = add(parent, className, label, "a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.addEventListener("click", event => {
      const system = window.SteamClient?.System;
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
          typeof system?.OpenInSystemBrowser === "function") {
        system.OpenInSystemBrowser(link.href);
        event.preventDefault();
      }
    });
    return link;
  }

  function showNewsLinks(footer, entry) {
    const host = new URL(entry.url).hostname;
    const source = host === "support.rockstargames.com" ? "Rockstar 支持" :
      host === "www.take2games.com" ? "Take-Two 投资者关系网站" : "Rockstar 新闻专线";
    footer.replaceChildren();
    newsLink(footer, "前往" + source + "查看完整详情。", entry.url, "cnf-news-source");
    const nav = add(footer, "cnf-news-social", "", "nav");
    nav.setAttribute("aria-label", "Rockstar Games 官方社交账号");
    add(nav, "cnf-social-title", "更多连接方式：");
    const row = add(nav, "cnf-social-icons");
    for (const [name, url, path] of rockstarProfiles) {
      const link = newsLink(row, "", url, "cnf-social-link");
      link.title = name;
      link.setAttribute("aria-label", "Rockstar Games · " + name);
      infoGlyph(link, path);
    }
  }

  function openReader(story, trigger, channel) {
    const items = channel.items;
    if (activeReader?.open) return;
    const viewport = libraryViewport(trigger);
    const dialog = add(document.body, "cnf-reader", "", "dialog");
    activeReader = dialog;
    dialog.setAttribute("aria-labelledby", "cnf-reader-title");
    const shell = add(dialog, "cnf-reader-shell");
    const page = add(shell, "cnf-reader-page", "", "article");
    const banner = add(page, "cnf-reader-banner");
    banner.setAttribute("aria-hidden", "true");
    const header = add(page, "cnf-reader-header", "", "header");
    const meta = add(header, "cnf-reader-meta");
    const category = add(meta, "", "", "span");
    const time = add(meta, "", "", "time");
    const title = add(header, "", "", "h1");
    title.id = "cnf-reader-title";
    const releaseLink = channel.id === "official" ? null :
      newsLink(header, story.url, story.url, "cnf-release-source");
    const content = add(page, "cnf-reader-body");
    const footer = channel.id === "official" ? add(page, "cnf-news-footer", "", "footer") : null;
    const controls = add(shell, "cnf-reader-controls");
    function control(name, glyph, action) {
      const button = add(controls, "", glyph, "button");
      button.type = "button";
      button.title = name;
      button.setAttribute("aria-label", name);
      button.addEventListener("click", action);
      return button;
    }
    let index = items.indexOf(story);
    const close = control("关闭新闻（Esc）", "×", () => dialog.close());
    close.autofocus = true;
    const previous = control("上一篇", "▴", () => show(index - 1));
    const next = control("下一篇", "▾", () => show(index + 1));

    const gameIcon = add(controls, "cnf-reader-game-icon", "", "img");
    gameIcon.src = "__GTA6_READER_ICON__";
    gameIcon.alt = "Grand Theft Auto VI";

    function show(i) {
      if (i < 0 || i >= items.length) return;
      index = i;
      const entry = items[i];
      banner.className = "cnf-reader-banner cnf-art-" + (entry.artwork || "launch");
      if (channel.id !== "official") {
        banner.className = "cnf-reader-banner cnf-project-art cnf-project-" + channel.id;
        banner.replaceChildren();
        add(banner, "cnf-project-wordmark", channel.label, "span");
      }
      category.textContent = entry.kind;
      time.dateTime = entry.date;
      time.textContent = "发布于 " + dateLabel(entry.date);
      title.textContent = entry.title;
      if (releaseLink) {
        releaseLink.href = entry.url;
        releaseLink.textContent = entry.url;
        releaseLink.setAttribute("aria-label", "在 " + (entry.url.startsWith("https://github.com/") ? "GitHub" : channel.sourceLabel) + " 查看 " + entry.title + " 的原始发布页");
      }
      content.replaceChildren();
      content.lang = "zh-CN";
      const chinese = add(content, "cnf-language-block");
      const english = add(content, "cnf-language-block");
      chinese.lang = "zh-CN";
      english.lang = "en";
      for (const [block, body] of [[chinese, entry.chinese], [english, entry.english]]) {
        for (const paragraph of body.split(/\r?\n\s*\r?\n/)) {
          const node = add(block, "", paragraph, "p");
          node.style.whiteSpace = "pre-line";
        }
      }
      if (footer) showNewsLinks(footer, entry);
      previous.disabled = i === 0;
      next.disabled = i === items.length - 1;
      page.scrollTop = 0;
    }
    function fit() {
      const rect = viewport?.getBoundingClientRect();
      const left = Math.max(0, rect?.left ?? 0);
      const top = Math.max(0, rect?.top ?? 0);
      dialog.style.left = left + "px";
      dialog.style.top = top + "px";
      dialog.style.width = Math.max(0, Math.min(innerWidth, rect?.right ?? innerWidth) - left) + "px";
      dialog.style.height = Math.max(0, Math.min(innerHeight, rect?.bottom ?? innerHeight) - top) + "px";
      dialog.style.setProperty("--cnf-page-height", Math.max(100, parseFloat(dialog.style.height) - 76) + "px");
    }
    const resize = new ResizeObserver(fit);
    if (viewport) resize.observe(viewport);
    window.addEventListener("resize", fit);
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        show(index + (event.key === "ArrowLeft" ? -1 : 1));
      }
    });
    dialog.addEventListener("close", () => {
      resize.disconnect();
      window.removeEventListener("resize", fit);
      dialog.remove();
      if (activeReader === dialog) activeReader = null;
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    }, { once: true });
    // A game switch or removal of the shortcut can unmount the triggering card.
    dialog.cnfTrigger = trigger;
    fit();
    show(index);
    dialog.showModal();
    close.focus({ preventScroll: true });
    page.scrollTop = 0;
  }


  function article(parent, story, featured, channel) {
    const compact = channel.id === "official" ? !story.artwork : !featured;
    const card = add(parent, featured ? (compact ? "UVeN0kaD3zv1feMj_mMw5 _3xi-HLpFVHaakihoqhQ_6C" : classes.card) + " cnf-lead" : "UVeN0kaD3zv1feMj_mMw5 _1AYE16384J_ecLpN0sEYc5 cnf-story", "", "article");
    card.dataset.story = story.id;
    if (featured) add(card, classes.featured, channel.id === "official" ? "精选" : "最新版本");
    const link = add(card, classes.link + " cnf-story-link", "", "button");
    link.type = "button";
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", () => openReader(story, link, channel));

    const row = add(link, classes.contents);
    if (compact) {
      const icon = add(row, "cnf-bullet-icon", story.url.startsWith("https://support.rockstargames.com/") || channel.id !== "official" ? "⚒" : "▤", "span");
      icon.setAttribute("aria-hidden", "true");
    } else {
      const picture = add(row, classes.picture + " cnf-picture");
      picture.setAttribute("aria-hidden", "true");
      if (channel.id === "official") {
        add(picture, "cnf-art cnf-art-" + story.artwork);
      } else {
        const cover = add(picture, "cnf-project-art cnf-project-" + channel.id);
        add(cover, "cnf-project-wordmark", channel.label, "span");
      }
    }
    const text = add(row, classes.text + " cnf-copy");
    const meta = add(text, classes.type);
    add(meta, "", story.kind);
    if (featured) add(meta, classes.date, " - " + dateLabel(story.date));
    add(text, classes.headline, story.title);
    add(text, classes.summary, story.body);
    if (featured && channel.statsKey) showMetrics(card, channel);
  }

  function update(panel) {
    const original = panel.firstChild;
    if (original?.nodeType !== Node.TEXT_NODE || !original.data) return;
    const id = overviewId(panel);
    const match = id == null ? location.pathname.split("/").includes(String(shortcut)) : Number(id) === shortcut;
    const card = panel.querySelector(":scope > .cnf-feed");
    if (!match || !original.data.includes("Grand Theft Auto VI")) {
      card?.remove();
      panel.removeAttribute("data-gta6-cnf");
      return;
    }
    original.data = "";
    panel.setAttribute("data-gta6-cnf", "");
    if (!card) {
      render(panel);
      const bar = mountedBars.get(panel.querySelector(".cnf-feed"));
      const tabs = Array.from(bar.querySelectorAll("[role=tab]"), button => button.textContent);
      console.info("[GTA6 standalone] mounted " + shortcut + " tabs=" + tabs.length + " " + tabs.join("|"));
    }
  }
  function scan(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches(selector)) update(root);
    root.querySelectorAll(selector).forEach(update);
  }
  new MutationObserver(records => {
    for (const [feed, bar] of mountedBars) {
      if (!feed.isConnected) {
        bar.remove();
        const view = detailsViews.get(feed);
        view.infoResize.disconnect();
        view.panel.remove();
        for (const control of view.devices.values()) control.remove();
        for (const button of view.buttons.values()) button.remove();
        detailsViews.delete(feed);
        mountedBars.delete(feed);
      }
    }
    if (activeReader?.open && !activeReader.cnfTrigger.isConnected) activeReader.close();
    for (const record of records) {
      const target = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
      if (target?.matches?.(selector)) update(target);
      record.addedNodes.forEach(scan);
    }
    if (detailsViews.size && records.some(record =>
      [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 &&
        (node.matches(controlsSelector + ", " + inlineBarSelector + ", " + playContainer + ", " + playAction + ", .cnf-device-toggle, .cnf-device-menu, .cnf-info-toggle, .cnf-game-info") ||
         node.querySelector(controlsSelector + ", " + playContainer))))) {
      const groups = document.querySelectorAll(controlsSelector);
      for (const feed of detailsViews.keys()) syncGameInfo(feed, groups);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  scan(document.documentElement);
})().catch(err => console.warn("[GTA6 standalone]", String(err)));
