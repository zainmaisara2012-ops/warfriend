let myHP = 100;
let enemyHP = 100;
let myScore = 0;
let enemyScore = 0;
let ammo = 30;
let totalAmmo = 90;
let timeLeft = 120;
let gameStarted = false;
let canShoot = true;

const video = document.getElementById('camera');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const shootBtn = document.getElementById('shoot-btn');
const reloadBtn = document.getElementById('reload-btn');
const enemyEl = document.getElementById('enemy');

// بيخلي اللعبة بالعرض غصب حتى لو انت ماسك التلفون بالطول
async function forceLandscape() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    }
  } catch (e) {}
  const msg = document.getElementById('rotate-msg');
  if (window.innerHeight > window.innerWidth) {
    msg.style.display = 'flex';
  } else {
    msg.style.display = 'none';
  }
}
window.addEventListener('resize', forceLandscape);
window.addEventListener('orientationchange', forceLandscape);
forceLandscape();

function updateUI() {
  document.getElementById('my-hp-fill').style.width = myHP + '%';
  document.getElementById('my-hp-text').textContent = myHP + ' / 100';
  document.getElementById('enemy-hp-fill').style.width = enemyHP + '%';
  document.getElementById('enemy-hp-text').textContent = enemyHP + ' / 100';
  document.getElementById('score').textContent = myScore + ' : ' + enemyScore;
  document.getElementById('ammo').textContent = '🔫 ' + ammo + ' / ' + totalAmmo;
  let m = Math.floor(timeLeft / 60);
  let s = timeLeft % 60;
  document.getElementById('timer').textContent = '0' + m + ':' + (s < 10 ? '0' + s : s);
}

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = stream;
  } catch (e) {
    // اذا ما قبل الكاميرا، بتشتغل بدون كاميرا
    video.style.display = 'none';
    document.body.style.background = 'linear-gradient(135deg,#1a1a2e,#16213e)';
  }
}

function shoot() {
  if (!gameStarted || !canShoot) return;
  if (ammo <= 0) {
    alert('خلصت الطلقات! كبس تلقيم ↻');
    return;
  }
  ammo--;
  canShoot = false;
  setTimeout(() => canShoot = true, 200);

  // اهتزاز
  if (navigator.vibrate) navigator.vibrate(30);

  // هل صبت رفيقك؟ اذا التصويب قريب منو
  let enemyRect = enemyEl.getBoundingClientRect();
  let centerX = window.innerWidth / 2;
  let centerY = window.innerHeight / 2;
  let hit = centerX > enemyRect.left - 30 && centerX < enemyRect.right + 30 && centerY > enemyRect.top - 30 && centerY < enemyRect.bottom + 30;

  if (hit) {
    enemyHP -= 10;
    enemyEl.style.transform = 'scale(0.9)';
    setTimeout(() => enemyEl.style.transform = 'scale(1)', 100);
    if (enemyHP <= 0) {
      enemyHP = 0;
      myScore++;
      alert('🎉 قتلتو! النتيجة ' + myScore + ' : ' + enemyScore);
      enemyHP = 100;
      moveEnemy();
    }
  }
  updateUI();
}

function moveEnemy() {
  let x = 15 + Math.random() * 60;
  let y = 25 + Math.random() * 35;
  enemyEl.style.left = x + '%';
  enemyEl.style.top = y + '%';
}

function enemyShoot() {
  if (!gameStarted) return;
  // كل 2 ثانية رفيقك بيقوص عليك
  if (Math.random() > 0.5) {
    myHP -= 8;
    let hit = document.getElementById('hit-effect');
    hit.style.display = 'block';
    setTimeout(() => hit.style.display = 'none', 200);
    if (navigator.vibrate) navigator.vibrate(100);
    if (myHP <= 0) {
      myHP = 0;
      enemyScore++;
      alert('💀 قتلوك! النتيجة ' + myScore + ' : ' + enemyScore);
      myHP = 100;
    }
    updateUI();
  }
  moveEnemy();
}

function reload() {
  if (totalAmmo <= 0) { alert('ما ضل رصاص!'); return; }
  let need = 30 - ammo;
  if (totalAmmo >= need) { ammo = 30; totalAmmo -= need; }
  else { ammo += totalAmmo; totalAmmo = 0; }
  updateUI();
}

shootBtn.addEventListener('click', shoot);
reloadBtn.addEventListener('click', reload);
document.addEventListener('click', (e) => {
  if (gameStarted && e.target.id !== 'shoot-btn' && e.target.id !== 'reload-btn') shoot();
});

startBtn.addEventListener('click', async () => {
  await forceLandscape();
  await startCamera();
  startScreen.style.display = 'none';
  gameStarted = true;
  updateUI();
  setInterval(() => {
    if (!gameStarted) return;
    timeLeft--;
    if (timeLeft <= 0) {
      timeLeft = 120;
      alert('خلص الوقت! النتيجة ' + myScore + ' : ' + enemyScore);
    }
    updateUI();
  }, 1000);
  setInterval(enemyShoot, 2000);
});

updateUI();
