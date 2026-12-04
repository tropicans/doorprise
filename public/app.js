// Elements
const stageEl = document.querySelector(".stage");
const prizeBodyLeft = document.getElementById("prize-body-left");
const prizeBodyRight = document.getElementById("prize-body-right");
const startBtn = document.getElementById("start-btn");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const stageModeBtn = document.getElementById("stage-mode-btn");
const openDisplayBtn = document.getElementById("open-display-btn");
const modeBtn = document.getElementById("mode-btn");
const vipRecapBtn = document.getElementById("vip-recap-btn");
const resetBtn = document.getElementById("reset-btn");
const pauseBtn = document.getElementById("pause-btn");
const soundBtn = document.getElementById("sound-btn");
const volumeSlider = document.getElementById("volume-slider");
const ratioBtn = document.getElementById("ratio-btn");
const statusEl = document.getElementById("status");
const statusBadgeEl = document.getElementById("status-badge");
const emptyStateEl = document.getElementById("empty-state");
const columnsWrapEl = document.getElementById("columns-wrap");
const vipStageEl = document.getElementById("vip-stage");
const vipCounterEl = document.getElementById("vip-counter");
const vipPrizeNameEl = document.getElementById("vip-prize-name");
const vipWinnerBoxEl = document.getElementById("vip-winner-box");
const vipWinnerTextEl = document.getElementById("vip-winner-text");
const vipWinnerNikEl = document.getElementById("vip-winner-nik");
const vipWinnerLockBadgeEl = document.getElementById("vip-winner-lock-badge");
const vipRedrawBtn = document.getElementById("vip-redraw-btn");
const vipInputRowEl = document.getElementById("vip-input-row");
const vipCustomInputEl = document.getElementById("vip-custom-input");
const vipCustomBtn = document.getElementById("vip-custom-btn");
const confettiCanvas = document.getElementById("confetti-canvas");
const confirmModalEl = document.getElementById("confirm-modal");
const confirmTitleEl = document.getElementById("confirm-title");
const confirmMessageEl = document.getElementById("confirm-message");
const confirmCancelBtn = document.getElementById("confirm-cancel-btn");
const confirmOkBtn = document.getElementById("confirm-ok-btn");
const pinModalEl = document.getElementById("pin-modal");
const pinFormEl = document.getElementById("pin-form");
const pinInputEl = document.getElementById("pin-input");
const pinErrorEl = document.getElementById("pin-error");
const pinSubmitBtn = document.getElementById("pin-submit-btn");

// State
const PAUSE_BETWEEN_DRAWS_MS = 100;
const RATIO_MODES = ["auto", "3:1", "16:9", "4:3"];
const RATIO_LABELS = { auto: "Auto", "3:1": "3:1", "16:9": "16:9", "4:3": "4:3" };
const RATIO_STORAGE_KEY = "doorprize_ratio";
const SOUND_ENABLED_STORAGE_KEY = "doorprize_sound_enabled";
const SOUND_VOLUME_STORAGE_KEY = "doorprize_sound_volume";
const STAGE_MODE_STORAGE_KEY = "doorprize_stage_mode";
const ADMIN_TOKEN_STORAGE_KEY = "doorprize_admin_token";
const SESSION_STORAGE_KEY = "doorprize_session_state";
let session = []; // [{ prize, winner }]
let phase = "idle"; // idle -> ready (list shown) -> drawing -> paused
let isPaused = false;
let soundEnabled = true;
let soundVolume = 1.0;
let stageMode = false;
let latestWinnerIndex = -1;
let adminToken = "";
let pinRequired = false;
let currentRatioMode = "auto";
let remainingParticipants = null;
let drawMode = "auto"; // "auto" | "vip"
let sessionMode = null; // "auto" | "vip" | null
let vipState = "idle"; // "idle" | "ready" | "spinning" | "stopping" | "revealed"
let vipActiveIndex = -1;
const isDisplayMode = new URLSearchParams(window.location.search).get("display") === "1";
let vipSpinTimer = null;
let decoyPoolCache = [];
let celebrateCounter = 0;
let activeSpinIndex = -1;
let activeSpinName = "";
let isSpinning = false;
let isStopping = false;
let currentStatusText = 'Tekan Spasi atau klik "Muat Daftar Hadiah" untuk memulai.';
let currentStatusState = "idle";
let syncThrottleTimer = null;
let lastSyncSentAt = 0;
let hasReceivedInitialDisplayState = false;
let lastCelebrateCounter = 0;

// ---------------------------------------------------------------------------
// Web Audio API Synthesizer (Zero-dependency SFX)
// ---------------------------------------------------------------------------
let audioCtx = null;
let masterGain = null;
let compressor = null;

const MASTER_GAIN_MAX = 1.8;

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      // Peak limiter to prevent harsh clipping while preserving loud stage headroom
      compressor = audioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-4, audioCtx.currentTime);
      compressor.knee.setValueAtTime(12, audioCtx.currentTime);
      compressor.ratio.setValueAtTime(8, audioCtx.currentTime);
      compressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
      compressor.release.setValueAtTime(0.15, audioCtx.currentTime);

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(
        soundEnabled ? soundVolume * MASTER_GAIN_MAX : 0,
        audioCtx.currentTime
      );

      masterGain.connect(compressor);
      compressor.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function applyAudioSettings() {
  if (soundBtn) {
    soundBtn.textContent = soundEnabled ? "Suara: ON" : "Suara: OFF";
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
  }
  if (volumeSlider) {
    volumeSlider.value = String(Math.round(soundVolume * 100));
    volumeSlider.disabled = !soundEnabled;
  }
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(
      soundEnabled ? soundVolume * MASTER_GAIN_MAX : 0,
      audioCtx.currentTime,
      0.015
    );
  }
}

function restoreAudioPreferences() {
  try {
    const savedEnabled = localStorage.getItem(SOUND_ENABLED_STORAGE_KEY);
    if (savedEnabled === "false") soundEnabled = false;
    else if (savedEnabled === "true") soundEnabled = true;

    const savedVolume = parseFloat(localStorage.getItem(SOUND_VOLUME_STORAGE_KEY));
    if (Number.isFinite(savedVolume)) {
      soundVolume = Math.min(1, Math.max(0, savedVolume));
    }
  } catch (_) {}
  applyAudioSettings();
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
    gain.gain.setValueAtTime(0.38, ctx.currentTime);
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
      gain.gain.linearRampToValueAtTime(0.45, now + i * 0.06 + 0.02);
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
      { delay: 0.0, bass: 130.81, freqs: [523.25, 659.25, 783.99], dur: 0.28 },
      { delay: 0.26, bass: 146.83, freqs: [587.33, 739.99, 880.0], dur: 0.28 },
      { delay: 0.52, bass: 164.81, freqs: [659.25, 830.61, 987.77], dur: 0.32 },
      { delay: 0.84, bass: 196.0, freqs: [783.99, 987.77, 1174.66, 1567.98], dur: 0.95 },
    ];
    chords.forEach((c) => {
      // Warm sine bass root for stage PA presence
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = "sine";
      bassOsc.frequency.setValueAtTime(c.bass, now + c.delay);
      bassGain.gain.setValueAtTime(0.001, now + c.delay);
      bassGain.gain.linearRampToValueAtTime(0.32, now + c.delay + 0.025);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + c.delay + c.dur);
      bassOsc.connect(bassGain);
      bassGain.connect(dest);
      bassOsc.start(now + c.delay);
      bassOsc.stop(now + c.delay + c.dur + 0.05);

      // Triangle fanfare harmony with loud stage presence and clean peak limiting
      const voiceGainPeak = 0.26 / Math.sqrt(c.freqs.length / 3);
      c.freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const voiceStart = now + c.delay + idx * 0.02;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, voiceStart);
        gain.gain.setValueAtTime(0.001, voiceStart);
        gain.gain.linearRampToValueAtTime(voiceGainPeak, voiceStart + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + c.delay + c.dur);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(voiceStart);
        osc.stop(now + c.delay + c.dur + 0.05);
      });
    });
  } catch (_) {}
}

