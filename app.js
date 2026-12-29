const pages = [...document.querySelectorAll(".page")];

function goToPage(id) {
  const next = document.getElementById(id);
  if (!next) return;
  pages.forEach(page => page.classList.toggle("active", page.id === id));
  history.replaceState(null, "", `#${id}`);
  if (id === "letter") typeLetter();
  if (id === "universe") startFinalFireworks();
}

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => goToPage(button.dataset.go));
});

window.addEventListener("hashchange", () => {
  const id = location.hash.slice(1);
  if (pages.some(page => page.id === id)) goToPage(id);
});

const initialHash = location.hash.slice(1);
if (pages.some(page => page.id === initialHash)) goToPage(initialHash);

// Firework countdown
const canvas = document.getElementById("fireworkCanvas");
const ctx = canvas.getContext("2d");
let width = 0;
let height = 0;
let particles = [];
let rockets = [];
let fireworksRunning = false;
let countdownTimer = null;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  [canvas, document.getElementById("finalCanvas")].forEach(item => {
    item.width = item.clientWidth * dpr;
    item.height = item.clientHeight * dpr;
  });
  width = canvas.clientWidth;
  height = canvas.clientHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function random(min, max) { return Math.random() * (max - min) + min; }

class Particle {
  constructor(x, y, vx, vy, color, size = 2, gravity = .05, life = 75) {
    Object.assign(this, { x, y, vx, vy, color, size, gravity, life, maxLife: life });
  }
  update() {
    this.vx *= .992;
    this.vy = this.vy * .992 + this.gravity;
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
  }
  draw(context) {
    context.globalAlpha = Math.max(this.life / this.maxLife, 0);
    context.fillStyle = this.color;
    context.beginPath();
    context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    context.fill();
  }
}

class Rocket {
  constructor(targetX, targetY, color, shape = "burst") {
    this.x = targetX;
    this.y = height;
    this.targetX = targetX;
    this.targetY = targetY;
    this.color = color;
    this.shape = shape;
  }
  update() {
    this.y -= 7;
    this.x += (this.targetX - this.x) * .035;
    particles.push(new Particle(this.x, this.y, random(-.3,.3), random(1,3), "#ffe7a5", 1.3, .02, 24));
    if (this.y <= this.targetY) {
      explode(this.targetX, this.targetY, this.color, this.shape);
      return false;
    }
    return true;
  }
  draw(context) {
    context.fillStyle = this.color;
    context.beginPath();
    context.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
    context.fill();
  }
}

function heartPoint(t, scale = 1) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
  return { x: x * scale, y: y * scale };
}

function starPoint(t) {
  const arm = t % 10;
  const r = arm < 5 ? 11 : 5;
  return { x: Math.cos(t * Math.PI / 5) * r, y: Math.sin(t * Math.PI / 5) * r };
}

function explode(x, y, color, shape) {
  playBoom();
  if (shape === "heart") {
    for (let i = 0; i <= 100; i++) {
      const p = heartPoint(i / 100 * Math.PI * 2, 5);
      particles.push(new Particle(x, y, p.x * .24, p.y * .24, color, 2.2, .035, 95));
    }
  } else if (shape === "star") {
    for (let i = 0; i < 90; i++) {
      const p = starPoint(i);
      particles.push(new Particle(x, y, p.x * .55, p.y * .55, color, 2.1, .04, 85));
    }
  } else if (shape === "text") {
    const textPoints = createTextPoints("P ♡ N", x, y);
    textPoints.forEach(p => particles.push(new Particle(p.x, p.y, random(-.08,.08), random(-.08,.08), color, 1.8, .01, 120)));
  } else {
    for (let i = 0; i < 85; i++) {
      const angle = (i / 85) * Math.PI * 2;
      const speed = random(2.5, 6.5);
      particles.push(new Particle(x, y, Math.cos(angle)*speed, Math.sin(angle)*speed, color, 2.1, .055, random(60,95)));
    }
  }
}

function createTextPoints(text, centerX, centerY) {
  const temp = document.createElement("canvas");
  temp.width = 360;
  temp.height = 150;
  const t = temp.getContext("2d");
  t.clearRect(0,0,temp.width,temp.height);
  t.fillStyle = "#fff";
  t.font = "700 74px Georgia";
  t.textAlign = "center";
  t.textBaseline = "middle";
  t.fillText(text, temp.width/2, temp.height/2);
  const data = t.getImageData(0,0,temp.width,temp.height).data;
  const points = [];
  for (let y = 0; y < temp.height; y += 5) {
    for (let x = 0; x < temp.width; x += 5) {
      if (data[(y * temp.width + x) * 4 + 3] > 128) {
        points.push({ x: centerX + x - temp.width/2, y: centerY + y - temp.height/2 });
      }
    }
  }
  return points;
}

