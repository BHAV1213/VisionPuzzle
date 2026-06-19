const canvas = document.querySelector("#puzzle");
const ctx = canvas.getContext("2d");
const video = document.querySelector("#camera");
const guide = document.querySelector("#guide");
const guideCtx = guide.getContext("2d");
const handCursor = document.querySelector("#handCursor");
const movesEl = document.querySelector("#moves");
const timerEl = document.querySelector("#timer");
const gestureState = document.querySelector("#gestureState");
const winOverlay = document.querySelector("#winOverlay");
const winText = document.querySelector("#winText");

const state = {
  size: 3,
  pieces: [],
  selected: null,
  hover: null,
  moves: 0,
  seconds: 0,
  timerId: null,
  source: null,
  sourceReady: false,
  sound: true,
  tracking: false,
  preview: false,
  gestureDown: false,
  camera: null,
  hands: null,
};

function startTimer() {
  if (state.timerId) return;
  state.timerId = window.setInterval(() => {
    state.seconds += 1;
    const minutes = String(Math.floor(state.seconds / 60)).padStart(2, "0");
    const seconds = String(state.seconds % 60).padStart(2, "0");
    timerEl.textContent = `${minutes}:${seconds}`;
  }, 1000);
}

function resetStats() {
  state.moves = 0;
  state.seconds = 0;
  movesEl.textContent = "0";
  timerEl.textContent = "00:00";
  window.clearInterval(state.timerId);
  state.timerId = null;
  winOverlay.hidden = true;
}

function playTone(type = "move") {
  if (!state.sound) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  const audio = new AudioContext();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.value = type === "win" ? 660 : 320;
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.11);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.12);
}

function createSampleImage() {
  const art = document.createElement("canvas");
  art.width = 900;
  art.height = 900;
  const a = art.getContext("2d");

  const sky = a.createLinearGradient(0, 0, 900, 900);
  sky.addColorStop(0, "#13343b");
  sky.addColorStop(0.45, "#1d6f6d");
  sky.addColorStop(1, "#f2a65a");
  a.fillStyle = sky;
  a.fillRect(0, 0, 900, 900);

  a.fillStyle = "rgba(255,255,255,0.18)";
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 97) % 900;
    const y = 80 + ((i * 151) % 620);
    a.beginPath();
    a.ellipse(x, y, 90, 24, -0.2, 0, Math.PI * 2);
    a.fill();
  }

  a.save();
  a.translate(450, 430);
  a.rotate(-0.18);
  a.fillStyle = "#f7fafc";
  a.beginPath();
  a.moveTo(-260, 20);
  a.lineTo(270, -95);
  a.lineTo(115, 42);
  a.lineTo(172, 188);
  a.lineTo(15, 78);
  a.lineTo(-135, 170);
  a.closePath();
  a.fill();
  a.strokeStyle = "rgba(10,18,24,0.28)";
  a.lineWidth = 8;
  a.stroke();
  a.fillStyle = "#41d6c3";
  a.beginPath();
  a.moveTo(15, 78);
  a.lineTo(270, -95);
  a.lineTo(115, 42);
  a.closePath();
  a.fill();
  a.restore();

  a.fillStyle = "rgba(10,14,18,0.24)";
  a.fillRect(0, 720, 900, 180);
  a.fillStyle = "#ffffff";
  a.font = "800 84px system-ui";
  a.fillText("VisionPuzzle", 70, 825);
  a.fillStyle = "#ffcf78";
  a.font = "500 34px system-ui";
  a.fillText("pinch, swap, solve", 75, 870);

  return art;
}

function setSource(source) {
  state.source = source;
  state.sourceReady = true;
  buildPuzzle();
}

function buildPuzzle() {
  resetStats();
  const total = state.size * state.size;
  state.pieces = Array.from({ length: total }, (_, current) => ({
    current,
    target: current,
  }));
  shufflePieces();
  draw();
}

function shufflePieces() {
  for (let i = state.pieces.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.pieces[i].target, state.pieces[j].target] = [state.pieces[j].target, state.pieces[i].target];
  }
  if (isSolved()) shufflePieces();
}

