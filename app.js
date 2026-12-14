"use strict";

const scope = [
  ["Seções da landing", 5, 1.5],
  ["Animações personalizadas", 0, 1],
  ["Formulários", 0, 1.5],
  ["Integrações externas", 0, 2],
];
const money = new Intl.NumberFormat("pt-BR", {style: "currency", currency: "BRL"});
const decimal = new Intl.NumberFormat("pt-BR", {maximumFractionDigits: 2});
const storageKey = "conectae-orcamentos-v1";

// Cálculo em centavos; margem em décimos de ponto percentual (inteiros).
function validMargin(m) {
  if (typeof m !== "number" || !Number.isFinite(m) || m < 0 || m > 99.9) return false;
  const tenths = m * 10;
  return Math.abs(tenths - Math.round(tenths)) < 1e-6; // tolera ruído de ponto flutuante
}

function estimate(items, rate, extra, margin) {
  if (!validMargin(margin)) throw new RangeError("Margem inválida: use 0 a 99,9 com no máximo uma casa decimal.");
  if (!Number.isFinite(rate) || rate < 0 || !Number.isFinite(extra) || extra < 0) throw new RangeError("Custo por hora e extras devem ser números finitos não negativos.");
  if (!Array.isArray(items) || items.some((i) => !Number.isFinite(i.quantity) || !Number.isFinite(i.hours) || i.quantity < 0 || i.hours < 0)) throw new RangeError("Itens inválidos.");
  const hours = Math.round(items.reduce((t, i) => t + i.quantity * i.hours, 0) * 1000) / 1000;
  const costCents = Math.round(hours * rate * 100) + Math.round(extra * 100);
  const marginTenths = Math.round(margin * 10);
  const priceCents = Math.ceil(costCents * 1000 / (1000 - marginTenths));
  const out = {hours, cost: costCents / 100, price: priceCents / 100};
  if (!Number.isFinite(out.hours) || !Number.isFinite(out.cost) || !Number.isFinite(out.price)) throw new RangeError("Resultado não finito.");
  return out;
}

if (typeof module !== "undefined") module.exports = {estimate, validMargin};
if (typeof document !== "undefined") boot();

