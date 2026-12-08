const socket = io();
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || ('ontouchstart' in window && window.innerWidth < 1024);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x60a5fa);
scene.fog = new THREE.Fog(0xfde68a, 28, 88);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 130);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xfffbeb, 0.72));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(25, 42, 20);
dirLight.castShadow = true;
scene.add(dirLight);

// Sandstone элсэн чулуун шал
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0xd6b88d, roughness: 0.9 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
scene.add(new THREE.GridHelper(60, 30, 0xb49468, 0xc7a87c));

// 1. 3D AKR-47 БУУ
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

// 2. CS2 BUTTERFLY KNIFE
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

// 3. 3D C4 BOMB MODEL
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

// 4. CS2 ХҮНИЙ ДҮР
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

// БОДИТ ДУУНЫ СИСТЕМ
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

// LOBBY, PARTY & CUSTOM ROOM UI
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

// STANDOFF 2 ТОХИРГОО БА HUD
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
  window.addEventListener('touchmove', (e) => { if (dragging && isHudEditing) onMove(e.touches[0].clientX, e.touches[0].clientY); });
  window.addEventListener('touchend', () => { dragging = false; });
  el.addEventListener('mousedown', (e) => { if (isHudEditing) onDown(e.clientX, e.clientY); });
  window.addEventListener('mousemove', (e) => { if (dragging) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', () => { dragging = false; });
});
applyHudLayout();

// TOUCH CONTROLS & BOMB HOLD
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
lookZone.addEventListener('touchstart', (e) => { if (!isHudEditing) { const t = e.changedTouches[0]; lookTouchId = t.identifier; lastLookX = t.clientX; lastLookY = t.clientY; } }, { passive: false });
lookZone.addEventListener('touchmove', (e) => {
  if (isHudEditing) return;
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - lastLookX, dy = t.clientY - lastLookY;
      lastLookX = t.clientX; lastLookY = t.clientY;
      const accelBoost = 1 + (Math.hypot(dx, dy) * 0.015 * userSettings.accel);
      const sensFactor = userSettings.sens * 0.0032 * accelBoost;
      myState.yaw -= dx * sensFactor;
      myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch - dy * sensFactor));
    }
  }
}, { passive: false });
lookZone.addEventListener('touchend', (e) => { for (let i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === lookTouchId) lookTouchId = null; });

function bindTouchButton(id, onPress, onRelease) {
  const btn = document.getElementById(id);
  btn.addEventListener('touchstart', (e) => { if (!isHudEditing) { e.preventDefault(); btn.classList.add('pressed'); if (onPress) onPress(); } }, { passive: false });
  btn.addEventListener('touchend', (e) => { if (!isHudEditing) { e.preventDefault(); btn.classList.remove('pressed'); if (onRelease) onRelease(); } }, { passive: false });
}

bindTouchButton('ctrl-fire-left', () => handlePrimaryActionDown(), () => { isMouseDown = false; });
bindTouchButton('ctrl-fire-right', () => handlePrimaryActionDown(), () => { isMouseDown = false; });
bindTouchButton('ctrl-jump', () => { if (myState.onGround && isPlaying && myState.hp > 0) { myState.vy = 0.18; myState.onGround = false; } });
bindTouchButton('ctrl-crouch', () => { myState.isCrouching = !myState.isCrouching; });
bindTouchButton('ctrl-walk', () => {
  myState.isSlowWalking = !myState.isSlowWalking;
  document.getElementById('ctrl-walk').classList.toggle('active-toggle', myState.isSlowWalking);
});
bindTouchButton('ctrl-reload', () => { if (isPlaying) startReload(); });
bindTouchButton('ctrl-switch', () => { if (isPlaying) switchWeapon(myState.weapon === 'akr' ? 'knife' : 'akr'); });
bindTouchButton('ctrl-inspect', () => { if (isPlaying && myState.weapon === 'knife') triggerButterflyAnim('inspect'); });
bindTouchButton('ctrl-bomb', () => { isHoldingBombAction = true; }, () => { isHoldingBombAction = false; bombHoldProgress = 0; });