function animateFireworks() {
  ctx.fillStyle = "rgba(9,13,40,.18)";
  ctx.fillRect(0,0,width,height);
  ctx.globalCompositeOperation = "lighter";
  rockets = rockets.filter(rocket => {
    rocket.draw(ctx);
    return rocket.update();
  });
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.update(); p.draw(ctx); });
  ctx.globalCompositeOperation = "source-over";
  if (fireworksRunning || particles.length || rockets.length) requestAnimationFrame(animateFireworks);
}

function startCountdown() {
  if (fireworksRunning) return;
  fireworksRunning = true;
  animateFireworks();
  const launch = document.getElementById("launchButton");
  const countdown = document.getElementById("countdown");
  launch.classList.add("hidden");
  let n = 3;
  countdown.textContent = n;
  countdown.classList.remove("pop");
  void countdown.offsetWidth;
  countdown.classList.add("pop");
  playChime();

  countdownTimer = setInterval(() => {
    n--;
    if (n > 0) {
      countdown.textContent = n;
      countdown.classList.remove("pop");
      void countdown.offsetWidth;
      countdown.classList.add("pop");
      playChime();
    } else {
      clearInterval(countdownTimer);
      countdown.textContent = "";
      launchFireworkSequence();
    }
  }, 850);
}

function launchFireworkSequence() {
  const colors = ["#f6b9c8","#d6c9fa","#dfba75","#fff0a8"];
  let sequence = 0;
  const timer = setInterval(() => {
    if (sequence === 0) rockets.push(new Rocket(width*.28, height*.34, colors[0], "heart"));
    if (sequence === 1) rockets.push(new Rocket(width*.72, height*.30, colors[1], "star"));
    if (sequence === 2) rockets.push(new Rocket(width*.5, height*.24, colors[2], "burst"));
    if (sequence === 3) rockets.push(new Rocket(width*.50, height*.36, colors[0], "text"));
    if (sequence === 4) {
      rockets.push(new Rocket(width*.18, height*.28, colors[3], "burst"));
      rockets.push(new Rocket(width*.82, height*.38, colors[0], "heart"));
      document.getElementById("countdown").innerHTML = '<span style="font-size:.42em; letter-spacing:.04em">HAPPY NEW YEAR<br>2027</span>';
    }
    if (sequence === 6) {
      clearInterval(timer);
      document.getElementById("openGiftButton").classList.remove("hidden");
      fireworksRunning = false;
    }
    sequence++;
  }, 650);
}

document.getElementById("launchButton").addEventListener("click", startCountdown);

// Soft synthesized fireworks and countdown sounds
let audioContext = null;
function getAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}
function playChime() {
  const ac = getAudioContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(520, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(780, ac.currentTime+.15);
  gain.gain.setValueAtTime(.0001, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(.12, ac.currentTime+.02);
  gain.gain.exponentialRampToValueAtTime(.0001, ac.currentTime+.25);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime+.28);
}
function playBoom() {
  const ac = getAudioContext();
  const length = ac.sampleRate * .45;
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i=0;i<length;i++) data[i]=(Math.random()*2-1)*Math.pow(1-i/length,2);
  const source = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  gain.gain.value = .09;
  source.buffer = buffer;
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start();
}

// Gift
const giftBox = document.getElementById("giftBox");
const giftReveal = document.getElementById("giftReveal");
function openGift() {
  if (giftBox.classList.contains("open")) return;
  giftBox.classList.add("open");
  setTimeout(() => {
    giftReveal.classList.add("show");
    giftReveal.setAttribute("aria-hidden","false");
    document.getElementById("uploadPhotoButton").classList.remove("hidden");
  }, 700);
  createFloatingHearts();
  playChime();
}
giftBox.addEventListener("click", openGift);
giftBox.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") openGift();
});

function createFloatingHearts() {
  const host = document.getElementById("floatingHearts");
  for (let i=0;i<14;i++) {
    const heart = document.createElement("span");
    heart.textContent = i % 3 === 0 ? "✦" : "♡";
    heart.style.left = random(5,95)+"%";
    heart.style.animationDelay = random(0,1.8)+"s";
    heart.style.fontSize = random(12,26)+"px";
    host.appendChild(heart);
  }
}

const uploadButton = document.getElementById("uploadPhotoButton");
const photoInput = document.getElementById("photoInput");
uploadButton.addEventListener("click", () => photoInput.click());
photoInput.addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = document.getElementById("couplePhoto");
    img.src = reader.result;
    img.hidden = false;
    document.getElementById("photoPlaceholder").hidden = true;
    try { localStorage.setItem("ourLittleUniversePhoto", reader.result); } catch (_) {}
  };
  reader.readAsDataURL(file);
});
try {
  const saved = localStorage.getItem("ourLittleUniversePhoto");
  if (saved) {
    const img = document.getElementById("couplePhoto");
    img.src = saved;
    img.hidden = false;
    document.getElementById("photoPlaceholder").hidden = true;
  }
} catch (_) {}

