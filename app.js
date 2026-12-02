const STORAGE_KEY = "dnd-concentration-manager-v1";
const factors = { rounds: 1, minutes: 10, hours: 600, days: 14400 };
const $ = (id) => document.getElementById(id);

let state = loadState();
let deferredInstallPrompt = null;
let toastTimer;

function defaultState() { return { round: 0, nextId: 1, spells: [], endedExpanded: true }; }
function loadState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.spells)) return { ...defaultState(), ...parsed };
  } catch (_) {}
  return defaultState();
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { showToast("Could not save on this device."); }
}
function showToast(message) {
  const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function roundsFor(value, unit) { return Math.max(1, Math.ceil(Number(value) * factors[unit])); }
function formatRounds(n) {
  if (n === 1) return "1 round";
  return `${n.toLocaleString()} rounds`;
}
function renderDots(spell) {
  // Show individual indicators for typical spell durations; use a progress bar for very long durations.
  if (spell.rounds <= 120) {
    const dots = document.createElement("div"); dots.className = "dot-wrap";
    for (let i = 0; i < spell.rounds; i++) {
      const dot = document.createElement("span");
      dot.className = `dot${i < spell.elapsed ? " lit" : ""}`;
      dot.setAttribute("aria-label", `Round ${i + 1}${i < spell.elapsed ? " elapsed" : " remaining"}`);
      dots.append(dot);
    }
    return dots;
  }
  const wrap = document.createElement("div");
  wrap.innerHTML = `<div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, spell.elapsed / spell.rounds * 100)}%"></div></div>`;
  return wrap;
}
function makeCard(spell, ended = false) {
  const card = document.createElement("article");
  card.className = `spell-card${ended ? " ended-card" : ""}`;
  const top = document.createElement("div"); top.className = "spell-top";
  const title = document.createElement("div"); title.className = "spell-name"; title.textContent = spell.name;
  const status = document.createElement("span");
  status.className = `status${ended ? (spell.elapsed >= spell.rounds ? " expired" : " manual") : ""}`;
  status.textContent = ended ? (spell.elapsed >= spell.rounds ? "DURATION EXPIRED" : "ENDED") : "CONCENTRATING";
  top.append(title, status); card.append(top);

  const meta = document.createElement("div"); meta.className = "progress-meta";
  const left = document.createElement("span"); left.textContent = `Round ${spell.elapsed.toLocaleString()} / ${spell.rounds.toLocaleString()}`;
  const right = document.createElement("strong");
  right.textContent = ended && spell.elapsed < spell.rounds ? "Manually ended" : `${Math.max(0, spell.rounds - spell.elapsed).toLocaleString()} left`;
  meta.append(left, right); card.append(meta, renderDots(spell));

  const actions = document.createElement("div"); actions.className = "card-actions";
  if (!ended) {
    const end = document.createElement("button"); end.className = "small-button end"; end.textContent = "End spell";
    end.addEventListener("click", () => {
      const target = state.spells.find(s => s.id === spell.id);
      if (target && !target.ended) { target.ended = true; target.endReason = "manual"; saveState(); render(); showToast(`${target.name} ended.`); }
    });
    actions.append(end);
  } else {
    const remove = document.createElement("button"); remove.className = "small-button"; remove.textContent = "Remove";
    remove.addEventListener("click", () => { state.spells = state.spells.filter(s => s.id !== spell.id); saveState(); render(); });
    actions.append(remove);
  }
  card.append(actions);
  return card;
}
function render() {
  const active = state.spells.filter(s => !s.ended);
  const ended = state.spells.filter(s => s.ended);
  $("roundNumber").textContent = state.round.toLocaleString();
  $("activeCount").textContent = active.length;
  $("endedCount").textContent = ended.length;
  $("activePill").textContent = `${active.length} ACTIVE`;
  $("nextRoundBtn").disabled = active.length === 0;
  $("resetBtn").disabled = state.spells.length === 0;

  const activeHost = $("activeSpells"); activeHost.replaceChildren();
  if (!active.length) {
    const empty = document.createElement("div"); empty.className = "empty-state";
    empty.innerHTML = '<div class="empty-icon">⌛</div><h3>No active spells yet</h3><p>Add a spell above to start tracking its duration.</p>';
    activeHost.append(empty);
  } else active.forEach(s => activeHost.append(makeCard(s)));

  $("endedPanel").hidden = ended.length === 0;
  $("endedHeadingCount").textContent = `(${ended.length})`;
  $("endedPanel").classList.toggle("collapsed", !state.endedExpanded);
  $("endedToggle").setAttribute("aria-expanded", String(state.endedExpanded));
  $("endedChevron").textContent = state.endedExpanded ? "⌃" : "⌄";
  const endedHost = $("endedSpells"); endedHost.replaceChildren();
  ended.forEach(s => endedHost.append(makeCard(s, true)));
}
function updateHint() {
  const value = Number($("duration").value);
  const unit = $("unit").value;
  if (!Number.isFinite(value) || value <= 0) { $("durationHint").textContent = "Enter a duration greater than zero."; return; }
  const rounds = roundsFor(value, unit);
  const seconds = rounds * 6;
  $("durationHint").textContent = `${value} ${unit} = ${formatRounds(rounds)} (${seconds.toLocaleString()} seconds of combat)`;
}
$("spellForm").addEventListener("submit", event => {
  event.preventDefault();
  const name = $("spellName").value.trim();
  const value = Number($("duration").value);
  const unit = $("unit").value;
  if (!name || !Number.isFinite(value) || value <= 0) return;
  const rounds = roundsFor(value, unit);
  state.spells.push({ id: state.nextId++, name, rounds, elapsed: 0, ended: false, durationValue: value, durationUnit: unit });
  $("spellName").value = "";
  saveState(); render(); updateHint();
  showToast(`${name} added — ${formatRounds(rounds)}.`);
});
$("duration").addEventListener("input", updateHint);
$("unit").addEventListener("change", updateHint);
$("nextRoundBtn").addEventListener("click", () => {
  const active = state.spells.filter(s => !s.ended);
  if (!active.length) return;
  state.round++;
  for (const spell of active) {
    spell.elapsed = Math.min(spell.rounds, spell.elapsed + 1);
    if (spell.elapsed >= spell.rounds) { spell.ended = true; spell.endReason = "duration"; }
  }
  saveState(); render();
  const expiredNow = state.spells.filter(s => s.ended && s.elapsed === s.rounds && s.elapsed > 0 && s.expiredNoticeRound !== state.round);
  expiredNow.forEach(s => s.expiredNoticeRound = state.round);
  saveState();
  if (expiredNow.length) showToast(expiredNow.map(s => `${s.name} ended`).join(" · "));
  else showToast(`Round ${state.round} complete.`);
  render();
});
$("endedToggle").addEventListener("click", () => { state.endedExpanded = !state.endedExpanded; saveState(); render(); });
$("resetBtn").addEventListener("click", () => {
  if (!confirm("End and remove every tracked spell and reset the combat round?")) return;
  state = defaultState(); saveState(); render(); showToast("Encounter reset.");
});
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); deferredInstallPrompt = event; $("installBtn").hidden = false;
});
$("installBtn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) { showToast("On iPhone, use Share → Add to Home Screen in Safari."); return; }
  deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; $("installBtn").hidden = true;
});
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
render(); updateHint();
