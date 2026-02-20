// Yazboz • 101 Okey (Tekli + Eşli) — Stabil
// Tekli: 4 sütun (oyuncu)
// Eşli: 2 sütun (takım)
// Ortak:
// - Hücre → bottom sheet
// - Kaydet → otomatik sıradaki sütuna geçer
// - CEZA/KAFA sayaçlı: her basış +1 (geri alma yok)
// - Elden Biter: bitiren -101, diğerleri +400
// - SİLER/OKEY/ELDEN/ÇİFT: el bitirir, bitiren taş yazamaz
// - Elden Okey: diğerleri +800
// - ÇİFT: sadece TAŞ ×2 (ceza/kafa/400/800 çarpılmaz)
// - Toplam: en düşük yeşil, en yüksek kırmızı
// - Geri Al: mevcut elde giriş varsa sıfırlar; yoksa son eli siler

const FINISH_SCORE = -101;
const FINISH_TYPES = ["SILER","OKEY","ELDEN","CIFT"];

const NAME_POOL = ["Ahmet","Halitcan","Kübra","Zekos","Mert","Elif","Can","Ece","Burak","Ayşe","Emre","Derya","Kerem","Selin"];
function pickRandomUnique(arr, n){
  const a = [...arr];
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a.slice(0,n);
}


let mode = "tekli";
let currentGame = "101"; // '101' | 'okey' // "tekli" | "esli"

const playersTekli = [
  { id: 1, name: "Ahmet" },
  { id: 2, name: "Halitcan" },
  { id: 3, name: "Kübra" },
  { id: 4, name: "Zekos" },
];

const teamsEsli = [
  { id: 1, name: "Takım 1" },
  { id: 2, name: "Takım 2" },
];

let hands = [];        // completed hands
let currentHand = null;
let currentColIndex = 0;
let nameEditIndex = null;

const el = (id)=>document.getElementById(id);

document.addEventListener("DOMContentLoaded", init);

function cols(){
  return mode === "esli" ? teamsEsli : playersTekli;
}

function init(){
  // ===== CLEAN NAV =====
  const setModeTitle = ()=>{
    const t = document.getElementById("modeTitle");
    const h = document.getElementById("modeHint");
    if(t) t.textContent = (currentGame==="okey") ? "Okey" : "101 Okey";
    if(h) h.textContent = "Tekli / Eşli seç";
  };

  const showScreen = (id)=>{
    document.querySelectorAll(".screen").forEach(s=>s.classList.add("hidden"));
    const elx = document.getElementById(id);
    if(elx) elx.classList.remove("hidden");
  };

  // Home -> Mode select
  el("btnGo101").addEventListener("click", ()=>{
    currentGame = "101";
    setModeTitle();
    showScreen("modeScreen");
  });

  el("btnGoOkey").addEventListener("click", ()=>{
    currentGame = "okey";
    setModeTitle();
    showScreen("modeScreen");
  });

  // Mode select -> Home
  el("btnBackHome").addEventListener("click", ()=>{
    showScreen("homeMain");
  });

  // Tekli / Eşli routing
  el("btnTekli").addEventListener("click", ()=>{
    if(currentGame==="101"){
      startMode("tekli");
    }else{
      okeyModeType = "tekli";
      document.getElementById("okeyStartPopup").classList.remove("hidden");
      document.getElementById("okeyStartBox").classList.remove("hidden");
    }
  });

  el("btnEsli").addEventListener("click", ()=>{
    if(currentGame==="101"){
      startMode("esli");
    }else{
      okeyModeType = "esli";
      document.getElementById("okeyStartPopup").classList.remove("hidden");
      document.getElementById("okeyStartBox").classList.remove("hidden");
    }
  });
  // ===== END CLEAN NAV =====

  // Okey (Step-1 placeholder)

  el("btnMenu").addEventListener("click", ()=>{
    closeEntrySheet();
    closeNameSheet();
    // go back to mode selection
    el("gameScreen").classList.add("hidden");
    el("modeScreen").classList.remove("hidden");
  });

  el("btnUndo").addEventListener("click", undo);

  // Entry sheet events
  el("sheetBackdrop").addEventListener("click", closeEntrySheet);
  el("btnCloseSheet").addEventListener("click", closeEntrySheet);

  el("tgCeza").addEventListener("click", ()=>incFlag("cezaCount"));
  el("tgKafa").addEventListener("click", ()=>incFlag("kafaCount"));
  el("tg800").addEventListener("click", toggle400);

  document.querySelectorAll(".finisher-btn").forEach(btn=>{
    btn.addEventListener("click", ()=> setFinisher(btn.getAttribute("data-type")));
  });

  el("btnClear").addEventListener("click", clearCell);
  el("btnSave").addEventListener("click", saveAndAdvance);

  el("stoneInput").addEventListener("keydown", (e)=>{
    if(e.key==="Enter"){
      e.preventDefault();
      saveAndAdvance();
    }
  });

  // Name sheet events
  el("nameBackdrop").addEventListener("click", closeNameSheet);
  el("btnCloseName").addEventListener("click", closeNameSheet);
  el("btnCancelName").addEventListener("click", closeNameSheet);
  el("btnSaveName").addEventListener("click", saveName);
  el("nameInput").addEventListener("keydown", (e)=>{
    if(e.key==="Enter"){
      e.preventDefault();
      saveName();
    }
  });

  // init default (but stay on homeMain)
  resetAll();
}