// Letter
const letterContent = `[นำข้อความจดหมาย Happy New Year 2027 ของฉันมาใส่ตรงนี้ทั้งหมด]`;

let typingTimer = null;
function typeLetter() {
  const target = document.getElementById("letterText");
  target.textContent = "";
  if (typingTimer) clearInterval(typingTimer);
  let i = 0;
  typingTimer = setInterval(() => {
    target.textContent += letterContent[i] || "";
    i++;
    if (i >= letterContent.length) clearInterval(typingTimer);
  }, 28);
}

// Final scene
const finalCanvas = document.getElementById("finalCanvas");
const finalCtx = finalCanvas.getContext("2d");
let finalRunning = false;
let finalParticles = [];

function startFinalFireworks() {
  if (finalRunning) return;
  finalRunning = true;
  let count = 0;
  const timer = setInterval(() => {
    const x = random(width*.15,width*.85);
    const y = random(height*.12,height*.45);
    explodeFinal(x,y,count++ % 3 === 0 ? "#f6b9c8" : "#dfba75");
    if (count >= 8) clearInterval(timer);
  }, 900);
  animateFinal();
}

function explodeFinal(x,y,color) {
  for (let i=0;i<35;i++) {
    const angle = i/35*Math.PI*2;
    const speed=random(1,3.5);
    finalParticles.push(new Particle(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed,color,1.5,.035,60));
  }
}

function animateFinal() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  finalCtx.clearRect(0,0,finalCanvas.width,finalCanvas.height);
  finalCtx.save();
  finalCtx.scale(dpr,dpr);
  finalParticles = finalParticles.filter(p => p.life > 0);
  finalParticles.forEach(p => { p.update(); p.draw(finalCtx); });
  finalCtx.restore();
  if (document.getElementById("universe").classList.contains("active")) {
    requestAnimationFrame(animateFinal);
  } else {
    finalRunning = false;
  }
}

// YouTube embed player
const musicPlayer = document.getElementById("musicPlayer");
document.getElementById("musicToggle").addEventListener("click", () => {
  musicPlayer.classList.toggle("open");
});

let youtubePlayer = null;
let repeatEnabled = true;
let youtubeReady = false;
let YOUTUBE_VIDEO_ID = ""; // Put a YouTube video ID or full YouTube URL here.

window.setOurLittleUniverseSong = function (urlOrId, title = "Our song") {
  let videoId = urlOrId.trim();
  try {
    const url = new URL(videoId);
    videoId = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop() || videoId;
  } catch (_) {}
  YOUTUBE_VIDEO_ID = videoId;
  document.getElementById("songTitle").textContent = title;
  if (youtubeReady) {
    if (youtubePlayer) {
      youtubePlayer.loadVideoById(videoId);
    } else {
      window.onYouTubeIframeAPIReady();
    }
  }
};

window.onYouTubeIframeAPIReady = function () {
  youtubeReady = true;
  if (!YOUTUBE_VIDEO_ID) return;
  youtubePlayer = new YT.Player("youtubePlayer", {
    height: "1",
    width: "1",
    videoId: YOUTUBE_VIDEO_ID,
    playerVars: { playsinline: 1, rel: 0, controls: 0 },
    events: {
      onReady: event => {
        event.target.setLoop(repeatEnabled);
        event.target.setVolume(70);
      },
      onStateChange: event => {
        if (event.data === YT.PlayerState.ENDED && repeatEnabled) event.target.playVideo();
      }
    }
  });
};

document.getElementById("playPause").addEventListener("click", event => {
  if (!YOUTUBE_VIDEO_ID) {
    document.getElementById("songTitle").textContent = "Add a YouTube link";
    musicPlayer.classList.add("open");
    return;
  }
  if (!youtubePlayer || typeof youtubePlayer.playVideo !== "function") return;
  const state = youtubePlayer.getPlayerState();
  if (state === YT.PlayerState.PLAYING) {
    youtubePlayer.pauseVideo();
    event.currentTarget.textContent = "▶";
  } else {
    youtubePlayer.playVideo();
    event.currentTarget.textContent = "Ⅱ";
  }
});

document.getElementById("muteButton").addEventListener("click", event => {
  if (!youtubePlayer || typeof youtubePlayer.isMuted !== "function") return;
  if (youtubePlayer.isMuted()) {
    youtubePlayer.unMute();
    event.currentTarget.textContent = "🔊";
  } else {
    youtubePlayer.mute();
    event.currentTarget.textContent = "🔇";
  }
});

document.getElementById("repeatButton").addEventListener("click", event => {
  repeatEnabled = !repeatEnabled;
  event.currentTarget.classList.toggle("active", repeatEnabled);
  event.currentTarget.setAttribute("aria-pressed", String(repeatEnabled));
  if (youtubePlayer && typeof youtubePlayer.setLoop === "function") youtubePlayer.setLoop(repeatEnabled);
});
