const socket = io();
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || ('ontouchstart' in window && window.innerWidth < 1024);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd97706); // Mirage нарлаг тэнгэр
scene.fog = new THREE.Fog(0xfde68a, 24, 78);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xfffbeb, 0.7));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(22, 38, 18);
dirLight.castShadow = true;
scene.add(dirLight);

// Mirage элсэн чулуун шал
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(56, 56),
  new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
scene.add(new THREE.GridHelper(56, 28, 0xb49468, 0xc7a87c));

// ---------------- 1. 3D AKR-47 БУУ ----------------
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

  const flash = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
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

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.24), bladeMat); blade.position.set(0, 0, -0.12);
  const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.23), edgeMat); edgeGlow.position.set(0, -0.014, -0.12);

  const handle1 = new THREE.Group();
  const h1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.23), handleMat1); h1Mesh.position.set(0, 0, 0.115);
  handle1.add(h1Mesh); handle1.position.set(0, 0.014, 0);

  const handle2 = new THREE.Group();
  const h2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.23), handleMat2); h2Mesh.position.set(0, 0, 0.115);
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

// ---------------- 3. 3D C4 BOMB MODEL ----------------
function createC4BombMesh() {
  const c4 = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.32), new THREE.MeshStandardMaterial({ color: 0x3f6212 }));
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  screen.position.set(0, 0.08, 0);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
  light.position.set(0.14, 0.1, 0.08);
  c4.add(body, screen, light);
  c4.userData.light = light;
  return c4;
}

const plantedC4Mesh = createC4BombMesh();
plantedC4Mesh.visible = false;
scene.add(plantedC4Mesh);

// ---------------- 4. CS2 ХҮНИЙ ДҮР ----------------
function createCS2Character(team) {
  const charGroup = new THREE.Group();
  const teamColor = team === 'blue' ? 0x2563eb : 0xdc2626;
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

// ---------------- БОДИТ ДУУНЫ СИСТЕМ ----------------
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function createNoiseBuffer(duration) {
  const bufferSize = Math.floor(audioCtx.sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playSound(type, volumeScale = 1.0) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;

  if (type === 'akrShoot') {
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(0.22);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.2);
    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.45 * volumeScale, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(filter); filter.connect(nGain); nGain.connect(audioCtx.destination);
    noise.start(now);

    const osc = audioCtx.createOscillator();
    const oGain = audioCtx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    oGain.gain.setValueAtTime(0.4 * volumeScale, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(oGain); oGain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.14);
  } else if (type === 'footstep') {
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(0.09);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(280, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.26 * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    noise.start(now);
  } else if (type === 'bombBeep') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(1250, now);
    gain.gain.setValueAtTime(0.18 * volumeScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.08);
  } else if (type === 'explosion') {
    const noise = audioCtx.createBufferSource();
    noise.buffer = createNoiseBuffer(0.9);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(320, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    noise.start(now);
  } else if (type === 'headshot') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(1050, now);
    osc.frequency.exponentialRampToValueAtTime(1550, now + 0.16);
    gain.gain.setValueAtTime(0.25, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.18);
  } else if (type === 'knifeSpin' || type === 'knifeSlash' || type === 'empty' || type === 'reload') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type === 'knifeSlash' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(type === 'empty' ? 600 : 480, now);
    gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.1);
  }
}

// ---------------- LOBBY, PARTY & CUSTOM ROOM UI ----------------
let pendingPartyInvite = null, isCustomHost = false;
function showLobbyToast(msg) {
  const el = document.getElementById('lobby-toast');
  el.textContent = msg;
  setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 3500);
}

socket.on('profileInit', ({ playerCode, name }) => {
  document.getElementById('my-player-code').textContent = `#${playerCode}`;
  document.getElementById('input-player-name').value = name;
});
document.getElementById('input-player-name').addEventListener('change', (e) => socket.emit('updateName', e.target.value));
socket.on('lobbyToast', (msg) => showLobbyToast(msg));

