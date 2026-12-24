"use strict";
/* 时间、朗读、声音和点击。每一幕共用，一般不用改。 */
const $ = s => document.querySelector(s), stage = $("#stage");
const NEVER = new Promise(()=>{});
let run = 0, paused = true, started = false, timers = [], tickers = new Set(), followers = new Set();
const guard = p => { const my = run; return p.then(v => my === run ? v : NEVER); };
const wait = ms => guard(new Promise(res => timers.push({ left:ms, res })));
const anim = (ms, fn) => guard(new Promise(res => timers.push({ left:ms, ms, fn, res })));
const lerp = (a,b,t) => a+(b-a)*t, clamp = (v,a,b) => Math.max(a,Math.min(b,v));
/* 画面先换好，声音再开始：遮住画面的那一层完全退掉、新画面已经显示出来，再过 SETTLE 毫秒才开口 */
const SETTLE = 250; let clearFor = 0, shown = -1;
const settled = () => shown===EPOCH && clearFor>=SETTLE && !(+$("#veil").style.opacity>0);
let lastT = 0, pace = 17; // pace：最近每一格大概用多久
function tick(t){
  requestAnimationFrame(tick); // first, so one mistake in a scene can never freeze the whole game
  // 电脑画得慢的时候，动作的速度不变，只是格数少一点；偶尔停顿一下时，不会一下子跳过去
  const real = Math.max(0, Math.min(400, t-lastT)); lastT = t; pace += (Math.min(real,300)-pace)*.3; const dt = Math.min(real, Math.max(60, pace*1.5));
  if(!paused){
    for(const x of timers.slice()){
      x.left -= dt;
      if(x.fn){ const k = clamp(1-x.left/x.ms,0,1); x.fn(k*k*(3-2*k)); }
      if(x.left <= 0){ timers = timers.filter(y=>y!==x); x.res(true); }
    }
    for(const f of [...tickers]) f(dt, t);
    if(shown!==EPOCH || +$("#veil").style.opacity>0){ shown = EPOCH; clearFor = 0; } else clearFor += Math.min(dt,100);
    if(cur && cur.hold && settled()) speakCur();
    if(cur){ cur.elapsed += dt; if(cur.elapsed > cur.limit) finish(cur, cur.gen); }
    rigTick(dt); // 小人的动作慢慢过渡
    for(const f of [...followers]) f(); // 手里的东西：等手的位置定了，再跟着手走
    lipsTick(dt); // 谁在说话，谁的嘴在动
  }
}

/* ---------- Voice: the device's own reader ---------- */
const synth = window.speechSynthesis; let voiceOn = true, sfxOn = true, cur = null, lastPrompt = [], keep = null, replayId = 0;
const VOICES = { nurse:{ want:["Karen","Moira","Tessa","Kathy"], pitch:1 }, caregiver:{ want:["Allison","Ava","Samantha","Zira"], pitch:.94 }, doctor:{ want:["Susan","Nicky","Daniel","Tessa"], pitch:.95 }, desk:{ want:["Moira","Tessa","Shelley","Sandy"], pitch:1 }, kid:{ want:["Samantha","Ava","Allison","Zira"], pitch:1.45 }, narrator:{ want:["Samantha","Ava","Allison","Zira"], pitch:1.12 } };
function pickVoice(who){
  const all = synth ? synth.getVoices().filter(v=>/^en/i.test(v.lang)) : [];
  const local = all.filter(v=>v.localService), list = local.length ? local : all;
  for(const w of VOICES[who].want){ const v = list.find(v=>v.name.includes(w)); if(v) return v; }
  return list.find(v=>/en[-_]US/i.test(v.lang)) || list[0] || null;
}
function finish(c, gen){ if(cur!==c || c.gen!==gen || paused) return; cur = null; c.res(true); }

/* ---------- 说话时的嘴 ----------
   每个大人的嘴：k 张开多少（0 闭着，1 张到最大），r 有多圆（说 o、u 的时候）；chat：没有真的朗读、只是在聊天时，直接说嘴要张多少 */