function startMode(newMode){
  mode = newMode;
  // Rastgele isimler (101 Tekli)
  if(mode==="tekli"){
    const picks = pickRandomUnique(NAME_POOL, 4);
    for(let i=0;i<playersTekli.length;i++) playersTekli[i].name = picks[i];
  }
  document.body.classList.toggle("mode-esli", mode==="esli");
  document.body.classList.toggle("mode-tekli", mode==="tekli");
  el("modeBadge").textContent = (mode==="esli" ? "Eşli" : "Tekli");

  resetAll();
  buildHeader();
  refreshTable();

  // show game
  el("modeScreen").classList.add("hidden");
  el("gameScreen").classList.remove("hidden");

  // open first column sheet immediately for keyboard
  openEntrySheet(0);
}

function resetAll(){
  hands = [];
  resetToNewHand();
}

function buildHeader(){
  const nameRow = el("nameRow");
  nameRow.innerHTML = "";
  cols().forEach((p, idx)=>{
    const th = document.createElement("th");
    th.textContent = p.name;
    th.title = "İsmi değiştir";
    th.addEventListener("click", ()=> openNameSheet(idx));
    nameRow.appendChild(th);
  });

  const totalRow = el("totalRow");
  totalRow.innerHTML = "";
  cols().forEach(()=>{
    const td = document.createElement("td");
    td.textContent = "0";
    totalRow.appendChild(td);
  });
}

function openNameSheet(idx){
  nameEditIndex = idx;
  el("nameSub").textContent = `Mevcut: ${cols()[idx].name}`;
  el("nameInput").value = cols()[idx].name;

  el("nameBackdrop").classList.remove("hidden");
  el("nameSheet").classList.remove("hidden");
  setTimeout(()=>el("nameInput").focus(),0);
}

function closeNameSheet(){
  el("nameBackdrop").classList.add("hidden");
  el("nameSheet").classList.add("hidden");
  nameEditIndex = null;
}

function saveName(){
  if(nameEditIndex===null) return;
  const raw = (el("nameInput").value||"").trim();
  if(!raw) return;
  const newName = raw.slice(0,12);

  // duplicates (case-insensitive)
  const lower = newName.toLocaleLowerCase("tr-TR");
  const arr = cols();
  const dup = arr.some((p,i)=> i!==nameEditIndex && p.name.toLocaleLowerCase("tr-TR")===lower);
  if(dup) return;

  arr[nameEditIndex].name = capitalizeTr(newName);
  buildHeader();
  refreshTable();
  closeNameSheet();
}

function capitalizeTr(s){
  if(!s) return s;
  return s[0].toLocaleUpperCase("tr-TR") + s.slice(1);
}