function draw() {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0b0d0f";
  ctx.fillRect(0, 0, width, height);
  if (!state.sourceReady) return;

  const cell = width / state.size;
  const sourceSize = Math.min(state.source.width, state.source.height);
  const sx0 = (state.source.width - sourceSize) / 2;
  const sy0 = (state.source.height - sourceSize) / 2;
  const sourceCell = sourceSize / state.size;

  state.pieces.forEach((piece, index) => {
    const col = index % state.size;
    const row = Math.floor(index / state.size);
    const targetCol = piece.target % state.size;
    const targetRow = Math.floor(piece.target / state.size);
    const x = col * cell;
    const y = row * cell;
    const gap = Math.max(3, cell * 0.018);
    const dx = x + gap;
    const dy = y + gap;
    const dw = cell - gap * 2;
    const dh = cell - gap * 2;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.42)";
    ctx.shadowBlur = Math.max(10, cell * 0.055);
    ctx.shadowOffsetY = Math.max(3, cell * 0.025);

    if (state.preview) {
      ctx.drawImage(state.source, sx0 + col * sourceCell, sy0 + row * sourceCell, sourceCell, sourceCell, dx, dy, dw, dh);
    } else {
      ctx.drawImage(state.source, sx0 + targetCol * sourceCell, sy0 + targetRow * sourceCell, sourceCell, sourceCell, dx, dy, dw, dh);
    }
    ctx.restore();

    const shine = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    shine.addColorStop(0, "rgba(255,255,255,0.22)");
    shine.addColorStop(0.34, "rgba(255,255,255,0.04)");
    shine.addColorStop(1, "rgba(0,0,0,0.2)");
    ctx.fillStyle = shine;
    ctx.fillRect(dx, dy, dw, dh);

    ctx.strokeStyle = "rgba(255,255,255,0.32)";
    ctx.lineWidth = Math.max(1.5, cell * 0.012);
    ctx.strokeRect(dx + 1, dy + 1, dw - 2, dh - 2);
  });

  if (state.hover !== null) drawCellFrame(state.hover, "rgba(65,214,195,0.9)", 5);
  if (state.selected !== null) drawCellFrame(state.selected, "rgba(255,179,71,0.96)", 7);
}

function drawCellFrame(index, color, lineWidth) {
  const cell = canvas.width / state.size;
  const col = index % state.size;
  const row = Math.floor(index / state.size);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(col * cell + lineWidth / 2, row * cell + lineWidth / 2, cell - lineWidth, cell - lineWidth);
}

function canvasPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
    inside: clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom,
  };
}

function cellFromPoint(clientX, clientY) {
  const point = canvasPoint(clientX, clientY);
  if (!point.inside) return null;
  const cell = canvas.width / state.size;
  const col = Math.max(0, Math.min(state.size - 1, Math.floor(point.x / cell)));
  const row = Math.max(0, Math.min(state.size - 1, Math.floor(point.y / cell)));
  return row * state.size + col;
}

function beginGrab(clientX, clientY) {
  if (winOverlay.hidden === false) return;
  state.selected = cellFromPoint(clientX, clientY);
  if (state.selected === null) return;
  startTimer();
  state.hover = state.selected;
  canvas.classList.add("grabbing");
  draw();
}

function moveGrab(clientX, clientY) {
  state.hover = cellFromPoint(clientX, clientY);
  draw();
}

function endGrab(clientX, clientY) {
  const target = cellFromPoint(clientX, clientY);
  if (state.selected !== null && target !== null && target !== state.selected) {
    [state.pieces[state.selected].target, state.pieces[target].target] = [state.pieces[target].target, state.pieces[state.selected].target];
    state.moves += 1;
    movesEl.textContent = String(state.moves);
    playTone("move");
    if (isSolved()) finishGame();
  }
  state.selected = null;
  state.hover = null;
  canvas.classList.remove("grabbing");
  draw();
}

function isSolved() {
  return state.pieces.every((piece, index) => piece.target === index);
}

function finishGame() {
  window.clearInterval(state.timerId);
  state.timerId = null;
  winText.textContent = `Finished in ${state.moves} moves and ${timerEl.textContent}.`;
  winOverlay.hidden = false;
  playTone("win");
  if (window.confetti) {
    window.confetti({ particleCount: 120, spread: 70, origin: { y: 0.62 } });
  }
}

let mouseDown = false;
canvas.addEventListener("pointerdown", (event) => {
  mouseDown = true;
  canvas.setPointerCapture(event.pointerId);
  beginGrab(event.clientX, event.clientY);
});

canvas.addEventListener("pointermove", (event) => {
  if (!mouseDown) {
    state.hover = cellFromPoint(event.clientX, event.clientY);
    draw();
    return;
  }
  moveGrab(event.clientX, event.clientY);
});

canvas.addEventListener("pointerup", (event) => {
  mouseDown = false;
  endGrab(event.clientX, event.clientY);
});

