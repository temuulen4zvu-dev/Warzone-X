const socket = io();
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || ('ontouchstart' in window && window.innerWidth < 1024);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 18, 68);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
dirLight.position.set(20, 35, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
scene.add(dirLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(50, 50),
  new THREE.MeshStandardMaterial({ color: 0x57534e })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const gridHelper = new THREE.GridHelper(50, 25, 0x292524, 0x44403c);
scene.add(gridHelper);

// ---------------- 1. 3D AKR (AK-47) БУУ ----------------
function createAKRModel() {
  const akr = new THREE.Group();
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.3 });
  const metalGrey = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.6, roughness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.45), metalDark);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.28), woodMat);
  stock.position.set(0, -0.02, 0.34); stock.rotation.x = -0.15;
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.24), woodMat);
  handguard.position.set(0, 0.005, -0.32);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), woodMat);
  grip.position.set(0, -0.1, 0.12); grip.rotation.x = 0.25;

  const magTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.09), metalGrey);
  magTop.position.set(0, -0.11, -0.06); magTop.rotation.x = -0.2;
  const magBottom = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.09), metalGrey);
  magBottom.position.set(0, -0.22, -0.11); magBottom.rotation.x = -0.45;

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), metalDark);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.56);
  const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), metalGrey);
  gasTube.rotation.x = Math.PI / 2; gasTube.position.set(0, 0.05, -0.34);

  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  flash.rotation.x = -Math.PI / 2; flash.position.set(0, 0.02, -0.82); flash.visible = false;
  akr.userData.flash = flash;

  akr.add(receiver, stock, handguard, grip, magTop, magBottom, barrel, gasTube, flash);
  return akr;
}

// ---------------- 2. CS2 BUTTERFLY KNIFE ----------------
function createButterflyKnifeModel() {
  const knifeRoot = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.2 });
  const handleMat1 = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.3 });
  const handleMat2 = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6, roughness: 0.3 });

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.24), bladeMat);
  blade.position.set(0, 0, -0.12);
  const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.23), edgeMat);
  edgeGlow.position.set(0, -0.014, -0.12);

  const handle1 = new THREE.Group();
  const h1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.23), handleMat1);
  h1Mesh.position.set(0, 0, 0.115);
  handle1.add(h1Mesh); handle1.position.set(0, 0.014, 0);

  const handle2 = new THREE.Group();
  const h2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.23), handleMat2);
  h2Mesh.position.set(0, 0, 0.115);
  handle2.add(h2Mesh); handle2.position.set(0, -0.014, 0);

  knifeRoot.add(blade, edgeGlow, handle1, handle2);
  knifeRoot.userData = { handle1, handle2 };
  return knifeRoot;
}

const firstPersonAKR = createAKRModel();
firstPersonAKR.position.set(0.28, -0.24, -0.35);
camera.add(firstPersonAKR);

const firstPersonKnife = createButterflyKnifeModel();
firstPersonKnife.position.set(0.26, -0.22, -0.38);
firstPersonKnife.visible = false;
camera.add(firstPersonKnife);
scene.add(camera);

// ---------------- 3. CS2 ХҮНИЙ ДҮР ----------------
function createCS2Character(teamColor) {
  const charGroup = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
  const suitMat = new THREE.MeshStandardMaterial({ color: teamColor });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const leftLeg = new THREE.Group();
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), pantsMat); lThigh.position.y = -0.36;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.34), bootMat); lBoot.position.set(0, -0.72, -0.04);
  leftLeg.add(lThigh, lBoot); leftLeg.position.set(-0.17, 0.8, 0);

  const rightLeg = new THREE.Group();
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), pantsMat); rThigh.position.y = -0.36;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.34), bootMat); rBoot.position.set(0, -0.72, -0.04);
  rightLeg.add(rThigh, rBoot); rightLeg.position.set(0.17, 0.8, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.34), suitMat); torso.position.y = 1.18;
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.38), vestMat); vest.position.y = 1.22;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), skinMat); head.position.y = 1.78;
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.22, 0.42), vestMat); helmet.position.set(0, 1.9, 0.01);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.06), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
  visor.position.set(0, 1.81, -0.19);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), suitMat);
  rightArm.position.set(0.38, 1.32, -0.15); rightArm.rotation.x = Math.PI / 2.4;
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), suitMat);
  leftArm.position.set(-0.28, 1.28, -0.25); leftArm.rotation.x = Math.PI / 2.2; leftArm.rotation.z = -0.35;

  const thirdPersonAKR = createAKRModel();
  thirdPersonAKR.scale.set(1.15, 1.15, 1.15); thirdPersonAKR.position.set(0.24, 1.26, -0.38);

  const thirdPersonKnife = createButterflyKnifeModel();
  thirdPersonKnife.scale.set(1.4, 1.4, 1.4); thirdPersonKnife.position.set(0.36, 1.26, -0.45);
  thirdPersonKnife.visible = false;

  charGroup.add(leftLeg, rightLeg, torso, vest, head, helmet, visor, rightArm, leftArm, thirdPersonAKR, thirdPersonKnife);
  charGroup.userData = { leftLeg, rightLeg, thirdPersonAKR, thirdPersonKnife, walkPhase: 0, isMoving: false };
  return charGroup;
}

