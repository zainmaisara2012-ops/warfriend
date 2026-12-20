let myHP=100, enemyHP=100, myScore=0, enemyScore=0, ammo=30, totalAmmo=90;
let timeLeft=120, maxHP=100, gameStarted=false, canShoot=true;
let currentRoom='living', vibrateOn=true, sensitivity='normal';
let myName='أنت', enemyName='رفيقك';
let peer=null, conn=null, myRoomId='', isHost=false;

const video=document.getElementById('camera');
const roomBg=document.getElementById('room-bg');

async function forceLandscape(){
  try{ if(screen.orientation && screen.orientation.lock){ await screen.orientation.lock('landscape'); } }catch(e){}
  // بيمنع الأبيض: بيخلي الخلفية سودا دايما
  document.body.style.background='#000';
}
window.addEventListener('resize',forceLandscape);
forceLandscape();

function openSettings(){ document.getElementById('settings-screen').style.display='flex'; }
function openRooms(){ document.getElementById('rooms-screen').style.display='flex'; }
function closeAll(){ document.getElementById('settings-screen').style.display='none'; document.getElementById('rooms-screen').style.display='none'; }
function backToMain(){
  ['friend-screen','join-screen','settings-screen','rooms-screen'].forEach(id=>document.getElementById(id).style.display='none');
  document.getElementById('start-screen').style.display='flex';
}
function showJoin(){
  document.getElementById('start-screen').style.display='none';
  document.getElementById('join-screen').style.display='flex';
  let n=document.getElementById('main-name').value.trim();
  if(n) document.getElementById('join-name').value=n;
}
function selectRoom(room,el){
  currentRoom=room;
  document.querySelectorAll('.room-card').forEach(c=>c.classList.remove('active'));
  el.classList.add('active'); applyRoom();
}
function applyRoom(){
  let nameEl=document.getElementById('room-name');
  if(currentRoom==='camera'){ roomBg.style.display='none'; video.style.display='block'; nameEl.textContent='📷 كاميرا حقيقية'; }
  else{
    video.style.display='none'; roomBg.style.display='block';
    if(currentRoom==='living'){ roomBg.style.background='linear-gradient(135deg,#2b2b3a,#4a3b2a)'; nameEl.textContent='🛋️ غرفة الجلوس'; }
    if(currentRoom==='bedroom'){ roomBg.style.background='linear-gradient(135deg,#1a2a4a,#3a1a4a)'; nameEl.textContent='🛏️ غرفة النوم'; }
    if(currentRoom==='garden'){ roomBg.style.background='linear-gradient(135deg,#1a4a2a,#4a6a1a)'; nameEl.textContent='🌳 الحديقة'; }
  }
}
function saveSettings(){
  vibrateOn=document.getElementById('set-vibrate').value==='on';
  sensitivity=document.getElementById('set-sens').value;
  timeLeft=parseInt(document.getElementById('set-time').value);
  maxHP=parseInt(document.getElementById('set-hp').value);
  myHP=maxHP; enemyHP=maxHP; updateUI(); closeAll(); alert('تم حفظ الاعدادات ✅');
}
function updateUI(){
  document.getElementById('my-hp-fill').style.width=(myHP/maxHP*100)+'%';
  document.getElementById('my-hp-text').textContent=myHP+' / '+maxHP;
  document.getElementById('enemy-hp-fill').style.width=(enemyHP/maxHP*100)+'%';
  document.getElementById('enemy-hp-text').textContent=enemyHP+' / '+maxHP;
  document.getElementById('score').textContent=myScore+' : '+enemyScore;
  document.getElementById('ammo').textContent='🔫 '+ammo+' / '+totalAmmo;
  document.getElementById('my-name-label').textContent=myName;
  document.getElementById('enemy-name-label').textContent=enemyName;
  document.getElementById('enemy-name').textContent='😎 '+enemyName;
  document.getElementById('vs-label').textContent = gameStarted ? myName+' VS '+enemyName : '';
  let m=Math.floor(timeLeft/60), s=timeLeft%60;
  document.getElementById('timer').textContent='0'+m+':'+(s<10?'0'+s:s);
}
function genId(){ return Math.random().toString(36).substring(2,6).toUpperCase(); }
function copyId(){
  let id=document.getElementById('my-id').textContent;
  navigator.clipboard.writeText(id).then(()=>alert('نسخت الآيدي: '+id+'\nابعتو لرفيقك'));
}
async function startCamera(){
  try{ const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); video.srcObject=stream; }catch(e){}
}

// --- العب مع صديق: انشاء روم ---
function createRoom(){
  myName=document.getElementById('main-name').value.trim() || 'أنت';
  myRoomId=genId(); isHost=true;
  document.getElementById('start-screen').style.display='none';
  document.getElementById('friend-screen').style.display='flex';
  document.getElementById('my-id').textContent=myRoomId;
  document.getElementById('conn-status').textContent='⏳ عم نستنى رفيقك يدخل... ابعتلو الآيدي: '+myRoomId;
  // PeerJS - سيرفر مجاني
  peer=new Peer('warfriends-'+myRoomId);
  peer.on('connection', (c)=>{
    conn=c;
    conn.on('data', (data)=>{
      if(data.type==='join'){ enemyName=data.name; document.getElementById('friend-joined').style.display='block'; document.getElementById('friend-joined').textContent='✅ دخل '+enemyName+'! فيك تبلش'; document.getElementById('conn-status').textContent='✅ '+enemyName+' دخل الروم'; document.getElementById('start-game-btn').style.display='block'; conn.send({type:'host-name', name:myName}); updateUI(); }
      if(data.type==='hit'){ myHP-=10; if(myHP<=0){ myHP=0; enemyScore++; alert('💀 قتلوك! '+myScore+' : '+enemyScore); myHP=maxHP; } showHit(); updateUI(); }
      if(data.type==='score'){ enemyScore=data.enemyScore; myScore=data.myScore; updateUI(); }
    });
  });
  peer.on('error',()=>{ document.getElementById('conn-status').textContent='⚠️ اذا ما اشتغل، جرب آيدي تاني، او تأكد من النت'; });
}