// ---------------------------------------------------------------------------
// Confetti Particle Engine (HiDPI-aware)
// ---------------------------------------------------------------------------
let confettiAnimationId = null;
let particles = [];
let confettiLogicalW = 2304;
let confettiLogicalH = 768;
let confettiDpr = 1;

function resizeConfettiCanvas() {
  if (!confettiCanvas) return;
  confettiDpr = Math.min(window.devicePixelRatio || 1, 2);
  confettiLogicalW = confettiCanvas.offsetWidth || 2304;
  confettiLogicalH = confettiCanvas.offsetHeight || 768;
  const targetW = Math.round(confettiLogicalW * confettiDpr);
  const targetH = Math.round(confettiLogicalH * confettiDpr);
  if (confettiCanvas.width !== targetW) confettiCanvas.width = targetW;
  if (confettiCanvas.height !== targetH) confettiCanvas.height = targetH;
}
window.addEventListener("resize", resizeConfettiCanvas);
resizeConfettiCanvas();

function triggerConfetti() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  resizeConfettiCanvas();
  const ctx = confettiCanvas.getContext("2d");
  const colors = ["#e8c94a", "#d8232a", "#3b82f6", "#10b981", "#ffffff", "#f59e0b"];
  particles = [];

  for (let i = 0; i < 160; i++) {
    particles.push({
      x: confettiLogicalW * (0.15 + Math.random() * 0.7),
      y: confettiLogicalH * 0.35 + Math.random() * 100,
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
    ctx.setTransform(confettiDpr, 0, 0, confettiDpr, 0, 0);
    ctx.clearRect(0, 0, confettiLogicalW, confettiLogicalH);
    let activeCount = 0;

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.rotation += p.vRot;
      p.opacity -= 0.006;

      if (p.opacity > 0 && p.y < confettiLogicalH + 20) {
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
      ctx.clearRect(0, 0, confettiLogicalW, confettiLogicalH);
    }
  }

  renderConfetti();
}

// ---------------------------------------------------------------------------
// Render Dual-Pane Rows
// ---------------------------------------------------------------------------
function renderVipStage() {
  if (!vipStageEl) return false;
  const isVipMode = drawMode === "vip";
  const hasActiveSlot =
    session.length > 0 &&
    vipActiveIndex >= 0 &&
    vipActiveIndex < session.length;

  if (!isVipMode || (session.length > 0 && !hasActiveSlot)) {
    vipStageEl.hidden = true;
    return false;
  }

  if (emptyStateEl) emptyStateEl.hidden = true;
  if (columnsWrapEl) columnsWrapEl.hidden = true;
  vipStageEl.hidden = false;

  if (session.length === 0) {
    if (vipCounterEl) vipCounterEl.textContent = "0 / 0";
    if (vipPrizeNameEl) vipPrizeNameEl.textContent = "Hadiah VIP (Isi On-the-Spot)";
    if (vipWinnerTextEl) {
      vipWinnerTextEl.classList.remove("spinning");
      vipWinnerTextEl.textContent = "?????";
      vipWinnerTextEl.classList.add("is-pending");
    }
    if (vipWinnerNikEl) {
      vipWinnerNikEl.hidden = true;
      vipWinnerNikEl.textContent = "";
    }
    if (vipWinnerBoxEl) {
      vipWinnerBoxEl.classList.remove("is-spinning", "is-revealed");
    }
    if (vipWinnerLockBadgeEl) vipWinnerLockBadgeEl.hidden = true;
    if (vipRedrawBtn) vipRedrawBtn.hidden = true;
    if (vipInputRowEl) vipInputRowEl.hidden = false;
    return true;
  }

  const currentItem = session[vipActiveIndex];
  const isSpinningNow = vipState === "spinning" || vipState === "stopping";
  const isRevealed = Boolean(currentItem.winner) && !isSpinningNow;

  if (vipCounterEl) {
    vipCounterEl.textContent = `${vipActiveIndex + 1} / ${session.length}`;
  }
  if (vipPrizeNameEl) {
    vipPrizeNameEl.textContent = currentItem.prize;
  }
  if (vipWinnerTextEl && !isSpinningNow) {
    vipWinnerTextEl.classList.remove("spinning");
    if (currentItem.winner) {
      vipWinnerTextEl.textContent = currentItem.winner;
      vipWinnerTextEl.classList.remove("is-pending");
    } else {
      vipWinnerTextEl.textContent = "?????";
      vipWinnerTextEl.classList.add("is-pending");
    }
  }
  if (vipWinnerNikEl && !isSpinningNow) {
    if (isRevealed && currentItem.winnerNik) {
      vipWinnerNikEl.textContent = `NIK: ${currentItem.winnerNik}`;
      vipWinnerNikEl.hidden = false;
    } else {
      vipWinnerNikEl.hidden = true;
      vipWinnerNikEl.textContent = "";
    }
  }
  if (vipWinnerBoxEl) {
    vipWinnerBoxEl.classList.toggle("is-spinning", isSpinningNow);
    vipWinnerBoxEl.classList.toggle("is-revealed", isRevealed);
  }
  if (vipWinnerLockBadgeEl) {
    vipWinnerLockBadgeEl.hidden = !isRevealed;
  }
  if (vipRedrawBtn) {
    vipRedrawBtn.hidden = !isRevealed;
    vipRedrawBtn.setAttribute(
      "aria-label",
      currentItem.winner
        ? `Undi Ulang ${currentItem.prize} (gugurkan ${currentItem.winner})`
        : "Undi Ulang hadiah VIP ini"
    );
  }
  if (vipInputRowEl) {
    vipInputRowEl.hidden = isSpinningNow;
  }
  return true;
}

function renderRows(activeIndex) {
  prizeBodyLeft.innerHTML = "";
  prizeBodyRight.innerHTML = "";

  if (renderVipStage()) {
    return;
  }

  const isEmpty = session.length === 0;
  const isVipRecap = drawMode === "vip";
  if (emptyStateEl) emptyStateEl.hidden = !isEmpty;
  if (columnsWrapEl) {
    columnsWrapEl.hidden = isEmpty;
    columnsWrapEl.classList.toggle("is-single-col", isVipRecap);
  }
  if (isEmpty) return;

  const total = session.length;
  const splitIndex = Math.ceil(total / 2);

  session.forEach((item, i) => {
    const tr = document.createElement("tr");
    tr.dataset.index = i;
    if (item.winner) tr.classList.add("won");
    if (item.winner && i === latestWinnerIndex) tr.classList.add("is-latest-winner");
    if (i === activeIndex && !item.winner) tr.classList.add("active");

    const prizeTd = document.createElement("td");
    prizeTd.className = "prize-name";
    prizeTd.textContent = `${i + 1}. ${item.prize}`;

    const winnerTd = document.createElement("td");
    winnerTd.className = item.winner ? "winner-name" : "winner-name is-pending";
    if (item.winner) {
      const winnerCell = document.createElement("div");
      winnerCell.className = "winner-cell";

      const winnerIdentity = document.createElement("div");
      winnerIdentity.className = "winner-identity";

      const winnerSpan = document.createElement("span");
      winnerSpan.className = "winner-text";
      winnerSpan.textContent = item.winner;
      winnerIdentity.appendChild(winnerSpan);

      if (item.winnerNik) {
        const nikSpan = document.createElement("span");
        nikSpan.className = "winner-nik";
        nikSpan.textContent = `NIK: ${item.winnerNik}`;
        winnerIdentity.appendChild(nikSpan);
      }

      winnerCell.appendChild(winnerIdentity);

      if (
        phase !== "drawing" &&
        phase !== "paused" &&
        vipState !== "spinning" &&
        vipState !== "stopping"
      ) {
        const redrawButton = document.createElement("button");
        redrawButton.type = "button";
        redrawButton.className = "redraw-btn";
        redrawButton.title = "Undi Ulang (gugurkan pemenang lama & undi pengganti)";
        redrawButton.setAttribute("aria-label", `Undi Ulang ${item.prize} (gugurkan ${item.winner})`);
        redrawButton.textContent = "↻";
        redrawButton.addEventListener("click", (e) => {
          e.stopPropagation();
          redrawRow(i);
        });
        winnerCell.appendChild(redrawButton);
      }
      winnerTd.appendChild(winnerCell);
    } else {
      winnerTd.textContent = "?????";
    }

    tr.appendChild(prizeTd);
    tr.appendChild(winnerTd);

    if (isVipRecap || i < splitIndex) {
      prizeBodyLeft.appendChild(tr);
    } else {
      prizeBodyRight.appendChild(tr);
    }
  });
}

const STATE_BADGE_LABELS = {
  idle: "SIAP",
  loading: "MEMUAT",
  ready: "SIAP",
  drawing: "MENGUNDI",
  paused: "JEDA",
  complete: "SELESAI",
  error: "GALAT",
};

function buildDisplayPayload() {
  return {
    session: session.map((item) => ({
      prize: item.prize,
      prizeRow: item.prizeRow ?? null,
      nomorDp: item.nomorDp || "",
      winner: item.winner || null,
      winnerNik: item.winnerNik || null,
    })),
    phase,
    drawMode,
    sessionMode,
    vipState,
    vipActiveIndex,
    latestWinnerIndex,
    isSpinning,
    isStopping,
    activeSpinIndex,
    activeSpinName,
    celebrate: celebrateCounter,
    statusText: currentStatusText,
    statusState: currentStatusState,
    displayRatio: currentRatioMode,
    participantsCount: remainingParticipants,
  };
}

function sendDisplayStateNow() {
  lastSyncSentAt = Date.now();
  if (syncThrottleTimer) {
    clearTimeout(syncThrottleTimer);
    syncThrottleTimer = null;
  }
  apiFetch("/api/display/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildDisplayPayload()),
  }).catch(() => {});
}