/* ---------- Hand model ---------- */
function resetToNewHand(){
  currentHand = {
    entries: cols().map(()=>({ stone:null, cezaCount:0, kafaCount:0 })),
    finisherIndex: null,
    finisherType: null,
    toggle400: false, // Elden Biter (+400 to others)
  };
  currentColIndex = 0;
  updateRoundNo();
}

function updateRoundNo(){
  el("roundNo").textContent = String(hands.length + 1);
}

function handHasProgress(hand){
  if(!hand) return false;
  if(hand.toggle400) return true;
  if(hand.finisherIndex!==null || hand.finisherType) return true;
  return hand.entries.some(e => (e.cezaCount||0)>0 || (e.kafaCount||0)>0 || typeof e.stone==="number");
}

function sanitizeHand(hand){
  return {
    entries: hand.entries.map(e=>({
      stone: (typeof e.stone==="number"? e.stone : null),
      cezaCount: (e.cezaCount||0),
      kafaCount: (e.kafaCount||0),
    })),
    finisherIndex: hand.finisherIndex,
    finisherType: hand.finisherType,
    toggle400: !!hand.toggle400,
  };
}

/* ---------- Rendering ---------- */
function refreshTable(){
  const tbody = el("handsBody");
  tbody.innerHTML = "";
  const allHands = [...hands, currentHand];

  allHands.forEach((hand, hIdx)=>{
    const tr = document.createElement("tr");
    cols().forEach((_, ci)=>{
      const td = document.createElement("td");
      const disp = displayCell(hand, ci);
      td.textContent = disp.text;
      if(disp.muted) td.classList.add("cell-muted");
      if(disp.locked) td.classList.add("cell-locked");

      const isCurrent = (hIdx===allHands.length-1);
      if(isCurrent){
        td.addEventListener("click", ()=>openEntrySheet(ci));
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  const totals = computeTotals(allHands, {includePartial:true});
  paintTotals(totals);
}

function displayCell(hand, ci){
  const e = hand.entries[ci];
  const isFinisher = (hand.finisherIndex===ci && !!hand.finisherType);

  const flags = [];
  if((e.cezaCount||0)>0) flags.push("C"+e.cezaCount);
  if((e.kafaCount||0)>0) flags.push("K"+e.kafaCount);
  if(isFinisher) flags.push(hand.finisherType==="CIFT" ? "Ç" : hand.finisherType[0]);

  let text = "—";
  let muted = true;
  let locked = false;

  if(isFinisher){
    text = String(FINISH_SCORE);
    muted = false;
    locked = true;
  }else{
    if(hand.finisherType === "ELDEN"){
      text = "+800";
      muted = false;
    }else if(hand.toggle400){
      text = "+400";
      muted = false;
    }else if(typeof e.stone==="number"){
      text = String(e.stone);
      muted = false;
    }
  }

  if(flags.length) text += ` (${flags.join("")})`;
  return {text, muted, locked};
}

function paintTotals(totals){
  const trow = el("totalRow");
  const tds = [...trow.children];
  tds.forEach((td,i)=>{
    td.classList.remove("leader","trailer");
    td.textContent = String(totals[i]);
  });
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  tds.forEach((td,i)=>{
    if(totals[i]===min) td.classList.add("leader");
    if(totals[i]===max) td.classList.add("trailer");
  });
}

/* ---------- Entry Sheet ---------- */
function openEntrySheet(ci){
  currentColIndex = ci;

  el("sheetPlayerName").textContent = cols()[ci].name;
  el("sheetSub").textContent = `El ${hands.length + 1} • ${ci + 1}/${cols().length}`;

  // visual state (toggles are counters; we just show counts in text)
  const entry = currentHand.entries[ci];
  el("tgCeza").textContent = `CEZA +101  x${entry.cezaCount||0}`;
  el("tgKafa").textContent = `KAFA -101  x${entry.kafaCount||0}`;
  el("tg800").classList.toggle("on", !!currentHand.toggle400);

  // finisher buttons on
  document.querySelectorAll(".finisher-btn").forEach(btn=>{
    const t = btn.getAttribute("data-type");
    btn.classList.toggle("on", currentHand.finisherIndex===ci && currentHand.finisherType===t);
  });

  const isFinisher = (currentHand.finisherIndex===ci && !!currentHand.finisherType);
  const lockStone = isFinisher || currentHand.toggle400 || currentHand.finisherType==="ELDEN";
  el("stoneInput").value = (typeof entry.stone==="number"? String(entry.stone):"");
  el("stoneInput").disabled = lockStone;

  el("stoneLockNote").textContent = lockStone
    ? (isFinisher ? "Bitiren taş yazamaz." : (currentHand.finisherType==="ELDEN" ? "Elden Okey: taş girilmez." : "Elden Biter: taş girilmez."))
    : "";

  el("sheetBackdrop").classList.remove("hidden");
  el("entrySheet").classList.remove("hidden");

  // keyboard focus (iOS friendly)
  if(!el("stoneInput").disabled){
    try{ el("stoneInput").focus(); }catch(e){}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ try{ el("stoneInput").focus(); }catch(e){} }));
  }
}

function closeEntrySheet(){
  el("sheetBackdrop").classList.add("hidden");
  el("entrySheet").classList.add("hidden");
}

function incFlag(which){
  const entry = currentHand.entries[currentColIndex];
  entry[which] = (entry[which]||0)+1;
  refreshTable();
  openEntrySheet(currentColIndex);
}

function toggle400(){
  const nextVal = !currentHand.toggle400;
  currentHand.toggle400 = nextVal;

  // 400 açıldığında bitiren otomatik mevcut sütun (siler gibi)
  if(nextVal){
    if(currentHand.finisherIndex===null || !currentHand.finisherType){
      currentHand.finisherIndex = currentColIndex;
      currentHand.finisherType = "SILER";
    }
  }
  refreshTable();
  openEntrySheet(currentColIndex);
}

function setFinisher(type){
  if(!FINISH_TYPES.includes(type)) return;

  // toggle off if same
  if(currentHand.finisherIndex===currentColIndex && currentHand.finisherType===type){
    currentHand.finisherIndex = null;
    currentHand.finisherType = null;
  }else{
    currentHand.finisherIndex = currentColIndex;
    currentHand.finisherType = type;
  }
  refreshTable();
  openEntrySheet(currentColIndex);
}

function clearCell(){
  const e = currentHand.entries[currentColIndex];
  e.stone = null;
  e.cezaCount = 0;
  e.kafaCount = 0;

  if(currentHand.finisherIndex===currentColIndex){
    currentHand.finisherIndex = null;
    currentHand.finisherType = null;
  }
  refreshTable();
  openEntrySheet(currentColIndex);
}

function readStoneOrNull(){
  if(el("stoneInput").disabled) return null;
  const raw = (el("stoneInput").value||"").trim();
  if(raw==="") return null;
  const v = Number(raw);
  if(!Number.isFinite(v) || v<0) return null;
  return Math.floor(v);
}

function isStoneRequiredFor(hand, idx){
  if(hand.finisherIndex===idx && hand.finisherType) return false;
  if(hand.finisherType==="ELDEN") return false;
  if(hand.toggle400) return false;
  return true;
}

function isHandComplete(hand){
  if(hand.finisherIndex===null || !hand.finisherType) return false;
  const n = cols().length;
  for(let i=0;i<n;i++){
    if(i===hand.finisherIndex) continue;
    if(!isStoneRequiredFor(hand,i)) continue;
    if(typeof hand.entries[i].stone !== "number") return false;
  }
  return true;
}

function saveAndAdvance(){
  const stoneRequired = isStoneRequiredFor(currentHand, currentColIndex);
  const isFinisher = (currentHand.finisherIndex===currentColIndex && !!currentHand.finisherType);

  if(stoneRequired && !isFinisher){
    const stone = readStoneOrNull();
    if(stone===null){
      el("stoneLockNote").textContent = "Taş gir (0 veya daha büyük).";
      return;
    }
    currentHand.entries[currentColIndex].stone = stone;
  }else{
    currentHand.entries[currentColIndex].stone = null;
  }

  refreshTable();

  if(isHandComplete(currentHand)){
    hands.push(sanitizeHand(currentHand));
    resetToNewHand();
    refreshTable();
    openEntrySheet(0);
    return;
  }

  const next = (currentColIndex + 1) % cols().length;
  openEntrySheet(next);
}

/* ---------- Scoring ---------- */
function computeTotals(allHands, opts={includePartial:true}){
  const n = cols().length;
  const totals = new Array(n).fill(0);

  for(let hi=0; hi<allHands.length; hi++){
    const hand = allHands[hi];
    const isLast = (hi===allHands.length-1);
    const preview = (opts.includePartial && isLast && !isHandComplete(hand));
    const contrib = computeHandContrib(hand, {preview});

    for(let i=0;i<n;i++) totals[i] += contrib[i];
  }

  return totals;
}

function computeHandContrib(hand, {preview=false}={}){
  const n = cols().length;
  const out = new Array(n).fill(0);

  if(hand.finisherIndex!==null && hand.finisherType){
    out[hand.finisherIndex] += FINISH_SCORE;

    for(let i=0;i<n;i++){
      if(i===hand.finisherIndex) continue;

      if(hand.finisherType==="ELDEN"){
        out[i] += 800;
      }else if(hand.toggle400){
        out[i] += 400;
      }else{
        const stone = (typeof hand.entries[i].stone==="number") ? hand.entries[i].stone : 0;
        out[i] += (hand.finisherType==="CIFT") ? stone*2 : stone;
      }
    }
  }else if(preview){
    // preview stones only
    for(let i=0;i<n;i++){
      const stone = (typeof hand.entries[i].stone==="number") ? hand.entries[i].stone : 0;
      out[i] += stone;
    }
  }

  // add counts
  for(let i=0;i<n;i++){
    out[i] += (hand.entries[i].cezaCount||0)*101;
    out[i] -= (hand.entries[i].kafaCount||0)*101;
  }
  return out;
}

/* ---------- Undo ---------- */
function undo(){
  if(handHasProgress(currentHand)){
    resetToNewHand();
    refreshTable();
    openEntrySheet(0);
    return;
  }
  if(hands.length===0) return;
  hands.pop();
  updateRoundNo();
  refreshTable();
}


// ===== OKEY STEP-2 =====
let okeyStartScore = null;
let okeyModeType = 'tekli';
let okeyPoints = [];

const OKEY_SCORES = [7,11,13,15,17,19,21,25,31,35,41,45,51];

function buildOkeyStartOptions(){
  const box = document.getElementById("okeyStartOptions");
  if(!box || box.dataset.built==="1") return;
  box.dataset.built="1";
  OKEY_SCORES.forEach(s=>{
    const btn = document.createElement("div");
    btn.className="okey-start-btn";
    btn.textContent = s;
    btn.addEventListener("click", ()=> startOkeyGame(s));
    box.appendChild(btn);
  });
}

document.addEventListener("DOMContentLoaded", buildOkeyStartOptions);


// ===== END STEP-2 =====


// ===== STEP3_OKEY_ENGINE =====
let okeyNames = [];
let okeyActive = [];
let okeyEvents = [];


function renderOkeyTable(){
  const head = document.getElementById("okeyNameRow");
  const body = document.getElementById("okeyEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  okeyNames.forEach((n,i)=>{
    const th = document.createElement("th");
    th.textContent = n+" ("+okeyPoints[i]+")";
    if(!okeyActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  okeyEvents.forEach(ev=>{
    const tr = document.createElement("tr");
    for(let i=0;i<4;i++){
      const td = document.createElement("td");
      td.textContent = ev[i]||"";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
}

function renderOkeyActions(){
  const row = document.getElementById("okeyActionRow");
  row.innerHTML = "";

  okeyNames.forEach((name,i)=>{
    if(!okeyActive[i]) return;
    const div = document.createElement("div");
    div.innerHTML = "<strong>"+name+"</strong><br/>";
    const actions = [
      ["Biter",-2,"okey-green"],
      ["Okey",-4,"okey-green"],
      ["Çifte",-4,"okey-green"],
      ["Ç+Okey",-8,"okey-green"],
      ["Gösterge",-1,"okey-yellow"],
      ["Ceza",-1,"okey-red"]
    ];
    actions.forEach(a=>{
      const btn = document.createElement("button");
      btn.className="okey-btn "+a[2];
      btn.textContent=a[0];
      btn.onclick=()=>applyOkeyAction(i,a[0],a[1]);
      div.appendChild(btn);
    });
    row.appendChild(div);
  });
}


function recalcFromEvents(){
  okeyPoints = [okeyStartScore,okeyStartScore,okeyStartScore,okeyStartScore];
  okeyActive = [true,true,true,true];

  okeyEvents.forEach(ev=>{
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      okeyPoints[actor]+=value;
    }else if(label==="Gösterge"){
      for(let i=0;i<4;i++){
        if(i!==actor && okeyActive[i] && okeyPoints[i]>1){
          okeyPoints[i]-=1;
        }
      }
    }else{
      for(let i=0;i<4;i++){
        if(i!==actor && okeyActive[i]){
          okeyPoints[i]+=value;
        }
      }
    }

    for(let i=0;i<4;i++){
      if(okeyPoints[i]<=0){
        okeyActive[i]=false;
      }
    }
  });
}

function applyOkeyAction(actor,label,value){
  okeyEvents.push({actor,label,value});
  recalcFromEvents();
  renderOkeyTable();
  renderOkeyActions(); highlightLeaders(okeyPoints, okeyActive, "#okeyNameRow");

  const activeCount = okeyActive.filter(a=>a).length;
  if(activeCount===1){
    const winner = okeyNames[okeyActive.findIndex(a=>a)];
    setTimeout(()=>showWinner(winner),200);
  }
}

function renderOkeyTable(){
  const head = document.getElementById("okeyNameRow");
  const body = document.getElementById("okeyEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  okeyNames.forEach((n,i)=>{
    const th = document.createElement("th");
    th.textContent = n+" ("+okeyPoints[i]+")";
    if(!okeyActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  let tempPoints = [okeyStartScore,okeyStartScore,okeyStartScore,okeyStartScore];
  let tempActive = [true,true,true,true];

  okeyEvents.forEach(ev=>{
    const tr = document.createElement("tr");
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      tempPoints[actor]+=value;
    }else if(label==="Gösterge"){
      for(let i=0;i<4;i++){
        if(i!==actor && tempActive[i] && tempPoints[i]>1){
          tempPoints[i]-=1;
        }
      }
    }else{
      for(let i=0;i<4;i++){
        if(i!==actor && tempActive[i]){
          tempPoints[i]+=value;
        }
      }
    }

    for(let i=0;i<4;i++){
      if(tempPoints[i]<=0){
        tempActive[i]=false;
      }
    }

    for(let i=0;i<4;i++){
      const td = document.createElement("td");
      td.textContent = tempPoints[i];
      if(!tempActive[i]) td.style.opacity="0.4";
      tr.appendChild(td);
    }

    body.appendChild(tr);
  });
}

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnUndoOkey"){
    if(okeyEvents.length>0){
      okeyEvents.pop();
      recalcFromEvents();
      renderOkeyTable();
      renderOkeyActions(); highlightLeaders(okeyPoints, okeyActive, "#okeyNameRow");
    }
  }
});

// ===== END STEP4_OKEY_ENGINE =====


// ===== STEP5B_ESLI =====
let esliTeams = [];
let esliPoints = [];
let esliActive = [];
let esliEvents = [];



function renderEsliTable(){
  const head = document.getElementById("okeyEsliNameRow");
  const body = document.getElementById("okeyEsliEventBody");
  head.innerHTML = "";
  body.innerHTML = "";

  esliTeams.forEach((t,i)=>{
    const th = document.createElement("th");
    th.textContent = t + " ("+esliPoints[i]+")";
    if(!esliActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  let tempPoints = [okeyStartScore, okeyStartScore];
  let tempActive = [true,true];

  esliEvents.forEach(ev=>{
    const {actor,label,value} = ev;

    if(label==="Ceza"){
      tempPoints[actor] += value;
    }else if(label==="Gösterge"){
      const target = actor===0 ? 1 : 0;
      if(tempActive[target] && tempPoints[target] > 1){
        tempPoints[target] -= 1;
      }
    }else{
      const target = actor===0 ? 1 : 0;
      if(tempActive[target]){
        tempPoints[target] += value;
      }
    }

    for(let i=0;i<2;i++){
      if(tempPoints[i] <= 0){
        tempActive[i] = false;
      }
    }

    const tr = document.createElement("tr");
    for(let i=0;i<2;i++){
      const td = document.createElement("td");
      td.textContent = tempPoints[i];
      if(!tempActive[i]) td.style.opacity="0.4";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  });
}



document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnBackFromOkeyEsli"){
    document.getElementById("okeyEsliGameScreen").classList.add("hidden");
    document.getElementById("modeScreen").classList.remove("hidden");
  }
});
// ===== END STEP5B_ESLI =====

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnUndoEsli"){
    if(esliEvents.length>0){
      esliEvents.pop();
      recalcEsli();
      renderEsliTable();
      renderEsliActions(); highlightLeaders(esliPoints, esliActive, "#okeyEsliNameRow");
    }
  }
});

function showWinner(name){
  document.getElementById("winnerText").textContent = "Kazanan: " + name;
  document.getElementById("winnerModal").classList.remove("hidden");
  document.getElementById("winnerBox").classList.remove("hidden"); launchConfetti();
}

document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnCloseWinner"){
    document.getElementById("winnerModal").classList.add("hidden");
    document.getElementById("winnerBox").classList.add("hidden");
    location.reload();
  }
});

