// 手机系统说明书：用网址 # 后面的路径切换页面
// #/ → 选品牌；#/品牌 → 选地区；#/品牌/地区 → 选系统版本；#/品牌/地区/版本 → 内容
(function () {
  const app = document.getElementById("app");
  const crumbs = document.getElementById("crumbs");
  let brandsCache = null;
  const versionCache = {};

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  async function getJSON(path) {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error("读取失败：" + path);
    return res.json();
  }

  async function brands() {
    if (!brandsCache) brandsCache = (await getJSON("data/brands.json")).brands;
    return brandsCache;
  }

  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  function setCrumbs(parts) {
    crumbs.innerHTML = parts.map(p => p.href
      ? `<a href="${p.href}">${esc(p.text)}</a>` : esc(p.text)).join(" › ");
  }

  function btn(href, title, desc, tag, off) {
    return `<a class="btn${off ? " off" : ""}" href="${off ? "#" : href}">
      <div class="t">${esc(title)}${tag ? `<span class="tag">${esc(tag)}</span>` : ""}</div>
      ${desc ? `<div class="d">${esc(desc)}</div>` : ""}</a>`;
  }

  function versionCount(b) {
    return b.regions.reduce((n, r) => n + r.versions.filter(v => v.status === "ready").length, 0);
  }

  // 第一层：品牌
  async function pageHome() {
    const list = await brands();
    setCrumbs([]);
    app.innerHTML = `<h1>选择品牌</h1>
      <p class="sub">从各品牌系统改用现在名称开始收录。</p>
      <div class="grid">${list.map(b => {
        const ready = versionCount(b) > 0;
        return btn(`#/${b.id}`, b.name, `${b.system}｜${b.note}`, ready ? "" : "制作中", !ready);
      }).join("")}</div>`;
  }

  // 第二层：国行 / 国际（只有一个地区时直接跳过）
  async function pageBrand(bid) {
    const b = (await brands()).find(x => x.id === bid);
    if (!b) return notFound();
    if (b.regions.length === 1) { location.replace(`#/${bid}/${b.regions[0].id}`); return; }
    setCrumbs([{ text: b.name }]);
    app.innerHTML = `<h1>${esc(b.name)}</h1>
      <p class="sub">你的手机是国行版还是国际版？</p>
      <div class="grid">${b.regions.map(r => {
        const ready = r.versions.some(v => v.status === "ready");
        return btn(`#/${bid}/${r.id}`, r.name, "", ready ? "" : "制作中", !ready);
      }).join("")}</div>
      ${devButton(b)}`;
  }

  function devButton(b) {
    if (!b.dev) return "";
    return `<h2>其他</h2><div class="grid">${btn(`#/${b.id}/dev`, "开发者模式说明", "怎么打开开发者选项、这个品牌特有的设置")}</div>`;
  }

  // 开发者模式说明页：品牌专属内容 + 各品牌通用内容
  async function pageDev(bid) {
    const b = (await brands()).find(x => x.id === bid);
    if (!b || !b.dev) return notFound();
    if (!versionCache[b.dev]) versionCache[b.dev] = await getJSON(b.dev);
    if (!versionCache.common) versionCache.common = await getJSON("data/dev-common.json");
    if (!versionCache.options) versionCache.options = await getJSON("data/dev-options.json");
    const d = versionCache[b.dev];
    const c = versionCache.common;
    const o = versionCache.options;
    setCrumbs([{ text: b.name, href: `#/${bid}` }, { text: "开发者模式" }]);
    const items = list => list.map(i => `<div class="feat">
      <div class="n">${esc(i.name)}</div>
      <div class="d">${esc(i.desc)}</div>
      ${i.warn ? `<div class="note">⚠ ${esc(i.warn)}</div>` : ""}</div>`).join("");
    const secs = list => list.map(s => `<h2>${esc(s.title)}</h2>${items(s.items)}`).join("");
    const sources = [...(d.sources || []), ...(c.sources || [])];
    app.innerHTML = `<h1>${esc(d.title)}</h1>
      <p class="sub">适用系统：${esc(d.system)}。菜单名称可能因版本不同，以手机实际显示为准。</p>
      <h2>怎么打开</h2>
      <ol class="steps">${d.enable.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      ${d.enable_note ? `<div class="notice">${esc(d.enable_note)}</div>` : ""}
      ${secs(d.sections)}
      ${secs(c.sections)}
      ${allOptions(o, bid)}
      <h2>资料来源</h2>
      <ul class="src">${sources.map(s =>
        `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join("")}</ul>`;

    // 搜索：输入关键字时展开所有分类，只显示符合的选项
    const box = document.getElementById("optSearch");
    box.addEventListener("input", () => {
      const q = box.value.trim().toLowerCase();
      document.querySelectorAll("#allOpts details").forEach(det => {
        let shown = 0;
        det.querySelectorAll(".opt").forEach(el => {
          const hit = !q || el.dataset.k.includes(q);
          el.style.display = hit ? "" : "none";
          if (hit) shown++;
        });
        det.style.display = shown ? "" : "none";
        det.open = !!q;
      });
    });
  }

  function allOptions(o, bid) {
    const total = o.categories.reduce((n, c) => n + c.options.length, 0);
    const legend = Object.entries(o.levels).map(([k, v]) =>
      `<span class="lv lv-${k}">${esc(v)}</span>`).join(" ");
    return `<h2>全部开发者选项（${total} 项）</h2>
      <p class="sub">${esc(o.note)}</p>
      <div class="legend">${legend}</div>
      <input id="optSearch" class="search" type="search" placeholder="搜索选项，例如：动画、蓝牙、USB">
      <div id="allOpts" class="models">${o.categories.map(cat => `<details>
        <summary>${esc(cat.title)}（${cat.options.length} 项）</summary>
        ${cat.options.map(x => `<div class="opt" data-k="${esc((x.name + " " + x.en + " " + x.desc + " " + Object.values(x.alias || {}).join(" ")).toLowerCase())}">
          <div class="n">${esc(x.name)} <span class="lv lv-${x.level}">${esc(o.levels[x.level])}</span>${(x.seen || []).includes(bid) ? ` <span class="lv lv-seen">${esc((o.seen_labels || {})[bid] || "实测有")}</span>` : ""}</div>
          ${x.alias && x.alias[bid] ? `<div class="en">这个品牌显示为：${esc(x.alias[bid])}</div>` : ""}
          <div class="en">${esc(x.en)}</div>
          <div class="d">${esc(x.desc)}</div>
          ${x.tip ? `<div class="note">${esc(x.tip)}</div>` : ""}
        </div>`).join("")}
      </details>`).join("")}</div>`;
  }

  // 第三层：系统版本（系统名称 + 安卓版本一起显示）
  async function pageRegion(bid, rid) {
    const b = (await brands()).find(x => x.id === bid);
    const r = b && b.regions.find(x => x.id === rid);
    if (!r) return notFound();
    const parts = [{ text: b.name, href: b.regions.length > 1 ? `#/${bid}` : null }, { text: r.name }];
    setCrumbs(parts);
    app.innerHTML = `<h1>选择系统版本</h1>
      <p class="sub">在手机的「设置 → 关于手机」可以看到系统版本。</p>
      <div class="grid">${r.versions.map(v => {
        const ready = v.status === "ready";
        return btn(`#/${bid}/${rid}/${v.id}`, `${v.name}（Android ${v.android}）`,
          `${v.year} 年推出`, ready ? "" : "制作中", !ready);
      }).join("")}</div>
      ${b.regions.length === 1 ? devButton(b) : ""}`;
  }

  // 第四层：内容
  async function pageVersion(bid, rid, vid) {
    const b = (await brands()).find(x => x.id === bid);
    const r = b && b.regions.find(x => x.id === rid);
    const v = r && r.versions.find(x => x.id === vid);
    if (!v || v.status !== "ready") return notFound();
    if (!versionCache[v.file]) versionCache[v.file] = await getJSON(v.file);
    const d = versionCache[v.file];
    setCrumbs([
      { text: b.name, href: b.regions.length > 1 ? `#/${bid}` : null },
      { text: r.name, href: `#/${bid}/${rid}` },
      { text: v.name }
    ]);

    const key = `model:${bid}:${rid}:${vid}`;
    const saved = store(key);
    const groups = d.series.map(s => {
      const ms = d.models.filter(m => m.series === s.id);
      if (!ms.length) return "";
      return `<optgroup label="${esc(s.name)}">${ms.map(m =>
        `<option value="${esc(m.name)}"${m.name === saved ? " selected" : ""}>${esc(m.name)}</option>`
      ).join("")}</optgroup>`;
    }).join("");

    app.innerHTML = `<h1>${esc(d.title)}</h1>
      <p class="sub">Android ${d.android}｜${esc(d.released)}｜${esc(d.summary)}</p>
      <div class="picker">
        <label for="model">选择你的手机</label>
        <select id="model"><option value="">全部机型（不筛选）</option>${groups}</select>
        <div class="r" id="modelInfo"></div>
      </div>
      ${d.status_note ? `<div class="notice">${esc(d.status_note)}</div>` : ""}
      <div id="sections"></div>
      <h2>可升级机型</h2>
      <p class="sub">${esc(d.upgrade_note || "")}</p>
      <div class="models">${modelsByMonth(d)}</div>
      <h2>资料来源</h2>
      <ul class="src">${(d.sources || []).map(s =>
        `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join("")}</ul>`;

    const sel = document.getElementById("model");
    const render = () => {
      store(key, sel.value || null);
      const m = d.models.find(x => x.name === sel.value);
      document.getElementById("modelInfo").textContent = m
        ? `${m.name}：${m.upgrade === "预装" ? "出厂预装此版本" : "计划于 " + when(m.upgrade) + "升级"}`
        : "选好机型后，不支持的功能会变灰。";
      document.getElementById("sections").innerHTML = d.sections.map(sec =>
        `<h2>${esc(sec.title)}</h2>` + sec.features.map(f => featureCard(f, m)).join("")
      ).join("");
    };
    sel.addEventListener("change", render);
    render();
  }

  // "2025-11" → "2025 年 11 月"；"2026-10 第二批公测" → "2026 年 10 月（第二批公测）"；其他原样显示
  function when(s) {
    const m = /^(\d{4})-(\d{2})\s*(.*)$/.exec(s || "");
    if (!m) return s === "预装" ? "出厂预装" : s;
    return `${m[1]} 年 ${parseInt(m[2], 10)} 月${m[3] ? `（${m[3]}）` : ""}`;
  }

  function supported(f, m) {
    if (!m || f.support === "all" || !f.support) return true;
    return Array.isArray(f.support) && f.support.includes(m.series);
  }

  function featureCard(f, m) {
    const ok = supported(f, m);
    return `<div class="feat${ok ? "" : " no"}">
      <div class="n">${esc(f.name)}</div>
      <div class="d">${esc(f.desc)}</div>
      <div class="p">设置路径：${f.path ? esc(f.path) : "待实测"}</div>
      ${f.note ? `<div class="note">${esc(f.note)}</div>` : ""}
    </div>`;
  }

  function modelsByMonth(d) {
    const order = [];
    const by = {};
    d.models.forEach(m => {
      if (!by[m.upgrade]) { by[m.upgrade] = []; order.push(m.upgrade); }
      by[m.upgrade].push(m.name);
    });
    return order.map(k => `<details><summary>${esc(when(k))}（${by[k].length} 款）</summary>
      <ul>${by[k].map(n => `<li>${esc(n)}</li>`).join("")}</ul></details>`).join("");
  }

  function notFound() {
    setCrumbs([]);
    app.innerHTML = `<h1>找不到这一页</h1><p class="sub">这个内容可能还在制作中。</p>${btn("#/", "回到首页")}`;
  }

  async function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    try {
      if (parts.length === 0) await pageHome();
      else if (parts.length === 1) await pageBrand(parts[0]);
      else if (parts.length === 2 && parts[1] === "dev") await pageDev(parts[0]);
      else if (parts.length === 2) await pageRegion(parts[0], parts[1]);
      else await pageVersion(parts[0], parts[1], parts[2]);
    } catch (e) {
      app.innerHTML = `<div class="notice">${esc(e.message)}</div>`;
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);
  route();
})();