function syncDisplayState({ immediate = false } = {}) {
  if (isDisplayMode) return;
  if (pinRequired && !adminToken) return;
  if (immediate) {
    sendDisplayStateNow();
    return;
  }
  const elapsed = Date.now() - lastSyncSentAt;
  if (elapsed >= 90 && !syncThrottleTimer) {
    sendDisplayStateNow();
    return;
  }
  if (!syncThrottleTimer) {
    syncThrottleTimer = setTimeout(() => {
      syncThrottleTimer = null;
      sendDisplayStateNow();
    }, Math.max(0, 90 - elapsed));
  }
}

function applyRemoteDisplayState(remote) {
  if (!remote || typeof remote !== "object") return;

  session = Array.isArray(remote.session) ? remote.session : [];
  phase = remote.phase || "idle";
  drawMode = remote.drawMode === "vip" ? "vip" : "auto";
  sessionMode = remote.sessionMode || null;
  vipState = remote.vipState || "idle";
  vipActiveIndex = Number.isInteger(remote.vipActiveIndex) ? remote.vipActiveIndex : -1;
  latestWinnerIndex = Number.isInteger(remote.latestWinnerIndex) ? remote.latestWinnerIndex : -1;

  applyRatioMode(remote.displayRatio || "auto");
  updateParticipantCount(remote.participantsCount ?? null);
  setStatus(remote.statusText || "", remote.statusState || "idle");

  const activeIdx =
    drawMode === "vip"
      ? vipActiveIndex
      : Number.isInteger(remote.activeSpinIndex)
      ? remote.activeSpinIndex
      : -1;
  renderRows(activeIdx);

  if (remote.isSpinning && Number.isInteger(remote.activeSpinIndex) && remote.activeSpinIndex >= 0 && drawMode !== "vip") {
    const row = document.querySelector(`tr[data-index="${remote.activeSpinIndex}"]`);
    const winnerTd = row ? row.querySelector(".winner-name") : null;
    if (winnerTd) {
      winnerTd.classList.remove("is-pending");
      winnerTd.classList.add("spinning");
      if (remote.activeSpinName) {
        const textEl = winnerTd.querySelector(".winner-text") || winnerTd;
        textEl.textContent = remote.activeSpinName;
      }
    }
  } else if (
    drawMode === "vip" &&
    (remote.isSpinning || remote.isStopping || vipState === "spinning" || vipState === "stopping")
  ) {
    if (vipWinnerBoxEl) {
      vipWinnerBoxEl.classList.remove("is-revealed");
      vipWinnerBoxEl.classList.add("is-spinning");
    }
    if (vipWinnerTextEl) {
      vipWinnerTextEl.classList.remove("is-pending");
      vipWinnerTextEl.classList.add("spinning");
      if (remote.activeSpinName) {
        vipWinnerTextEl.textContent = remote.activeSpinName;
      }
    }
  }

  const remoteCelebrate = Number.isInteger(remote.celebrate) ? remote.celebrate : 0;
  if (!hasReceivedInitialDisplayState) {
    hasReceivedInitialDisplayState = true;
    lastCelebrateCounter = remoteCelebrate;
  } else if (remoteCelebrate > lastCelebrateCounter) {
    lastCelebrateCounter = remoteCelebrate;
    if (drawMode !== "vip" && latestWinnerIndex >= 0) {
      const wonRow = document.querySelector(`tr[data-index="${latestWinnerIndex}"]`);
      if (wonRow) wonRow.classList.add("won-burst");
    }
    triggerConfetti();
  }
}

function connectDisplayStream() {
  if (!isDisplayMode || typeof EventSource !== "function") return;
  const es = new EventSource("/api/display/stream");
  es.addEventListener("state", (event) => {
    try {
      const remote = JSON.parse(event.data);
      applyRemoteDisplayState(remote);
    } catch (_) {}
  });
}

function setStatus(msg, state = "idle") {
  currentStatusText = msg;
  currentStatusState = state;
  statusEl.textContent = msg;
  if (stageEl) {
    stageEl.dataset.state = state;
  }
  if (statusBadgeEl) {
    statusBadgeEl.dataset.state = state;
    statusBadgeEl.textContent = STATE_BADGE_LABELS[state] || "SIAP";
  }
  syncDisplayState({ immediate: true });
}

function setStartButton(label, variantClass = "btn-primary") {
  if (!startBtn) return;
  startBtn.className = `btn ${variantClass}`;
  const labelEl = startBtn.querySelector(".btn-label");
  if (labelEl) {
    labelEl.textContent = label;
  } else {
    startBtn.textContent = label;
  }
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
    ratioBtn.textContent = "Layar: " + RATIO_LABELS[currentRatioMode];
  }
  requestAnimationFrame(() => resizeConfettiCanvas());
  syncDisplayState({ immediate: true });
}

function updateParticipantCount(count) {
  remainingParticipants =
    typeof count === "number" && Number.isFinite(count) ? Math.max(0, count) : null;
  syncDisplayState({ immediate: true });
}

async function fetchParticipantCount() {
  try {
    const res = await apiFetch("/api/participants/count");
    if (!res.ok) return;
    const data = await res.json();
    updateParticipantCount(data.count);
    mergeDecoysIntoCache(data.decoys);
  } catch (_) {}
}

function showPinModal(errorMsg = "") {
  if (!pinModalEl) return;
  pinModalEl.hidden = false;
  if (pinErrorEl) {
    pinErrorEl.textContent = errorMsg;
    pinErrorEl.hidden = !errorMsg;
  }
  if (pinInputEl) {
    pinInputEl.value = "";
    pinInputEl.focus();
  }
}