// SANDSTONE 3D WORLD & BOMB STATE
let obstacleMeshes = [], obstaclesData = [], bombSitesData = [], arenaHalf = 30;
let remoteMeshes = {}, tracers = [];
let bombState = { planted: false, site: null, x: 0, z: 0, timeLeft: 35, carrierId: null };
let isHoldingBombAction = false;
let bombHoldProgress = 0;

let myState = {
  team: 'blue', hasBomb: false,
  x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, onGround: true,
  isCrouching: false, isSlowWalking: false,
  hp: 100, ammo: 30, reserveAmmo: 60, isReloading: false,
  weapon: 'akr', knifeAnimTime: 0, knifeAnimType: 'none'
};
const keys = {};
let isMouseDown = false, isPlaying = false, lastFireTime = 0, lastFootstepTime = 0;
let reloadTimer = null, hitPopupTimer = null;

function createSiteLabelSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(220, 38, 38, 0.85)';
  ctx.fillRect(20, 20, 216, 88);
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6; ctx.strokeRect(20, 20, 216, 88);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 128, 80);

  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
  sprite.scale.set(3.2, 1.6, 1);
  return sprite;
}

function createWallLetterSprite(letter) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 96px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sprite.scale.set(2.2, 2.2, 1);
  return sprite;
}

function build3DWorld(obstacles, bombSites, halfSize, players) {
  obstacleMeshes.forEach(m => scene.remove(m));
  obstacleMeshes = []; obstaclesData = obstacles; bombSitesData = bombSites || []; arenaHalf = halfSize;

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.85 });
  [
    { x: 0, z: -halfSize - 0.5, w: halfSize * 2 + 2, d: 1, h: 5 },
    { x: 0, z: halfSize + 0.5, w: halfSize * 2 + 2, d: 1, h: 5 },
    { x: -halfSize - 0.5, z: 0, w: 1, d: halfSize * 2, h: 5 },
    { x: halfSize + 0.5, z: 0, w: 1, d: halfSize * 2, h: 5 }
  ].forEach(b => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    m.position.set(b.x, b.h / 2, b.z);
    scene.add(m); obstacleMeshes.push(m);
  });

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.75 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const ctStoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.85 });

  obstacles.forEach(ob => {
    let mesh;
    if (ob.type === 'barrel') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, ob.h, 14), barrelMat);
    } else if (ob.type === 'crate') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(ob.w, ob.h, ob.d), woodMat);
    } else if (ob.type === 'ctWall') {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(ob.w, ob.h, ob.d), ctStoneMat);
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(ob.w, ob.h, ob.d), sandMat);
    }
    mesh.position.set(ob.x, ob.h / 2, ob.z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh); obstacleMeshes.push(mesh);
  });

  const letterA = createWallLetterSprite('A');
  letterA.position.set(28.8, 2.2, -20.5);
  scene.add(letterA); obstacleMeshes.push(letterA);

  const letterB = createWallLetterSprite('B');
  letterB.position.set(-28.8, 2.2, -19.5);
  scene.add(letterB); obstacleMeshes.push(letterB);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f });
  [
    { x: 26, z: -26 }, { x: -26, z: -26 }, { x: 10, z: 26 }, { x: -10, z: 26 }
  ].forEach(pos => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 3.8, 8), trunkMat);
    trunk.position.set(pos.x, 1.9, pos.z);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), leafMat);
    crown.position.set(pos.x, 4.1, pos.z);
    scene.add(trunk, crown);
    obstacleMeshes.push(trunk, crown);
  });

  bombSitesData.forEach(site => {
    const zoneRing = new THREE.Mesh(
      new THREE.RingGeometry(site.radius - 0.25, site.radius, 32),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide })
    );
    zoneRing.rotation.x = -Math.PI / 2;
    zoneRing.position.set(site.x, 0.03, site.z);
    scene.add(zoneRing); obstacleMeshes.push(zoneRing);

    const label = createSiteLabelSprite(`SITE ${site.name}`);
    label.position.set(site.x, 3.4, site.z);
    scene.add(label); obstacleMeshes.push(label);
  });

  Object.values(remoteMeshes).forEach(m => scene.remove(m));
  remoteMeshes = {};
  for (const pid of Object.keys(players)) {
    if (pid === socket.id) continue;
    const p = players[pid];
    const charMesh = createCS2Character(p.team);
    charMesh.position.set(p.x, p.y, p.z);
    charMesh.rotation.y = p.yaw;
    scene.add(charMesh);
    remoteMeshes[pid] = charMesh;
  }
}