// ---------------- ДУУНЫ ЭФФЕКТ ----------------
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'shoot') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.11);
    gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.start(now); osc.stop(now + 0.11);
  } else if (type === 'headshot') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1450, now + 0.15);
    gain.gain.setValueAtTime(0.22, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now); osc.stop(now + 0.18);
  } else if (type === 'knifeSpin') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(700, now);
    osc.frequency.exponentialRampToValueAtTime(1100, now + 0.06);
    gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.start(now); osc.stop(now + 0.06);
  } else if (type === 'knifeSlash') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now); osc.stop(now + 0.12);
  } else if (type === 'empty') {
    osc.type = 'square'; osc.frequency.setValueAtTime(600, now);
    gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.start(now); osc.stop(now + 0.04);
  } else if (type === 'reload') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(320, now);
    osc.frequency.setValueAtTime(520, now + 0.12);
    gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.start(now); osc.stop(now + 0.25);
  }
}

// ---------------- STANDOFF 2 ТОХИРГОО БА HUD CUSTOMIZATION ----------------
const DEFAULT_HUD_LAYOUT = {
  joystick: { left: 40, bottom: 35, scale: 1.0 },
  fireLeft: { left: 45, top: 65, scale: 1.0 },
  fireRight: { right: 95, bottom: 95, scale: 1.0 },
  jump: { right: 25, bottom: 135, scale: 0.95 },
  crouch: { right: 25, bottom: 65, scale: 0.95 },
  reload: { right: 175, bottom: 65, scale: 0.95 },
  switch: { right: 95, bottom: 20, scale: 0.95 },
  inspect: { right: 175, bottom: 135, scale: 0.85 }
};

let userSettings = JSON.parse(localStorage.getItem('fps_settings')) || {
  sens: 1.8,
  accel: 1.2,
  gyroEnabled: false,
  gyroSens: 1.5,
  hud: JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT))
};

let isHudEditing = false;
let selectedHudId = 'fireLeft';

function applyHudLayout() {
  const map = {
    joystick: 'ctrl-joystick',
    fireLeft: 'ctrl-fire-left',
    fireRight: 'ctrl-fire-right',
    jump: 'ctrl-jump',
    crouch: 'ctrl-crouch',
    reload: 'ctrl-reload',
    switch: 'ctrl-switch',
    inspect: 'ctrl-inspect'
  };

  for (const [key, domId] of Object.entries(map)) {
    const el = document.getElementById(domId);
    const cfg = userSettings.hud[key] || DEFAULT_HUD_LAYOUT[key];
    el.style.left = cfg.left !== undefined ? `${cfg.left}px` : 'auto';
    el.style.right = cfg.right !== undefined ? `${cfg.right}px` : 'auto';
    el.style.top = cfg.top !== undefined ? `${cfg.top}px` : 'auto';
    el.style.bottom = cfg.bottom !== undefined ? `${cfg.bottom}px` : 'auto';
    el.style.transform = `scale(${cfg.scale || 1})`;
  }
}

function saveSettings() {
  localStorage.setItem('fps_settings', JSON.stringify(userSettings));
}

// Тохиргооны слайдерууд
const sliderSens = document.getElementById('slider-sens');
const sliderAccel = document.getElementById('slider-accel');
const sliderGyro = document.getElementById('slider-gyro');
const btnGyro = document.getElementById('btn-toggle-gyro');

sliderSens.value = userSettings.sens;
document.getElementById('val-sens').textContent = userSettings.sens;
sliderAccel.value = userSettings.accel;
document.getElementById('val-accel').textContent = userSettings.accel;
sliderGyro.value = userSettings.gyroSens;
document.getElementById('val-gyro').textContent = userSettings.gyroSens;
btnGyro.textContent = userSettings.gyroEnabled ? 'ON (Асаалттай)' : 'OFF (Асаах)';
btnGyro.style.background = userSettings.gyroEnabled ? '#22c55e' : '#475569';