const LIPS = {}, lipsOf = id => LIPS[id] || (LIPS[id] = { k:0, r:0, last:0, chat:null, mood:"okay" });
const redrawLips = (id, s) => { const g = $("#mouth-"+id); if(g) g.innerHTML = s.mood ? lips(s.mood,s.k,s.r) : ""; s.last = s.k; };
function rest(){ for(const [id,s] of Object.entries(LIPS)){ s.k = 0; redrawLips(id,s); } } // 暂停：马上合上
const noChat = () => { for(const s of Object.values(LIPS)) s.chat = null; };
/* 一句话里，每个字要张几次嘴、每次张多大。按拼写里的元音来估：a 最大，e、i 小一点，o、u 是圆的 */
const SOUND = (v, word) => /^(oo|ou|u|ew)/.test(v) ? [.6,.9] : /^o/.test(v) ? [.85,.6] : /^a/.test(v) ? [1,0] : /^(i|y|hi|my|by)$/.test(word) ? [.95,0] : /^(ee|ea|i|y)/.test(v) ? [.7,0] : [.85,0];
const mouthPlan = text => [...text.matchAll(/\S+/g)].map(m => { const w = m[0].toLowerCase().replace(/[^a-z]/g,""), v = w.match(/[aeiouy]+/g) || ["e"]; if(v.length>1 && /[^aeiouyl]e$/.test(w)) v.pop(); // 词尾的 e 不发音
  return { at:m.index, shut:/^[mbp]/.test(w), beats:v.map(x => SOUND(x,w)), ms:90+135*v.length, gap:/[.!?]["”]?$/.test(m[0]) ? 300 : /[,;:]$/.test(m[0]) ? 150 : 20 }; });
/* 说到现在，嘴要张多少。朗读的声音会告诉我们说到了哪个字（synced），嘴就跟着它；没有的话按估计的速度走 */
function mouthAt(c){
  const P = c.plan; let w = P[c.word], t = c.elapsed-c.wordT;
  while(w && t > w.ms+w.gap+(c.synced?500:0)){ if(c.word<P.length-1) c.word++; else if(c.voice && !c.synced) c.word = 0; else return [0,0]; c.wordT += w.ms+w.gap; t = c.elapsed-c.wordT; w = P[c.word]; }
  if(!w || t<0) return [0,0]; const next = P[c.word+1]; if(t>=w.ms) return next && w.gap<100 && !next.shut ? [.16,w.beats[0][1]] : [0,0]; // 一句话中间，嘴不用每个字都闭上；停顿的时候，还有 m、b、p 开头的字之前，才合上
  const n = w.beats.length, u = t/w.ms*n, i = Math.min(n-1,Math.floor(u)), [open,round] = w.beats[i], low = i ? .2 : w.shut || !c.word ? 0 : .16;
  return [(low+(open-low)*Math.pow(Math.sin(Math.min(1,u-i)*Math.PI),.7))*(LESS.matches?.6:1), round];
}
function lipsTick(dt){
  for(const [id,s] of Object.entries(LIPS)){ const [k,r] = s.chat || (cur && !cur.hold && cur.who===id ? mouthAt(cur) : [0,0]);
    s.k += (k-s.k)*(1-Math.exp(-dt/(k>s.k?40:60))); if(!k && s.k<.02) s.k = 0; if(k) s.r += (r-s.r)*(1-Math.exp(-dt/70)); // 慢慢张开、慢慢合上，不会一下子跳
    if(s.k || s.last) redrawLips(id,s); }
}
function speakCur(){
  const c = cur; if(!c || paused) return; if(c.hold = !settled()) return; // 画面还没换好，先等一等
  const gen = ++c.gen, est = 900 + c.text.split(/\s+/).length*390;
  if(synth) synth.cancel();
  c.elapsed = 0; c.limit = est; c.plan = mouthPlan(c.text); c.word = 0; c.wordT = 200; c.synced = c.voice = false; showWords(c.who, c.text);
  if(!voiceOn || !synth) return;
  c.limit = est*2+3500;
  setTimeout(()=>{
    if(cur!==c || c.gen!==gen || paused) return;
    const u = keep = new SpeechSynthesisUtterance(c.text), v = pickVoice(c.who);
    if(v) u.voice = v; u.lang = "en-US"; u.rate = .82; u.pitch = VOICES[c.who].pitch;
    u.onstart = () => { if(cur===c && c.gen===gen){ c.voice = true; if(!c.synced) c.wordT = c.elapsed; } };
    u.onboundary = e => { if(cur!==c || c.gen!==gen || e.name && e.name!=="word") return; let i = 0; c.plan.forEach((w,j) => { if(w.at<=e.charIndex) i = j; }); if(c.synced && i===c.word) return; c.word = i; c.wordT = c.elapsed; c.synced = true; };
    u.onend = () => { if(cur===c && c.gen===gen && c.elapsed < est*.35) c.limit = est; else finish(c,gen); }; // no sound came out: keep the words up long enough to read
    u.onerror = () => { if(cur===c && c.gen===gen){ c.elapsed = 0; c.limit = est; } };
    synth.speak(u);
  }, 70);
}
function hush(){ const c = cur; cur = null; if(synth) synth.cancel(); clearWords(); if(c) c.res(false); }

/* ---------- Words on screen: a speech bubble beside whoever speaks; the narrator's words go at the bottom ---------- */
let bubbleTap = null; // 设了以后，点气泡也等于点说话的人
let bubbleSide = {}; // 例如 { nurse:"left" }：这个人的气泡放在左边，不挡住小人
let bubbleLift = 0; // 气泡往上挪多少，让开下面的人
let bubbleMax = 420; // widest line in a bubble; each scene can set it
function clearWords(){ const b = $("#bubble"); if(b) b.remove(); $("#cap").textContent = ""; }
function showWords(who, text){
  clearWords(); fillRigs();
  const mouth = $("#mouth-"+who); if(!mouth){ ($("#poptext")||$("#cap")).textContent = WHO[who] + text; return; }
  const m = stage.getScreenCTM().inverse().multiply(mouth.parentNode.getScreenCTM()), hx = m.e, hy = m.f, R = 78*m.a; // the speaker's head
  const g = add(""), LH = 36, PX = 24, PY = 18; g.id = "bubble"; if(bubbleTap) g.setAttribute("data-tap",bubbleTap); else g.setAttribute("pointer-events","none");
  const t = document.createElementNS("http://www.w3.org/2000/svg","text"); g.append(t);
  const lines = [], width = s => { t.textContent = s; return t.getComputedTextLength(); };
  for(const w of text.split(" ")){ const last = lines.length-1; if(last>=0 && width(lines[last]+" "+w) <= bubbleMax) lines[last] += " "+w; else lines.push(w); }
  const W = Math.max(...lines.map(width)) + PX*2, H = lines.length*LH + PY*2;
  const right = bubbleSide[who]!=="left" && hx+R+24+W < 1190, x = right ? hx+R+24 : hx-R-24-W, y = clamp(hy-20-H/2-bubbleLift, 14, 700-H), ty = clamp(hy+6, y+30, y+H-30), ex = right ? x : x+W, d = right ? -1 : 1;
  t.remove();
  // 手画的气泡：方框和小尾巴连成一条线
  const box = hand4(x,y,W,H,24), tail = `M${ex-d*4} ${ty-16}Q${ex+d*12} ${ty-2} ${ex+d*29} ${ty+9}Q${ex+d*10} ${ty+13} ${ex-d*4} ${ty+16}`;
  g.innerHTML = `<g stroke="${INK}" stroke-width="7" stroke-linejoin="round"><path d="${box}"/><path d="${tail}Z"/></g><g fill="#fffdf7"><path d="${box}"/><path d="${tail}Z"/></g>${grain(box)}`
    + lines.map((_,i)=>`<text x="${x+PX}" y="${y+PY+27+i*LH}"></text>`).join("");
  g.querySelectorAll("text").forEach((e,i) => e.textContent = lines[i]);
}
function say(who, text){ return guard(new Promise(res => { hush(); cur = { who, text, res, gen:0, elapsed:0, limit:1e9 }; speakCur(); })); }
/* Read lines one by one. Without "await" the child can already tap while it reads. */
async function sayAll(lines, onLine){
  const id = ++replayId; lastPrompt = lines;
  for(const [i,[w,t]] of lines.entries()){ if(onLine) onLine(i); if(!await say(w,t) || id!==replayId) return; await wait(260); if(id!==replayId) return; }
  if(onLine) onLine(-1);
  timers.push({ left:700, res:() => { if(id===replayId && !cur) clearWords(); } }); // the bubble goes away soon after the last word
}
function replay(){ if(paused) return; if(cur) speakCur(); else if(lastPrompt.length) sayAll(lastPrompt); }

/* ---------- Quiet sound effects ---------- */
let ac = null;
function tone(f1, f2, d=.25, g=.05){ if(!sfxOn||!ac) return; const o=ac.createOscillator(), a=ac.createGain(), t=ac.currentTime;
  o.type="sine"; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(f2,t+d);
  a.gain.setValueAtTime(0,t); a.gain.linearRampToValueAtTime(g,t+.04); a.gain.linearRampToValueAtTime(0,t+d); o.connect(a).connect(ac.destination); o.start(t); o.stop(t+d+.05); }

/* ---------- Drawing on the page, and taps (finger, mouse, keyboard) ---------- */
/* 背景单独放在下面一层（#back），最前面的草地放在上面一层（#fore）。人物动的时候不用把整张水彩背景重画一遍；
   背景移动的时候，也只是把画好的图挪过去。这是 iPad 上流畅的关键。
   场景里写 bg("图名", "跟着哪一组动")；挪动用 shift("组名", x, y)，画面里的那一组和背景一起动 */
const PLATES = [], MOVED = {}; let layered = true; // layered=false：背景画回画面里（测试截图用）
const bg = (n, layer="", o={}) => { if(layered) return `<!--bg ${JSON.stringify({ n, layer, ...o })}-->`; const [x,y,s] = o.at||[0,0,1]; return `<g transform="translate(${x} ${y}) scale(${s})">${img(n)}</g>`; };
function putPlate({ n, layer, fore, mirror, at:[tx,ty,s]=[0,0,1] }){ const [x,y,w,h,up,low] = PLACE[n], els = [], add1 = (e,box) => { e.className = "plate"; els.push([e,box.map((v,i) => v*s+(i<1?tx:i<2?ty:0))]); $(fore?"#fore":"#back").append(e); }, flat = (c,box) => { const e = document.createElement("div"); e.style.background = c; add1(e,box); };
  if(up) flat(up,[x-1500,y-1500,w+3000,1504]); if(low) flat(low,[x-1500,y+h-4,w+3000,1504]); ART[n].alt = ""; ART[n].draggable = false; add1(ART[n],[x,y,w,h]);
  if(mirror){ const e = document.createElement("div"); e.innerHTML = `<img alt="" src="${ART[n].src}" style="position:absolute;left:0;bottom:0;width:100%;height:${h/mirror*100}%;max-width:none;transform:scaleY(-1)">`; e.style.overflow = "hidden"; add1(e,[x,y-mirror+1,w,mirror]); } // 墙不够高：把最上面一段倒过来接上去，看不出接缝
  const p = { els, layer }; PLATES.push(p); fitPlate(p); }
function fitPlate(p){ if(p.fit) return p.fit(); const m = stage.getScreenCTM(); if(!m) return; const k = m.a, [dx,dy] = MOVED[p.layer]||[0,0]; for(const [e,[x,y,w,h]] of p.els) e.style.cssText = `overflow:hidden;background:${e.style.background};left:${m.e+x*k}px;top:${m.f+y*k}px;width:${w*k}px;height:${h*k}px;transform:translate3d(${dx*k}px,${dy*k}px,0)`; }
/* 车也单独放一层：往前开、轮子转，都只是挪动，不用重画。box：车画在多大的框里（左右对称）；go(x, y, 朝哪边, 轮子转了多少度) */
function putCar(box, html, wheels){ const [x,y,w,h] = box, [wx,wy,ww,wh] = PLACE["wheel.webp"], e = document.createElement("div"), pc = v => (v*100).toFixed(3)+"%"; e.className = "plate";
  e.innerHTML = `<svg viewBox="${box.join(" ")}" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">${html}</svg>`+wheels.map(([a,b]) => `<img alt="" class="wheel" src="${ART["wheel.webp"].src}" style="position:absolute;max-width:none;will-change:transform;left:${pc((a+wx-x)/w)};top:${pc((b+wy-y)/h)};width:${pc(ww/w)};height:${pc(wh/h)}">`).join("");
  const spin = e.querySelectorAll(".wheel"); let at = [0,0,1,0]; const go = (...a) => { at = a; const k = stage.getScreenCTM().a; e.style.transform = `translate3d(${a[0]*k}px,${a[1]*k}px,0) scaleX(${a[2]})`; spin.forEach(s => s.style.transform = `rotate(${a[3]}deg)`); };
  const p = { els:[[e]], fit(){ const m = stage.getScreenCTM(); if(!m) return; Object.assign(e.style,{ left:m.e+x*m.a+"px", top:m.f+y*m.a+"px", width:w*m.a+"px", height:h*m.a+"px" }); go(...at); } }; $("#fore").prepend(e); PLATES.push(p); p.fit(); return go; }
const fitPlates = () => { const t = stage.style.transform; stage.style.transform = ""; PLATES.forEach(fitPlate); stage.style.transform = t; }; addEventListener("resize",fitPlates);
const dropPlates = () => { for(const p of PLATES) for(const [e] of p.els) e.remove(); PLATES.length = 0; for(const k in MOVED) delete MOVED[k]; stage.style.transform = ""; };
const shift = (id, x, y=0) => { const g = $("#"+id); if(g) g.setAttribute("transform",`translate(${x} ${y})`); slide(id,x,y); };
function slide(id, x, y=0){ MOVED[id] = [x,y]; const m = stage.getScreenCTM(); for(const p of PLATES) if(p.layer===id) for(const [e] of p.els) e.style.transform = `translate3d(${x*m.a}px,${y*m.a}px,0)`; }
const draw = html => { endDrag(); unlift(); noChat(); EPOCH++; dropPlates(); stage.innerHTML = html.replace(/<!--bg (.*?)-->/g, (m,j) => { putPlate(JSON.parse(j)); return ""; }); bubbleMax = 420; bubbleLift = 0; bubbleTap = null; bubbleSide = {}; dropZone = null; };
const add = html => { const g = document.createElementNS("http://www.w3.org/2000/svg","g"); g.innerHTML = html; stage.append(g); return g; };
/* “贴纸”：把一小块画只画一次，浮在画面上。之后移动、放大、变淡都不用重画水彩纹理，电脑慢也不会卡。
   box：这块画在画面里的范围 [x, y, 宽, 高]；[cx, cy]：放大缩小时不动的那一点 */
function lift(html, [x,y,w,h], cx=x+w/2, cy=y+h/2){ const m = stage.getScreenCTM(), k = m.a, e = document.createElement("div"); e.className = "lift";
  e.style.cssText = `left:${m.e+x*k}px;top:${m.f+y*k}px;width:${w*k}px;height:${h*k}px;transform-origin:${(cx-x)*k}px ${(cy-y)*k}px`; e.innerHTML = `<svg viewBox="${x} ${y} ${w} ${h}" width="100%" height="100%">${html}</svg>`; $("#veil").before(e);
  e.to = (dx,dy,s=1) => `translate3d(${(dx*k).toFixed(2)}px,${(dy*k).toFixed(2)}px,0) scale(${s.toFixed(4)})`; return e; }
const unlift = () => { document.querySelectorAll(".lift").forEach(e => e.remove()); kid.fly = null; }; // 换画面：路上的东西都算拿到了
let tapRes = null;
const tapped = () => guard(new Promise(res => tapRes = res));
function hit(e){ const t = e.target.closest && e.target.closest("[data-tap]"); if(!t || paused || (e.type==="click" && dragged)) return;
  if(e.type==="keydown"){ if(e.key!=="Enter" && e.key!==" ") return; e.preventDefault(); }
  if(tapRes){ const r = tapRes; tapRes = null; r(t.dataset.tap); } }
stage.addEventListener("click", hit); stage.addEventListener("keydown", hit);

/* Dragging a card onto the child. A plain tap still works, for small hands that can't drag yet. */
let dropZone = null, drag = null, dragged = false, dropped = [0,0]; // dropZone: { x, y, w, h } in picture units, set by the scene
const spot = e => { const m = stage.getScreenCTM(); return { x:(e.clientX-m.e)/m.a, y:(e.clientY-m.f)/m.d }; };
const inZone = p => dropZone && p.x>dropZone.x && p.x<dropZone.x+dropZone.w && p.y>dropZone.y && p.y<dropZone.y+dropZone.h;
function endDrag(){ if(!drag) return; if(drag.ghost) drag.ghost.remove(); drag.art.removeAttribute("opacity"); const z = $("#zone"); if(z) z.setAttribute("opacity",0); drag = null; }
stage.addEventListener("pointerdown", e => { if(drag && !drag.back) return; endDrag(); dragged = false; const t = e.target.closest("[data-drag]"); if(!t || paused || !dropZone) return;
  drag = { id:e.pointerId, tap:t.dataset.tap, art:t.lastElementChild, from:spot(e), ghost:null }; });
addEventListener("pointermove", e => { if(!drag || drag.back || e.pointerId!==drag.id) return; if(paused) return endDrag();
  const p = spot(e); drag.dx = p.x-drag.from.x; drag.dy = p.y-drag.from.y;
  if(!drag.ghost){ if(Math.hypot(drag.dx,drag.dy) < 14) return; dragged = true; const b = drag.art.parentNode.getBBox(); drag.ghost = lift(drag.art.outerHTML,[b.x,b.y,b.width,b.height]); drag.art.setAttribute("opacity",.25); }
  drag.ghost.style.transform = drag.ghost.to(drag.dx,drag.dy);
  const z = $("#zone"); if(z) z.setAttribute("opacity", inZone(p) ? 1 : .45); });
addEventListener("pointerup", e => { setTimeout(() => dragged = false, 50); if(!drag || drag.back || e.pointerId!==drag.id) return; const d = drag;
  if(!d.ghost) return endDrag(); // it was a tap
  if(inZone(spot(e)) && tapRes){ dropped = [d.dx,d.dy]; endDrag(); const res = tapRes; tapRes = null; res(d.tap); return; }
  d.back = true; anim(350, k => { if(drag===d) d.ghost.style.transform = d.ghost.to(d.dx*(1-k),d.dy*(1-k)); }).then(() => { if(drag===d) endDrag(); }); }); // missed: it floats back, nothing is wrong
addEventListener("pointercancel", e => { if(drag && e.pointerId===drag.id) endDrag(); });
function reset(){ run++; unlift(); noChat(); dropPlates(); const vl = $("#veil"); if(vl) vl.style.opacity = 0; freshAt = EPOCH; stage.onpointerdown = stage.onpointerup = stage.onpointercancel = null; timers = []; tickers.clear(); followers.clear(); tapRes = null; replayId++; lastPrompt = []; hush(); endDrag(); dropZone = null; }

/* 换地方的时候，画面柔和地淡出、再淡入，不会一下子跳过去 */
const veilTo = (a,b,ms) => anim(ms, k => $("#veil").style.opacity = lerp(a,b,k));
async function fadeAway(...pics){ if(!stage.innerHTML.trim() || EPOCH===freshAt) return need(pics); clearWords(); await veilTo(0,1,450); await need(pics); } // pics：下一个画面要用的背景图
const fadeBack = () => { if(+$("#veil").style.opacity>0) veilTo(1,0,550); };
let freshAt = -1;
