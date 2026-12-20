var pts=0, hp=100, enemyHp=100, playing=false, paused=false;
var camStream=null, audioCtx=null, soundOn=true;
var peer=null, conn=null, myId="", isHost=false, myName="أنت", enemyName="رفيقك";
var camX=0, camY=0, baseGamma=null, baseBeta=null, gyroOn=false;
var enemyX=50, enemyY=50, weaponDamage=25;
var dragging=false, lastX=0, lastY=0;
var deferredPrompt=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferredPrompt=e;var b=document.getElementById("installBtn");b.style.background="#00f0ff";b.innerText="📲 تثبيت التطبيق - جاهز! اضغط للتثبيت";});
async function installApp(){
  if(deferredPrompt){deferredPrompt.prompt();var r=await deferredPrompt.userChoice;deferredPrompt=null;if(r.outcome==="accepted"){document.getElementById("installBtn").innerText="✅ تم التثبيت!";}}
  else{alert("إذا ما طلعلك زر التثبيت:\nأندرويد: كبس على ⋮ فوق ← تثبيت التطبيق\nآيفون: كبس على زر المشاركة ⬆️ تحت ← إضافة إلى الشاشة الرئيسية");}
}
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("./sw.js").catch(function(){});});}
function showMsg(t,sub){var m=document.getElementById("msg");m.innerHTML=t+(sub?"<small>"+sub+"</small>":"");m.style.display="block";setTimeout(function(){m.style.display="none";},1800);}
function setStatus(t){document.getElementById("status").innerText=t;}
function showPermError(t){var e=document.getElementById("permError");e.innerText=t;e.style.display="block";}
function updateHUD(){
  document.getElementById("pts").innerText=pts;
  document.getElementById("hp").innerText=Math.max(0,hp);
  document.getElementById("hpBar").style.width=Math.max(0,hp)+"%";
  if(hp>50){document.getElementById("hpBar").style.background="#00ff88";}
  else if(hp>25){document.getElementById("hpBar").style.background="#ffcc00";}
  else{document.getElementById("hpBar").style.background="#ff2d55";}
  document.getElementById("enemyHpTxt").innerText=Math.max(0,enemyHp);
  document.getElementById("enemyBar").style.width=Math.max(0,enemyHp)+"%";
  document.getElementById("enemyHpFill").style.width=Math.max(0,enemyHp)+"%";
}
function checkOrientation(){var isPortrait=window.innerHeight>window.innerWidth;document.getElementById("rotate").style.display=isPortrait?"flex":"none";}
window.addEventListener("resize",checkOrientation);
window.addEventListener("orientationchange",function(){setTimeout(checkOrientation,300);});
checkOrientation();
function pickWeapon(btn,w){
  document.querySelectorAll(".wBtn").forEach(function(b){b.classList.remove("active");});
  btn.classList.add("active");
  if(w==="viper"){weaponDamage=25;document.getElementById("gunImg").style.filter="";}
  if(w==="falcon"){weaponDamage=40;document.getElementById("gunImg").style.filter="hue-rotate(90deg)";}
  if(w==="havoc"){weaponDamage=65;document.getElementById("gunImg").style.filter="hue-rotate(300deg) saturate(2)";}
  showMsg("🔫 "+w+" جاهز!");
}
function makeCode(){
  var chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var c=""; for(var i=0;i<5;i++){c+=chars[Math.floor(Math.random()*chars.length)];}
  return "WF-"+c;
}
function getName(){ return document.getElementById("playerName").value.trim()||"أنت"; }
async function createRoom(){
  myName=getName(); document.getElementById("myName").innerText=myName;
  myId=makeCode(); isHost=true;
  setStatus("عم نعمل الروم...");
  peer=new Peer(myId);
  peer.on("open",function(){
    document.getElementById("myCode").style.display="block";
    document.getElementById("myCode").innerText=myId;
    document.getElementById("copyBtn").style.display="block";
    setStatus("✅ الروم جاهز! ابعت الكود لرفيقك وخليك بهاي الصفحة عم تستناه");
  });
  peer.on("connection",function(c){
    conn=c;
    conn.on("open",function(){ conn.send({type:"join",name:myName}); onConnected(); });
    conn.on("data",onData);
  });
  peer.on("error",function(){ setStatus("خطأ: تأكد انو النت شغال وحاول مرة تانية"); });
}
async function joinRoom(){
  myName=getName(); document.getElementById("myName").innerText=myName;
  var code=document.getElementById("joinCode").value.trim().toUpperCase();
  if(!code){ setStatus("حط كود الروم أول!"); return; }
  if(code.indexOf("WF-")!==0){ code="WF-"+code; }
  setStatus("عم ندخل على الروم "+code+"...");
  isHost=false;
  peer=new Peer();
  peer.on("open",function(){
    conn=peer.connect(code);
    conn.on("open",function(){ conn.send({type:"join",name:myName}); onConnected(); });
    conn.on("data",onData);
  });
  peer.on("error",function(){ setStatus("ما لقينا هاد الروم! تأكد من الكود، وخلي رفيقك يضل فاتح صفحتو"); });
}
function copyCode(){
  var t=document.getElementById("myCode").innerText;
  if(navigator.clipboard){navigator.clipboard.writeText(t).catch(function(){});}
  setStatus("✅ تم النسخ! ابعتو لرفيقك على واتساب");
}
async function onConnected(){
  setStatus("✅ رفيقك دخل! عم نشغل الكاميرا...");
  await enableGyro();
  try{
    if(document.documentElement.requestFullscreen && !document.fullscreenElement){
      await document.documentElement.requestFullscreen().catch(function(){});
    }
  }catch(e){}
  var ok=await requestCamera();
  if(ok){
    document.getElementById("lobby").style.display="none";
    document.getElementById("enemy").style.display="block";
    playing=true;
    showMsg("🔥 بلشت المعركة!","قوّص على رفيقك قبل ما يقوّص عليك");
    setInterval(sendMyPos,150);
  }
}
function onData(data){
  if(!data) return;
  if(data.type==="join"){
    enemyName=data.name||"رفيقك";
    document.getElementById("enemyName").innerText=enemyName;
    document.getElementById("enemyNameTxt").innerText=enemyName;
    document.getElementById("enemy").style.display="block";
  }
  if(data.type==="pos"){
    enemyX=data.x; enemyY=data.y;
    var el=document.getElementById("enemy");
    el.style.left=enemyX+"%"; el.style.top=enemyY+"%";
  }
  if(data.type==="hit"){
    hp=hp-data.dmg; if(hp<0) hp=0; updateHUD();
    var hm=document.getElementById("hitMark"); hm.innerText="💥 انصبت!"; hm.classList.add("show");
    setTimeout(function(){hm.classList.remove("show");},400);
    if(hp<=0){ gameOver(false); }
  }
  if(data.type==="gameover"){ gameOver(true); }
}
function sendMyPos(){
  if(!conn||!conn.open||!playing) return;
  try{ conn.send({type:"pos", x:50+camX, y:50+camY}); }catch(e){}
}
async function testCamera(){
  document.getElementById("camTest").innerText="📷 عم نجرب الكاميرا...";
  var ok=await requestCamera();
  if(ok){
    document.getElementById("camTest").innerText="✅ الكاميرا شغالة! شايف غرفتك وراك؟ هيك لازم تكون باللعبة";
    document.getElementById("lobby").style.background="rgba(0,0,0,.3)";
  }else{
    document.getElementById("camTest").innerText="❌ الكاميرا ما اشتغلت - شوف الخطأ تحت";
  }
}
async function requestCamera(){
  var errBox=document.getElementById("permError");
  errBox.style.display="none";
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    showPermError("❌ متصفحك ما بيدعم الكاميرا. افتح الرابط من Chrome على الأندرويد أو Safari على الآيفون، مو من واتساب!");
    return false;
  }
  if(location.protocol!=="https:" && location.hostname!=="localhost" && location.hostname!=="127.0.0.1" && location.hostname!==""){
    showPermError("⚠️ الكاميرا ما بتشتغل إلا على https. انت فاتح من GitHub Pages وهو https، فالمفروض تشتغل.");
  }
  try{
    if(camStream){ camStream.getTracks().forEach(function(t){ try{t.stop();}catch(e){} }); }
    try{
      camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});
    }catch(e1){
      camStream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
    }
    var v=document.getElementById("cam");
    v.srcObject=camStream;
    v.muted=true;
    await v.play().catch(function(){});
    return true;
  }catch(e){
    if(e.name==="NotAllowedError" || e.name==="SecurityError"){
      showPermError("❌ انت كبست رفض للكاميرا! كبس على 🔒 جنب الرابط فوق ← الكاميرا ← سماح، وبعدين حدّث الصفحة.");
    }else if(e.name==="NotFoundError"){
      showPermError("❌ ما لقينا كاميرا بهاد الجهاز.");
    }else if(e.name==="NotReadableError"){
      showPermError("❌ الكاميرا مستعملة من تطبيق تاني. سكّر واتساب / تيك توك / الكاميرا، وحاول مرة تانية.");
    }else{
      showPermError("❌ صار خطأ: "+e.message);
    }
    return false;
  }
}
async function enableGyro(){
  try{
    if(typeof DeviceOrientationEvent!=="undefined" && typeof DeviceOrientationEvent.requestPermission==="function"){
      await DeviceOrientationEvent.requestPermission().catch(function(){});
    }
    gyroOn=true; baseGamma=null; baseBeta=null;
  }catch(e){ gyroOn=true; }
}
window.addEventListener("deviceorientation",function(e){
  if(!gyroOn||!playing||paused){return;}
  if(e.gamma==null||e.beta==null){return;}
  if(baseGamma==null){baseGamma=e.gamma; baseBeta=e.beta; return;}
  var dx=e.gamma-baseGamma, dy=e.beta-baseBeta;
  dx=Math.max(-35,Math.min(35,dx)); dy=Math.max(-20,Math.min(20,dy));
  camX=dx; camY=dy;
  document.getElementById("camWrap").style.transform="translate("+(-camX*1.2)+"px,"+(-camY*1.2)+"px)";
});
var gameEl=document.getElementById("game");
gameEl.addEventListener("touchstart",function(e){
  if(!playing){return;}
  if(e.target.closest("#fireBtn")||e.target.closest(".iconBtn")){return;}
  dragging=true; lastX=e.touches[0].clientX; lastY=e.touches[0].clientY;
},{passive:true});
gameEl.addEventListener("touchmove",function(e){
  if(!dragging||!playing){return;}
  var x=e.touches[0].clientX, y=e.touches[0].clientY;
  camX=Math.max(-35,Math.min(35,camX-(x-lastX)*0.1));
  camY=Math.max(-20,Math.min(20,camY-(y-lastY)*0.1));
  document.getElementById("camWrap").style.transform="translate("+(-camX*1.2)+"px,"+(-camY*1.2)+"px)";
  lastX=x; lastY=y;
},{passive:true});
gameEl.addEventListener("touchend",function(){dragging=false;});
function playShot(){
  if(!soundOn){return;}
  try{
    if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();}
    if(audioCtx.state==="suspended"){audioCtx.resume();}
    var o=audioCtx.createOscillator();var g=audioCtx.createGain();
    o.frequency.value=280; g.gain.value=0.07; o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime+0.07);
  }catch(e){}
}
function shoot(e){
  if(e){e.stopPropagation();}
  if(!playing||paused){return;}
  var gw=document.getElementById("gunWrap"); gw.classList.add("fire");
  setTimeout(function(){gw.classList.remove("fire");},120);
  playShot();
  if(navigator.vibrate){navigator.vibrate(25);}
  var dx=Math.abs(enemyX-50), dy=Math.abs(enemyY-50);
  if(dx<14 && dy<16){
    enemyHp=enemyHp-weaponDamage; if(enemyHp<0) enemyHp=0; updateHUD();
    var hm=document.getElementById("hitMark"); hm.innerText="✕ HIT! -"+weaponDamage; hm.classList.add("show");
    setTimeout(function(){hm.classList.remove("show");},350);
    pts=pts+100; updateHUD();
    if(conn&&conn.open){ try{conn.send({type:"hit",dmg:weaponDamage});}catch(err){} }
    if(enemyHp<=0){
      if(conn&&conn.open){ try{conn.send({type:"gameover"});}catch(err){} }
      gameOver(true);
    }
  }else{
    var hm2=document.getElementById("hitMark"); hm2.innerText="💨 ما اجت!"; hm2.classList.add("show");
    setTimeout(function(){hm2.classList.remove("show");},300);
  }
}
function gameOver(iWon){
  playing=false;
  if(iWon){ showMsg("🏆 ربحت!","قوّصت رفيقك! نقاطك: "+pts); }
  else{ showMsg("💀 خسرت!","رفيقك قوّصك!"); }
  setTimeout(function(){
    if(confirm(iWon?"ربحت! تلعب مرة تانية؟":"خسرت! تلعب مرة تانية؟")){
      hp=100; enemyHp=100; pts=0; updateHUD(); playing=true; showMsg("🔥 جولة جديدة!");
    }else{
      document.getElementById("lobby").style.display="flex";
      document.getElementById("lobby").style.background="";
    }
  },1800);
}
function toggleSound(e){if(e){e.stopPropagation();}soundOn=!soundOn;e.target.innerText=soundOn?"🔊":"🔇";}
function leaveRoom(e){if(e){e.stopPropagation();}location.reload();}
document.addEventListener("visibilitychange",function(){if(document.hidden&&playing){paused=true;showMsg("⏸️ PAUSED","");}});
updateHUD();
