// Helpers
const pad = (n) => String(n).padStart(2, "0");
const toHMS = (s) => {
  const h = Math.floor(s / 3600);
  s %= 3600;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${pad(h)} : ${pad(m)} : ${pad(sec)}`;
};

// Elements
const hh = document.getElementById("hh");
const mm = document.getElementById("mm");
const ss = document.getElementById("ss");
const addBtn = document.getElementById("add");
const list = document.getElementById("list");
const emptyMsg = document.getElementById("empty");
const tpl = document.getElementById("timer-template");

// State
let idSeq = 0;
const timers = new Map(); // id -> state

function sanitizeNumber(v) {
  v = (v || "").toString().replace(/[^0-9]/g, "");
  return v ? parseInt(v, 10) : 0;
}

function validateInputs() {
  const H = Math.min(99, sanitizeNumber(hh.value));
  const M = Math.min(59, sanitizeNumber(mm.value));
  const S = Math.min(59, sanitizeNumber(ss.value));
  hh.value = H ? pad(H) : "";
  mm.value = M ? pad(M) : "";
  ss.value = S ? pad(S) : "";
  const total = H * 3600 + M * 60 + S;
  [hh, mm, ss].forEach((el) => el.classList.remove("error"));
  if (!total) {
    [hh, mm, ss].forEach((el) => el.classList.add("error"));
    return null;
  }
  return total;
}

function updateEmpty() {
  emptyMsg.style.display = list.children.length ? "none" : "block";
}

// WebAudio alarm
function startAlarm(state) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  state.audioCtx = ctx;
  let playing = false;
  const playBeep = () => {
    playing = true;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    o.type = "sine";
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    o.start();
    setTimeout(() => {
      try {
        o.stop();
      } catch {}
      playing = false;
    }, 200);
  };
  playBeep();
  state.beepInterval = setInterval(() => {
    if (!playing) playBeep();
  }, 600);
}
function stopAlarm(state) {
  if (state.beepInterval) clearInterval(state.beepInterval);
  if (state.audioCtx) {
    try {
      state.audioCtx.close();
    } catch {}
  }
}

function createTimer(totalSeconds) {
  const id = ++idSeq;
  const node = tpl.content.firstElementChild.cloneNode(true);
  const timeEl = node.querySelector(".time");
  const delBtn = node.querySelector(".del");
  timeEl.textContent = toHMS(totalSeconds);
  list.appendChild(node);
  updateEmpty();

  const state = {
    id,
    node,
    timeEl,
    remaining: totalSeconds,
    interval: null,
    ended: false,
    beepInterval: null,
    audioCtx: null,
  };
  timers.set(id, state);

  function tick() {
    state.remaining -= 1;
    if (state.remaining <= 0) {
      clearInterval(state.interval);
      state.ended = true;
      node.classList.add("ended");
      const msg = document.createElement("div");
      msg.className = "msg";
      msg.textContent = "Timer Is Up !";
      node.insertBefore(msg, node.firstChild);

      const stopBtn = document.createElement("button");
      stopBtn.className = "btn";
      stopBtn.textContent = "Stop";
      stopBtn.addEventListener("click", () => {
        stopAlarm(state);
        node.remove();
        timers.delete(id);
        updateEmpty();
      });
      node.querySelector(".actions").innerHTML = "";
      node.querySelector(".actions").appendChild(stopBtn);

      startAlarm(state);
    } else {
      timeEl.textContent = toHMS(state.remaining);
    }
  }

  state.interval = setInterval(tick, 1000);

  delBtn.addEventListener("click", () => {
    clearInterval(state.interval);
    stopAlarm(state);
    node.remove();
    timers.delete(id);
    updateEmpty();
  });

  return state;
}

addBtn.addEventListener("click", () => {
  const total = validateInputs();
  if (total == null) return;
  createTimer(total);
});

[hh, mm, ss].forEach((el) => {
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addBtn.click();
  });
});

[hh, mm, ss].forEach((el) => {
  el.addEventListener("input", () => {
    el.value = el.value.replace(/[^0-9]/g, "").slice(0, 2);
  });
});