sliderSens.addEventListener('input', (e) => {
  userSettings.sens = parseFloat(e.target.value);
  document.getElementById('val-sens').textContent = userSettings.sens;
  saveSettings();
});
sliderAccel.addEventListener('input', (e) => {
  userSettings.accel = parseFloat(e.target.value);
  document.getElementById('val-accel').textContent = userSettings.accel;
  saveSettings();
});
sliderGyro.addEventListener('input', (e) => {
  userSettings.gyroSens = parseFloat(e.target.value);
  document.getElementById('val-gyro').textContent = userSettings.gyroSens;
  saveSettings();
});

// Gyroscope асаах/унтраах (iOS болон Android дэмжинэ)
btnGyro.addEventListener('click', async () => {
  if (!userSettings.gyroEnabled) {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') return alert('Gyroscope зөвшөөрөл олгогдсонгүй.');
      } catch (err) {}
    }
    userSettings.gyroEnabled = true;
    btnGyro.textContent = 'ON (Асаалттай)';
    btnGyro.style.background = '#22c55e';
  } else {
    userSettings.gyroEnabled = false;
    btnGyro.textContent = 'OFF (Асаах)';
    btnGyro.style.background = '#475569';
  }
  saveSettings();
});

// Gyroscope мэдрэгчийн өгөгдөл
let lastBeta = null;
let lastGamma = null;
window.addEventListener('deviceorientation', (e) => {
  if (!userSettings.gyroEnabled || !isPlaying || isHudEditing) return;
  if (e.beta === null || e.gamma === null) return;

  if (lastBeta !== null && lastGamma !== null) {
    let dBeta = e.beta - lastBeta;
    let dGamma = e.gamma - lastGamma;
    if (Math.abs(dBeta) < 15 && Math.abs(dGamma) < 15) {
      const gFactor = userSettings.gyroSens * 0.015;
      // Утас хэвтээ (Landscape) барьсан үед чиглүүлэх
      myState.yaw -= dBeta * gFactor;
      myState.pitch += dGamma * gFactor;
      myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch));
    }
  }
  lastBeta = e.beta;
  lastGamma = e.gamma;
});

// Тохиргооны цонх нээх/хаах
document.getElementById('btn-open-settings').addEventListener('click', () => {
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('settings-modal').classList.remove('hidden');
});
document.getElementById('btn-close-settings').addEventListener('click', () => {
  document.getElementById('settings-modal').classList.add('hidden');
});

// HUD CUSTOMIZE (Товчлуур чирж байрлалыг өөрчлөх)
let backupHud = null;
document.getElementById('btn-enter-hud-edit').addEventListener('click', () => {
  backupHud = JSON.parse(JSON.stringify(userSettings.hud));
  isHudEditing = true;
  document.getElementById('settings-modal').classList.add('hidden');
  document.getElementById('hud-editor-bar').classList.remove('hidden');
  document.getElementById('hud-controls-layer').classList.add('hud-editing');
});

document.getElementById('btn-hud-close').addEventListener('click', () => {
  if (backupHud) userSettings.hud = backupHud;
  applyHudLayout();
  exitHudEditor();
});

document.getElementById('btn-hud-reset').addEventListener('click', () => {
  userSettings.hud = JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT));
  applyHudLayout();
});

document.getElementById('btn-hud-apply').addEventListener('click', () => {
  saveSettings();
  exitHudEditor();
});

function exitHudEditor() {
  isHudEditing = false;
  document.getElementById('hud-editor-bar').classList.add('hidden');
  document.getElementById('hud-controls-layer').classList.remove('hud-editing');
}

const sliderBtnScale = document.getElementById('slider-btn-scale');
sliderBtnScale.addEventListener('input', (e) => {
  if (!isHudEditing || !selectedHudId) return;
  const sc = parseFloat(e.target.value);
  userSettings.hud[selectedHudId].scale = sc;
  applyHudLayout();
});

