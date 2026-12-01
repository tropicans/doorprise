// Elements
const stageEl = document.querySelector(".stage");
const prizeBodyLeft = document.getElementById("prize-body-left");
const prizeBodyRight = document.getElementById("prize-body-right");
const startBtn = document.getElementById("start-btn");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const modeBtn = document.getElementById("mode-btn");
const pauseBtn = document.getElementById("pause-btn");
const soundBtn = document.getElementById("sound-btn");
const ratioBtn = document.getElementById("ratio-btn");
const participantCountEl = document.getElementById("participant-count");
const statusEl = document.getElementById("status");
const confettiCanvas = document.getElementById("confetti-canvas");

// State
const PAUSE_BETWEEN_DRAWS_MS = 300;
const RATIO_MODES = ["auto", "3:1", "16:9", "3:4"];
const RATIO_LABELS = { auto: "Auto", "3:1": "3:1", "16:9": "16:9", "3:4": "3:4" };
const RATIO_STORAGE_KEY = "doorprize_ratio";
let session = []; // [{ prize, winner }]
let phase = "idle"; // idle -> ready (list shown) -> drawing -> paused
let isPaused = false;
let soundEnabled = true;
let currentRatioMode = "auto";
let remainingParticipants = null;
let drawMode = "auto"; // "auto" | "vip"
let vipState = "idle"; // "idle" | "ready" | "spinning" | "stopping"
let vipActiveIndex = -1;
let vipSpinTimer = null;
let decoyPoolCache = ["Peserta Undian", "Kandidat", "Pemenang", "Doorprize"];

// ---------------------------------------------------------------------------
// Web Audio API Synthesizer (Zero-dependency SFX)
// ---------------------------------------------------------------------------
let audioCtx = null;
let masterGain = null;
let compressor = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      // Compressor to avoid harsh clipping / distortion at elevated gains
      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
      compressor.knee.setValueAtTime(30, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(12, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.25, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(1.0, audioCtx.currentTime);

      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function getAudioDestination() {
  return masterGain || (audioCtx ? audioCtx.destination : null);
}

function playTick() {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const dest = getAudioDestination();
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520 + Math.random() * 120, ctx.currentTime);
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(dest);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch (_) {}
}

function playTada() {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const dest = getAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.35, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.45);
    });
  } catch (_) {}
}

function playCelebration() {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioContext();
    const dest = getAudioDestination();
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const chords = [
      { delay: 0.0, freqs: [523.25, 659.25, 783.99], dur: 0.25 },
      { delay: 0.28, freqs: [587.33, 739.99, 880.0], dur: 0.25 },
      { delay: 0.56, freqs: [659.25, 830.61, 987.77], dur: 0.3 },
      { delay: 0.9, freqs: [783.99, 987.77, 1174.66, 1567.98], dur: 0.8 },
    ];
    chords.forEach((c) => {
      c.freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + c.delay);
        gain.gain.setValueAtTime(0.25, now + c.delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + c.delay + c.dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now + c.delay);
        osc.stop(now + c.delay + c.dur + 0.05);
      });
    });
  } catch (_) {}
}

// ---------------------------------------------------------------------------
// Confetti Particle Engine
// ---------------------------------------------------------------------------
let confettiAnimationId = null;
let particles = [];

function resizeConfettiCanvas() {
  if (!confettiCanvas) return;
  confettiCanvas.width = confettiCanvas.offsetWidth || 2304;
  confettiCanvas.height = confettiCanvas.offsetHeight || 768;
}
window.addEventListener("resize", resizeConfettiCanvas);
resizeConfettiCanvas();

function triggerConfetti() {
  resizeConfettiCanvas();
  const ctx = confettiCanvas.getContext("2d");
  const colors = ["#e8c94a", "#d8232a", "#3b82f6", "#10b981", "#ffffff", "#f59e0b"];
  particles = [];

  for (let i = 0; i < 160; i++) {
    particles.push({
      x: confettiCanvas.width * (0.15 + Math.random() * 0.7),
      y: confettiCanvas.height * 0.35 + Math.random() * 100,
      vx: (Math.random() - 0.5) * 16,
      vy: -Math.random() * 14 - 4,
      size: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 12,
      opacity: 1,
      gravity: 0.32,
      drag: 0.985,
    });
  }

  if (confettiAnimationId) cancelAnimationFrame(confettiAnimationId);

  function renderConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    let activeCount = 0;

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.rotation += p.vRot;
      p.opacity -= 0.006;

      if (p.opacity > 0 && p.y < confettiCanvas.height + 20) {
        activeCount++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    });

    if (activeCount > 0) {
      confettiAnimationId = requestAnimationFrame(renderConfetti);
    } else {
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  renderConfetti();
}