canvas.addEventListener("pointerleave", () => {
  if (mouseDown) return;
  state.hover = null;
  draw();
});

document.querySelector("#imageInput").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const image = new Image();
  image.onload = () => setSource(image);
  image.src = URL.createObjectURL(file);
});

document.querySelector("#sampleImage").addEventListener("click", () => setSource(createSampleImage()));

document.querySelectorAll("[data-size]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-size]").forEach((item) => item.classList.toggle("active", item === button));
    state.size = Number(button.dataset.size);
    buildPuzzle();
  });
});

document.querySelector("#shuffle").addEventListener("click", buildPuzzle);
document.querySelector("#playAgain").addEventListener("click", buildPuzzle);

document.querySelector("#solve").addEventListener("pointerdown", () => {
  state.preview = true;
  draw();
});

document.querySelector("#solve").addEventListener("pointerup", () => {
  state.preview = false;
  draw();
});

document.querySelector("#solve").addEventListener("pointerleave", () => {
  state.preview = false;
  draw();
});

document.querySelector("#soundToggle").addEventListener("click", (event) => {
  state.sound = !state.sound;
  event.currentTarget.classList.toggle("active", state.sound);
  event.currentTarget.textContent = state.sound ? "Sound On" : "Sound Off";
});

document.querySelector("#trackingToggle").addEventListener("click", async (event) => {
  if (state.tracking) {
    stopTracking();
    event.currentTarget.textContent = "Enable Hand Tracking";
    return;
  }
  await startTracking();
  event.currentTarget.textContent = state.tracking ? "Disable Hand Tracking" : "Enable Hand Tracking";
});

async function startTracking() {
  if (!window.Hands || !window.Camera) {
    gestureState.textContent = "Mouse mode";
    return;
  }

  try {
    state.hands = new window.Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    state.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.72,
      minTrackingConfidence: 0.68,
    });
    state.hands.onResults(handleHandResults);

    state.camera = new window.Camera(video, {
      width: 640,
      height: 480,
      onFrame: async () => {
        await state.hands.send({ image: video });
      },
    });
    await state.camera.start();
    state.tracking = true;
    gestureState.textContent = "Hand tracking";
  } catch (error) {
    console.error(error);
    state.tracking = false;
    gestureState.textContent = "Mouse mode";
  }
}

function stopTracking() {
  state.tracking = false;
  state.gestureDown = false;
  handCursor.style.opacity = "0";
  guideCtx.clearRect(0, 0, guide.width, guide.height);
  if (video.srcObject) {
    video.srcObject.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
  }
  gestureState.textContent = "Mouse mode";
}

function handleHandResults(results) {
  guideCtx.clearRect(0, 0, guide.width, guide.height);
  if (!results.multiHandLandmarks?.length) {
    handCursor.style.opacity = "0";
    gestureState.textContent = "Hand tracking";
    if (state.gestureDown) {
      state.gestureDown = false;
      state.selected = null;
      state.hover = null;
      draw();
    }
    return;
  }

  const landmarks = results.multiHandLandmarks[0];
  const indexTip = landmarks[8];
  const thumbTip = landmarks[4];
  const clientX = (1 - indexTip.x) * window.innerWidth;
  const clientY = indexTip.y * window.innerHeight;
  const pinchDistance = Math.hypot(indexTip.x - thumbTip.x, indexTip.y - thumbTip.y);
  const pinching = pinchDistance < 0.055;

  handCursor.style.opacity = "1";
  handCursor.style.left = `${clientX}px`;
  handCursor.style.top = `${clientY}px`;
  handCursor.classList.toggle("pinching", pinching);
  gestureState.textContent = pinching ? "Pinch active" : "Hand tracking";

  drawGuide(landmarks, pinching);

  if (pinching && !state.gestureDown) {
    state.gestureDown = true;
    beginGrab(clientX, clientY);
  } else if (pinching && state.gestureDown) {
    moveGrab(clientX, clientY);
  } else if (!pinching && state.gestureDown) {
    state.gestureDown = false;
    endGrab(clientX, clientY);
  }
}

function drawGuide(landmarks, pinching) {
  guideCtx.fillStyle = pinching ? "#ffb347" : "#41d6c3";
  landmarks.forEach((point) => {
    guideCtx.beginPath();
    guideCtx.arc((1 - point.x) * guide.width, point.y * guide.height, 4, 0, Math.PI * 2);
    guideCtx.fill();
  });
}

setSource(createSampleImage());