function highlightLeaders(points, active, headerSelector){
  const headers = document.querySelectorAll(headerSelector + " th");
  if(!headers.length) return;

  let activePoints = points.filter((p,i)=>active[i]);
  if(activePoints.length===0) return;

  const min = Math.min(...activePoints);
  const max = Math.max(...activePoints);

  headers.forEach((th,i)=>{
    th.style.background="";
    if(!active[i]) return;

    if(points[i]===min){
      th.style.background="rgba(46,204,113,0.35)";
    }else if(points[i]===max){
      th.style.background="rgba(231,76,60,0.35)";
    }
  });
}

function launchConfetti(){
  for(let i=0;i<60;i++){
    const c = document.createElement("div");
    c.className="confetti";
    c.style.left=Math.random()*100+"vw";
    c.style.background="hsl("+Math.random()*360+",80%,60%)";
    c.style.animationDuration=(2+Math.random()*2)+"s";
    document.body.appendChild(c);
    setTimeout(()=>c.remove(),4000);
  }
}


/* ===== OKEY ESLI ENGINE (Stable) ===== */
let esliTeams = [];
let esliPoints = [];
let esliActive = [];
let esliEvents = []; // {actor,label,value}
function initEsli(score){
  const players = pickRandomUnique(NAME_POOL,4);
  esliTeams = [players[0]+" & "+players[2], players[1]+" & "+players[3]];
  esliPoints = [score, score];
  esliActive = [true,true];
  esliEvents = [];
}
function recalcEsli(){
  esliPoints = [okeyStartScore, okeyStartScore];
  esliActive = [true,true];
  for(const ev of esliEvents){
    const actor = ev.actor, label = ev.label, value = ev.value;
    const target = actor===0 ? 1 : 0;
    if(label==="Ceza"){
      esliPoints[actor] += value; // value = -1
    }else if(label==="Gösterge"){
      if(esliActive[target] && esliPoints[target] > 1){
        esliPoints[target] -= 1;
      }
    }else{
      if(esliActive[target]) esliPoints[target] += value; // negative drops
    }
    for(let i=0;i<2;i++){
      if(esliPoints[i] <= 0) esliActive[i]=false;
    }
  }
}
function renderEsliTable(){
  const head = document.getElementById("okeyEsliNameRow");
  const body = document.getElementById("okeyEsliEventBody");
  if(!head || !body) return;
  head.innerHTML = "";
  body.innerHTML = "";
  esliTeams.forEach((t,i)=>{
    const th = document.createElement("th");
    th.textContent = t + " ("+esliPoints[i]+")";
    if(!esliActive[i]) th.style.opacity="0.4";
    head.appendChild(th);
  });

  let tempPoints = [okeyStartScore, okeyStartScore];
  let tempActive = [true,true];

  for(const ev of esliEvents){
    const actor = ev.actor, label = ev.label, value = ev.value;
    const target = actor===0 ? 1 : 0;
    if(label==="Ceza"){
      tempPoints[actor] += value;
    }else if(label==="Gösterge"){
      if(tempActive[target] && tempPoints[target] > 1) tempPoints[target] -= 1;
    }else{
      if(tempActive[target]) tempPoints[target] += value;
    }
    for(let i=0;i<2;i++){
      if(tempPoints[i] <= 0) tempActive[i]=false;
    }
    const tr = document.createElement("tr");
    for(let i=0;i<2;i++){
      const td = document.createElement("td");
      td.textContent = tempPoints[i];
      if(!tempActive[i]) td.style.opacity="0.4";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}
function renderEsliActions(){
  const row = document.getElementById("okeyEsliActionRow");
  if(!row) return;
  row.innerHTML = "";
  const actions = [
    ["Biter",-2,"okey-green"],
    ["Okey",-4,"okey-green"],
    ["Çifte",-4,"okey-green"],
    ["Ç+Okey",-8,"okey-green"],
    ["Gösterge",-1,"okey-yellow"],
    ["Ceza",-1,"okey-red"]
  ];
  esliTeams.forEach((name,i)=>{
    const div = document.createElement("div");
    div.innerHTML = "<strong>"+name+"</strong><br/>";
    if(!esliActive[i]){
      div.style.opacity="0.4";
    }
    actions.forEach(a=>{
      const btn = document.createElement("button");
      btn.className="okey-btn "+a[2];
      btn.textContent=a[0];
      btn.disabled = !esliActive[i];
      btn.onclick=()=>applyEsliAction(i,a[0],a[1]);
      div.appendChild(btn);
    });
    row.appendChild(div);
  });
}
function applyEsliAction(actor,label,value){
  esliEvents.push({actor,label,value});
  recalcEsli();
  renderEsliTable();
  renderEsliActions();
  if(typeof highlightLeaders==="function") highlightLeaders(esliPoints, esliActive, "#okeyEsliNameRow");
  const activeCount = esliActive.filter(a=>a).length;
  if(activeCount===1){
    const winner = esliTeams[esliActive.findIndex(a=>a)];
    setTimeout(()=>showWinner(winner),200);
  }
}
document.addEventListener("click",(e)=>{
  if(e.target && e.target.id==="btnUndoEsli"){
    if(esliEvents.length>0){
      esliEvents.pop();
      recalcEsli();
      renderEsliTable();
      renderEsliActions();
      if(typeof highlightLeaders==="function") highlightLeaders(esliPoints, esliActive, "#okeyEsliNameRow");
    }
  }
});
/* ===== END OKEY ESLI ENGINE ===== */


/* ===== OKEY DISPATCHER (Stable) ===== */
function startOkeyGame(score){
  okeyStartScore = score;

  if(okeyModeType === 'esli'){
    initEsli(score);
    document.getElementById("okeyStartPopup").classList.add("hidden");
    document.getElementById("okeyStartBox").classList.add("hidden");
    document.getElementById("okeyModeScreen").classList.add("hidden");
    document.getElementById("okeyEsliGameScreen").classList.remove("hidden");
    renderEsliTable();
    renderEsliActions();
    if(typeof highlightLeaders==="function") highlightLeaders(esliPoints, esliActive, "#okeyEsliNameRow");
    return;
  }

  // Tekli (existing engine)
  okeyStartScore = score;
  okeyPoints = [score,score,score,score];
  okeyNames = pickRandomUnique(NAME_POOL,4);
  okeyActive = [true,true,true,true];
  okeyEvents = [];

  document.getElementById("okeyStartPopup").classList.add("hidden");
  document.getElementById("okeyStartBox").classList.add("hidden");
  document.getElementById("okeyModeScreen").classList.add("hidden");
  document.getElementById("okeyGameScreen").classList.remove("hidden");

  renderOkeyTable();
  renderOkeyActions();
  if(typeof highlightLeaders==="function") highlightLeaders(okeyPoints, okeyActive, "#okeyNameRow");
}
/* ===== END OKEY DISPATCHER ===== */