// ---------------------------------------------------------------------------
// Render Dual-Pane Rows
// ---------------------------------------------------------------------------
function renderRows(activeIndex) {
  prizeBodyLeft.innerHTML = "";
  prizeBodyRight.innerHTML = "";

  const total = session.length || 10;
  const splitIndex = Math.ceil(total / 2);

  session.forEach((item, i) => {
    const tr = document.createElement("tr");
    tr.dataset.index = i;
    if (item.winner) tr.classList.add("won");
    if (i === activeIndex && !item.winner) tr.classList.add("active");

    const prizeTd = document.createElement("td");
    prizeTd.className = "prize-name";
    prizeTd.textContent = `${i + 1}. ${item.prize}`;

    const winnerTd = document.createElement("td");
    winnerTd.className = "winner-name";
    winnerTd.textContent = item.winner || "?????";

    tr.appendChild(prizeTd);
    tr.appendChild(winnerTd);

    if (i < splitIndex) {
      prizeBodyLeft.appendChild(tr);
    } else {
      prizeBodyRight.appendChild(tr);
    }
  });
}

function setStatus(msg) {
  statusEl.textContent = msg;
}

function getInitialRatioMode() {
  try {
    const urlRatio = new URLSearchParams(window.location.search).get("ratio");
    if (urlRatio && RATIO_MODES.includes(urlRatio)) {
      return urlRatio;
    }
    const saved = localStorage.getItem(RATIO_STORAGE_KEY);
    if (saved && RATIO_MODES.includes(saved)) {
      return saved;
    }
  } catch (_) {}
  return "auto";
}

function applyRatioMode(mode) {
  currentRatioMode = RATIO_MODES.includes(mode) ? mode : "auto";
  if (stageEl) {
    stageEl.dataset.ratio = currentRatioMode;
  }
  if (ratioBtn) {
    ratioBtn.textContent = "🖥️ Layar: " + RATIO_LABELS[currentRatioMode];
  }
  requestAnimationFrame(() => resizeConfettiCanvas());
}

function updateParticipantCount(count) {
  remainingParticipants =
    typeof count === "number" && Number.isFinite(count) ? Math.max(0, count) : null;
  if (participantCountEl) {
    participantCountEl.textContent =
      remainingParticipants === null ? "Peserta: -" : "Peserta: " + remainingParticipants;
  }
}