document.getElementById('btn-send-invite').addEventListener('click', () => {
  const code = document.getElementById('input-invite-code').value.trim();
  if (code.length === 4) socket.emit('inviteToParty', code);
});
socket.on('partyInviteReceived', ({ fromName, fromCode, partyId }) => {
  pendingPartyInvite = partyId;
  document.getElementById('invite-popup-text').textContent = `${fromName} (#${fromCode}) таныг Party-даа урилаа!`;
  document.getElementById('invite-popup').classList.remove('hidden');
});
document.getElementById('btn-accept-invite').addEventListener('click', () => {
  if (pendingPartyInvite) socket.emit('acceptPartyInvite', pendingPartyInvite);
  document.getElementById('invite-popup').classList.add('hidden');
});
document.getElementById('btn-decline-invite').addEventListener('click', () => document.getElementById('invite-popup').classList.add('hidden'));
document.getElementById('btn-leave-party').addEventListener('click', () => socket.emit('leaveParty'));

socket.on('partyUpdated', ({ leaderId, members }) => {
  const list = document.getElementById('party-members-list');
  list.innerHTML = '';
  members.forEach(m => {
    const div = document.createElement('div');
    div.className = 'party-member';
    div.innerHTML = `<span>${m.isLeader ? '👑' : '🪖'} ${m.name}</span><span style="color:#fde047;">#${m.code}</span>`;
    list.appendChild(div);
  });
  const isLeader = leaderId === socket.id;
  document.getElementById('btn-leave-party').classList.toggle('hidden', members.length <= 1);
  document.getElementById('btn-play-match').disabled = !isLeader;
  document.getElementById('btn-play-match').style.opacity = isLeader ? '1' : '0.6';
});

document.getElementById('btn-play-match').addEventListener('click', () => socket.emit('startMatchmaking'));
document.getElementById('btn-cancel-match').addEventListener('click', () => socket.emit('cancelMatchmaking'));
socket.on('matchmakingStatus', ({ searching }) => {
  document.getElementById('btn-play-match').classList.toggle('hidden', searching);
  document.getElementById('btn-cancel-match').classList.toggle('hidden', !searching);
});

document.getElementById('btn-create-custom').addEventListener('click', () => socket.emit('createCustomRoom'));
document.getElementById('btn-join-custom').addEventListener('click', () => {
  const code = document.getElementById('input-custom-code').value.trim();
  if (code.length === 4) socket.emit('joinCustomRoom', code);
});
document.getElementById('btn-switch-team').addEventListener('click', () => socket.emit('switchCustomTeam'));
document.getElementById('btn-start-custom').addEventListener('click', () => socket.emit('startCustomMatch'));

socket.on('customRoomUpdated', ({ code, hostId, lobbyPlayers }) => {
  isCustomHost = hostId === socket.id;
  document.getElementById('display-room-code').textContent = code;
  document.getElementById('screen-home').classList.remove('active');
  document.getElementById('screen-wait').classList.add('active');

  const blueList = document.getElementById('custom-blue-list');
  const redList = document.getElementById('custom-red-list');
  blueList.innerHTML = ''; redList.innerHTML = '';
  lobbyPlayers.forEach(p => {
    const item = document.createElement('div');
    item.className = 'team-player-item';
    item.textContent = p.name;
    if (p.team === 'blue') blueList.appendChild(item);
    else redList.appendChild(item);
  });
  document.getElementById('btn-start-custom').classList.toggle('hidden', !isCustomHost);
});

// ---------------- STANDOFF 2 ТОХИРГОО БА HUD ----------------
const DEFAULT_HUD_LAYOUT = {
  joystick: { left: 40, bottom: 35, scale: 1.0 },
  fireLeft: { left: 45, top: 65, scale: 1.0 },
  fireRight: { right: 95, bottom: 95, scale: 1.0 },
  jump: { right: 25, bottom: 135, scale: 0.95 },
  crouch: { right: 25, bottom: 65, scale: 0.95 },
  walk: { left: 175, bottom: 45, scale: 0.9 },
  reload: { right: 175, bottom: 65, scale: 0.95 },
  switch: { right: 95, bottom: 20, scale: 0.95 },
  inspect: { right: 175, bottom: 135, scale: 0.85 },
  bomb: { right: 95, bottom: 175, scale: 1.0 }
};

