let myHP=100, enemyHP=100, myScore=0, enemyScore=0, ammo=30, totalAmmo=90;
let timeLeft=120, maxHP=100, gameStarted=false, canShoot=true;
let currentRoom='living', soundOn=true, vibrateOn=true, sensitivity='normal';
let myName='أنت';

const video=document.getElementById('camera');
const roomBg=document.getElementById('room-bg');
const startScreen=document.getElementById('start-screen');

async function forceLandscape(){
  try{ if(screen.orientation && screen.orientation.lock){ await screen.orientation.lock('landscape'); } }catch(e){}
}
window.addEventListener('resize',forceLandscape);
forceLandscape();

function openSettings(){ document.getElementById('settings-screen').style.display='flex'; }
function openRooms(){ document.getElementById('rooms-screen').style.display='flex'; }
function closeAll(){ document.getElementById('settings-screen').style.display='none'; document.getElementById('rooms-screen').style.display='none'; }

function selectRoom(room,el){
  currentRoom=room;
  document.querySelectorAll('.room-card').forEach(c=>c.classList.remove('active'));
  el.classList.add('active');
  applyRoom();
}
function applyRoom(){
  let nameEl=document.getElementById('room-name');
  if(currentRoom==='camera'){
    roomBg.style.display='none'; video.style.display='block';
    nameEl.textContent='📷 كاميرا حقيقية';
  } else {
    video.style.display='none'; roomBg.style.display='block';
    if(currentRoom==='living'){ roomBg.style.background='linear-gradient(135deg,#2b2b3a,#4a3b2a)'; nameEl.textContent='🛋️ غرفة الجلوس'; }
    if(currentRoom==='bedroom'){ roomBg.style.background='linear-gradient(135deg,#1a2a4a,#3a1a4a)'; nameEl.textContent='🛏️ غرفة النوم'; }
    if(currentRoom==='garden'){ roomBg.style.background='linear-gradient(135deg,#1a4a2a,#4a6a1a)'; nameEl.textContent='🌳 الحديقة'; }
  }
}
function saveSettings(){
  soundOn=document.getElementById('set-sound').value==='on';
  vibrateOn=document.getElementById('set-vibrate').value==='on';
  sensitivity=document.getElementById('set-sens').value;
  timeLeft=parseInt(document.getElementById('set-time').value);
  maxHP=parseInt(document.getElementById('set-hp').value);
  myName=document.getElementById('set-name').value||'أنت';
  myHP=maxHP; enemyHP=maxHP;
  updateUI(); closeAll(); alert('تم حفظ الاعدادات ✅');
}
function updateUI(){
  document.getElementById('my-hp-fill').style.width=(myHP/maxHP*100)+'%';
  document.getElementById('my-hp-text').textContent=myHP+' / '+maxHP;
  document.getElementById('enemy-hp-fill').style.width=(enemyHP/maxHP*100)+'%';
  document.getElementById('enemy-hp-text').textContent=enemyHP+' / '+maxHP;
  document.getElementById('score').textContent=myScore+' : '+enemyScore;
  document.getElementById('ammo').textContent='🔫 '+ammo+' / '+totalAmmo;
  let m=Math.floor(timeLeft/60), s=timeLeft%60;
  document.getElementById('timer').textContent='0'+m+':'+(s<10?'0'+s:s);
}
async function startCamera(){
  try{ const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); video.srcObject=stream; }catch(e){ if(currentRoom==='camera') applyRoom(); }
}
function shoot(){
  if(!gameStarted||!canShoot) return;
  if(ammo<=0){ alert('خلصت الطلقات! كبس تلقيم ↻'); return; }
  ammo--; canShoot=false; setTimeout(()=>canShoot=true,200);
  if(vibrateOn && navigator.vibrate) navigator.vibrate(30);
  let enemyEl=document.getElementById('enemy');
  let r=enemyEl.getBoundingClientRect();
  let cx=window.innerWidth/2, cy=window.innerHeight/2;
  // حساسية التصويب من الاعدادات
  let pad = sensitivity==='easy'?60 : sensitivity==='hard'?15 : 30;
  let hit=cx>r.left-pad && cx<r.right+pad && cy>r.top-pad && cy<r.bottom+pad;
  if(hit){
    enemyHP-=10;
    enemyEl.style.transform='scale(0.9)'; setTimeout(()=>enemyEl.style.transform='scale(1)',100);
    if(enemyHP<=0){ enemyHP=0; myScore++; alert('🎉 قتلتو! '+myScore+' : '+enemyScore); enemyHP=maxHP; moveEnemy(); }
  }
  updateUI();
}
function moveEnemy(){
  document.getElementById('enemy').style.left=(15+Math.random()*60)+'%';
  document.getElementById('enemy').style.top=(25+Math.random()*35)+'%';
}
function enemyShoot(){
  if(!gameStarted) return;
  if(Math.random()>0.5){
    myHP-=8;
    let hit=document.getElementById('hit-effect'); hit.style.display='block'; setTimeout(()=>hit.style.display='none',200);
    if(vibrateOn && navigator.vibrate) navigator.vibrate(100);
    if(myHP<=0){ myHP=0; enemyScore++; alert('💀 قتلوك! '+myScore+' : '+enemyScore); myHP=maxHP; }
    updateUI();
  }
  moveEnemy();
}
function reload(){
  if(totalAmmo<=0){ alert('ما ضل رصاص!'); return; }
  let need=30-ammo;
  if(totalAmmo>=need){ ammo=30; totalAmmo-=need; } else { ammo+=totalAmmo; totalAmmo=0; }
  updateUI();
}
document.getElementById('shoot-btn').addEventListener('click',shoot);
document.getElementById('reload-btn').addEventListener('click',reload);
document.addEventListener('click',(e)=>{ if(gameStarted && e.target.id!=='shoot-btn' && e.target.id!=='reload-btn' && !e.target.closest('.top-btn') && !e.target.closest('#settings-screen') && !e.target.closest('#rooms-screen')) shoot(); });
document.getElementById('start-btn').addEventListener('click',async()=>{
  await forceLandscape(); await startCamera(); applyRoom();
  startScreen.style.display='none'; gameStarted=true; updateUI();
  setInterval(()=>{ if(!gameStarted) return; timeLeft--; if(timeLeft<=0){ timeLeft=parseInt(document.getElementById('set-time').value); alert('خلص الوقت! '+myScore+' : '+enemyScore); } updateUI(); },1000);
  setInterval(enemyShoot,2000);
});
applyRoom(); updateUI();