function hidePinModal() {
  if (!pinModalEl) return;
  pinModalEl.hidden = true;
  if (pinErrorEl) {
    pinErrorEl.textContent = "";
    pinErrorEl.hidden = true;
  }
}

async function apiFetch(url, options = {}) {
  let headers;
  if (typeof Headers !== "undefined") {
    headers = new Headers(options.headers || {});
    if (adminToken) {
      headers.set("x-admin-token", adminToken);
    }
  } else {
    headers = { ...(options.headers || {}) };
    if (adminToken) {
      headers["x-admin-token"] = adminToken;
    }
  }
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    adminToken = "";
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch (_) {}
    showPinModal("PIN diperlukan atau sesi berakhir. Silakan masukkan PIN.");
  }
  return res;
}

async function verifyPinAndUnlock(pinCandidate) {
  const res = await fetch("/api/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: pinCandidate }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: data.error || "PIN salah. Silakan coba lagi." };
  }
  adminToken = data.token || "";
  try {
    if (adminToken) sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, adminToken);
  } catch (_) {}
  hidePinModal();
  return { ok: true };
}

async function verifyExistingToken(tokenCandidate) {
  const res = await fetch("/api/auth/verify", {
    method: "POST",
    headers: { "x-admin-token": tokenCandidate },
  });
  if (!res.ok) return false;
  adminToken = tokenCandidate;
  hidePinModal();
  return true;
}

async function checkAuthStatus() {
  try {
    const res = await fetch("/api/auth/status");
    if (!res.ok) {
      fetchParticipantCount();
      return;
    }
    const data = await res.json();
    pinRequired = Boolean(data.pinRequired);
    if (!pinRequired) {
      hidePinModal();
      fetchParticipantCount();
      syncDisplayState({ immediate: true });
      return;
    }
    let savedToken = "";
    try {
      savedToken = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || "";
    } catch (_) {}
    if (savedToken && (await verifyExistingToken(savedToken))) {
      fetchParticipantCount();
      syncDisplayState({ immediate: true });
      return;
    }
    showPinModal();
  } catch (_) {
    fetchParticipantCount();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function openConfirmModal({ title = "Konfirmasi", message = "", confirmLabel = "Lanjutkan" }) {
  if (!confirmModalEl || !confirmCancelBtn || !confirmOkBtn) {
    return Promise.resolve(window.confirm(message));
  }
  return new Promise((resolve) => {
    const previouslyFocused = document.activeElement;
    if (confirmTitleEl) confirmTitleEl.textContent = title;
    if (confirmMessageEl) confirmMessageEl.textContent = message;
    confirmOkBtn.textContent = confirmLabel;
    confirmModalEl.hidden = false;

    function cleanup(result) {
      confirmModalEl.hidden = true;
      confirmCancelBtn.removeEventListener("click", onCancel);
      confirmOkBtn.removeEventListener("click", onConfirm);
      confirmModalEl.removeEventListener("click", onBackdrop);
      document.removeEventListener("keydown", onModalKeydown, true);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
      resolve(result);
    }

    function onCancel() {
      cleanup(false);
    }

    function onConfirm() {
      cleanup(true);
    }

    function onBackdrop(e) {
      if (e.target === confirmModalEl) cleanup(false);
    }

    function onModalKeydown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cleanup(false);
        return;
      }
      if (e.key === "Tab") {
        const focusables = [confirmCancelBtn, confirmOkBtn];
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        const nextIdx = e.shiftKey
          ? (idx <= 0 ? focusables.length - 1 : idx - 1)
          : (idx + 1) % focusables.length;
        focusables[nextIdx].focus();
      }
    }

    confirmCancelBtn.addEventListener("click", onCancel);
    confirmOkBtn.addEventListener("click", onConfirm);
    confirmModalEl.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onModalKeydown, true);
    confirmCancelBtn.focus();
  });
}

// ---------------------------------------------------------------------------
// Session Persistence (localStorage) & Reset / Redraw
// ---------------------------------------------------------------------------
function saveSessionState() {
  try {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        session,
        phase,
        drawMode,
        sessionMode,
        remainingParticipants,
        vipRecapActive: drawMode === "vip" && vipActiveIndex === -1,
      })
    );
  } catch (_) {}
}

function clearSessionState() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (_) {}
}

function updateResetButtonUI() {
  if (!resetBtn) return;
  const isBusy = phase === "drawing" || vipState === "spinning" || vipState === "stopping";
  const hasActiveOrCompletedSession =
    session.length > 0 && (phase !== "idle" || session.some((s) => s.winner));
  resetBtn.hidden = !(!isBusy && hasActiveOrCompletedSession);
}

function updateVipRecapButtonUI() {
  if (!vipRecapBtn) return;
  const isBusy = phase === "drawing" || vipState === "spinning" || vipState === "stopping";
  const isVipSessionComplete =
    drawMode === "vip" && session.length > 0 && getNextUndrawnIndex() === -1;
  vipRecapBtn.hidden = !(!isBusy && isVipSessionComplete);
  if (!vipRecapBtn.hidden) {
    const isRecapActive = vipActiveIndex === -1;
    vipRecapBtn.textContent = isRecapActive ? "Kembali ke Spotlight" : "Lihat Rekap VIP";
    vipRecapBtn.setAttribute("aria-pressed", isRecapActive ? "true" : "false");
    vipRecapBtn.className = isRecapActive ? "btn btn-vip" : "btn btn-outline";
  }
}

function toggleVipRecap() {
  if (
    drawMode !== "vip" ||
    session.length === 0 ||
    getNextUndrawnIndex() !== -1 ||
    phase === "drawing" ||
    vipState === "spinning" ||
    vipState === "stopping"
  ) {
    return;
  }
  if (vipActiveIndex === -1) {
    vipActiveIndex = session.length - 1;
    renderRows(vipActiveIndex);
    setStatus(
      `Sesi selesai. Semua ${session.length} doorprize VIP telah sukses diundi.`,
      "complete"
    );
  } else {
    vipActiveIndex = -1;
    renderRows(-1);
    setStatus(
      `Rekap pemenang VIP (${session.length} hadiah). Klik "Kembali ke Spotlight" untuk kembali ke tampilan VIP.`,
      "complete"
    );
  }
  updateVipRecapButtonUI();
  saveSessionState();
  syncDisplayState({ immediate: true });
}

