var pts=0, hp=200, maxHp=200, enemyHp=200, enemyMaxHp=200, playing=false, paused=false;
var camStream=null, audioCtx=null, soundOn=true, useGyro=true, dmgMult=1;
var peer=null, conn=null, myId="", myName="زين", enemyName="رفيقك";
var camX=0, camY=0, baseGamma=null, baseBeta=null, gyroOn=false;
var enemyX=50, enemyY=50, weaponDamage=25, roundTime=3, timerInt=null, timeLeft=180;
var dragging=false, lastX=0, lastY=0, deferredPrompt=null;
var friends=JSON.parse(localStorage.getItem("wf_friends")||"[]");
function showScreen(id){["menu","playScreen","friendsScreen","settingsScreen"].forEach(function(s){document.getElementById(s).style.display=(s===id?"flex":"none");});}
function renderFriends(){
  var el=document.getElementById("friendsList");
  if(!friends.length){el.innerHTML="<p style='color:#aaa;margin-top:10px'>لسه ما ضفت حدا. ضيف رفيقك بكودو.</p>";return;}
  el.innerHTML=friends.map(function(f,i){return "<div class='friendRow'><span>🧑 "+f.name+" <small>"+f.code+"</small></span><button onclick='inviteFriend("+i+")' style='background:#00f0ff;border:none;padding:7px 12px;border-radius:10px;font-weight:800'>ادعيه</button></div>";}).join("");
}
renderFriends();
function addFriend(){
  var n=document.getElementById("friendName").value.trim()||"رفيق";
  var c=document.getElementById("friendCode").value.trim().toUpperCase();
  if(!c){alert("حط كود رفيقك أول!");return;}
  friends.push({name:n,code:c}); localStorage.setItem("wf_friends",JSON.stringify(friends));
  renderFriends(); alert("تمت إضافة "+n+" ✅");
}
function inviteFriend(i){
  var f=friends[i];
  document.getElementById("joinCode").value=f.code;
  showScreen("playScreen");
  alert("حطيت كود "+f.name+"، كبس ادخل على الروم");
}
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferredPrompt=e;var b=document.getElementById("installBtn");b.style.background="#00f0ff";b.innerText="📲 تثبيت التطبيق - جاهز!";});
async function installApp(){
  if(deferredPrompt){deferredPrompt.prompt();var r=await deferredPrompt.userChoice;deferredPrompt=null;if(r.outcome==="accepted"){document.getElementById("installBtn").innerText="✅ تم التثبيت!";}}
  else{alert("أندرويد: ⋮ فوق ← تثبيت التطبيق\nآيفون: زر المشاركة ⬆️ ← إضافة إلى الشاشة الرئيسية");}
}
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(){});});}
function showMsg(t,sub){var m=document.getElementById("msg");m.innerHTML=t+(sub?"<small>"+sub+"</small>":"");m.style.display="block";setTimeout(function(){m.style.display="none";},1800);}
function setStatus(t){document.getElementById("status").innerText=t;}
function showPermError(t){var e=document.getElementById("permError");e.innerText=t;e.style.display="block";}
function updateHUD(){
  document.getElementById("pts").innerText=pts;
  document.getElementById("hp").innerText=Math.max(0,hp);
  document.getElementById("hpBar").style.width=(Math.max(0,hp)/maxHp*100)+"%";
  document.getElementById("hpBar").style.background=hp>maxHp/2?"#00ff88":hp>maxHp/4?"#ffcc00":"#ff2d55";
  document.getElementById("enemyHpTxt").innerText=Math.max(0,enemyHp);
  document.getElementById("enemyBar").style.width=(Math.max(0,enemyHp)/enemyMaxHp*100)+"%";
  document.getElementById("enemyHpFill").style.width=(Math.max(0,enemyHp)/enemyMaxHp*100)+"%";
}
function checkOrientation(){var isPortrait=window.innerHeight>window.innerWidth;document.getElementById("rotate").style.display=isPortrait?"flex":"none";}
window.addEventListener("resize",checkOrientation);window.addEventListener("orientationchange",function(){setTimeout(checkOrientation,300);});checkOrientation();
function pickWeapon(btn,w){document.querySelectorAll("#playScreen .opt").forEach(function(b){});var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");if(w==="viper"){weaponDamage=25;document.getElementById("gunImg").style.filter="";}if(w==="falcon"){weaponDamage=40;document.getElementById("gunImg").style.filter="hue-rotate(90deg)";}if(w==="havoc"){weaponDamage=65;document.getElementById("gunImg").style.filter="hue-rotate(300deg) saturate(2)";}}
function pickHp(btn,v){var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");maxHp=v;hp=v;enemyMaxHp=v;enemyHp=v;updateHUD();}
function pickTime(btn,v){var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");roundTime=v;}
function setSound(btn,on){var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");soundOn=on;}
function setGyro(btn,on){var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");useGyro=on;}
function setDmg(btn,v){var sib=btn.parentElement.querySelectorAll(".opt");sib.forEach(function(b){b.classList.remove("active");});btn.classList.add("active");dmgMult=v/25;}
function makeCode(){var ch="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";var c="";for(var i=0;i<5;i++){c+=ch[Math.floor(Math.random()*ch.length)];}return "WF-"+c;}
function getName(){return document.getElementById("playerName").value.trim()||"زين";}
async function createRoom(){
  myName=getName();document.getElementById("myName").innerText=myName;
  myId=makeCode(); setStatus("عم نعمل الروم...");
  peer=new Peer(myId);
  peer.on("open",function(){document.getElementById("myCode").style.display="block";document.getElementById("myCode").innerText=myId;document.getElementById("copyBtn").style.display="block";setStatus("✅ الروم جاهز! ابعت الكود لرفيقك");});
  peer.on("connection",function(c){conn=c;conn.on("open",function(){conn.send({type:"join",name:myName,hp:maxHp});onConnected();});conn.on("data",onData);});
  peer.on("error",function(){setStatus("خطأ: تأكد انو النت شغال");});
}
async function joinRoom(){
  myName=getName();document.getElementById("myName").innerText=myName;
  var code=document.getElementById("joinCode").value.trim().toUpperCase();
  if(!code){setStatus("حط كود الروم أول!");return;}
  if(code.indexOf("WF-")!==0){code="WF-"+code;}
  setStatus("عم ندخل على الروم "+code+"...");
  peer=new Peer();
  peer.on("open",function(){conn=peer.connect(code);conn.on("open",function(){conn.send({type:"join",name:myName,hp:maxHp});onConnected();});conn.on("data",onData);});
  peer.on("error",function(){setStatus("ما لقينا هاد الروم! تأكد من الكود");});
}
function copyCode(){var t=document.getElementById("myCode").innerText;if(navigator.clipboard){navigator.clipboard.writeText(t).catch(function(){});}setStatus("✅ تم النسخ! ابعتو لرفيقك");}
async function onConnected(){
  setStatus("✅ رفيقك دخل! عم نشغل الكاميرا...");
  await enableGyro();
  try{if(document.documentElement.requestFullscreen&&!document.fullscreenElement){await document.documentElement.requestFullscreen().catch(function(){});}}catch(e){}
  var ok=await requestCamera();
  if(ok){
    ["menu","playScreen","friendsScreen","settingsScreen"].forEach(function(s){document.getElementById(s).style.display="none";});
    document.getElementById("enemy").style.display="block";
    playing=true; hp=maxHp; enemyHp=enemyMaxHp; pts=0; updateHUD();
    showMsg("🔥 بلشت المعركة!","قوّص على رفيقك!");
    timeLeft=roundTime*60;
    if(timerInt) clearInterval(timerInt);
    timerInt=setInterval(function(){if(!playing) return; timeLeft--; if(timeLeft<=0){gameOver(pts>0);}},1000);
    setInterval(sendMyPos,150);
  }
}
function onData(data){
  if(!data) return;
  if(data.type==="join"){enemyName=data.name||"رفيقك";document.getElementById("enemyName").innerText=enemyName;document.getElementById("enemyNameTxt").innerText=enemyName;if(data.hp){enemyMaxHp=data.hp;enemyHp=data.hp;updateHUD();}document.getElementById("enemy").style.display="block";}
  if(data.type==="pos"){enemyX=data.x;enemyY=data.y;var el=document.getElementById("enemy");el.style.left=enemyX+"%";el.style.top=enemyY+"%";}
  if(data.type==="hit"){hp=hp-data.dmg;if(hp<0)hp=0;updateHUD();var hm=document.getElementById("hitMark");hm.innerText="💥 انصبت!";hm.classList.add("show");setTimeout(function(){hm.classList.remove("show");},400);if(hp<=0){gameOver(false);}}
  if(data.type==="gameover"){gameOver(true);}
}
function sendMyPos(){if(!conn||!conn.open||!playing)return;try{conn.send({type:"pos",x:50+camX,y:50+camY});}catch(e){}}
async function testCamera(){
  document.getElementById("camTest").innerText="📷 عم نجرب الكاميرا...";
  var ok=await requestCamera();
  if(ok){document.getElementById("camTest").innerText="✅ الكاميرا شغالة! شايف غرفتك؟";document.getElementById("menu").style.background="rgba(0,0,0,.3)";}
  else{document.getElementById("camTest").innerText="❌ الكاميرا ما اشتغلت - شوف الخطأ تحت";}
}
async function requestCamera(){
  var errBox=document.getElementById("permError");errBox.style.display="none";
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){showPermError("❌ افتح من Chrome أو Safari، مو من واتساب!");return false;}
  try{
    if(camStream){camStream.getTracks().forEach(function(t){try{t.stop();}catch(e){}});}
    try{camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});}
    catch(e1){camStream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});}
    var v=document.getElementById("cam");v.srcObject=camStream;v.muted=true;await v.play().catch(function(){});return true;
  }catch(e){
    if(e.name==="NotAllowedError"){showPermError("❌ كبست رفض! كبس على 🔒 جنب الرابط ← الكاميرا ← سماح، وحدث الصفحة.");}
    else if(e.name==="NotFoundError"){showPermError("❌ ما لقينا كاميرا.");}
    else if(e.name==="NotReadableError"){showPermError("❌ الكاميرا مستعملة من تطبيق تاني. سكرو وحاول.");}
    else{showPermError("❌ "+e.message);}
    return false;
  }
}
async function enableGyro(){
  try{if(useGyro&&typeof DeviceOrientationEvent!=="undefined"&&typeof DeviceOrientationEvent.requestPermission==="function"){await DeviceOrientationEvent.requestPermission().catch(function(){});}gyroOn=useGyro;baseGamma=null;baseBeta=null;}catch(e){gyroOn=useGyro;}
}
window.addEventListener("deviceorientation",function(e){
  if(!gyroOn||!playing||paused){return;}
  if(e.gamma==null||e.beta==null){return;}
  if(baseGamma==null){baseGamma=e.gamma;baseBeta=e.beta;return;}
  var dx=e.gamma-baseGamma,dy=e.beta-baseBeta;
  dx=Math.max(-35,Math.min(35,dx));dy=Math.max(-20,Math.min(20,dy));camX=dx;camY=dy;
  document.getElementById("camWrap").style.transform="translate("+(-camX*1.2)+"px,"+(-camY*1.2)+"px)";
});
var gameEl=document.getElementById("game");
gameEl.addEventListener("touchstart",function(e){if(!playing){return;}if(e.target.closest("#fireBtn")||e.target.closest(".iconBtn")){return;}dragging=true;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;},{passive:true});
gameEl.addEventListener("touchmove",function(e){if(!dragging||!playing){return;}var x=e.touches[0].clientX,y=e.touches[0].clientY;camX=Math.max(-35,Math.min(35,camX-(x-lastX)*0.1));camY=Math.max(-20,Math.min(20,camY-(y-lastY)*0.1));document.getElementById("camWrap").style.transform="translate("+(-camX*1.2)+"px,"+(-camY*1.2)+"px)";lastX=x;lastY=y;},{passive:true});
gameEl.addEventListener("touchend",function(){dragging=false;});
function playShot(){if(!soundOn){return;}try{if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();}if(audioCtx.state==="suspended"){audioCtx.resume();}var o=audioCtx.createOscillator();var g=audioCtx.createGain();o.frequency.value=280;g.gain.value=0.07;o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+0.07);}catch(e){}}
function shoot(e){
  if(e){e.stopPropagation();}
  if(!playing||paused){return;}
  var gw=document.getElementById("gunWrap");gw.classList.add("fire");setTimeout(function(){gw.classList.remove("fire");},120);
  playShot();if(navigator.vibrate){navigator.vibrate(25);}
  var dx=Math.abs(enemyX-50),dy=Math.abs(enemyY-50);
  var dmg=Math.round(weaponDamage*dmgMult);
  if(dx<14&&dy<16){
    enemyHp=enemyHp-dmg;if(enemyHp<0)enemyHp=0;updateHUD();
    var hm=document.getElementById("hitMark");hm.innerText="✕ HIT! -"+dmg;hm.classList.add("show");setTimeout(function(){hm.classList.remove("show");},350);
    pts=pts+100;updateHUD();
    if(conn&&conn.open){try{conn.send({type:"hit",dmg:dmg});}catch(err){}}
    if(enemyHp<=0){if(conn&&conn.open){try{conn.send({type:"gameover"});}catch(err){}}gameOver(true);}
  }else{var hm2=document.getElementById("hitMark");hm2.innerText="💨 ما اجت!";hm2.classList.add("show");setTimeout(function(){hm2.classList.remove("show");},300);}
}
function gameOver(iWon){
  playing=false;if(timerInt)clearInterval(timerInt);
  if(iWon){showMsg("🏆 ربحت!","قوّصت رفيقك!");}
  else{showMsg("💀 خسرت!","رفيقك قوّصك!");}
  setTimeout(function(){
    if(confirm(iWon?"ربحت! تلعب مرة تانية؟":"خسرت! تلعب مرة تانية؟")){hp=maxHp;enemyHp=enemyMaxHp;pts=0;updateHUD();playing=true;showMsg("🔥 جولة جديدة!");}
    else{showScreen("menu");}
  },1800);
}
function toggleSound(e){if(e){e.stopPropagation();}soundOn=!soundOn;e.target.innerText=soundOn?"🔊":"🔇";}
function leaveRoom(e){if(e){e.stopPropagation();}location.reload();}
document.addEventListener("visibilitychange",function(){if(document.hidden&&playing){paused=true;showMsg("⏸️ PAUSED","");}});
updateHUD();