function updateRoleBanner() {
  const banner = document.getElementById('role-banner');
  if (bombState.planted) {
    banner.textContent = myState.team === 'blue'
      ? `🚨 ${bombState.site} SITE ДЭЭР БОМБ ТАВИГДЛАА! ОЧИЖ DEFUSE ХИЙ!`
      : `💣 ${bombState.site} SITE ДЭЭР БОМБ ТАВИГДЛАА! ХАМГААЛ!`;
    banner.style.borderColor = '#ef4444';
    banner.style.color = '#fde047';
  } else if (myState.team === 'red') {
    banner.textContent = myState.hasBomb
      ? '💣 ТАНД C4 БАЙНА! A ЭСВЭЛ B САЙТ ДЭЭР ОЧИЖ ТАВЬ!'
      : '🔴 TR-SIDE: БАГИЙНХАНТАЙГАА A / B САЙТ РУУ ДАВШ!';
    banner.style.borderColor = '#ef4444';
  } else {
    banner.textContent = '🔵 CT-SIDE: A БОЛОН B САЙТЫГ ХАМГААЛ!';
    banner.style.borderColor = '#3b82f6';
  }
}

function switchWeapon(wType) {
  if (reloadTimer) { clearTimeout(reloadTimer); myState.isReloading = false; document.getElementById('reload-status').classList.add('hidden'); }
  myState.weapon = wType;
  if (wType === 'akr') {
    firstPersonAKR.visible = true; firstPersonKnife.visible = false;
    document.getElementById('weapon-name').textContent = 'AKR-47';
    document.getElementById('ctrl-switch').textContent = '🦋';
  } else {
    firstPersonAKR.visible = false; firstPersonKnife.visible = true;
    document.getElementById('weapon-name').textContent = 'BUTTERFLY';
    document.getElementById('ctrl-switch').textContent = '🔫';
    triggerButterflyAnim('draw');
  }
}

function triggerButterflyAnim(type) {
  myState.knifeAnimType = type; myState.knifeAnimTime = Date.now();
  playSound(type === 'slash' ? 'knifeSlash' : 'knifeSpin');
}

function updateAmmoDisplay() {
  document.getElementById('my-ammo').textContent = myState.ammo;
  document.getElementById('my-reserve').textContent = myState.reserveAmmo;
  document.getElementById('my-ammo').style.color = myState.ammo <= 7 ? '#f87171' : '#fde047';
}

function updateScoreUI(players, scores) {
  if (scores) {
    document.getElementById('kills-blue').textContent = scores.blue;
    document.getElementById('kills-red').textContent = scores.red;
  }
  for (const pid of Object.keys(players)) {
    const p = players[pid];
    if (pid === socket.id) {
      myState.hp = p.hp;
      myState.team = p.team;
      myState.hasBomb = p.hasBomb;
      document.getElementById('my-hp-text').textContent = p.hp;
      document.getElementById('my-hp-fill').style.width = `${p.hp}%`;
      document.getElementById('dead-banner').classList.toggle('hidden', p.hp > 0);
      if (typeof p.ammo === 'number') { myState.ammo = p.ammo; myState.reserveAmmo = p.reserveAmmo; updateAmmoDisplay(); }
    } else if (remoteMeshes[pid]) {
      remoteMeshes[pid].visible = p.hp > 0;
    }
  }
  updateRoleBanner();
}