function restoreSessionState() {
  let saved = null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (_) {
    saved = null;
  }

  const hasValidSession =
    saved &&
    Array.isArray(saved.session) &&
    saved.session.length > 0 &&
    (saved.phase === "ready" ||
      saved.phase === "paused" ||
      saved.phase === "drawing" ||
      saved.session.some((s) => s && s.winner));

  if (!hasValidSession) {
    session = [];
    renderRows(-1);
    updateResetButtonUI();
    updateVipRecapButtonUI();
    return;
  }

  session = saved.session.map((item) => ({
    prize: String((item && item.prize) || ""),
    prizeRow: Number.isInteger(item && item.prizeRow) ? item.prizeRow : null,
    nomorDp: item && item.nomorDp ? String(item.nomorDp) : "",
    winner: item && item.winner ? String(item.winner) : null,
    winnerNik: item && item.winnerNik ? String(item.winnerNik) : null,
  }));
  drawMode = saved.drawMode === "vip" ? "vip" : "auto";
  sessionMode =
    saved.sessionMode === "vip"
      ? "vip"
      : saved.sessionMode === "auto"
      ? "auto"
      : drawMode;
  if (typeof saved.remainingParticipants === "number") {
    updateParticipantCount(saved.remainingParticipants);
  }

  const undrawnCount = getRemainingPrizeCount();
  if (drawMode === "vip") {
    if (undrawnCount === 0) {
      phase = "idle";
      vipState = "idle";
      vipActiveIndex = saved.vipRecapActive ? -1 : session.length - 1;
      renderRows(vipActiveIndex);
      setStartButton("Sesi Baru", "btn-primary");
      setStatus(
        vipActiveIndex === -1
          ? `Rekap pemenang VIP (${session.length} hadiah). Klik "Kembali ke Spotlight" untuk kembali ke tampilan VIP.`
          : `Sesi selesai (${session.length} doorprize VIP telah diundi). Klik "Sesi Baru" untuk memulai ulang.`,
        "complete"
      );
    } else {
      prepareVipReadyState();
    }
  } else {
    if (undrawnCount === 0) {
      phase = "idle";
      vipState = "idle";
      renderRows(-1);
      setStartButton("Sesi Baru", "btn-primary");
      setStatus(
        `Sesi selesai (${session.length} doorprize telah diundi). Klik "Sesi Baru" untuk memulai ulang.`,
        "complete"
      );
    } else {
      phase = saved.phase === "drawing" || saved.phase === "paused" ? "paused" : "ready";
      vipState = "idle";
      renderRows(-1);
      const hasWinners = session.some((s) => s.winner);
      const btnLabel = hasWinners ? "Lanjut Undian" : "Mulai Undian";
      setStartButton(btnLabel, "btn-primary");
      setStatus(
        `Sesi dipulihkan (${undrawnCount} doorprize tersisa). Klik "${btnLabel}" (atau Spasi) untuk melanjutkan.`,
        phase === "paused" ? "paused" : "ready"
      );
    }
  }

  updateModeButtonUI();
  updateResetButtonUI();
  updateVipRecapButtonUI();
}

async function redrawRow(index) {
  if (phase === "drawing" || vipState === "spinning" || vipState === "stopping") return;
  const item = session[index];
  if (!item || !item.winner) return;

  const confirmed = await openConfirmModal({
    title: "Undi Ulang Doorprize",
    message: `Undi ulang hadiah "${item.prize}"? Pemenang sebelumnya (${item.winner}) akan ditandai DISKUALIFIKASI di sheet MENANG.`,
    confirmLabel: "Ya, Undi Ulang",
  });
  if (!confirmed) {
    return;
  }

  startBtn.disabled = true;
  if (modeBtn) modeBtn.disabled = true;
  if (vipRecapBtn) vipRecapBtn.disabled = true;
  if (resetBtn) resetBtn.disabled = true;

  const isVipStageActive = drawMode === "vip" && vipActiveIndex === index;
  const row = isVipStageActive ? null : document.querySelector(`tr[data-index="${index}"]`);
  const winnerTd = row ? row.querySelector(".winner-name") : null;
  const existingBtn = winnerTd ? winnerTd.querySelector(".redraw-btn") : null;
  if (existingBtn) existingBtn.remove();
  const winnerTextEl = isVipStageActive
    ? vipWinnerTextEl
    : winnerTd
    ? winnerTd.querySelector(".winner-text") || winnerTd
    : null;
  if (winnerTd) winnerTd.classList.add("spinning");
  if (isVipStageActive) {
    if (vipRedrawBtn) vipRedrawBtn.hidden = true;
    if (vipWinnerLockBadgeEl) vipWinnerLockBadgeEl.hidden = true;
    if (vipWinnerNikEl) {
      vipWinnerNikEl.hidden = true;
      vipWinnerNikEl.textContent = "";
    }
    if (vipWinnerBoxEl) {
      vipWinnerBoxEl.classList.remove("is-revealed");
      vipWinnerBoxEl.classList.add("is-spinning");
    }
    if (vipWinnerTextEl) vipWinnerTextEl.classList.add("spinning");
  }
  isSpinning = true;
  isStopping = false;
  activeSpinIndex = index;
  activeSpinName = "";
  setStatus(`Mengundi ulang: ${item.prize} ...`, "drawing");

  try {
    const res = await apiFetch("/api/redraw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doorprize: item.prize,
        previousWinner: item.winner,
        prizeRow: item.prizeRow,
        nomorDp: item.nomorDp || "",
        isVip: sessionMode === "vip" || drawMode === "vip",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal mengundi ulang");

    mergeDecoysIntoCache(data.decoys);
    if (typeof data.remaining === "number") {
      updateParticipantCount(data.remaining);
    }

    await animateReveal(winnerTextEl, data.decoys, data.winner, index);
    if (winnerTd) winnerTd.classList.remove("spinning");
    isSpinning = false;
    isStopping = false;
    activeSpinIndex = -1;
    activeSpinName = "";

    session[index].winner = data.winner;
    session[index].winnerNik = data.winnerNik || "";
    latestWinnerIndex = index;
    celebrateCounter += 1;
    saveSessionState();

    if (isVipStageActive) {
      renderRows(index);
      const hasMore = getNextUndrawnIndex() !== -1;
      if (hasMore) {
        vipState = "revealed";
        phase = "ready";
        setStartButton("Hadiah VIP Berikutnya", "btn-primary");
        setStatus(
          `Pemenang "${item.prize}" diganti menjadi ${data.winner}. Klik "Hadiah VIP Berikutnya" atau tekan Spasi.`,
          "ready"
        );
      } else {
        vipState = "idle";
        phase = "idle";
        setStartButton("Sesi Baru", "btn-primary");
        setStatus(`Pemenang "${item.prize}" diganti menjadi ${data.winner}.`, "complete");
      }
    } else {
      renderRows(-1);
      setStatus(`Pemenang "${item.prize}" diganti menjadi ${data.winner}.`, "ready");
    }

    playTada();
    if (!isVipStageActive) {
      const wonRow = document.querySelector(`tr[data-index="${index}"]`);
      if (wonRow) wonRow.classList.add("won-burst");
    }
  } catch (err) {
    isSpinning = false;
    isStopping = false;
    activeSpinIndex = -1;
    activeSpinName = "";
    if (winnerTd) winnerTd.classList.remove("spinning");
    if (isVipStageActive && vipWinnerTextEl) vipWinnerTextEl.classList.remove("spinning");
    renderRows(drawMode === "vip" ? vipActiveIndex : -1);
    setStatus(`Error undi ulang: ${err.message}`, "error");
  } finally {
    startBtn.disabled = phase === "paused";
    if (resetBtn) resetBtn.disabled = false;
    if (vipRecapBtn) vipRecapBtn.disabled = false;
    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
  }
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
  isSpinning = false;
  isStopping = false;
  activeSpinIndex = -1;
  activeSpinName = "";
  vipActiveIndex = getNextUndrawnIndex();
  if (vipActiveIndex === -1) {
    phase = "idle";
    vipState = "idle";
    renderRows(-1);
    setStartButton("Sesi Baru", "btn-primary");
    celebrateCounter += 1;
    setStatus(
      "Sesi selesai. Semua " +
        session.length +
        " doorprize telah sukses diundi.",
      "complete"
    );
    triggerConfetti();
    playCelebration();
    saveSessionState();
    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
    return;
  }

  phase = "ready";
  vipState = "ready";
  renderRows(vipActiveIndex);
  setStartButton("Mulai Putar", "btn-primary");
  setStatus(
    "Siap undi (" +
      (vipActiveIndex + 1) +
      "/" +
      session.length +
      "): " +
      session[vipActiveIndex].prize +
      '. Tekan "Mulai Putar".',
    "ready"
  );
  updateModeButtonUI();
  updateResetButtonUI();
  updateVipRecapButtonUI();
}

function startVipSpin() {
  if (vipState !== "ready" || vipActiveIndex < 0) return;
  vipState = "spinning";
  phase = "drawing";
  isSpinning = true;
  isStopping = false;
  activeSpinIndex = vipActiveIndex;
  activeSpinName = "";
  updateModeButtonUI();
  updateResetButtonUI();
  updateVipRecapButtonUI();

  setStartButton("Stop!", "btn-danger");
  setStatus(
    `Berputar (${vipActiveIndex + 1}/${session.length}): ${session[vipActiveIndex].prize}. Tekan "Stop!" untuk berhenti.`,
    "drawing"
  );

  if (vipWinnerBoxEl) {
    vipWinnerBoxEl.classList.remove("is-revealed");
    vipWinnerBoxEl.classList.add("is-spinning");
  }
  if (vipWinnerLockBadgeEl) vipWinnerLockBadgeEl.hidden = true;
  if (vipRedrawBtn) vipRedrawBtn.hidden = true;
  if (vipWinnerNikEl) {
    vipWinnerNikEl.hidden = true;
    vipWinnerNikEl.textContent = "";
  }
  if (vipWinnerTextEl) {
    vipWinnerTextEl.classList.remove("is-pending");
    vipWinnerTextEl.classList.add("spinning");
  }

  let tickIndex = 0;
  function spinTick() {
    if (vipState !== "spinning" && vipState !== "stopping") return;
    const candidateName =
      decoyPoolCache.length > 0
        ? decoyPoolCache[tickIndex % decoyPoolCache.length]
        : "...";
    activeSpinName = candidateName;
    if (vipWinnerTextEl) {
      vipWinnerTextEl.textContent = candidateName;
    }
    playTick();
    syncDisplayState();
    tickIndex += 1;
    const intervalMs = vipState === "stopping" ? 110 : 55;
    vipSpinTimer = setTimeout(spinTick, intervalMs);
  }
  spinTick();
}

async function stopVipSpin() {
  if (vipState !== "spinning") return;
  vipState = "stopping";
  isStopping = true;
  startBtn.disabled = true;
  setStartButton("Menyimpan...", "btn-warning");
  updateModeButtonUI();
  setStatus("Menghentikan putaran dan mencatat pemenang...", "loading");

  const idx = vipActiveIndex;

  try {
    const drawRes = await apiFetch("/api/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        doorprize: session[idx].prize,
        prizeRow: session[idx].prizeRow,
        nomorDp: session[idx].nomorDp || "",
        isVip: true,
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

    if (vipWinnerTextEl) {
      vipWinnerTextEl.textContent = drawData.winner;
      vipWinnerTextEl.classList.remove("spinning");
    }
    isSpinning = false;
    isStopping = false;
    activeSpinIndex = -1;
    activeSpinName = "";

    session[idx].winner = drawData.winner;
    session[idx].winnerNik = drawData.winnerNik || "";
    latestWinnerIndex = idx;
    celebrateCounter += 1;

    const hasMore = getNextUndrawnIndex() !== -1;
    if (hasMore) {
      vipState = "revealed";
      phase = "ready";
      renderRows(idx);
      setStartButton("Hadiah VIP Berikutnya", "btn-primary");
      setStatus(
        'Pemenang VIP terpilih! Klik "Hadiah VIP Berikutnya" atau tekan Spasi untuk hadiah selanjutnya.',
        "ready"
      );
    } else {
      vipState = "idle";
      phase = "idle";
      renderRows(idx);
      setStartButton("Sesi Baru", "btn-primary");
      setStatus(
        `Sesi selesai. Semua ${session.length} doorprize VIP telah sukses diundi.`,
        "complete"
      );
      playCelebration();
    }

    saveSessionState();
    playTada();
    triggerConfetti();

    startBtn.disabled = false;
    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
  } catch (err) {
    isSpinning = false;
    isStopping = false;
    activeSpinIndex = -1;
    activeSpinName = "";
    if (vipSpinTimer) {
      clearTimeout(vipSpinTimer);
      vipSpinTimer = null;
    }
    if (vipWinnerBoxEl) vipWinnerBoxEl.classList.remove("is-spinning");
    if (vipWinnerTextEl) {
      vipWinnerTextEl.classList.remove("spinning");
      vipWinnerTextEl.classList.add("is-pending");
      vipWinnerTextEl.textContent = "?????";
    }
    vipState = "ready";
    phase = "ready";
    startBtn.disabled = false;
    setStartButton("Mulai Putar", "btn-primary");
    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
    setStatus("Error: " + err.message + '. Tekan "Mulai Putar" untuk mengulang.', "error");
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
    } else if (vipState === "revealed") {
      prepareVipReadyState();
    }
  } else if (drawMode === "auto" && (phase === "ready" || phase === "paused")) {
    await runDraws();
  }
});