let userSettings = JSON.parse(localStorage.getItem('fps_settings_v3')) || {
  sens: 1.8, accel: 1.2, gyroEnabled: false, gyroSens: 1.5,
  hud: JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT))
};

let isHudEditing = false, selectedHudId = 'fireLeft';
function applyHudLayout() {
  const map = {
    joystick: 'ctrl-joystick', fireLeft: 'ctrl-fire-left', fireRight: 'ctrl-fire-right',
    jump: 'ctrl-jump', crouch: 'ctrl-crouch', walk: 'ctrl-walk',
    reload: 'ctrl-reload', switch: 'ctrl-switch', inspect: 'ctrl-inspect', bomb: 'ctrl-bomb'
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
function saveSettings() { localStorage.setItem('fps_settings_v3', JSON.stringify(userSettings)); }

const sliderSens = document.getElementById('slider-sens'), sliderAccel = document.getElementById('slider-accel'), sliderGyro = document.getElementById('slider-gyro'), btnGyro = document.getElementById('btn-toggle-gyro');
sliderSens.value = userSettings.sens; document.getElementById('val-sens').textContent = userSettings.sens;
sliderAccel.value = userSettings.accel; document.getElementById('val-accel').textContent = userSettings.accel;
sliderGyro.value = userSettings.gyroSens; document.getElementById('val-gyro').textContent = userSettings.gyroSens;
btnGyro.textContent = userSettings.gyroEnabled ? 'ON (Асаалттай)' : 'OFF (Асаах)';
btnGyro.style.background = userSettings.gyroEnabled ? '#22c55e' : '#475569';

sliderSens.addEventListener('input', (e) => { userSettings.sens = parseFloat(e.target.value); document.getElementById('val-sens').textContent = userSettings.sens; saveSettings(); });
sliderAccel.addEventListener('input', (e) => { userSettings.accel = parseFloat(e.target.value); document.getElementById('val-accel').textContent = userSettings.accel; saveSettings(); });
sliderGyro.addEventListener('input', (e) => { userSettings.gyroSens = parseFloat(e.target.value); document.getElementById('val-gyro').textContent = userSettings.gyroSens; saveSettings(); });

btnGyro.addEventListener('click', async () => {
  if (!userSettings.gyroEnabled) {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try { const perm = await DeviceOrientationEvent.requestPermission(); if (perm !== 'granted') return; } catch (err) {}
    }
    userSettings.gyroEnabled = true; btnGyro.textContent = 'ON (Асаалттай)'; btnGyro.style.background = '#22c55e';
  } else {
    userSettings.gyroEnabled = false; btnGyro.textContent = 'OFF (Асаах)'; btnGyro.style.background = '#475569';
  }
  saveSettings();
});

let lastBeta = null, lastGamma = null;
window.addEventListener('deviceorientation', (e) => {
  if (!userSettings.gyroEnabled || !isPlaying || isHudEditing || e.beta === null || e.gamma === null) return;
  if (lastBeta !== null && lastGamma !== null) {
    let dBeta = e.beta - lastBeta, dGamma = e.gamma - lastGamma;
    if (Math.abs(dBeta) < 15 && Math.abs(dGamma) < 15) {
      const gFactor = userSettings.gyroSens * 0.015;
      myState.yaw -= dBeta * gFactor;
      myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch + dGamma * gFactor));
    }
  }
  lastBeta = e.beta; lastGamma = e.gamma;
});

document.getElementById('btn-open-settings').addEventListener('click', () => {
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('settings-modal').classList.remove('hidden');
});
document.getElementById('btn-close-settings').addEventListener('click', () => document.getElementById('settings-modal').classList.add('hidden'));