function applySpawnPositions(players, scores, bomb, round) {
  const me = players[socket.id];
  if (!me) return;
  if (reloadTimer) clearTimeout(reloadTimer);
  myState.isReloading = false; myState.isCrouching = false;
  isHoldingBombAction = false; bombHoldProgress = 0;
  document.getElementById('reload-status').classList.add('hidden');
  document.getElementById('bomb-action-box').classList.add('hidden');
  switchWeapon('akr');

  bombState = bomb || { planted: false, site: null, x: 0, z: 0, timeLeft: 35 };
  plantedC4Mesh.visible = false;

  const topCenter = document.getElementById('top-center-status');
  topCenter.classList.remove('bomb-active-alert');
  topCenter.innerHTML = `РАУНД <span id="round-num">${round}</span> / 5`;

  myState.x = me.x; myState.y = me.y; myState.z = me.z; myState.yaw = me.yaw; myState.pitch = 0;

  for (const pid of Object.keys(players)) {
    if (pid !== socket.id && remoteMeshes[pid]) {
      const p = players[pid];
      remoteMeshes[pid].position.set(p.x, p.y, p.z);
      remoteMeshes[pid].rotation.y = p.yaw;
      remoteMeshes[pid].visible = true;
    }
  }
  updateScoreUI(players, scores);
}

function startReload() {
  if (myState.weapon !== 'akr' || myState.isReloading || myState.ammo >= 30 || myState.reserveAmmo <= 0 || myState.hp <= 0) return;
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
  if (!isPlaying || myState.hp <= 0) return;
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

// SOCKET EVENTS
socket.on('ammoUpdated', ({ ammo, reserveAmmo }) => { myState.ammo = ammo; myState.reserveAmmo = reserveAmmo; updateAmmoDisplay(); });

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

socket.on('gameStart', (data) => {
  try {
    const { obstacles, bombSites, arenaHalf, players, scores, bomb, round } = data;
    build3DWorld(obstacles || [], bombSites || [], arenaHalf || 30, players || {});
    applySpawnPositions(players || {}, scores || { blue: 0, red: 0 }, bomb, round || 1);
  } catch (err) {
    console.error('GameStart error:', err);
  }

  document.querySelectorAll('.ui-screen').forEach(el => el.classList.remove('active'));
  document.getElementById('gameover-overlay').classList.add('hidden');
  document.getElementById('round-banner').classList.add('hidden');
  document.getElementById('game-hud').classList.remove('hidden');

  if (!isMobile && document.pointerLockElement !== renderer.domElement) {
    document.getElementById('lock-prompt').classList.remove('hidden');
  }
  isPlaying = true;
});

socket.on('bombCarrierChanged', ({ carrierId }) => {
  myState.hasBomb = (carrierId === socket.id);
  updateRoleBanner();
});

socket.on('bombPlanted', ({ bomb }) => {
  bombState = bomb;
  myState.hasBomb = false;
  plantedC4Mesh.position.set(bomb.x, 0.08, bomb.z);
  plantedC4Mesh.visible = true;

  const topCenter = document.getElementById('top-center-status');
  topCenter.classList.add('bomb-active-alert');
  topCenter.textContent = `💣 ${bomb.site} SITE: ${bomb.timeLeft}s`;
  updateRoleBanner();
  playSound('bombBeep', 1.0);
});

socket.on('bombTick', ({ timeLeft }) => {
  bombState.timeLeft = timeLeft;
  const topCenter = document.getElementById('top-center-status');
  topCenter.textContent = `💣 ${bombState.site} SITE: ${timeLeft}s`;
  plantedC4Mesh.userData.light.visible = timeLeft % 2 === 0;
  playSound('bombBeep', timeLeft <= 10 ? 1.0 : 0.6);
});

socket.on('bombExploded', () => {
  playSound('explosion');
  plantedC4Mesh.visible = false;
});

socket.on('bombDefused', () => {
  plantedC4Mesh.visible = false;
  playSound('headshot');
});

socket.on('playerMoved', ({ id, x, y, z, yaw, isMoving, weapon }) => {
  const m = remoteMeshes[id];
  if (m) {
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.userData.isMoving = isMoving;
    m.userData.thirdPersonAKR.visible = weapon !== 'knife';
    m.userData.thirdPersonKnife.visible = weapon === 'knife';
  }
});

socket.on('remoteFootstep', ({ x, z }) => {
  const dist = Math.hypot(x - myState.x, z - myState.z);
  if (dist < 24) playSound('footstep', Math.max(0.05, 1 - dist / 24));
});

socket.on('hpUpdated', ({ players, scores }) => updateScoreUI(players, scores));

socket.on('roundEnded', ({ winningTeam, reasonText, finishedRound, nextRound, scores, players }) => {
  isPlaying = false; isMouseDown = false; isHoldingBombAction = false;
  firstPersonAKR.userData.flash.visible = false;
  updateScoreUI(players, scores);

  const msg = winningTeam === myState.team ? '🔥 ТАНАЙ БАГ ЭНЭ РАУНДАД ЯЛЛАА!' : '💀 ЭСРЭГ БАГ ЯЛЛАА!';
  document.getElementById('round-banner-title').textContent = `РАУНД ${finishedRound} ДУУСЛАА!`;
  document.getElementById('round-banner-sub').textContent = `${reasonText} | ${msg} — Раунд ${nextRound}...`;
  document.getElementById('round-banner').classList.remove('hidden');
});

socket.on('roundStarted', ({ round, scores, players, bomb }) => {
  applySpawnPositions(players, scores, bomb, round);
  document.getElementById('round-banner').classList.add('hidden');
  isPlaying = true;
});

socket.on('bulletFired', ({ shooterId, startX, startY, startZ, endX, endY, endZ, hitPlayer, isHeadshot }) => {
  const dist = Math.hypot(startX - myState.x, startZ - myState.z);
  if (shooterId === socket.id) playSound('akrShoot', 1.0);
  else if (dist < 45) playSound('akrShoot', Math.max(0.15, 1 - dist / 45));

  const pStart = new THREE.Vector3(startX, startY, startZ);
  const pEnd = new THREE.Vector3(endX, endY, endZ);
  const tracerGeo = new THREE.CylinderGeometry(0.018, 0.018, pStart.distanceTo(pEnd), 6);
  tracerGeo.rotateX(Math.PI / 2);
  const tracerColor = isHeadshot ? 0xef4444 : (hitPlayer ? 0xf97316 : 0xfde047);
  const tracerMesh = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: tracerColor, transparent: true, opacity: 0.9 }));
  tracerMesh.position.copy(pStart).lerp(pEnd, 0.5);
  tracerMesh.lookAt(pEnd);
  scene.add(tracerMesh);

  const sparkMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  sparkMesh.position.copy(pEnd);
  scene.add(sparkMesh);

  tracers.push({ tracerMesh, sparkMesh, expires: Date.now() + 85 });
});