async function fetchParticipantCount() {
  try {
    const res = await fetch("/api/participants/count");
    if (!res.ok) return;
    const data = await res.json();
    updateParticipantCount(data.count);
  } catch (_) {}
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Mode & VIP Roll Helpers
// ---------------------------------------------------------------------------
function getNextUndrawnIndex() {
  return session.findIndex((item) => !item.winner);
}

function getRemainingPrizeCount() {
  return session.filter((item) => !item.winner).length;
}

function mergeDecoysIntoCache(decoys) {
  if (!Array.isArray(decoys) || decoys.length === 0) return;
  const merged = [...decoys, ...decoyPoolCache];
  const unique = [];
  const seen = new Set();
  for (const name of merged) {
    if (typeof name !== "string") continue;
    const trimmed = name.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
    if (unique.length >= 40) break;
  }
  if (unique.length > 0) {
    decoyPoolCache = unique;
  }
}

function updateModeButtonUI() {
  if (!modeBtn) return;
  modeBtn.textContent = drawMode === "vip" ? "Mode: VIP" : "Mode: Otomatis";
  modeBtn.className = drawMode === "vip" ? "btn btn-vip" : "btn btn-outline";
  modeBtn.disabled =
    phase === "drawing" || vipState === "spinning" || vipState === "stopping";
}

function prepareVipReadyState() {
  vipActiveIndex = getNextUndrawnIndex();
  if (vipActiveIndex === -1) {
    phase = "idle";
    vipState = "idle";
    renderRows(-1);
    startBtn.textContent = "Sesi Baru";
    startBtn.className = "btn btn-primary";
    setStatus(
      "🎉 Sesi selesai! Semua " +
        session.length +
        " doorprize telah sukses diundi."
    );
    triggerConfetti();
    playCelebration();
    updateModeButtonUI();
    return;
  }

  phase = "ready";
  vipState = "ready";
  renderRows(vipActiveIndex);
  startBtn.textContent = "▶ Mulai Putar";
  startBtn.className = "btn btn-primary";
  setStatus(
    "Siap undi (" +
      (vipActiveIndex + 1) +
      "/" +
      session.length +
      "): " +
      session[vipActiveIndex].prize +
      ' — Tekan "Mulai Putar"'
  );
  updateModeButtonUI();
}

function startVipSpin() {
  if (vipState !== "ready" || vipActiveIndex < 0) return;
  vipState = "spinning";
  phase = "drawing";
  updateModeButtonUI();

  startBtn.textContent = "⏹ Stop!";
  startBtn.className = "btn btn-danger";
  setStatus(
    `Berputar (${vipActiveIndex + 1}/${session.length}): ${session[vipActiveIndex].prize} — Tekan "Stop!" untuk berhenti`
  );

  const row = document.querySelector(`tr[data-index="${vipActiveIndex}"]`);
  const winnerTd = row ? row.querySelector(".winner-name") : null;
  if (winnerTd) winnerTd.classList.add("spinning");

  let tickIndex = 0;
  function spinTick() {
    if (vipState !== "spinning" && vipState !== "stopping") return;
    if (winnerTd) {
      winnerTd.textContent = decoyPoolCache[tickIndex % decoyPoolCache.length];
    }
    playTick();
    tickIndex += 1;
    vipSpinTimer = setTimeout(spinTick, 55);
  }
  spinTick();
}

async function stopVipSpin() {
  if (vipState !== "spinning") return;
  vipState = "stopping";
  startBtn.disabled = true;
  updateModeButtonUI();
  setStatus("Menghentikan putaran & mencatat pemenang...");

  const idx = vipActiveIndex;
  const row = document.querySelector(`tr[data-index="${idx}"]`);
  const winnerTd = row ? row.querySelector(".winner-name") : null;

  try {
    const drawRes = await fetch("/api/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doorprize: session[idx].prize,
        prizeRow: session[idx].prizeRow,
      }),
    });
    const drawData = await drawRes.json();
    if (!drawRes.ok) throw new Error(drawData.error || "Gagal mengundi");

    if (vipSpinTimer) {
      clearTimeout(vipSpinTimer);
      vipSpinTimer = null;
    }

    mergeDecoysIntoCache(drawData.decoys);
    if (typeof drawData.remaining === "number") {
      updateParticipantCount(drawData.remaining);
    }

    await animateReveal(winnerTd, drawData.decoys, drawData.winner);

    session[idx].winner = drawData.winner;
    renderRows(idx + 1);

    playTada();
    const wonRow = document.querySelector(`tr[data-index="${idx}"]`);
    if (wonRow) {
      wonRow.classList.add("won-burst");
    }

    startBtn.disabled = false;
    prepareVipReadyState();
  } catch (err) {
    if (vipSpinTimer) {
      clearTimeout(vipSpinTimer);
      vipSpinTimer = null;
    }
    if (winnerTd) winnerTd.classList.remove("spinning");
    vipState = "ready";
    phase = "ready";
    startBtn.disabled = false;
    startBtn.textContent = "▶ Mulai Putar";
    startBtn.className = "btn btn-primary";
    updateModeButtonUI();
    setStatus("Error: " + err.message + " — Tekan \"Mulai Putar\" untuk mengulang.");
  }
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
startBtn.addEventListener("click", async () => {
  getAudioContext();
  if (phase === "idle") {
    await loadPrizeList();
  } else if (drawMode === "vip") {
    if (vipState === "ready") {
      startVipSpin();
    } else if (vipState === "spinning") {
      await stopVipSpin();
    }
  } else if (drawMode === "auto" && phase === "ready") {
    await runDraws();
  }
});

