(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const key = "cassiopeia.room.v1";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const data = {history: [], phone: "", day: false};
  try {
    const stored = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(stored?.history)) {
      data.history = stored.history.filter(x =>
        typeof x?.label === "string" && Number.isFinite(Date.parse(x?.date))).slice(0, 40);
      data.day = stored.day === true;
      data.phone = typeof stored.phone === "string" ? stored.phone : "";
    }
  } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  function status(text) { $("status").textContent = text; }
  function renderHistory() {
    const list = $("history");
    list.replaceChildren();
    for (const x of data.history.slice(0, 8)) {
      const li = document.createElement("li");
      const label = document.createElement("span");
      const time = document.createElement("time");
      label.textContent = x.label;
      time.dateTime = x.date;
      time.textContent = new Date(x.date).toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
      li.append(label, time);
      list.append(li);
    }
    if (!list.children.length) {
      const li = document.createElement("li");
      li.textContent = "No moments yet. Say hello.";
      list.append(li);
    }
  }
  function log(label) {
    data.history.unshift({label, date: new Date().toISOString()});
    data.history = data.history.slice(0, 40);
    save();
    renderHistory();
  }
  function lighting() {
    document.body.classList.toggle("day", data.day);
    $("day").setAttribute("aria-pressed", String(data.day));
    $("day").firstElementChild.textContent = data.day ? "☀" : "☾";
  }
  lighting();
  $("day").onclick = () => { data.day = !data.day; lighting(); save(); };
  $("phone").value = data.phone;
  $("phone").addEventListener("change", () => { data.phone = $("phone").value.trim(); save(); });
  renderHistory();

  // Sprite row, frames, frame ms, status, GLB clip, once, journal, accent.
  const states = {
    idle:[0,6,170,"Floating","idle",false],
    float:[0,6,170,"Floating","idle",false,"Floated with Cassi","☁"],
    pet:[3,4,180,"Hello!","curious",true,"Petted Cassi","♡"],
    wave:[3,4,185,"Waving","wave",true,"Waved hello","✦"],
    play:[4,5,115,"Jumping","jump",true,"Played together","✧"],
    rest:[6,6,220,"Resting","waiting",false,"Settled down","☾"],
    walk:[1,8,125,"Walking in place","walk",false,"Went walking",""],
    run:[1,8,83,"Running in place","run",false,"Went running",""],
    twirl:[4,5,115,"Twirl","twirl",true,"Twirl","✧"],
    look:[9,8,180,"Looking around","look_around",true,"Looked around",""],
    curious:[9,8,180,"Curious","curious",true,"Got curious",""],
    thinking:[7,6,190,"Thinking","thinking",true,"Thought for a moment",""],
    ponder:[7,6,190,"Pondering","ponder",true,"Pondered",""],
    giggle:[3,4,140,"Giggling","giggle",true,"Shared a giggle","♡"],
    sleepy_yawn:[6,6,220,"Yawning","sleepy_yawn",true,"A sleepy yawn","☾"],
    bashful:[3,4,240,"Bashful","bashful",true,"A bashful moment","♡"],
    excited:[4,5,100,"Excited","excited",true,"Got excited","✧"],
    sad:[5,8,200,"A little sad","sad",true,"A quiet moment",""],
    review:[8,6,200,"Reviewing","review",true,"Reviewed together",""]
  };
  // Time the sprite and static-pose fallbacks to the original 24 fps clips.
  const frames = {wave:41, jump:31, curious:33, thinking:37, sad:41, look_around:51,
    review:41, twirl:60, ponder:84, giggle:52, sleepy_yawn:72, bashful:60, excited:56};
  let timer, returnTimer, last = "idle", modelReady = false;
  const actions = document.querySelectorAll("[data-action]");
  function clearPlayback() {
    clearInterval(timer);
    clearTimeout(returnTimer);
  }
  function draw(row, col) {
    $("sprite").style.backgroundPosition = (col/7*100) + "% " + (row/10*100) + "%";
  }
  function selectState(name) {
    last = name;
    $("state").textContent = states[name][3];
    for (const button of actions) {
      const selected = button.dataset.action === (name === "idle" ? "float" : name);
      button.classList.toggle("active-action", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
  }
  function fallback() {
    clearPlayback();
    if (document.hidden) return;
    const [row, count, speed, , clip, once] = states[last];
    if (!modelReady) {
      let frame = 0;
      draw(row, 0);
      if (!reduce.matches) {
        timer = setInterval(() => { frame = (frame + 1) % count; draw(row, frame); }, speed);
      }
    }
    if (once && (!modelReady || reduce.matches)) {
      returnTimer = setTimeout(() => animate("idle"), 1000 * frames[clip] / 24);
    }
  }
  function animate(name, user = false) {
    const s = states[name];
    if (!s) return;
    selectState(name);
    $("fx").classList.remove("pop");
    document.dispatchEvent(new CustomEvent("cassi:action", {
      detail: {action: name, clip: s[4], once: s[5], user}
    }));
    fallback();
  }
  function action(name) {
    const s = states[name];
    if (!s) return;
    animate(name, true);
    if (s[6]) log(s[6]);
    if (s[7] && !reduce.matches) {
      const fx = $("fx");
      fx.textContent = s[7];
      void fx.offsetWidth;
      fx.classList.add("pop");
    }
  }
  // Only the controls above dispatch user gestures. A simulation expression
  // never logs a human interaction, starts audio or queues another motion.
  document.addEventListener("cassi:express", ({detail}) => {
    if (Object.hasOwn(states, detail)) animate(detail);
  });
  $("pet").onclick = $("model").onclick = () => action("pet");
  $("model").onkeydown = e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) action("pet");
    }
  };
  for (const button of actions) button.onclick = () => action(button.dataset.action);
  let lastLook = 0;
  $("stage").addEventListener("pointerenter", e => {
    if (e.pointerType === "mouse" && !reduce.matches && document.body.dataset.life !== "paused"
        && (last === "idle" || last === "float")
        && Date.now() - lastLook > 4000) {
      lastLook = Date.now();
      animate("look");
    }
  });
  function medium(ready) {
    modelReady = ready;
    $("model").hidden = !ready;
    $("pet").hidden = ready;
    $("medium").textContent = ready ? "3D model" : "Sprite fallback";
    fallback();
  }
  document.addEventListener("cassi:model-ready", () => medium(true));
  document.addEventListener("cassi:model-failed", () => medium(false));
  document.addEventListener("cassi:motion-idle", () => { if (modelReady) selectState("idle"); });
  reduce.addEventListener("change", () => animate("idle"));
  document.addEventListener("visibilitychange", () => animate("idle"));
  window.addEventListener("pagehide", clearPlayback);
  window.addEventListener("pageshow", e => { if (e.persisted) animate("idle"); });
  animate("idle");

  function message() {
    const note = $("note").value.trim();
    if (note) return note;
    status("Write a note first.");
    $("note").focus();
    return null;
  }
  $("copy").onclick = async () => {
    const t = message();
    if (!t) return;
    try {
      await navigator.clipboard.writeText(t);
      status("Copied. Paste into your Cassi chat.");
    } catch {
      $("note").select();
      status("Select and copy the note, then open your Cassi chat.");
    }
  };
  $("sms").onclick = () => {
    const t = message();
    if (!t) return;
    const p = $("phone").value.trim();
    if (!/^\+?[0-9 ()-]{7,24}$/.test(p) || p.replace(/\D/g, "").length < 7) {
      status("Add Cassi's valid texting number first.");
      $("phone").focus();
      return;
    }
    const target = p.replace(/[^+0-9]/g, "");
    data.phone = p;
    save();
    const separator = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? "&" : "?";
    location.href = "sms:" + target + separator + "body=" + encodeURIComponent(t);
    status("Messages draft opened. Tap Send there to deliver.");
  };
  $("clear").onclick = () => {
    data.history = [];
    save();
    renderHistory();
    status("Local activity history cleared.");
  };
})();