socket.on('matchOver', ({ winningTeam, reasonText, scores, players }) => {
  isPlaying = false; isMouseDown = false;
  updateScoreUI(players, scores);
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('lock-prompt').classList.add('hidden');
  document.getElementById('round-banner').classList.add('hidden');

  const title = document.getElementById('winner-title');
  title.textContent = winningTeam === myState.team ? '🏆 БАЯР ХҮРГЭЕ! ТАНАЙ БАГ ЯЛЛАА!' : '😔 ТАНАЙ БАГ ХОЖИГДЛОО!';
  title.style.color = winningTeam === myState.team ? '#4ade80' : '#f87171';
  document.getElementById('winner-reason').textContent = reasonText || '';
  document.getElementById('gameover-overlay').classList.remove('hidden');
});

socket.on('opponentDisconnected', () => {
  isPlaying = false;
  if (document.pointerLockElement) document.exitPointerLock();
  document.getElementById('modal-disconnect').classList.remove('hidden');
});

// КОМПЬЮТЕР INPUT
const lockPrompt = document.getElementById('lock-prompt');
lockPrompt.addEventListener('click', () => { if (!isMobile) renderer.domElement.requestPointerLock(); });
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer.domElement) lockPrompt.classList.add('hidden');
  else if (isPlaying && !isMobile && document.getElementById('settings-modal').classList.contains('hidden')) lockPrompt.classList.remove('hidden');
});
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  const sens = userSettings.sens * 0.0012;
  myState.yaw -= e.movementX * sens;
  myState.pitch = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, myState.pitch - e.movementY * sens));
});
document.addEventListener('mousedown', (e) => { if (e.button === 0 && !isMobile && document.pointerLockElement === renderer.domElement) handlePrimaryActionDown(); });
document.addEventListener('mouseup', (e) => { if (e.button === 0) isMouseDown = false; });

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!isPlaying) return;
  if (e.code === 'Digit1') switchWeapon('akr');
  if (e.code === 'Digit3') switchWeapon('knife');
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyC') myState.isCrouching = !myState.isCrouching;
  if (e.code === 'KeyF' && myState.weapon === 'knife') triggerButterflyAnim('inspect');
  if (e.code === 'KeyE') isHoldingBombAction = true;
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyE') { isHoldingBombAction = false; bombHoldProgress = 0; }
});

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
  const h1 = firstPersonKnife.userData.handle1, h2 = firstPersonKnife.userData.handle2;
  const walkBob = isMoving ? Math.sin(now / 85) * 0.012 : 0;

  if (myState.knifeAnimType === 'draw' && elapsed < 0.65) {
    const t = elapsed / 0.65;
    firstPersonKnife.rotation.z = Math.sin(t * Math.PI * 2) * 1.4;
    firstPersonKnife.rotation.y = (1 - t) * Math.PI * 2;
    h1.rotation.x = Math.sin(t * Math.PI) * 2.5; h2.rotation.x = -Math.sin(t * Math.PI) * 2.5;
  } else if (myState.knifeAnimType === 'inspect' && elapsed < 1.1) {
    const t = elapsed / 1.1;
    firstPersonKnife.rotation.x = Math.sin(t * Math.PI * 4) * 0.8;
    firstPersonKnife.rotation.y = t * Math.PI * 4;
    firstPersonKnife.rotation.z = Math.sin(t * Math.PI * 2) * 1.6;
    h1.rotation.x = Math.sin(t * Math.PI * 3) * 2.8; h2.rotation.x = -Math.sin(t * Math.PI * 3) * 2.8;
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

let lastFrameTime = Date.now();
function animate() {
  requestAnimationFrame(animate);
  const now = Date.now();
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  const canControl = isPlaying && myState.hp > 0 && !isHudEditing && (isMobile || document.pointerLockElement === renderer.domElement);

  if (canControl) {
    const hintEl = document.getElementById('context-hint');
    const bombBtn = document.getElementById('ctrl-bomb');
    const actionBox = document.getElementById('bomb-action-box');
    let canPlant = false, canDefuse = false;

    if (!bombState.planted && myState.team === 'red' && myState.hasBomb) {
      const site = bombSitesData.find(s => Math.hypot(myState.x - s.x, myState.z - s.z) <= s.radius);
      if (site) canPlant = true;
    } else if (bombState.planted && myState.team === 'blue') {
      if (Math.hypot(myState.x - bombState.x, myState.z - bombState.z) <= 2.6) canDefuse = true;
    }

    if (canPlant || canDefuse) {
      hintEl.classList.remove('hidden');
      hintEl.textContent = canPlant
        ? (isMobile ? '💣 PLANT товчийг дарж барина уу!' : '💣 [E] товчийг дарж барьж C4 суурилуул!')
        : (isMobile ? '🔧 DEFUSE товчийг дарж барина уу!' : '🔧 [E] товчийг дарж барьж DEFUSE хий!');
      bombBtn.classList.remove('hidden');
      bombBtn.textContent = canPlant ? '💣' : '🔧';
    } else {
      hintEl.classList.add('hidden');
      if (!isHudEditing) bombBtn.classList.add('hidden');
      bombHoldProgress = 0;
    }

    if (isHoldingBombAction && (canPlant || canDefuse)) {
      const requiredSec = canPlant ? 3.2 : 5.0;
      bombHoldProgress += dt;
      actionBox.classList.remove('hidden');
      document.getElementById('bomb-action-label').textContent = canPlant ? '💣 C4 СУУРИЛУУЛЖ БАЙНА...' : '🔧 БОМБ DEFUSE ХИЙЖ БАЙНА...';
      document.getElementById('bomb-progress-fill').style.width = `${Math.min(100, (bombHoldProgress / requiredSec) * 100)}%`;

      if (bombHoldProgress >= requiredSec) {
        isHoldingBombAction = false;
        bombHoldProgress = 0;
        actionBox.classList.add('hidden');
        socket.emit(canPlant ? 'plantBomb' : 'defuseBomb');
      }
    } else {
      actionBox.classList.add('hidden');
    }

    if (myState.weapon === 'akr' && isMouseDown && !myState.isReloading && !isHoldingBombAction && now - lastFireTime > 140) {
      if (myState.ammo > 0) {
        lastFireTime = now;
        firstPersonAKR.position.z = -0.24;
        firstPersonAKR.rotation.x = 0.09;
        firstPersonAKR.userData.flash.visible = true;
        socket.emit('shoot', { pitch: myState.pitch });
        if (myState.ammo === 1 && myState.reserveAmmo > 0) setTimeout(() => startReload(), 160);
      } else {
        lastFireTime = now; playSound('empty');
      }
    } else if (now - lastFireTime > 55) {
      firstPersonAKR.userData.flash.visible = false;
    }

    const isSilent = keys['ShiftLeft'] || keys['ShiftRight'] || myState.isSlowWalking || myState.isCrouching;
    let speed = myState.weapon === 'knife' ? 0.165 : 0.14;
    if (myState.isCrouching) speed *= 0.5;
    else if (isSilent) speed *= 0.58;

    let forward = -joyVec.y, right = joyVec.x;
    if (keys['KeyW'] || keys['ArrowUp']) forward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forward -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) right += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;

    const isMoving = Math.hypot(forward, right) > 0.1;

    if (isMoving) {
      const len = Math.max(1, Math.hypot(forward, right));
      forward /= len; right /= len;
      const sin = Math.sin(myState.yaw), cos = Math.cos(myState.yaw);
      const vx = (-sin * forward + cos * right) * speed;
      const vz = (-cos * forward - sin * right) * speed;

      if (canMoveTo(myState.x + vx, myState.z)) myState.x += vx;
      if (canMoveTo(myState.x, myState.z + vz)) myState.z += vz;

      if (!isSilent && myState.onGround && now - lastFootstepTime > 340) {
        lastFootstepTime = now;
        playSound('footstep', 0.85);
        socket.emit('footstepSound', { x: myState.x, y: myState.y, z: myState.z });
      }
    }

    if (keys['Space'] && myState.onGround) { myState.vy = 0.18; myState.onGround = false; }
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
      const walkBob = isMoving && !myState.isReloading ? Math.sin(now / 90) * (isSilent ? 0.004 : 0.013) : 0;
      firstPersonAKR.position.z += (-0.35 - firstPersonAKR.position.z) * 0.25;
      firstPersonAKR.position.y += (targetPosY + walkBob - firstPersonAKR.position.y) * 0.2;
      firstPersonAKR.rotation.x += (targetRotX - firstPersonAKR.rotation.x) * 0.2;
    } else {
      updateButterflyAnimation(now, isMoving);
    }

    socket.emit('moveUpdate', {
      x: myState.x, y: myState.y, z: myState.z, yaw: myState.yaw, isMoving, isSilent, weapon: myState.weapon
    });
  }

  for (const m of Object.values(remoteMeshes)) {
    const ud = m.userData;
    if (ud.isMoving) {
      ud.walkPhase += 0.22;
      ud.leftLeg.rotation.x = Math.sin(ud.walkPhase) * 0.55;
      ud.rightLeg.rotation.x = -Math.sin(ud.walkPhase) * 0.55;
    } else {
      ud.leftLeg.rotation.x *= 0.8;
      ud.rightLeg.rotation.x *= 0.8;
    }
  }

  for (let i = tracers.length - 1; i >= 0; i--) {
    if (now > tracers[i].expires) {
      scene.remove(tracers[i].tracerMesh);
      scene.remove(tracers[i].sparkMesh);
      tracers.splice(i, 1);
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