async function loadPrizeList() {
  startBtn.disabled = true;
  setStatus("Mengambil daftar doorprize dari sheet PUTAR...");

  try {
    const res = await fetch("/api/session/start");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memulai sesi");

    const items = Array.isArray(data.prizeItems)
      ? data.prizeItems
      : (data.prizes || []).map((name) => ({ row: null, name }));
    session = items.map((item) => ({
      prize: item.name,
      prizeRow: item.row ?? null,
      winner: null,
    }));
    fetchParticipantCount();

    if (drawMode === "vip") {
      prepareVipReadyState();
    } else {
      renderRows(-1);
      phase = "ready";
      vipState = "idle";
      startBtn.textContent = "Mulai Undian";
      startBtn.className = "btn btn-primary";
      setStatus(`${session.length} doorprize siap diundi. Klik "Mulai Undian" (atau Spasi) untuk mulai.`);
      updateModeButtonUI();
    }
  } catch (err) {
    setStatus(`Error: ${err.message}`);
  } finally {
    startBtn.disabled = false;
  }
}

function togglePause() {
  if (phase !== "drawing" && phase !== "paused") return;
  isPaused = !isPaused;
  if (isPaused) {
    phase = "paused";
    pauseBtn.textContent = "▶️ Lanjut";
    pauseBtn.className = "btn btn-warning";
    setStatus("⏸️ Undian dijeda. Klik \"Lanjut\" (atau tekan P/Spasi) untuk melanjutkan.");
  } else {
    phase = "drawing";
    pauseBtn.textContent = "⏸️ Jeda";
    pauseBtn.className = "btn btn-outline";
  }
  updateModeButtonUI();
}

async function runDraws() {
  startBtn.disabled = true;
  pauseBtn.style.display = "inline-flex";
  pauseBtn.textContent = "⏸️ Jeda";
  pauseBtn.className = "btn btn-outline";
  isPaused = false;
  phase = "drawing";
  updateModeButtonUI();

  try {
    for (let i = 0; i < session.length; i++) {
      if (session[i].winner) continue;

      // Check if paused before starting this item
      if (isPaused) {
        setStatus(`⏸️ Undian dijeda (${i}/${session.length} selesai). Klik "Lanjut" (atau tekan P/Spasi) untuk meneruskan.`);
        while (isPaused) {
          await sleep(100);
        }
        if (drawMode !== "auto") return;
      }

      renderRows(i);
      setStatus(`Mengundi (${i + 1}/${session.length}): ${session[i].prize} ...`);

      const row = document.querySelector(`tr[data-index="${i}"]`);
      const winnerTd = row ? row.querySelector(".winner-name") : null;
      if (winnerTd) winnerTd.classList.add("spinning");

      const drawRes = await fetch("/api/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doorprize: session[i].prize,
          prizeRow: session[i].prizeRow,
        }),
      });
      const drawData = await drawRes.json();
      if (!drawRes.ok) throw new Error(drawData.error || "Gagal mengundi");
      mergeDecoysIntoCache(drawData.decoys);
      if (typeof drawData.remaining === "number") {
        updateParticipantCount(drawData.remaining);
      }

      await animateReveal(winnerTd, drawData.decoys, drawData.winner);

      session[i].winner = drawData.winner;
      renderRows(i + 1);

      // Play Tada chime & burst animation
      playTada();
      const wonRow = document.querySelector(`tr[data-index="${i}"]`);
      if (wonRow) {
        wonRow.classList.add("won-burst");
      }

      // Check if paused after revealing item
      if (isPaused) {
        setStatus(`⏸️ Undian dijeda (${i + 1}/${session.length} selesai). Klik "Lanjut" (atau tekan P/Spasi) untuk meneruskan.`);
        while (isPaused) {
          await sleep(100);
        }
        if (drawMode !== "auto") return;
      }

      if (i < session.length - 1) {
        await sleep(PAUSE_BETWEEN_DRAWS_MS);
      }
    }

    setStatus(`🎉 Sesi selesai! Semua ${session.length} doorprize telah sukses diundi.`);
    phase = "idle";
    startBtn.textContent = "Sesi Baru";

    // Grand Celebration
    triggerConfetti();
    playCelebration();
  } catch (err) {
    setStatus(`Error: ${err.message}`);
    phase = "idle";
    startBtn.textContent = "Ulangi Undian";
  } finally {
    startBtn.disabled = false;
    pauseBtn.style.display = "none";
    isPaused = false;
    updateModeButtonUI();
  }
}