let backupHud = null;
document.getElementById('btn-enter-hud-edit').addEventListener('click', () => {
  backupHud = JSON.parse(JSON.stringify(userSettings.hud));
  isHudEditing = true;
  document.getElementById('settings-modal').classList.add('hidden');
  document.getElementById('hud-editor-bar').classList.remove('hidden');
  document.getElementById('hud-controls-layer').classList.add('hud-editing');
});
document.getElementById('btn-hud-close').addEventListener('click', () => { if (backupHud) userSettings.hud = backupHud; applyHudLayout(); exitHudEditor(); });
document.getElementById('btn-hud-reset').addEventListener('click', () => { userSettings.hud = JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT)); applyHudLayout(); });
document.getElementById('btn-hud-apply').addEventListener('click', () => { saveSettings(); exitHudEditor(); });
function exitHudEditor() {
  isHudEditing = false;
  document.getElementById('hud-editor-bar').classList.add('hidden');
  document.getElementById('hud-controls-layer').classList.remove('hud-editing');
}

const sliderBtnScale = document.getElementById('slider-btn-scale');
sliderBtnScale.addEventListener('input', (e) => { if (isHudEditing && selectedHudId) { userSettings.hud[selectedHudId].scale = parseFloat(e.target.value); applyHudLayout(); } });

document.querySelectorAll('.hud-item').forEach(el => {
  let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
  const onDown = (cx, cy) => {
    if (!isHudEditing) return;
    dragging = true; selectedHudId = el.dataset.id;
    document.querySelectorAll('.hud-item').forEach(i => i.classList.remove('selected-hud'));
    el.classList.add('selected-hud');
    sliderBtnScale.value = userSettings.hud[selectedHudId].scale || 1.0;
    const rect = el.getBoundingClientRect(); startX = cx; startY = cy; origLeft = rect.left; origTop = rect.top;
  };
  const onMove = (cx, cy) => {
    if (!dragging || !isHudEditing) return;
    userSettings.hud[selectedHudId] = {
      left: Math.round(Math.max(0, Math.min(window.innerWidth - 60, origLeft + (cx - startX)))),
      top: Math.round(Math.max(0, Math.min(window.innerHeight - 60, origTop + (cy - startY)))),
      scale: userSettings.hud[selectedHudId].scale || 1.0
    };
    applyHudLayout();
  };
  el.addEventListener('touchstart', (e) => { if (isHudEditing) { e.preventDefault(); onDown(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
  window.addEventListener('touchmove', (e) => { if (dragging) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
  window.addEventListener('touchend', () => { dragging = false; });
  el.addEventListener('mousedown', (e) => { if (isHudEditing) onDown(e.clientX, e.clientY); });
  window.addEventListener('mousemove', (e) => { if (dragging) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { dragging = false; });
});
applyHudLayout();

// ---------------- TOUCH CONTROLS & BOMB HOLD ----------------
let joyVec = { x: 0, y: 0 }, joyTouchId = null;
const joyBase = document.getElementById('ctrl-joystick'), joyStick = document.getElementById('joystick-stick');
joyBase.addEventListener('touchstart', (e) => { if (!isHudEditing) { e.preventDefault(); joyTouchId = e.changedTouches[0].identifier; } }, { passive: false });
joyBase.addEventListener('touchmove', (e) => {
  if (isHudEditing) return;
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === joyTouchId) {
      const rect = joyBase.getBoundingClientRect();
      const maxR = rect.width / 2;
      let dx = t.clientX - (rect.left + maxR), dy = t.clientY - (rect.top + maxR);
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
      joyVec.x = dx / maxR; joyVec.y = dy / maxR;
    }
  }
}, { passive: false });
const resetJoystick = (e) => {
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === joyTouchId) { joyTouchId = null; joyVec = { x: 0, y: 0 }; joyStick.style.transform = `translate(0px, 0px)`; }
  }
};
joyBase.addEventListener('touchend', resetJoystick);
joyBase.addEventListener('touchcancel', resetJoystick);

let lookTouchId = null, lastLookX = 0, lastLookY = 0;
const lookZone = document.getElementById('touch-look-zone');
lookZone