// --- دخول الى روم ---
function joinRoom(){
  let id=document.getElementById('join-id').value.trim().toUpperCase();
  myName=document.getElementById('join-name').value.trim() || 'أنت';
  if(!id){ alert('حط الآيدي أول شي!'); return; }
  document.getElementById('join-status').textContent='⏳ عم نتصل بـ '+id+'...';
  peer=new Peer(); // آيدي عشوائي للضيف
  peer.on('open', ()=>{
    conn=peer.connect('warfriends-'+id);
    conn.on('open', ()=>{ conn.send({type:'join', name:myName}); });
    conn.on('data', (data)=>{
      if(data.type==='host-name'){ enemyName=data.name; document.getElementById('join-status').textContent='✅ لقيت '+enemyName+'! عم نبلش...'; setTimeout(()=>startGame(),800); updateUI(); }
      if(data.type==='start'){ enemyName=data.hostName; startGame(); }
      if(data.type==='hit'){ myHP-=10; if(myHP<=0){ myHP=0; enemyScore++; myHP=maxHP; } showHit(); updateUI(); }
      if(data.type==='score'){ enemyScore=data.enemyScore; myScore=data.myScore; updateUI(); }
    });
    conn.on('error',()=>{ document.getElementById('join-status').textContent='❌ ما لقيت هاد الآيدي، تأكد منو'; });
  });
  // اذا ما في اتصال حقيقي، منشتغل تجريبي وبيطلع اسم الخصم
  setTimeout(()=>{
    if(!conn || !conn.open){
      // وضع تجريبي اذا ما في نت: منسألك اسم رفيقك
      let n=prompt('ما قدرنا نتصل بالسيرفر (مافي نت؟)\nاكتب اسم رفيقك مشان نكمل تجريبي:');
      if(n){ enemyName=n; updateUI(); startGame(); }
    }
  }, 8000);
}

async function startGame(){
  if(isHost && conn && conn.open){ conn.send({type:'start', hostName:myName}); }
  await forceLandscape(); await startCamera(); applyRoom();
  ['friend-screen','join-screen','start-screen'].forEach(id=>document.getElementById(id).style.display='none');
  gameStarted=true; updateUI();
  setInterval(()=>{ if(!gameStarted) return; timeLeft--; if(timeLeft<=0){ timeLeft=120; alert('خلص الوقت! '+myScore+' : '+enemyScore); } updateUI(); },1000);
}
function showHit(){ let h=document.getElementById('hit-effect'); h.style.display='block'; setTimeout(()=>h.style.display='none',200); if(vibrateOn && navigator.vibrate) navigator.vibrate(100); }

function shoot(){
  if(!gameStarted||!canShoot) return;
  if(ammo<=0){ alert('خلصت الطلقات! كبس تلقيم ↻'); return; }
  ammo--; canShoot=false; setTimeout(()=>canShoot=true,200);
  if(vibrateOn && navigator.vibrate) navigator.vibrate(30);
  let enemyEl=document.getElementById('enemy');
  let r=enemyEl.getBoundingClientRect();
  let cx=window.innerWidth/2, cy=window.innerHeight/2;
  let pad = sensitivity==='easy'?60 : sensitivity==='hard'?15 : 30;
  let hit=cx>r.left-pad && cx<r.right+pad && cy>r.top-pad && cy<r.bottom+pad;
  if(hit){
    enemyHP-=10;
    if(conn && conn.open) conn.send({type:'hit'});
    enemyEl.style.transform='scale(0.9)'; setTimeout(()=>enemyEl.style.transform='scale(1)',100);
    if(enemyHP<=0){ enemyHP=0; myScore++; if(conn && conn.open) conn.send({type:'score', myScore:enemyScore, enemyScore:myScore}); alert('🎉 قتلت '+enemyName+'! '+myScore+' : '+enemyScore); enemyHP=maxHP; moveEnemy(); }
  }
  updateUI();
}
function moveEnemy(){ document.getElementById('enemy').style.left=(15+Math.random()*60)+'%'; document.getElementById('enemy').style.top=(25+Math.random()*35)+'%'; }
function reload(){
  if(totalAmmo<=0){ alert('ما ضل رصاص!'); return; }
  let need=30-ammo;
  if(totalAmmo>=need){ ammo=30; totalAmmo-=need; } else { ammo+=totalAmmo; totalAmmo=0; }
  updateUI();
}
document.getElementById('shoot-btn').addEventListener('click',shoot);
document.getElementById('reload-btn').addEventListener('click',reload);
document.addEventListener('click',(e)=>{ if(gameStarted && e.target.id!=='shoot-btn' && e.target.id!=='reload-btn' && !e.target.closest('.top-btn')) shoot(); });
applyRoom(); updateUI();