// HUD товчнуудыг хуруугаар/хулганаар чирэх логик
document.querySelectorAll('.hud-item').forEach(el => {
  let dragging = false;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  const onDown = (clientX, clientY) => {
    if (!isHudEditing) return;
    dragging = true;
    selectedHudId = el.dataset.id;
    document.querySelectorAll('.hud-item').forEach(i => i.classList.remove('selected-hud'));
    el.classList.add('selected-hud');
    sliderBtnScale.value = userSettings.hud[selectedHudId].scale || 1.0;

    const rect = el.getBoundingClientRect();
    startX = clientX;
    startY = clientY;
    origLeft = rect.left;
    origTop = rect.top;
  };

  const onMove = (clientX, clientY) => {
    if (!dragging || !isHudEditing) return;
    const newLeft = Math.max(0, Math.min(window.innerWidth - 60, origLeft + (clientX - startX)));
    const newTop = Math.max(0, Math.min(window.innerHeight - 60, origTop + (clientY - startY)));
    userSettings.hud[selectedHudId] = {
      left: Math.round(newLeft),
      top: Math.round(newTop),
      scale: userSettings.hud[selectedHudId].scale || 1.0
    };
    applyHudLayout();
  };

  el.addEventListener('touchstart', (e) => {
    if (isHudEditing) { e.preventDefault(); onDown(e.touches[0].clientX, e.touches[0].clientY); }
  }, { passive: false });
  window.addEventListener('touchmove', (e) => {
    if (dragging) { onMove(e.touches[0].clientX, e.touches[0].clientY); }
  }, { passive: false });
  window.addEventListener('touchend', () => { dragging = false; });

  el.addEventListener('mousedown', (e) => { if (isHudEditing) onDown(e.clientX, e.clientY); });
  window.addEventListener('mousemove', (e) => { if (dragging) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { dragging = false; });
});

applyHudLayout();

// ---------------- МЭДРЭГЧТЭЙ JOYSTICK БА ТОВЧЛУУДУУД ----------------
let joyVec = { x: 0, y: 0 };
let joyTouchId = null;
const joyBase = document.getElementById('ctrl-joystick');
const joyStick = document.getElementById('joystick-stick');

joyBase.addEventListener('touchstart', (e) => {
  if (isHudEditing) return;
  e.preventDefault();
  joyTouchId = e.changedTouches[0].identifier;
}, { passive: false });

joyBase.addEventListener('touchmove', (e) => {
  if (isHudEditing) return;
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === joyTouchId) {
      const rect = joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width / 2;
      let dx = t.clientX - cx;
      let dy = t.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
      joyVec.x = dx / maxR;
      joyVec.y = dy / maxR;
    }
  }
}, { passive: false });

const resetJoystick = (e) => {
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === joyTouchId) {
      joyTouchId = null;
      joyVec = { x: 0, y: 0 };
      joyStick.style.transform = `translate(0px, 0px)`;
    }
  }
};
joyBase.addEventListener('touchend', resetJoystick);
joyBase.addEventListener('touchcancel', resetJoystick);

// Дэлгэц дээр хуруугаа чирж хараа эргүүлэх (Standoff 2 Acceleration-тай)
let lookTouchId = null;
let lastLookX = 0;
let lastLookY = 0;
const lookZone = document.getElementById('touch-look-zone');

lookZone.addEventListener('touchstart', (e) => {
  if (isHudEditing) return;
  const t = e.changedTouches[0];
  lookTouchId = t.identifier;
  lastLookX = t.clientX;
  lastLookY = t.clientY;
}, { passive: false });

lookZone.addEventListener('touchmove', (e) => {
  if (isHudEditing) return;
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - lastLookX;
      const dy = t.clientY - lastLookY;
      lastLookX = t.clientX;
      lastLookY = t.clientY;

      // Standoff 2 Sensitivity + Acceleration тооцоолол
      const speedMag = Math.hypot(dx, dy);
      const accelBoost = 1 + (speedMag * 0.015 * userSettings.accel);
      const sensFactor = userSettings.sens * 0.0032 * accelBoost;

      myState.yaw -= dx * sensFactor;
      myState.pitch -= dy * sensFactor;
      myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch));
    }
  }
}, { passive: false });

lookZone.addEventListener('touchend', (e) => {
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null;
  }
});

// Үйлдлийн товчлуурууд (Буудах, Үсрэх, Суух, Цэнэглэх, Зэвсэг солих, Хутга эргүүлэх)
function bindTouchButton(id, onPress, onRelease) {
  const btn = document.getElementById(id);
  btn.addEventListener('touchstart', (e) => {
    if (isHudEditing) return;
    e.preventDefault();
    btn.classList.add('pressed');
    if (onPress) onPress();
  }, { passive: false });

  btn.addEventListener('touchend', (e) => {
    if (isHudEditing) return;
    e.preventDefault();
    btn.classList.remove('pressed');
    if (onRelease) onRelease();
  }, { passive: false });
}

bindTouchButton('ctrl-fire-left', () => handlePrimaryActionDown(), () => { isMouseDown = false; });
bindTouchButton('ctrl-fire-right', () => handlePrimaryActionDown(), () => { isMouseDown = false; });
bindTouchButton('ctrl-jump', () => {
  if (myState.onGround && isPlaying) { myState.vy = 0.18; myState.onGround = false; }
});
bindTouchButton('ctrl-crouch', () => { myState.isCrouching = !myState.isCrouching; });
bindTouchButton('ctrl-reload', () => { if (isPlaying) startReload(); });
bindTouchButton('ctrl-switch', () => {
  if (!isPlaying) return;
  switchWeapon(myState.weapon === 'akr' ? 'knife' : 'akr');
});
bindTouchButton('ctrl-inspect', () => {
  if (isPlaying && myState.weapon === 'knife') triggerButterflyAnim('inspect');
});