async function loadPrizeList() {
  startBtn.disabled = true;
  setStatus(
    drawMode === "vip"
      ? "Mengambil daftar hadiah VIP dari sheet VIP..."
      : "Mengambil daftar doorprize dari sheet PUTAR...",
    "loading"
  );

  try {
    const endpoint = drawMode === "vip" ? "/api/session/start?mode=vip" : "/api/session/start";
    const res = await apiFetch(endpoint);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal memulai sesi");

    const items = Array.isArray(data.prizeItems)
      ? data.prizeItems
      : (data.prizes || []).map((name) => ({ row: null, name }));
    session = items.map((item) => ({
      prize: item.name,
      prizeRow: item.row ?? null,
      nomorDp: item.nomorDp || "",
      winner: null,
      winnerNik: null,
    }));
    sessionMode = data.mode === "vip" ? "vip" : drawMode;
    latestWinnerIndex = -1;
    fetchParticipantCount();

    if (session.length === 0) {
      const isVip = drawMode === "vip";
      if (!isVip) {
        const emptyTitleEl = document.getElementById("empty-title");
        const emptyDescEl = document.getElementById("empty-desc");
        if (emptyTitleEl) {
          emptyTitleEl.textContent = "Belum ada doorprize tersedia";
        }
        if (emptyDescEl) {
          emptyDescEl.textContent =
            "Periksa sheet PUTAR lalu tekan Muat Ulang untuk memuat daftar hadiah.";
        }
      }
      phase = "idle";
      vipState = "idle";
      vipActiveIndex = -1;
      renderRows(-1);
      setStartButton("Muat Ulang", "btn-primary");
      setStatus(
        isVip
          ? "Sheet VIP kosong. Ketik nama hadiah di bawah untuk undian on-the-spot."
          : "Belum ada doorprize di sheet PUTAR.",
        "idle"
      );
      updateModeButtonUI();
      updateResetButtonUI();
      if (isVip && vipCustomInputEl && stageEl?.dataset.stageMode !== "true") {
        vipCustomInputEl.focus();
      }
      return;
    }

    if (drawMode === "vip") {
      prepareVipReadyState();
      saveSessionState();
    } else {
      vipActiveIndex = -1;
      renderRows(-1);
      phase = "ready";
      vipState = "idle";
      setStartButton("Mulai Undian", "btn-primary");
      setStatus(`${session.length} doorprize siap diundi. Klik "Mulai Undian" atau tekan Spasi untuk mulai.`, "ready");
      saveSessionState();
      updateModeButtonUI();
      updateResetButtonUI();
    }
  } catch (err) {
    session = [];
    sessionMode = null;
    phase = "idle";
    vipState = "idle";
    vipActiveIndex = -1;
    const emptyTitleEl = document.getElementById("empty-title");
    const emptyDescEl = document.getElementById("empty-desc");
    if (emptyTitleEl) {
      emptyTitleEl.textContent =
        drawMode === "vip" ? "Belum ada hadiah VIP tersedia" : "Belum ada doorprize tersedia";
    }
    if (emptyDescEl) emptyDescEl.textContent = err.message;
    renderRows(-1);
    setStartButton("Muat Ulang", "btn-primary");
    setStatus(`Error: ${err.message}`, "error");
    updateModeButtonUI();
    updateResetButtonUI();
  } finally {
    startBtn.disabled = false;
  }
}