function animateReveal(cell, decoys, finalName) {
  return new Promise((resolve) => {
    const pool = decoys && decoys.length ? decoys : [finalName];
    const totalTicks = 16;
    let delay = 45;
    let i = 0;

    function tick() {
      if (i >= totalTicks) {
        if (cell) {
          cell.textContent = finalName;
          cell.classList.remove("spinning");
        }
        resolve();
        return;
      }
      if (cell) cell.textContent = pool[i % pool.length];
      playTick();
      i += 1;
      delay += 12; // gradual deceleration
      setTimeout(tick, delay);
    }
    tick();
  });
}

// ---------------------------------------------------------------------------
// Controls & Presenter Keyboard Shortcuts
// ---------------------------------------------------------------------------
if (modeBtn) {
  modeBtn.addEventListener("click", () => {
    if (
      phase === "drawing" ||
      vipState === "spinning" ||
      vipState === "stopping"
    ) {
      return;
    }
    drawMode = drawMode === "auto" ? "vip" : "auto";

    if (phase === "paused") {
      isPaused = false;
      pauseBtn.style.display = "none";
      prepareVipReadyState();
    } else if (phase === "ready") {
      if (drawMode === "vip") {
        prepareVipReadyState();
      } else {
        vipState = "idle";
        renderRows(-1);
        startBtn.textContent = "Mulai Undian";
        startBtn.className = "btn btn-primary";
        setStatus(
          `${getRemainingPrizeCount()} doorprize siap diundi. Klik "Mulai Undian" (atau Spasi) untuk mulai.`
        );
      }
    }

    updateModeButtonUI();
  });
}

pauseBtn.addEventListener("click", () => {
  togglePause();
});

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? "🔊 Suara: ON" : "🔇 Suara: OFF";
  if (soundEnabled) playTick();
});

if (ratioBtn) {
  ratioBtn.addEventListener("click", () => {
    const nextIndex = (RATIO_MODES.indexOf(currentRatioMode) + 1) % RATIO_MODES.length;
    const nextMode = RATIO_MODES[nextIndex];
    try {
      localStorage.setItem(RATIO_STORAGE_KEY, nextMode);
    } catch (_) {}
    applyRatioMode(nextMode);
  });
}

fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
    fullscreenBtn.textContent = "Keluar Layar Penuh";
  } else {
    document.exitFullscreen();
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenBtn.textContent = document.fullscreenElement
    ? "Keluar Layar Penuh"
    : "Layar Penuh";
  resizeConfettiCanvas();
});

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  const isPresenterTrigger =
    e.code === "Space" ||
    e.code === "Enter" ||
    e.code === "ArrowRight" ||
    e.code === "PageDown";
  if (isPresenterTrigger) {
    e.preventDefault();
    if (drawMode === "vip") {
      if (vipState === "spinning" && !startBtn.disabled) {
        startBtn.click();
      } else if ((phase === "idle" || vipState === "ready") && !startBtn.disabled) {
        startBtn.click();
      }
    } else {
      if (phase === "drawing" || phase === "paused") {
        togglePause();
      } else if (!startBtn.disabled) {
        startBtn.click();
      }
    }
  } else if (e.key === "p" || e.key === "P") {
    e.preventDefault();
    if (phase === "drawing" || phase === "paused") {
      togglePause();
    }
  } else if (e.key === "f" || e.key === "F") {
    e.preventDefault();
    fullscreenBtn.click();
  } else if (e.key === "m" || e.key === "M") {
    e.preventDefault();
    soundBtn.click();
  }
});

// Initial Placeholder Render & Startup Sync
applyRatioMode(getInitialRatioMode());
fetchParticipantCount();
session = Array.from({ length: 10 }, (_, i) => ({
  prize: `Doorprize ${i + 1}`,
  winner: null,
}));
renderRows(-1);