// ---------------- ТОГЛООМЫН ҮНДСЭН ЛОГИК ----------------
let obstacleMeshes = [];
let obstaclesData = [];
let arenaHalf = 24;
let opponentMesh = null;
let lasers = [];

let myState = {
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, onGround: true, isCrouching: false,
  hp: 100, ammo: 30, reserveAmmo: 60, isReloading: false,
  weapon: 'akr', knifeAnimTime: 0, knifeAnimType: 'none'
};
const keys = {};
let isMouseDown = false;
let isPlaying = false;
let lastFireTime = 0;
let reloadTimer = null;
let hitPopupTimer = null;

document.getElementById('btn-create-room').addEventListener('click', () => socket.emit('createRoom'));
document.getElementById('btn-join-room').addEventListener('click', () => {
  const code = document.getElementById('input-room-code').value.trim();
  if (code.length !== 4) {
    document.getElementById('home-error').textContent = '4 оронтой код оруулна уу.';
    return;
  }
  socket.emit('joinRoom', code);
});

socket.on('errorMsg', (msg) => { document.getElementById('home-error').textContent = msg; });
socket.on('roomCreated', ({ code }) => {
  document.getElementById('display-room-code').textContent = code;
  document.getElementById('screen-home').classList.remove('active');
  document.getElementById('screen-wait').classList.add('active');
});

function build3DWorld(obstacles, halfSize, opponentColor) {
  obstacleMeshes.forEach(m => scene.remove(m));
  obstacleMeshes = [];
  obstaclesData = obstacles;
  arenaHalf = halfSize;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
  const borders = [
    { x: 0, z: -halfSize - 0.5, w: halfSize * 2 + 2, d: 1, h: 4 },
    { x: 0, z: halfSize + 0.5, w: halfSize * 2 + 2, d: 1, h: 4 },
    { x: -halfSize - 0.5, z: 0, w: 1, d: halfSize * 2, h: 4 },
    { x: halfSize + 0.5, z: 0, w: 1, d: halfSize * 2, h: 4 }
  ];
  borders.forEach(b => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    m.position.set(b.x, b.h / 2, b.z);
    scene.add(m); obstacleMeshes.push(m);
  });

  obstacles.forEach(ob => {
    const color = ob.type === 'crate' ? 0xb45309 : (ob.type === 'pillar' ? 0x0284c7 : 0x64748b);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(ob.w, ob.h, ob.d), new THREE.MeshStandardMaterial({ color }));
    mesh.position.set(ob.x, ob.h / 2, ob.z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh); obstacleMeshes.push(mesh);
  });

  if (opponentMesh) scene.remove(opponentMesh);
  opponentMesh = createCS2Character(opponentColor);
  scene.add(opponentMesh);
}

function switchWeapon(wType) {
  if (reloadTimer) {
    clearTimeout(reloadTimer);
    myState.isReloading = false;
    document.getElementById('reload-status').classList.add('hidden');
  }
  myState.weapon = wType;
  if (wType === 'akr') {
    firstPersonAKR.visible = true;
    firstPersonKnife.visible = false;
    document.getElementById('weapon-name').textContent = 'AKR-47';
    document.getElementById('ctrl-switch').textContent = '🦋';
  } else {
    firstPersonAKR.visible = false;
    firstPersonKnife.visible = true;
    document.getElementById('weapon-name').textContent = 'BUTTERFLY';
    document.getElementById('ctrl-switch').textContent = '🔫';
    triggerButterflyAnim('draw');
  }
}

function triggerButterflyAnim(type) {
  myState.knifeAnimType = type;
  myState.knifeAnimTime = Date.now();
  if (type === 'slash') playSound('knifeSlash');
  else playSound('knifeSpin');
}

function updateAmmoDisplay() {
  document.getElementById('my-ammo').textContent = myState.ammo;
  document.getElementById('my-reserve').textContent = myState.reserveAmmo;
  document.getElementById('my-ammo').style.color = myState.ammo <= 7 ? '#f87171' : '#fde047';
}

function updateScoreUI(players) {
  for (const pid of Object.keys(players)) {
    const p = players[pid];
    if (p.role === 'host') document.getElementById('kills-host').textContent = p.kills;
    if (p.role === 'guest') document.getElementById('kills-guest').textContent = p.kills;
    if (pid === socket.id) {
      myState.hp = p.hp;
      document.getElementById('my-hp-text').textContent = p.hp;
      document.getElementById('my-hp-fill').style.width = `${p.hp}%`;
      if (typeof p.ammo === 'number') {
        myState.ammo = p.ammo;
        myState.reserveAmmo = p.reserveAmmo;
        updateAmmoDisplay();
      }
    }
  }
}