function boot() {
  const $ = (id) => document.getElementById(id);
  const form = $("budget"), status = $("status"), proposal = $("proposal"), histStatus = $("hist-status");
  let current = null, history = [], dirty = false;

  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(data)) history = data;
  } catch {
    histStatus.textContent = "O histórico local não pôde ser carregado.";
  }

  scope.forEach(([label, quantity, hours], index) => {
    const row = document.createElement("div");
    row.className = "item";
    row.innerHTML = '<span class="name"></span><input type="number" inputmode="numeric" min="0" max="100" step="1"><input type="number" inputmode="decimal" min="0" max="1000" step=".25">';
    row.firstChild.textContent = label;
    const [q, h] = row.querySelectorAll("input");
    q.name = "qty" + index; q.value = quantity;
    h.name = "hours" + index; h.value = hours;
    q.setAttribute("aria-label", "Quantidade: " + label);
    h.setAttribute("aria-label", "Horas por unidade: " + label);
    $("items").append(row);
  });

  /* ---------- navegação ---------- */
  function route() {
    const hist = location.hash === "#historico";
    $("view-simular").hidden = hist;
    $("view-historico").hidden = !hist;
    $("tab-simular").toggleAttribute("aria-current", !hist);
    $("tab-historico").toggleAttribute("aria-current", hist);
    if (!hist) $("tab-simular").setAttribute("aria-current", "page");
    else $("tab-historico").setAttribute("aria-current", "page");
  }
  addEventListener("hashchange", () => { route(); $("conteudo").focus({preventScroll: true}); });
  route();

  /* ---------- armazenamento ---------- */
  function persist(next, el) {
    history = next; // mantém na tela mesmo se a gravação falhar
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      if (histStatus.textContent.startsWith("Não foi possível gravar")) histStatus.textContent = "";
      return true;
    } catch {
      const m = "Não foi possível gravar neste navegador. Os dados continuam na tela, mas NÃO foram salvos. Tente novamente.";
      (el || histStatus).textContent = m;
      histStatus.textContent = m;
      return false;
    }
  }

  /* ---------- cálculo ---------- */
  function setStale(stale) {
    $("stale").hidden = !stale;
    $("copy").disabled = $("save").disabled = stale || !current;
    if (!stale && current && history.some((h) => h.id === current.id)) $("save").disabled = true;
  }

  form.addEventListener("input", (e) => {
    const fe = e.target.nextElementSibling;
    if (fe && fe.classList.contains("fe")) { fe.remove(); e.target.removeAttribute("aria-invalid"); e.target.removeAttribute("aria-describedby"); }
    if (!current) return;
    setStale(true);
    status.textContent = "O formulário mudou. Calcule novamente para copiar ou salvar.";
  });

  function validate() {
    const errors = [], bad = [], msgs = new Map();
    const f = form.elements;
    const fail = (el, msg) => { errors.push(msg); bad.push(el); msgs.set(el, msg); };
    const project = f.project.value.trim();
    if (!project) fail(f.project, "Informe o nome do projeto.");
    const items = scope.map(([label], i) => {
      const q = f["qty" + i].valueAsNumber, h = f["hours" + i].valueAsNumber;
      if (!Number.isInteger(q) || q < 0 || q > 100) fail(f["qty" + i], "Quantidade de " + label + ": use um inteiro de 0 a 100.");
      if (!Number.isFinite(h) || h < 0 || h > 1000) fail(f["hours" + i], "Horas por unidade de " + label + ": use um número de 0 a 1000.");
      return {label, quantity: q, hours: h};
    });
    const rate = f.rate.valueAsNumber, extra = f.extra.valueAsNumber, margin = f.margin.valueAsNumber;
    if (!Number.isFinite(rate) || rate <= 0 || rate > 100000) fail(f.rate, "Custo por hora: informe um valor maior que zero.");
    if (!Number.isFinite(extra) || extra < 0 || extra > 1000000) fail(f.extra, "Gastos extras: informe zero ou mais.");
    if (!validMargin(margin)) fail(f.margin, "Margem: use de 0 a 99,9, com no máximo uma casa decimal.");
    if (!bad.length && !(items.reduce((t, i) => t + i.quantity * i.hours, 0) > 0)) {
      errors.push("O esforço total precisa ser maior que zero: preencha ao menos um item com quantidade e horas.");
      bad.push(f.qty0);
    }
    return {errors, bad, msgs, project, items, rate, extra, margin};
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const v = validate();
    form.querySelectorAll(".fe").forEach((n) => n.remove());
    for (const el of form.elements) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); }
    const box = $("errors");
    if (v.errors.length) {
      v.bad.forEach((el) => {
        el.setAttribute("aria-invalid", "true");
        if (el.closest(".item")) return;
        const s = document.createElement("span");
        s.className = "msg err fe"; s.id = "fe-" + el.name; s.textContent = v.msgs.get(el);
        el.after(s); el.setAttribute("aria-describedby", s.id);
      });
      if (current) setStale(true);
      box.innerHTML = "<strong>Corrija antes de calcular:</strong><ul></ul>";
      v.errors.forEach((m) => { const li = document.createElement("li"); li.textContent = m; box.lastChild.append(li); });
      box.hidden = false;
      box.focus();
      return;
    }
    box.hidden = true;
    let r;
    try { r = estimate(v.items, v.rate, v.extra, v.margin); }
    catch (err) {
      box.textContent = "Não foi possível calcular: " + err.message;
      box.hidden = false; box.focus();
      if (current) setStale(true);
      return;
    }
    current = {id: crypto.randomUUID(), project: v.project, items: v.items, hours: r.hours, cost: r.cost, price: r.price};
    $("hours").textContent = decimal.format(r.hours) + " h";
    $("cost").textContent = money.format(r.cost);
    $("price").textContent = money.format(r.price);
    const lines = v.items.filter((i) => i.quantity > 0).map((i) => "- " + i.quantity + " × " + i.label);
    proposal.value = ["Oi! Segue o orçamento de " + v.project + ".", "", "Escopo:", ...lines, "", "Investimento: " + money.format(r.price) + " (antes de taxas e impostos)."].join("\n");
    $("empty").hidden = true;
    $("result").hidden = false;
    setStale(false);
    $("save").disabled = false;
    status.textContent = "Orçamento calculado: " + money.format(r.price) + ".";
  });

  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(proposal.value);
      status.textContent = "Proposta copiada.";
    } catch {
      proposal.focus(); proposal.select();
      status.textContent = "Não foi possível copiar sozinho. O texto está selecionado: use Ctrl+C (ou toque e segure) para copiar.";
    }
  });

  $("save").addEventListener("click", () => {
    if (!current) return;
    const exists = history.some((h) => h.id === current.id);
    const ok = persist(exists ? history : [current, ...history], status);
    if (ok) {
      $("save").disabled = true;
      status.textContent = "Orçamento salvo no histórico deste navegador.";
      drawHistory();
    } else drawHistory();
  });

  /* ---------- histórico ---------- */
  const valid = (e) => e && typeof e.project === "string" && Number.isFinite(e.hours) && Number.isFinite(e.price);

  function drawHistory() {
    const box = $("history");
    box.replaceChildren();
    const list = history.filter(valid);
    $("count").textContent = "";
    if (!list.length) { box.textContent = "Nenhum orçamento salvo ainda."; return; }
    const table = document.createElement("table");
    table.innerHTML = "<thead><tr><th>Projeto</th><th>Preço sugerido</th><th>Horas estimadas</th><th>Horas reais</th><th>Ação</th></tr></thead><tbody></tbody>";
    for (const entry of list) {
      const tr = document.createElement("tr");
      const cells = [["Projeto", entry.project], ["Preço sugerido", money.format(entry.price)], ["Horas estimadas", decimal.format(entry.hours) + " h"]];
      for (const [label, text] of cells) {
        const td = document.createElement("td");
        td.dataset.label = label; td.textContent = text;
        if (label === "Projeto") td.style.fontWeight = "650";
        tr.append(td);
      }
      const td = document.createElement("td");
      td.dataset.label = "Horas reais";
      const td2 = document.createElement("td");
      td2.dataset.label = "Ação"; td2.className = "act";
      const input = document.createElement("input");
      Object.assign(input, {type: "number", min: "0.01", max: "100000", step: "any", inputMode: "decimal", placeholder: "Ex.: 16"});
      input.value = entry.actual ?? "";
      input.setAttribute("aria-label", "Horas reais de " + entry.project);
      const button = document.createElement("button");
      button.type = "button";
      const had = Number.isFinite(entry.actual);
      button.textContent = had ? "Atualizar horas" : "Salvar horas";
      const msg = document.createElement("span");
      msg.className = "msg"; msg.setAttribute("role", "status");
      const sync = () => { button.disabled = !(input.valueAsNumber > 0); };
      input.addEventListener("input", () => { sync(); input.removeAttribute("aria-invalid"); msg.textContent = ""; msg.className = "msg"; });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); button.click(); } });
      button.addEventListener("click", () => {
        const n = input.valueAsNumber;
        if (!Number.isFinite(n) || n <= 0 || n > 100000) {
          input.setAttribute("aria-invalid", "true");
          msg.className = "msg err"; msg.textContent = "Informe horas reais maiores que zero.";
          return;
        }
        const ok = persist(history.map((h) => h.id === entry.id ? {...h, actual: n} : h), msg);
        msg.className = ok ? "msg ok" : "msg err";
        if (ok) { msg.textContent = "Horas salvas."; entry.actual = n; button.textContent = "Atualizar horas"; }
      });
      sync();
      td.append(input, msg);
      td2.append(button);
      tr.append(td, td2);
      table.tBodies[0].append(tr);
    }
    box.append(table);
    $("count").textContent = list.length + (list.length === 1 ? " orçamento salvo" : " orçamentos salvos");
  }
  drawHistory();

  /* ---------- PWA ---------- */
  let deferred = null;
  const standalone = () => (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true);
  const iPhone = /iPhone|iPod/.test(navigator.userAgent);
  // Orientação manual só no iPhone, em aba, sem botão nativo e fora do modo instalado.
  const syncInstallUi = () => {
    if (standalone()) $("install").hidden = true;
    $("ios-help").hidden = !(iPhone && !standalone() && $("install").hidden);
    if ($("ios-help").hidden) $("ios-help").open = false;
  };
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; $("install").hidden = standalone(); syncInstallUi(); });
  $("install").addEventListener("click", async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null; $("install").hidden = true; syncInstallUi();
  });
  addEventListener("appinstalled", () => { $("install").hidden = true; syncInstallUi(); });
  matchMedia("(display-mode: standalone)").addEventListener?.("change", syncInstallUi);
  syncInstallUi();

  const secure = location.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if ("serviceWorker" in navigator && secure) {
    let reloading = false;
    navigator.serviceWorker.register("sw.js", {scope: "./"}).then((reg) => {
      const offer = (worker) => { $("update").hidden = false; $("update-btn").onclick = () => worker.postMessage("SKIP_WAITING"); };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w && w.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) offer(w);
        });
      });
    }).catch(() => {});
    // Só recarrega após o clique em "Atualizar agora".
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || $("update").hidden) return;
      reloading = true; location.reload();
    });
  }
}