function togglePause() {
  if (phase !== "drawing" && phase !== "paused") return;
  isPaused = !isPaused;
  if (isPaused) {
    phase = "paused";
    pauseBtn.textContent = "Lanjut";
    pauseBtn.className = "btn btn-warning";
    setStatus('Undian dijeda. Klik "Lanjut" atau tekan P/Spasi untuk melanjutkan.', "paused");
  } else {
    phase = "drawing";
    pauseBtn.textContent = "Jeda";
    pauseBtn.className = "btn btn-outline";
    setStatus("Melanjutkan undian...", "drawing");
  }
  updateModeButtonUI();
}

async function runDraws() {
  startBtn.disabled = true;
  pauseBtn.hidden = false;
  pauseBtn.textContent = "Jeda";
  pauseBtn.className = "btn btn-outline";
  isPaused = false;
  phase = "drawing";
  updateModeButtonUI();
  updateResetButtonUI();

  try {
    for (let i = 0; i < session.length; i++) {
      if (session[i].winner) continue;

      // Check if paused before starting this item
      if (isPaused) {
        setStatus(`Undian dijeda (${i}/${session.length} selesai). Klik "Lanjut" atau tekan P/Spasi untuk meneruskan.`, "paused");
        while (isPaused) {
          await sleep(100);
        }
        if (drawMode !== "auto") return;
      }

      renderRows(i);
      isSpinning = true;
      isStopping = false;
      activeSpinIndex = i;
      activeSpinName = "";
      setStatus(`Mengundi (${i + 1}/${session.length}): ${session[i].prize} ...`, "drawing");

      const row = document.querySelector(`tr[data-index="${i}"]`);
      const winnerTd = row ? row.querySelector(".winner-name") : null;
      if (winnerTd) {
        winnerTd.classList.remove("is-pending");
        winnerTd.classList.add("spinning");
      }

      let drawData;
      try {
        const drawRes = await apiFetch("/api/draw", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            doorprize: session[i].prize,
            prizeRow: session[i].prizeRow,
            nomorDp: session[i].nomorDp || "",
          }),
        });
        drawData = await drawRes.json();
        if (!drawRes.ok) throw new Error(drawData.error || "Gagal mengundi");
      } catch (err) {
        isSpinning = false;
        isStopping = false;
        activeSpinIndex = -1;
        activeSpinName = "";
        if (winnerTd) winnerTd.classList.remove("spinning");
        isPaused = true;
        phase = "paused";
        pauseBtn.textContent = "Lanjut";
        pauseBtn.className = "btn btn-warning";
        setStatus(
          `Error pada item ke-${i + 1}: ${err.message}. Klik "Lanjut" untuk mengulang item ini.`,
          "paused"
        );
        updateModeButtonUI();
        updateResetButtonUI();
        saveSessionState();
        i -= 1;
        while (isPaused) {
          await sleep(100);
        }
        if (drawMode !== "auto") return;
        continue;
      }

      mergeDecoysIntoCache(drawData.decoys);
      if (typeof drawData.remaining === "number") {
        updateParticipantCount(drawData.remaining);
      }

      await animateReveal(winnerTd, drawData.decoys, drawData.winner, i, {
        totalTicks: 6,
        startDelay: 40,
        delayStep: 10,
      });
      isSpinning = false;
      isStopping = false;
      activeSpinIndex = -1;
      activeSpinName = "";

      session[i].winner = drawData.winner;
      session[i].winnerNik = drawData.winnerNik || "";
      latestWinnerIndex = i;
      celebrateCounter += 1;
      saveSessionState();
      renderRows(i + 1);
      syncDisplayState({ immediate: true });

      // Play Tada chime & burst animation
      playTada();
      const wonRow = document.querySelector(`tr[data-index="${i}"]`);
      if (wonRow) {
        wonRow.classList.add("won-burst");
      }

      // Check if paused after revealing item
      if (isPaused) {
        setStatus(`Undian dijeda (${i + 1}/${session.length} selesai). Klik "Lanjut" atau tekan P/Spasi untuk meneruskan.`, "paused");
        while (isPaused) {
          await sleep(100);
        }
        if (drawMode !== "auto") return;
      }

      if (i < session.length - 1) {
        await sleep(PAUSE_BETWEEN_DRAWS_MS);
      }
    }

    celebrateCounter += 1;
    phase = "idle";
    saveSessionState();
    setStartButton("Sesi Baru", "btn-primary");
    setStatus(`Sesi selesai. Semua ${session.length} doorprize telah sukses diundi.`, "complete");

    // Grand Celebration
    triggerConfetti();
    playCelebration();
  } catch (err) {
    setStatus(`Error: ${err.message}`, "error");
    phase = "idle";
    setStartButton("Ulangi Undian", "btn-primary");
  } finally {
    startBtn.disabled = false;
    pauseBtn.hidden = true;
    isPaused = false;
    updateModeButtonUI();
    updateResetButtonUI();
  }
}

function animateReveal(cell, decoys, finalName, spinIndex = -1, options = {}) {
  return new Promise((resolve) => {
    const pool = decoys && decoys.length ? decoys : ["...", finalName];
    const totalTicks = Number.isInteger(options.totalTicks) && options.totalTicks > 0 ? options.totalTicks : 16;
    let delay = Number.isFinite(options.startDelay) && options.startDelay > 0 ? options.startDelay : 45;
    const delayStep = Number.isFinite(options.delayStep) && options.delayStep >= 0 ? options.delayStep : 12;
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
      const candidateName = pool[i % pool.length];
      if (cell) cell.textContent = candidateName;
      if (spinIndex >= 0) {
        activeSpinIndex = spinIndex;
        isSpinning = true;
      }
      activeSpinName = candidateName;
      syncDisplayState();
      playTick();
      i += 1;
      delay += delayStep; // gradual deceleration
      setTimeout(tick, delay);
    }
    tick();
  });
}

// ---------------------------------------------------------------------------
// Controls & Presenter Keyboard Shortcuts
// ---------------------------------------------------------------------------
if (vipRedrawBtn) {
  vipRedrawBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (vipActiveIndex >= 0) {
      redrawRow(vipActiveIndex);
    }
  });
}

if (modeBtn) {
  modeBtn.addEventListener("click", async () => {
    if (
      phase === "drawing" ||
      vipState === "spinning" ||
      vipState === "stopping"
    ) {
      return;
    }
    drawMode = drawMode === "auto" ? "vip" : "auto";
    isPaused = false;
    if (pauseBtn) pauseBtn.hidden = true;
    updateModeButtonUI();

    if (sessionMode !== drawMode) {
      if (drawMode === "auto") {
        vipState = "idle";
        vipActiveIndex = -1;
      }
      await loadPrizeList();
      return;
    }

    if (drawMode === "auto") {
      vipState = "idle";
      vipActiveIndex = -1;
      renderRows(-1);
      if (phase === "ready") {
        setStartButton("Mulai Undian", "btn-primary");
        setStatus(
          `${getRemainingPrizeCount()} doorprize siap diundi. Klik "Mulai Undian" atau tekan Spasi untuk mulai.`,
          "ready"
        );
      } else if (phase === "idle") {
        setStartButton("Muat Ulang", "btn-primary");
        setStatus("Belum ada doorprize di sheet PUTAR.", "idle");
      } else {
        syncDisplayState({ immediate: true });
      }
    } else if (phase === "ready") {
      prepareVipReadyState();
    }

    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
    if (session.length > 0 && phase !== "idle") {
      saveSessionState();
    }
  });
}

if (vipRecapBtn) {
  vipRecapBtn.addEventListener("click", toggleVipRecap);
}