function applySpawnPositions(players) {
  const me = players[socket.id];
  const oppId = Object.keys(players).find(id => id !== socket.id);
  const opp = players[oppId];

  if (reloadTimer) clearTimeout(reloadTimer);
  myState.isReloading = false;
  myState.isCrouching = false;
  document.getElementById('reload-status').classList.add('hidden');
  switchWeapon('akr');

  myState.x = me.x; myState.y = me.y; myState.z = me.z;
  myState.yaw = me.yaw; myState.pitch = 0;

  if (opponentMesh && opp) {
    opponentMesh.position.set(opp.x, opp.y, opp.z);
    opponentMesh.rotation.y = opp.yaw;
  }
  updateScoreUI(players);
}

function startReload() {
  if (myState.weapon !== 'akr' || myState.isReloading || myState.ammo >= 30 || myState.reserveAmmo <= 0) return;
  myState.isReloading = true;
  document.getElementById('reload-status').classList.remove('hidden');
  playSound('reload');

  reloadTimer = setTimeout(() => {
    myState.isReloading = false;
    document.getElementById('reload-status').classList.add('hidden');
    socket.emit('reloadWeapon');
    playSound('reload');
  }, 1500);
}

function handlePrimaryActionDown() {
  isMouseDown = true;
  if (!isPlaying) return;
  if (myState.weapon === 'knife') {
    const now = Date.now();
    if (now - lastFireTime > 450) {
      lastFireTime = now;
      triggerButterflyAnim('slash');
      socket.emit('knifeAttack');
    }
  } else if (myState.ammo === 0 && !myState.isReloading) {
    if (myState.reserveAmmo > 0) startReload();
    else playSound('empty');
  }
}

socket.on('ammoUpdated', ({ ammo, reserveAmmo }) => {
  myState.ammo = ammo;
  myState.reserveAmmo = reserveAmmo;
  updateAmmoDisplay();
});

socket.on('hitIndicator', ({ shooterId, damage, isHeadshot, isKnife }) => {
  if (shooterId !== socket.id) return;
  const popup = document.getElementById('hit-popup');
  if (isHeadshot) {
    playSound('headshot');
    popup.textContent = isKnife ? '🔪 -100 BACKSTAB!' : '🎯 -100 HEADSHOT!';
    popup.style.color = '#ef4444';
  } else {
    popup.textContent = `-${damage}`;
    popup.style.color = '#facc15';
  }
  popup.classList.remove('hidden');
  if (hitPopupTimer) clearTimeout(hitPopupTimer);
  hitPopupTimer = setTimeout(() => popup.classList.add('hidden'), 900);
});

socket.on('gameStart', ({ obstacles, arenaHalf, players, round }) => {
  const oppId = Object.keys(players).find(id => id !== socket.id);
  const opp = players[oppId];

  build3DWorld(obstacles, arenaHalf, opp.color);
  applySpawnPositions(players);
  document.getElementById('round-num').textContent = round || 1;

  document.getElementById('screen-home').classList.remove('active');
  document.getElementById('screen-wait').classList.remove('active');
  document.getElementById('gameover-overlay').classList.add('hidden');
  document.getElementById('round-banner').classList.add('hidden');
  document.getElementById('game-hud').classList.remove('hidden');

  if (!isMobile && document.pointerLockElement !== renderer.domElement) {
    document.getElementById('lock-prompt').classList.remove('hidden');
  }
  isPlaying = true;
});

socket.on('opponentMoved', ({ x, y, z, yaw, isMoving, weapon }) => {
  if (opponentMesh) {
    opponentMesh.position.set(x, y, z);
    opponentMesh.rotation.y = yaw;
    opponentMesh.userData.isMoving = isMoving;
    opponentMesh.userData.thirdPersonAKR.visible = weapon !== 'knife';
    opponentMesh.userData.thirdPersonKnife.visible = weapon === 'knife';
  }
});

socket.on('hpUpdated', ({ players }) => updateScoreUI(players));

socket.on('roundEnded', ({ winnerId, finishedRound, nextRound, players }) => {
  isPlaying = false;
  isMouseDown = false;
  firstPersonAKR.userData.flash.visible = false;
  updateScoreUI(players);

  const msg = winnerId === socket.id ? '🔥 ТА ЭНЭ РАУНДАД ЯЛЛАА!' : '💀 ТА УСТГАГДЛАА!';
  document.getElementById('round-banner-title').textContent = `РАУНД ${finishedRound} ДУУСЛАА!`;
  document.getElementById('round-banner-sub').textContent = `${msg} — Раунд ${nextRound} эхэлж байна...`;
  document.getElementById('round-banner').classList.remove('hidden');
});

