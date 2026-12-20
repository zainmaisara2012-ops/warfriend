// WarFriend - game.js - الكاميرا هي الافتراضية، بدون أبيض، بدون قلب رصاص
document.addEventListener('DOMContentLoaded', function() {

var myHP=100, enemyHP=100, myScore=0, enemyScore=0, ammo=30, totalAmmo=90;
var timeLeft=120, maxHP=100, gameStarted=false, canShoot=true, timerStarted=false;
var currentRoom='camera', vibrateOn=true, sensitivity='normal';
var myName='زين', enemyName='رفيقك';
var peer=null, conn=null, myRoomId='', isHost=false;

function $(id){ return document.getElementById(id); }
var video=$('camera'), roomBg=$('room-bg');

async function forceLandscape(){
  try{
    if(screen.orientation && screen.orientation.lock){
      await screen.orientation.lock('landscape').catch(function(){});
    }
  }catch(e){}
}
window.addEventListener('resize', forceLandscape);
forceLandscape();

function show(id){ var el=$(id); if(el) el.style.display='flex'; }
function hide(id){ var el=$(id); if(el) el.style.display='none'; }
function hideAllScreens(){ ['start-screen','friend-screen','join-screen','rooms-screen','settings-screen'].forEach(hide); }
function openSettings(){ show('settings-screen'); }
function openRooms(){ show('rooms-screen'); }
function closeAll(){ hide('settings-screen'); hide('rooms-screen'); }
function backToMain(){ hideAllScreens(); show('start-screen'); }
function showJoin(){
  hideAllScreens(); show('join-screen');
  var n=$('main-name') ? $('main-name').value.trim() : '';
  if(n && $('join-name')) $('join-name').value=n;
}
function selectRoom(room, el){
  currentRoom=room;
  document.querySelectorAll('.room-card').forEach(function(c){ c.classList.remove('active'); });
  if(el) el.classList.add('active');
  applyRoom();
}
function applyRoom(){
  var nameEl=$('room-name');
  if(!nameEl) return;
  if(currentRoom==='camera'){
    roomBg.style.display='none';
    video.style.display='block';
    nameEl.textContent='📷 كاميرا حقيقية';
    startCamera();
  }
  else{
    video.style.display='none';
    roomBg.style.display='block';
    if(currentRoom==='living'){ roomBg.style.background='linear-gradient(135deg,#2b2b3a,#4a3b2a)'; nameEl.textContent='🛋️ غرفة الجلوس'; }
    if(currentRoom==='bedroom'){ roomBg.style.background='linear-gradient(135deg,#1a2a4a,#3a1a4a)'; nameEl.textContent='🛏️ غرفة النوم'; }
    if(currentRoom==='garden'){ roomBg.style.background='linear-gradient(135deg,#1a4a2a,#4a6a1a)'; nameEl.textContent='🌳 الحديقة'; }
  }
}
function saveSettings(){
  try{
    vibrateOn=$('set-vibrate').value==='on';
    sensitivity=$('set-sens').value;
    timeLeft=parseInt($('set-time').value) || 120;
    maxHP=parseInt($('set-hp').value) || 100;
    myHP=maxHP; enemyHP=maxHP;
  }catch(e){}
  updateUI(); closeAll(); alert('تم حفظ الاعدادات ✅');
}
function updateUI(){
  try{
    $('my-hp-fill').style.width=(myHP/maxHP*100)+'%';
    $('my-hp-text').textContent=myHP+' / '+maxHP;
    $('enemy-hp-fill').style.width=(enemyHP/maxHP*100)+'%';
    $('enemy-hp-text').textContent=enemyHP+' / '+maxHP;
    $('score').textContent=myScore+' : '+enemyScore;
    $('ammo').textContent='🔫 '+ammo+' / '+totalAmmo;
    $('my-name-label').textContent=myName;
    $('enemy-name-label').textContent=enemyName;
    $('enemy-name').textContent='😎 '+enemyName;
    $('vs-label').textContent = gameStarted ? myName+' VS '+enemyName : '';
    var m=Math.floor(timeLeft/60), s=timeLeft%60;
    $('timer').textContent='0'+m+':'+(s<10?'0'+s:s);
  }catch(e){ console.log(e); }
}
function genId(){ return Math.random().toString(36).substring(2,6).toUpperCase(); }
function copyId(){
  var id=$('my-id') ? $('my-id').textContent : '';
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(id).then(function(){ alert('نسخت الآيدي: '+id); }).catch(function(){ alert('الآيدي: '+id); });
  } else { alert('الآيدي: '+id); }
}
async function startCamera(){
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    if(video.srcObject){
      try{ video.srcObject.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
    }
    var stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    video.srcObject = stream;
    video.style.display = 'block';
    if(roomBg) roomBg.style.display = 'none';
    await video.play().catch(function(){});
  }catch(e){
    console.log('الكاميرا ما اشتغلت:', e);
    if(roomBg){ roomBg.style.display='block'; roomBg.style.background='#111'; }
  }
}
function handleData(data){
  if(!data) return;
  try{
    if(data.type==='join'){
      enemyName=data.name||'رفيقك';
      var fj=$('friend-joined'); if(fj){ fj.style.display='block'; fj.textContent='✅ دخل '+enemyName+'!'; }
      var cs=$('conn-status'); if(cs) cs.textContent='✅ '+enemyName+' دخل الروم';
      if(conn && conn.open){ try{ conn.send({type:'host-name', name:myName}); }catch(e){} }
      updateUI();
    }
    if(data.type==='host-name'){
      enemyName=data.name||'رفيقك';
      var js=$('join-status'); if(js) js.textContent='✅ لقيت '+enemyName+'!';
      updateUI(); setTimeout(startGame, 700);
    }
    if(data.type==='start'){ enemyName=data.hostName||enemyName; startGame(); }
    if(data.type==='hit'){
      myHP-=10;
      if(myHP<=0){ myHP=0; enemyScore++; alert('💀 قتلوك! '+myScore+' : '+enemyScore); myHP=maxHP; }
      showHit(); updateUI();
    }
  }catch(e){ console.log(e); }
}
function createRoom(){
  try{ myName=$('main-name').value.trim() || 'زين'; }catch(e){}
  myRoomId=genId(); isHost=true;
  hideAllScreens(); show('friend-screen');
  if($('my-id')) $('my-id').textContent=myRoomId;
  if($('conn-status')) $('conn-status').textContent='⏳ عم نستنى رفيقك... ابعتلو: '+myRoomId;
  if($('friend-joined')) $('friend-joined').style.display='none';
  updateUI();
  try{
    if(typeof Peer==='undefined'){ if($('conn-status')) $('conn-status').textContent='⚠️ مافي نت - اكتب اسم رفيقك تحت وكبس ابدأ القتال'; return; }
    if(peer) { try{ peer.destroy(); }catch(e){} }
    peer=new Peer('warfriends-'+myRoomId);
    peer.on('connection', function(c){ conn=c; conn.on('data', handleData); });
    peer.on('error', function(err){
      console.log('peer error', err);
      if($('conn-status')) $('conn-status').textContent='⚠️ اكتب اسم رفيقك تحت وكبس ابدأ القتال - فيك تلعب بدون نت';
    });
  }catch(e){ if($('conn-status')) $('conn-status').textContent='فيك تكبس ابدأ القتال وتلعب'; }
}
function joinRoom(){
  var id=$('join-id') ? $('join-id').value.trim().toUpperCase() : '';
  var me=$('join-name') ? $('join-name').value.trim() : '';
  var en=$('join-enemy') ? $('join-enemy').value.trim() : '';
  if(!id){ alert('حط الآيدي أول شي!'); return; }
  if(me) myName=me;
  if(en) enemyName=en;
  updateUI();
  if($('join-status')) $('join-status').textContent='⏳ عم نتصل بـ '+id+'...';
  if(en){
    if($('join-status')) $('join-status').textContent='✅ دخلت على روم '+id+'، عم تلعب ضد '+enemyName;
    setTimeout(startGame, 500);
    return;
  }
  try{
    if(typeof Peer==='undefined') throw new Error('no peer');
    if(peer) { try{ peer.destroy(); }catch(e){} }
    peer=new Peer();
    peer.on('open', function(){
      conn=peer.connect('warfriends-'+id);
      if(conn){
        conn.on('open', function(){ try{ conn.send({type:'join', name:myName}); }catch(e){} });
        conn.on('data', handleData);
      }
    });
    peer.on('error', function(){
      if($('join-status')) $('join-status').textContent='❌ ما لقيت هاد الآيدي، اكتب اسم رفيقك فوق وكبس دخول';
    });
    setTimeout(function(){
      if(!gameStarted && (!conn || !conn.open)){
        var n2=prompt('ما قدرنا نتصل، اكتب اسم رفيقك مشان نكمل:');
        if(n2){ enemyName=n2; updateUI(); startGame(); }
      }
    }, 6000);
  }catch(e){
    var n=prompt('مافي اتصال، اكتب اسم رفيقك مشان نكمل:');
    if(n){ enemyName=n; updateUI(); startGame(); }
  }
}
async function startGame(){
  if(gameStarted) return;
  if(isHost && conn && conn.open){ try{ conn.send({type:'start', hostName:myName}); }catch(e){} }
  await forceLandscape();
  await startCamera();
  applyRoom();
  hideAllScreens();
  gameStarted=true; updateUI();
  if(!timerStarted){
    timerStarted=true;
    setInterval(function(){ if(!gameStarted) return; timeLeft--; if(timeLeft<=0){ timeLeft=120; alert('خلص الوقت! '+myScore+' : '+enemyScore); } updateUI(); },1000);
    setInterval(function(){
      if(!gameStarted) return;
      if(!conn || !conn.open){
        if(Math.random()>0.5){
          myHP-=8;
          if(myHP<=0){ myHP=0; enemyScore++; alert('💀 قتلوك! '+myScore+' : '+enemyScore); myHP=maxHP; }
          showHit(); updateUI();
        }
        moveEnemy();
      }
    },2000);
  }
}
function showHit(){ var h=$('hit-effect'); if(!h) return; h.style.display='block'; setTimeout(function(){ h.style.display='none'; },200); if(vibrateOn && navigator.vibrate) navigator.vibrate(100); }
function shoot(){
  if(!gameStarted||!canShoot) return;
  if(ammo<=0){ alert('خلصت الطلقات! كبس تلقيم ↻'); return; }
  ammo--; canShoot=false; setTimeout(function(){ canShoot=true; },200);
  if(vibrateOn && navigator.vibrate) navigator.vibrate(30);
  var enemyEl=$('enemy'); if(!enemyEl) return;
  var r=enemyEl.getBoundingClientRect();
  var cx=window.innerWidth/2, cy=window.innerHeight/2;
  var pad = sensitivity==='easy'?60 : sensitivity==='hard'?15 : 30;
  var hit=cx>r.left-pad && cx<r.right+pad && cy>r.top-pad && cy<r.bottom+pad;
  if(hit){
    enemyHP-=10;
    if(conn && conn.open){ try{ conn.send({type:'hit'}); }catch(e){} }
    enemyEl.style.transform='scale(0.9)'; setTimeout(function(){ enemyEl.style.transform='scale(1)'; },100);
    if(enemyHP<=0){ enemyHP=0; myScore++; alert('🎉 قتلت '+enemyName+'! '+myScore+' : '+enemyScore); enemyHP=maxHP; moveEnemy(); }
  }
  updateUI();
}
function moveEnemy(){ var e=$('enemy'); if(!e) return; e.style.left=(15+Math.random()*60)+'%'; e.style.top=(25+Math.random()*35)+'%'; }
function reload(){
  if(totalAmmo<=0){ alert('ما ضل رصاص!'); return; }
  var need=30-ammo;
  if(totalAmmo>=need){ ammo=30; totalAmmo-=need; } else { ammo+=totalAmmo; totalAmmo=0; }
  updateUI();
}

function bind(id, fn){ var el=$(id); if(el) el.addEventListener('click', fn); }
bind('btn-create', createRoom);
bind('btn-copy', copyId);
bind('btn-start-fight', function(){
  var n=$('friend-name-input') ? $('friend-name-input').value.trim() : '';
  if(n) enemyName=n;
  updateUI(); startGame();
});
bind('btn-show-join', showJoin);
bind('btn-join', joinRoom);
bind('btn-settings-top', openSettings);
bind('btn-settings-2', openSettings);
bind('btn-rooms-top', openRooms);
bind('btn-rooms-2', openRooms);
bind('btn-rooms-done', closeAll);
bind('btn-save-settings', saveSettings);
bind('btn-back-settings', closeAll);
bind('btn-back1', backToMain);
bind('btn-back2', backToMain);
bind('shoot-btn', shoot);
bind('reload-btn', reload);
document.querySelectorAll('.room-card').forEach(function(card){
  card.addEventListener('click', function(){ selectRoom(card.getAttribute('data-room'), card); });
});
document.addEventListener('click', function(e){
  if(gameStarted && e.target.id!=='shoot-btn' && e.target.id!=='reload-btn' && !e.target.closest('.top-btn') && !e.target.closest('button')) shoot();
});
applyRoom();
startCamera();
updateUI();
});