if (resetBtn) {
  resetBtn.addEventListener("click", async () => {
    if (
      phase === "drawing" ||
      vipState === "spinning" ||
      vipState === "stopping"
    ) {
      return;
    }
    if (session.some((s) => s.winner)) {
      const confirmed = await openConfirmModal({
        title: "Reset Sesi Undian",
        message: "Reset sesi saat ini dan mulai dari awal? Daftar pemenang pada layar akan dikosongkan.",
        confirmLabel: "Ya, Reset",
      });
      if (!confirmed) {
        return;
      }
    }
    clearSessionState();
    session = [];
    sessionMode = null;
    phase = "idle";
    vipState = "idle";
    isPaused = false;
    vipActiveIndex = -1;
    latestWinnerIndex = -1;
    if (pauseBtn) pauseBtn.hidden = true;
    const emptyTitleEl = document.getElementById("empty-title");
    const emptyDescEl = document.getElementById("empty-desc");
    if (emptyTitleEl) emptyTitleEl.textContent = "Belum ada sesi aktif";
    if (emptyDescEl) emptyDescEl.textContent = 'Klik "Muat Daftar Hadiah" atau tekan Spasi untuk memuat daftar hadiah dari sheet PUTAR.';
    setStartButton("Muat Daftar Hadiah", "btn-primary");
    setStatus(
      'Klik "Muat Daftar Hadiah" (atau tekan Spasi) untuk memuat daftar doorprize.',
      "idle"
    );
    renderRows(-1);
    fetchParticipantCount();
    updateModeButtonUI();
    updateResetButtonUI();
    updateVipRecapButtonUI();
  });
}

pauseBtn.addEventListener("click", () => {
  togglePause();
});

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem(SOUND_ENABLED_STORAGE_KEY, String(soundEnabled));
  } catch (_) {}
  applyAudioSettings();
  if (soundEnabled) {
    getAudioContext();
    playTick();
  }
});

if (volumeSlider) {
  volumeSlider.addEventListener("input", () => {
    const val = parseFloat(volumeSlider.value);
    if (!Number.isFinite(val)) return;
    soundVolume = Math.min(1, Math.max(0, val / 100));
    try {
      localStorage.setItem(SOUND_VOLUME_STORAGE_KEY, String(soundVolume));
    } catch (_) {}
    applyAudioSettings();
  });
}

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

function applyStageMode(enabled) {
  stageMode = Boolean(enabled);
  if (stageEl) {
    stageEl.dataset.stageMode = String(stageMode);
  }
  if (stageModeBtn) {
    stageModeBtn.textContent = stageMode ? "Panggung: ON" : "Panggung: OFF";
    stageModeBtn.setAttribute("aria-pressed", String(stageMode));
    stageModeBtn.className = stageMode ? "btn btn-vip" : "btn btn-outline";
  }
}

function restoreStageMode() {
  try {
    const saved = localStorage.getItem(STAGE_MODE_STORAGE_KEY);
    if (saved === "true") applyStageMode(true);
    else applyStageMode(false);
  } catch (_) {
    applyStageMode(false);
  }
}

if (stageModeBtn) {
  stageModeBtn.addEventListener("click", () => {
    applyStageMode(!stageMode);
    try {
      localStorage.setItem(STAGE_MODE_STORAGE_KEY, String(stageMode));
    } catch (_) {}
  });
}

if (openDisplayBtn && !isDisplayMode) {
  openDisplayBtn.addEventListener("click", () => {
    window.open("/?display=1", "doorprize-public-display", "noopener,noreferrer");
  });
}

fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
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

function submitVipCustomPrize() {
  if (!vipCustomInputEl) return;
  if (
    phase === "drawing" ||
    vipState === "spinning" ||
    vipState === "stopping"
  ) {
    return;
  }
  const MAX_INPUT_LENGTH = 200;
  const names = vipCustomInputEl.value
    .split(/\s*[;\r\n]+\s*/)
    .map((item) => item.trim().slice(0, MAX_INPUT_LENGTH))
    .filter(Boolean);
  if (names.length === 0) return;

  sessionMode = "vip";
  for (const name of names) {
    session.push({ prize: name, prizeRow: null, nomorDp: "", winner: null, winnerNik: null });
  }

  if (
    vipState === "ready" &&
    vipActiveIndex >= 0 &&
    vipActiveIndex < session.length &&
    !session[vipActiveIndex].winner
  ) {
    renderRows(vipActiveIndex);
    setStatus(
      "Siap undi (" +
        (vipActiveIndex + 1) +
        "/" +
        session.length +
        "): " +
        session[vipActiveIndex].prize +
        '. Tekan "Mulai Putar".',
      "ready"
    );
    updateModeButtonUI();
    updateResetButtonUI();
    saveSessionState();
  } else if (
    vipState === "revealed" &&
    vipActiveIndex >= 0 &&
    vipActiveIndex < session.length
  ) {
    renderRows(vipActiveIndex);
    updateResetButtonUI();
    saveSessionState();
  } else {
    prepareVipReadyState();
    saveSessionState();
  }

  vipCustomInputEl.value = "";
}

if (vipCustomBtn) {
  vipCustomBtn.addEventListener("click", submitVipCustomPrize);
}

if (vipCustomInputEl) {
  vipCustomInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitVipCustomPrize();
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (isDisplayMode) {
    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      if (fullscreenBtn) fullscreenBtn.click();
    }
    return;
  }
  if (pinModalEl && !pinModalEl.hidden) return;
  if (confirmModalEl && !confirmModalEl.hidden) return;
  const activeTag = document.activeElement?.tagName;
  if (
    e.target.tagName === "INPUT" ||
    e.target.tagName === "TEXTAREA" ||
    activeTag === "INPUT" ||
    activeTag === "TEXTAREA"
  ) {
    return;
  }

  const isSpaceOrEnter = e.code === "Space" || e.code === "Enter";
  if (
    isSpaceOrEnter &&
    e.target &&
    typeof e.target.closest === "function" &&
    e.target.closest("button, a, select") &&
    e.target !== startBtn
  ) {
    return;
  }

  const isPresenterTrigger =
    isSpaceOrEnter ||
    e.code === "ArrowRight" ||
    e.code === "PageDown";
  if (isPresenterTrigger) {
    e.preventDefault();
    if (drawMode === "vip") {
      if (
        (phase === "idle" ||
          vipState === "ready" ||
          vipState === "spinning" ||
          vipState === "revealed") &&
        !startBtn.disabled
      ) {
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
  } else if (e.key === "h" || e.key === "H") {
    e.preventDefault();
    if (stageModeBtn) stageModeBtn.click();
  } else if (e.key === "v" || e.key === "V") {
    if (vipRecapBtn && !vipRecapBtn.hidden && !vipRecapBtn.disabled) {
      e.preventDefault();
      vipRecapBtn.click();
    }
  }
});

if (pinFormEl) {
  pinFormEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    const candidate = pinInputEl ? pinInputEl.value.trim() : "";
    if (!candidate) {
      showPinModal("PIN tidak boleh kosong.");
      return;
    }
    if (pinSubmitBtn) {
      pinSubmitBtn.disabled = true;
      pinSubmitBtn.textContent = "Memeriksa...";
    }
    try {
      const result = await verifyPinAndUnlock(candidate);
      if (result.ok) {
        fetchParticipantCount();
        syncDisplayState({ immediate: true });
      } else {
        showPinModal(result.error);
      }
    } catch (_) {
      showPinModal("Gagal memverifikasi PIN. Periksa koneksi server.");
    } finally {
      if (pinSubmitBtn) {
        pinSubmitBtn.disabled = false;
        pinSubmitBtn.textContent = "Buka Aplikasi";
      }
    }
  });
}

// Initial Placeholder Render & Startup Sync
if (isDisplayMode) {
  if (stageEl) {
    stageEl.dataset.displayMode = "true";
  }
  document.title = "Layar Panggung — Undian Doorprize";
  soundEnabled = false;
  applyAudioSettings();
  applyRatioMode(getInitialRatioMode());
  connectDisplayStream();
} else {
  applyRatioMode(getInitialRatioMode());
  restoreAudioPreferences();
  restoreStageMode();
  restoreSessionState();
  checkAuthStatus();
}