socket.on('roundStarted', ({ round, players }) => {
  applySpawnPositions(players);
  document.getElementById('round-num').textContent = round;
  document.getElementById('round-banner').classList.add('hidden');
  isPlaying = true;
});

socket.on('bulletFired', ({ shooterId, startX, startY, startZ, endX, endY, endZ, hitPlayer, isHeadshot }) => {
  if (shooterId === socket.id) playSound('shoot');
  const points = [new THREE.Vector3(startX, startY, startZ), new THREE.Vector3(endX, endY, endZ)];
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const color = isHeadshot ? 0xdc2626 : (hitPlayer ? 0xf97316 : 0xfacc15);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
  scene.add(line);
  lasers.push({ line, expires: Date.now() + 95 });
});

socket.on('matchOver', ({ winnerId, players }) => {
  isPlaying = false;
  isMouseDown = false;
  updateScoreUI(players);
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('lock-prompt').classList.add('hidden');
  document.getElementById('round-banner').classList.add('hidden');

  const title = document.getElementById('winner-title');
  title.textContent = winnerId === socket.id ? '🏆 БАЯР ХҮРГЭЕ! ТА ЯЛЛАА!' : '😔 ТА ХОЖИГДЛОО!';
  title.style.color = winnerId === socket.id ? '#4ade80' : '#f87171';
  document.getElementById('gameover-overlay').classList.remove('hidden');
});

document.getElementById('btn-play-again').addEventListener('click', () => socket.emit('playAgain'));
socket.on('opponentDisconnected', () => {
  isPlaying = false;
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('modal-disconnect').classList.remove('hidden');
});

// Компьютер дээр хулгана түгжих
const lockPrompt = document.getElementById('lock-prompt');
lockPrompt.addEventListener('click', () => {
  if (!isMobile) renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer.domElement) {
    lockPrompt.classList.add('hidden');
  } else if (isPlaying && !isMobile && document.getElementById('settings-modal').classList.contains('hidden')) {
    lockPrompt.classList.remove('hidden');
  }
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  const sens = userSettings.sens * 0.0012;
  myState.yaw -= e.movementX * sens;
  myState.pitch -= e.movementY * sens;
  myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch));
});

document.addEventListener('mousedown', (e) => {
  if (e.button === 0 && !isMobile && document.pointerLockElement === renderer.domElement) {
    handlePrimaryActionDown();
  }
});
document.addEventListener('mouseup', (e) => { if (e.button === 0) isMouseDown = false; });

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!isPlaying) return;
  if (e.code === 'Digit1') switchWeapon('akr');
  if (e.code === 'Digit3') switchWeapon('knife');
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyC') myState.isCrouching = !myState.isCrouching;
  if (e.code === 'KeyF' && myState.weapon === 'knife') triggerButterflyAnim('inspect');
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function canMoveTo(nx, nz) {
  const r = 0.7;
  if (nx - r < -arenaHalf || nx + r > arenaHalf || nz - r < -arenaHalf || nz + r > arenaHalf) return false;
  for (const ob of obstaclesData) {
    if (Math.abs(nx - ob.x) < ob.w / 2 + r && Math.abs(nz - ob.z) < ob.d / 2 + r) return false;
  }
  return true;
}

