/* Dashboard: tiles come from sites.json. Manage mode saves that file back to
   GitHub with a key kept in this browser only. */
(function () {
  "use strict";

  var OWNER = "aaronrausch";
  var REPO = "aaronrausch.github.io";
  var BRANCH = "main";
  var FILE = "sites.json";
  var KEY_NAME = "dashboard.key";
  var THEME_NAME = "dashboard.theme";
  var API = "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/" + FILE;

  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid");
  var statusEl = $("status");
  var manageBtn = $("manageBtn");
  var themeBtn = $("themeBtn");
  var saveBtn = $("saveBtn");
  var saveLabel = $("saveLabel");
  var cancelBtn = $("cancelBtn");
  var forgetBtn = $("forgetBtn");
  var keyDialog = $("keyDialog");
  var keyInput = $("keyInput");
  var keyError = $("keyError");
  var keyConnect = $("keyConnect");

  var data = { sites: [] };  // what is saved
  var draft = null;          // what is being edited in Manage mode
  var sha = null;            // GitHub's version id for sites.json
  var managing = false;
  var busy = false;

  /* ---------- Key (this browser only) ---------- */

  function getKey() {
    try { return localStorage.getItem(KEY_NAME) || ""; } catch (e) { return ""; }
  }
  function setKey(value) {
    try {
      if (value) localStorage.setItem(KEY_NAME, value);
      else localStorage.removeItem(KEY_NAME);
    } catch (e) { /* private window: the key lasts until the tab closes */ }
  }

  /* ---------- Reading and saving ---------- */

  function toBase64(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromBase64(b64) {
    var bin = atob(b64.replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function clean(raw) {
    var list = raw && Array.isArray(raw.sites) ? raw.sites : [];
    return {
      sites: list.map(function (s) {
        var site = {
          title: String(s.title || ""),
          kind: String(s.kind || ""),
          description: String(s.description || ""),
          url: String(s.url || ""),
          image: String(s.image || "")
        };
        if (s.imageDark) site.imageDark = String(s.imageDark); // photo for dark mode
        site.show = s.show !== false;
        return site;
      })
    };
  }

  function github(method, key, body) {
    return fetch(API + (method === "GET" ? "?ref=" + BRANCH : ""), {
      method: method,
      cache: "no-store",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + key,
        "X-GitHub-Api-Version": "2022-11-28"
      },
      body: body ? JSON.stringify(body) : undefined
    });
  }

  // The freshest copy, straight from GitHub. Needs the key.
  function loadFromGitHub(key) {
    return github("GET", key).then(function (res) {
      if (!res.ok) { var err = new Error("github"); err.status = res.status; throw err; }
      return res.json();
    }).then(function (file) {
      sha = file.sha;
      data = clean(JSON.parse(fromBase64(file.content)));
    });
  }

  // The published copy that every visitor gets.
  function loadPublished() {
    return fetch(FILE, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("load");
      return res.json();
    }).then(function (json) { data = clean(json); });
  }

  function load() {
    var key = getKey();
    if (!key) return loadPublished();
    return loadFromGitHub(key).catch(loadPublished);
  }

  function saveToGitHub() {
    var text = JSON.stringify(draft, null, 2) + "\n";
    return github("PUT", getKey(), {
      message: "Update dashboard tiles",
      content: toBase64(text),
      sha: sha,
      branch: BRANCH
    }).then(function (res) {
      if (!res.ok) { var err = new Error("github"); err.status = res.status; throw err; }
      return res.json();
    }).then(function (out) {
      sha = out.content.sha;
      data = draft;
    });
  }

  function explain(status) {
    if (status === 401) return "GitHub didn’t accept that key. It may have expired.";
    if (status === 403) return "That key can’t save. Set Contents to Read and write.";
    if (status === 404) return "That key can’t reach " + REPO + ".";
    if (status === 409 || status === 422) return "The list changed somewhere else. Reload and try again.";
    return "Couldn’t reach GitHub. Check the internet and try again.";
  }

  /* ---------- Drawing ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function safeUrl(url) {
    try {
      var parsed = new URL(url, location.href);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "#";
    } catch (e) { return "#"; }
  }

  function arrowIcon() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    ["M5 12h14", "m13 6 6 6-6 6"].forEach(function (d) {
      var path = document.createElementNS(ns, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  function thumb(site, asLink) {
    var box = el(asLink ? "a" : "div", "thumb");
    if (asLink) {
      box.href = safeUrl(site.url);
      box.tabIndex = -1;
      box.setAttribute("aria-hidden", "true");
    }
    if (site.image) {
      var img = el("img");
      img.dataset.light = site.image;
      img.dataset.dark = site.imageDark || site.image;
      img.src = img.dataset[theme()];
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.onerror = function () { img.remove(); };
      box.appendChild(img);
    }
    return box;
  }

  function tag(site) {
    var node = el("span", "tag", site.kind);
    node.dataset.kind = site.kind.toLowerCase();
    return node;
  }

  function viewTile(site) {
    var tile = el("article", "tile");
    tile.appendChild(thumb(site, true));

    var body = el("div", "body");
    var head = el("div", "head");
    head.appendChild(el("h2", "", site.title));
    if (site.kind) head.appendChild(tag(site));
    body.appendChild(head);
    body.appendChild(el("p", "desc", site.description));

    var open = el("a", "btn btn-primary btn-open");
    open.href = safeUrl(site.url);
    open.appendChild(document.createTextNode("Open"));
    open.appendChild(arrowIcon());
    open.setAttribute("aria-label", "Open " + site.title);
    body.appendChild(open);

    tile.appendChild(body);
    return tile;
  }

  function manageTile(site) {
    var tile = el("article", "tile" + (site.show ? "" : " is-off"));
    tile.appendChild(thumb(site, false));

    var body = el("div", "body");

    var title = el("input", "inp inp-title");
    title.type = "text";
    title.value = site.title;
    title.maxLength = 40;
    title.setAttribute("aria-label", "Title");
    title.addEventListener("input", function () { site.title = title.value; refreshBar(); });
    body.appendChild(title);

    var desc = el("textarea", "inp");
    desc.rows = 2;
    desc.value = site.description;
    desc.maxLength = 90;
    desc.setAttribute("aria-label", "Description of " + site.title);
    desc.addEventListener("input", function () {
      site.description = desc.value.replace(/\n/g, " ");
      refreshBar();
    });
    body.appendChild(desc);

    var label = el("label", "check");
    var box = el("input");
    box.type = "checkbox";
    box.checked = site.show;
    box.setAttribute("aria-label", "Show " + site.title);
    box.addEventListener("change", function () {
      site.show = box.checked;
      tile.classList.toggle("is-off", !site.show);
      refreshBar();
    });
    label.appendChild(box);
    label.appendChild(el("span", "", "Show"));
    body.appendChild(label);

    tile.appendChild(body);
    return tile;
  }

  function render() {
    var list = managing ? draft.sites : data.sites.filter(function (s) { return s.show; });
    grid.textContent = "";
    list.forEach(function (site) {
      grid.appendChild(managing ? manageTile(site) : viewTile(site));
    });
    if (!list.length) grid.appendChild(el("p", "empty", "Nothing here yet."));
    refreshBar();
  }

  function isDirty() {
    return managing && JSON.stringify(draft) !== JSON.stringify(data);
  }

  function refreshBar() {
    var dirty = isDirty();
    manageBtn.hidden = managing;
    saveBtn.hidden = !managing;
    cancelBtn.hidden = !dirty;
    forgetBtn.hidden = !managing || dirty;
    saveLabel.textContent = dirty ? "Save" : "Done";
    saveBtn.disabled = busy;
    cancelBtn.disabled = busy;
  }

  function say(text, isError) {
    statusEl.textContent = text || "";
    statusEl.classList.toggle("is-error", !!isError);
  }

  /* ---------- Light and dark ---------- */

  function theme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function setTheme(next) {
    document.documentElement.setAttribute("data-theme", next);
    var label = next === "dark" ? "Switch to light" : "Switch to dark";
    themeBtn.title = label;
    themeBtn.setAttribute("aria-label", label);
    var imgs = grid.querySelectorAll("img[data-light]");
    for (var i = 0; i < imgs.length; i++) {
      var src = imgs[i].dataset[next];
      if (imgs[i].getAttribute("src") !== src) imgs[i].src = src;
    }
  }

  function savedTheme() {
    try { return localStorage.getItem(THEME_NAME); } catch (e) { return null; }
  }

  /* ---------- Manage mode ---------- */

  function startManaging() {
    draft = JSON.parse(JSON.stringify(data));
    managing = true;
    say("");
    render();
  }

  function stopManaging() {
    managing = false;
    draft = null;
    render();
  }

  function openManage() {
    var key = getKey();
    if (!key) { openKeyDialog(""); return; }
    manageBtn.disabled = true;
    loadFromGitHub(key).then(startManaging).catch(function (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        openKeyDialog(explain(err.status));
      } else {
        say(explain(err.status), true);
      }
    }).then(function () { manageBtn.disabled = false; });
  }

  function save() {
    if (!isDirty()) { stopManaging(); return; }
    busy = true;
    say("Saving…");
    refreshBar();
    saveToGitHub().then(function () {
      busy = false;
      stopManaging();
      say("Saved. Everyone sees it in about a minute.");
    }).catch(function (err) {
      busy = false;
      say(explain(err.status), true);
      refreshBar();
    });
  }

  /* ---------- Key dialog ---------- */

  function keyPageUrl() {
    var params = new URLSearchParams({
      name: "Dashboard",
      description: "Lets the dashboard page save its list of tiles.",
      target_name: OWNER,
      expires_in: "366",
      contents: "write"
    });
    return "https://github.com/settings/personal-access-tokens/new?" + params.toString();
  }

  function openKeyDialog(message) {
    $("keyLink").href = keyPageUrl();
    $("repoName").textContent = REPO;
    keyInput.value = "";
    keyError.textContent = message;
    keyError.hidden = !message;
    keyDialog.showModal();
  }

  function connect(event) {
    event.preventDefault();
    var key = keyInput.value.trim();
    if (!key) { keyInput.focus(); return; }
    keyConnect.disabled = true;
    keyError.hidden = true;
    loadFromGitHub(key).then(function () {
      setKey(key);
      keyInput.value = "";
      keyDialog.close();
      startManaging();
    }).catch(function (err) {
      keyError.textContent = explain(err.status);
      keyError.hidden = false;
    }).then(function () { keyConnect.disabled = false; });
  }

  /* ---------- Wiring ---------- */

  setTheme(theme());
  themeBtn.addEventListener("click", function () {
    var next = theme() === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_NAME, next); } catch (e) { /* lasts until the tab closes */ }
    setTheme(next);
  });
  // Until a theme is picked here, follow the computer.
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (event) {
    if (!savedTheme()) setTheme(event.matches ? "dark" : "light");
  });

  manageBtn.addEventListener("click", openManage);
  saveBtn.addEventListener("click", save);
  cancelBtn.addEventListener("click", stopManaging);
  forgetBtn.addEventListener("click", function () {
    setKey("");
    sha = null;
    stopManaging();
    say("Key forgotten on this computer.");
  });
  $("keyForm").addEventListener("submit", connect);
  $("keyCancel").addEventListener("click", function () { keyDialog.close(); });

  window.addEventListener("beforeunload", function (event) {
    if (isDirty()) { event.preventDefault(); event.returnValue = ""; }
  });

  load().then(render).catch(function () {
    render();
    say("Couldn’t load the list. Reload to try again.", true);
  });
})();