function updateButterflyAnimation(now, isMoving) {
  const elapsed = (now - myState.knifeAnimTime) / 1000;
  const h1 = firstPersonKnife.userData.handle1;
  const h2 = firstPersonKnife.userData.handle2;
  const walkBob = isMoving ? Math.sin(now / 85) * 0.012 : 0;

  if (myState.knifeAnimType === 'draw' && elapsed < 0.65) {
    const t = elapsed / 0.65;
    firstPersonKnife.rotation.z = Math.sin(t * Math.PI * 2) * 1.4;
    firstPersonKnife.rotation.y = (1 - t) * Math.PI * 2;
    h1.rotation.x = Math.sin(t * Math.PI) * 2.5;
    h2.rotation.x = -Math.sin(t * Math.PI) * 2.5;
  } else if (myState.knifeAnimType === 'inspect' && elapsed < 1.1) {
    const t = elapsed / 1.1;
    firstPersonKnife.rotation.x = Math.sin(t * Math.PI * 4) * 0.8;
    firstPersonKnife.rotation.y = t * Math.PI * 4;
    firstPersonKnife.rotation.z = Math.sin(t * Math.PI * 2) * 1.6;
    h1.rotation.x = Math.sin(t * Math.PI * 3) * 2.8;
    h2.rotation.x = -Math.sin(t * Math.PI * 3) * 2.8;
  } else if (myState.knifeAnimType === 'slash' && elapsed < 0.35) {
    const t = elapsed / 0.35;
    firstPersonKnife.position.z = -0.38 - Math.sin(t * Math.PI) * 0.25;
    firstPersonKnife.rotation.x = -Math.sin(t * Math.PI) * 0.9;
    firstPersonKnife.rotation.z = Math.sin(t * Math.PI) * 0.7;
  } else {
    myState.knifeAnimType = 'none';
    firstPersonKnife.position.set(0.26, -0.22 + walkBob, -0.38);
    firstPersonKnife.rotation.set(0.15, 0.2, 0.15);
    h1.rotation.x = 0; h2.rotation.x = 0;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const now = Date.now();
  const canControl = isPlaying && !isHudEditing && (isMobile || document.pointerLockElement === renderer.domElement);

  if (canControl) {
    if (myState.weapon === 'akr' && isMouseDown && !myState.isReloading && now - lastFireTime > 140) {
      if (myState.ammo > 0) {
        lastFireTime = now;
        firstPersonAKR.position.z = -0.25;
        firstPersonAKR.rotation.x = 0.08;
        firstPersonAKR.userData.flash.visible = true;
        socket.emit('shoot', { pitch: myState.pitch });

        if (myState.ammo === 1 && myState.reserveAmmo > 0) setTimeout(() => startReload(), 160);
      } else {
        lastFireTime = now;
        playSound('empty');
      }
    } else if (now - lastFireTime > 55) {
      firstPersonAKR.userData.flash.visible = false;
    }

    let speed = myState.weapon === 'knife' ? 0.165 : 0.14;
    if (myState.isCrouching) speed *= 0.55;

    let forward = -joyVec.y;
    let right = joyVec.x;
    if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) right += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;

    const isMoving = Math.hypot(forward, right) > 0.1;

    if (isMoving) {
      const len = Math.max(1, Math.hypot(forward, right));
      forward /= len;
      right /= len;

      const sin = Math.sin(myState.yaw);
      const cos = Math.cos(myState.yaw);
      const vx = (-sin * forward + cos * right) * speed;
      const vz = (-cos * forward - sin * right) * speed;

      if (canMoveTo(myState.x + vx, myState.z)) myState.x += vx;
      if (canMoveTo(myState.x, myState.z + vz)) myState.z += vz;
    }

    if (keys['Space'] && myState.onGround) {
      myState.vy = 0.18;
      myState.onGround = false;
    }
    myState.y += myState.vy;
    if (myState.y > 0) myState.vy -= 0.01;
    else { myState.y = 0; myState.vy = 0; myState.onGround = true; }

    const eyeHeight = myState.isCrouching ? 1.0 : 1.5;
    camera.position.set(myState.x, myState.y + eyeHeight, myState.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = myState.yaw;
    camera.rotation.x = myState.pitch;

    if (myState.weapon === 'akr') {
      const targetRotX = myState.isReloading ? -0.55 : 0;
      const targetPosY = myState.isReloading ? -0.34 : -0.24;
      const walkBob = isMoving && !myState.isReloading ? Math.sin(now / 90) * 0.012 : 0;

      firstPersonAKR.position.z += (-0.35 - firstPersonAKR.position.z) * 0.25;
      firstPersonAKR.position.y += (targetPosY + walkBob - firstPersonAKR.position.y) * 0.2;
      firstPersonAKR.rotation.x += (targetRotX - firstPersonAKR.rotation.x) * 0.2;
    } else {
      updateButterflyAnimation(now, isMoving);
    }

    socket.emit('moveUpdate', {
      x: myState.x, y: myState.y, z: myState.z, yaw: myState.yaw, isMoving, weapon: myState.weapon
    });
  }

  if (opponentMesh) {
    const ud = opponentMesh.userData;
    if (ud.isMoving) {
      ud.walkPhase += 0.22;
      ud.leftLeg.rotation.x = Math.sin(ud.walkPhase) * 0.55;
      ud.rightLeg.rotation.x = -Math.sin(ud.walkPhase) * 0.55;
    } else {
      ud.leftLeg.rotation.x *= 0.8;
      ud.rightLeg.rotation.x *= 0.8;
    }
  }

  for (let i = lasers.length - 1; i >= 0; i--) {
    if (now > lasers[i].expires) {
      scene.remove(lasers[i].line);
      lasers.splice(i, 1);
    }
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();