"use strict";
/* 小人的骨架和动作。每个人有肩膀、手肘、手、膝盖、脚，会转身（正面、侧面、背面）。
   场景只说“手去哪里、看哪里、坐还是站”，这里负责慢慢过渡过去，不会一下子跳过去。
   换画风时改的是下面“画”的部分，动作不用改 */
const BODY = {
  kid:{ hip:-112, hw:26, sh:-212, sw:51, up:56, fo:56, th:49, foot:-20, legW:42, armW:34, hand:15, head:-293, drop:7 },
  big:{ hip:-238, hw:30, sh:-394, sw:50, up:86, fo:86, th:109.5, foot:-24, legW:46, armW:35, hand:16, head:-492, drop:5 } };
/* 拿东西的规则：
   前后顺序：上臂 → 东西 → 前臂和手。前臂、袖口、手是连着的一整条，东西夹在臂弯里，不会从手腕中间穿过去。
   REST：平时抱在胸前时，两样东西的中心在哪里。
   grab(东西, 哪只手 -1左/1右, t)：从手到东西中心的距离。t=0 一只手从前面抱住下半部分（扁的玩具：从下面托住），TWO 两只手一起抱，1 手在靠身体的边 */
const TOY_S = .8, BOOK_S = .62; // 玩具和书的大小，每一幕都一样
const sizeOf = id => id==="book" ? { w:BOOK_S*50, h:BOOK_S*59, s:BOOK_S } : { w:({bear:38,bunny:29,dino:36,blocks:31,car:35,plane:35})[kid.toy]||38, h:({bear:60,bunny:49,dino:49,blocks:34,car:29,plane:30})[kid.toy]||60, s:TOY_S, flat:["blocks","car","plane"].includes(kid.toy) };
const grab = (id,d,t) => { const z = sizeOf(id), a = Math.PI*(.55+.45*clamp(t,-.5,1)); return [-d*Math.cos(a)*(z.w-4), -6-Math.sin(a)*(z.flat ? z.h+3 : z.h*.62-4)]; }, TWO = -.42, plus = (a,b) => [a[0]+b[0],a[1]+b[1]];
const REST = { get toy(){ return [({bear:-31,car:-12,plane:-15,blocks:-13,bunny:-15})[kid.toy]||-21, ({car:-176,plane:-176,blocks:-179,bunny:-157,dino:-163})[kid.toy]||-163]; }, book:[17,-160] }, CHEST = Object.defineProperty([0,0],1,{ get:() => sizeOf("toy").flat?-172:-158 });
/* 玩具的头画在手臂前面，脸不会被挡住。中心、宽、高：头的下半边是一条弧线，弧线以下（身体、爪子）留在手臂后面 */
const FACE = { bear:[0,-32,38,38], bunny:[0,-19.7,29,29], dino:[-11.5,-33,32,25] };
const faceOnly = id => { const F = FACE[id]; if(!F) return ""; const [x,y,w,h] = F; return `<g clip-path="url(#${clipOf(`M-140-200H140V${y}H${x+w}A${w} ${h} 0 0 1 ${x-w} ${y}H-140Z`)})">${TOYS[id]}</g>`; };
const HOLD = { get toy(){ return minus(REST.toy,grab("toy",-1,0)); }, get book(){ return minus(REST.book,grab("book",1,0)); } };
/* 走路时侧过身：靠近我们的那只手把东西抱在肚子前面；另一只手在身体那一边，从下面托着东西，东西露出一半 */
const under = (id,k,G) => mix2(G,[0,-sizeOf(id).h*(id==="book"?1:.95)],k), sideK = s => Math.min(1,Math.abs(s)/.8);
const heldAt = (id,s,c) => { const i = id==="toy"?0:1, b = REST[id], m = c<-.15?-1:1, k = m<0?0:sideK(s), near = (s>=0)===(i===0), G = near ? grab(id,i?1:-1,0) : under(id,k,grab(id,i?1:-1,0)); return [lerp(b[0]*m,Math.sign(s)*(near?22:50),k)+(m<0?s*18:0)-G[0]*m, b[1]-(near?0:12*k)-G[1]]; };
/* 抱稳以后，东西的中心在哪里（小人看着 gaze 那边的时候） */
const restAt = (id,gaze) => { const i = id==="toy"?0:1, s = Math.sin(gaze*12*Math.PI/180), k = sideK(s), near = (s>=0)===(i===0); return [lerp(REST[id][0],Math.sign(s)*(near?22:50),k), REST[id][1]-(near?0:12*k)]; };
/* 东西正在飞过来：kid.fly.toy / kid.fly.book = 手张开多少（1 张开等着，0 合上抱住）。小人身上先不画它 */
const inAir = id => !!kid.fly && kid.fly[id]!=null;
/* 护士的本子：和小人拿东西一样，夹在臂弯里 */
const folderAt = s => { const k = sideK(s), near = s>=0, G = near ? [-6,-42] : mix2([-6,-42],[0,-54],k); return { G, H:[lerp(-11,near?14:-46,k)-G[0], -302-G[1]] }; };
const BALL = { hand:[26,-134], at:[18,-154] }; // 捏球：球在手心上面，不碰到袖子
const DANGLE = 14; // 孩子坐着时小腿短，脚离地更高
const VIEW = { back:false }; // 往门里走的时候，看到的是背面
let EPOCH = 0, rigN = 0; const RIGS = new Map(), NOW = {};

/* 设备开了“减少动态效果”：身体不前倾、不跟着手过去，只留必要的动作 */
const LESS = window.matchMedia("(prefers-reduced-motion: reduce)");

/* 身体正对着侧面的那几度不好画，直接从“侧着看到正面”换到“侧着看到背面”：这两个样子的外形一样宽，换的时候不会跳 */
const seen = y => { const a = Math.abs(y); return a>62&&a<118 ? Math.sign(y)*(a<=90?62:118) : y; };

/* ---------- 目标姿势：从场景给的选项算出来 ----------
   now：身体现在转到的角度。手和手里的东西按它来放，转身时一直贴着身体 */
function goal(kind, o, A, now){
  const B = BODY[kind], g = o.gaze||0, walk = !!o.step, sk = +(o.sit||0), // sk：坐下了多少，0 站着，1 坐好
     yaw = o.back ? 180 : o.yaw!=null ? o.yaw : walk ? (Math.abs(g)>.35 ? Math.sign(g)*56 : 0) : g*lerp(12,6,sk), at0 = seen(now??yaw), s = Math.sin(at0*Math.PI/180), c = Math.cos(at0*Math.PI/180);
  const p = { yaw, gaze:g, turn:o.turn||0, sit:sk, bow:o.bow||0, dip:LESS.matches?0:o.dip||0, track:typeof o.sit==="number", amp:walk?1:0, open:[0,0] };
  const rest = i => { const d = i?1:-1, f = walk ? gait(o.step,i).x : 0, dn = B.up+B.fo-2; return [d*B.sw*Math.max(.35,Math.abs(c))*(c<0?-1:1)+d*16*c-f*.62*s, B.sh+dn-Math.abs(f)*.12]; };

  const down = kind!=="kid" ? 0 : Math.max(o.armDown||0, o.sleeve!=null ? 1-(o.hug ?? o.read ?? (o.roll ? o.roll.arm : 0)) : 0); // 要打针的那只手臂：1 垂在身边，0 去做别的事
  let L = rest(0), R = rest(1);
  if(kind==="kid"){
    const toy = !o.bare && !o.noToy && kid.toy, book = !o.bare && !o.noBook && kid.book;
    if(toy) L = plus(heldAt("toy",s,c),[0,o.low||0]); if(book) R = plus(heldAt("book",s,c),[0,o.low||0]); if(toy && inAir("toy")) L = plus(L,[-15*kid.fly.toy,7*kid.fly.toy]); if(book && inAir("book")) R = plus(R,[15*kid.fly.book,7*kid.fly.book]);
    if(sk && !toy && !o.step) L = mix2(L,[-34,-116],sk); if(sk && !book || o.sleeve!=null && !book) R = mix2(R,[34,-116],o.sleeve!=null?1:sk);
    if(o.play){ L = [-30,-118]; R = [30,-118]; }
    // 抱玩具、看书：1 是抱好、打开了，中间的数是正在抱过去、正在打开
    if(o.hug!=null){ const C = o.toyAt||CHEST; L = minus(C,grab("toy",-1,TWO)); R = minus(C,grab("toy",1,TWO)); } // toyAt：玩具还在过来的路上，另一只手迎过去
    if(o.read!=null){ L = mix2([-34,-116],[-50,-138],+o.read); R = mix2(heldAt("book",s,c),[50,-138],+o.read); }
    if(o.roll){ L = ROLLING.hand; R = mix2([34,-116],ROLLING.cuff(o.sleeve||0),o.roll.grip,8); }
    if(down) L = mix2(L,armAt(1),down,-10);
    if(o.up){ const k = o.up, busy = 1-down, W = WAVE.kid.hand.map(([x,y]) => [-B.sw-x,B.sh+y]), F = [[-126,-138],[-146,-180],[-142,-238]]; L = through([L,...W.map((p,i) => mix2(F[i],p,busy)),[-112,-284]],k); p.open[0] = ramp(k,.3,.8); } // 击掌：手垂着就从旁边抬起来，正抱着东西就从胸前抬起来
    if(o.ball!=null) R = BALL.hand;
    if(o.wave && toy) L = plus(L,[WAVE.tuck*o.wave.up,0]);
  } else {
    if(sk){ L = mix2(L,[-40,-166],sk); R = mix2(R,[40,-166],sk); }
    if(o.folder) L = folderAt(s).H;
    if(o.reach){ R = o.reach; if(!o.hold && o.reach[1]<-400) p.open[1] = o.fist ? 0 : 1; }
  }
  if(o.wave){ const u = o.wave.up, S = [B.sw*Math.max(.35,Math.abs(c)),B.sh]; R = through([R,...WAVE[kind].hand.map(p => plus(S,p)),plus(S,waveHand(kind,o.wave.sw))],u); p.open[1] = ramp(u,.35,.9); }
  // own：手没有特别要去的地方，就跟着身体一起动；要去碰东西的手，不跟着动
  const own = [!o.hL && !(o.steth && kind==="big") && !o.up ? 1-down : 0, !o.hR && !(kind==="big" && o.reach) && o.ball==null ? 1-(o.wave?o.wave.up:0)-(o.roll?o.roll.grip:0) : 0]; p.own = own;
  p.quick = own.map((v,i) => v<.5 || kind==="kid" && !!(i?kid.book:kid.toy)); // 去碰东西、拿着东西的手跟得紧一点；只是放下来的手慢一点
  if(o.hL) L = o.hL; if(o.hR) R = o.hR; if(o.openL) p.open[0] = 1; if(o.openR) p.open[1] = 1;
  p.L = L; p.R = R; p.ears = o.steth && o.reach && !o.pocket ? 1 : 0;
  // straight：要打针的手臂直直地垂着；holds：手里有东西，手肘往外一点；mix：抱玩具、打开书做到了多少；wave：手抬起来多少
  p.straight = down*(o.up?1-ramp(o.up,0,.4):1); p.holds = [0,1].map(i => (kind==="kid" ? o.hug>0||o.read>0||!i&&kid.toy&&!o.bare&&!o.noToy||i&&kid.book&&!o.bare&&!o.noBook||o.swap : o.folder&&!i) ? 1-(i&&o.wave?o.wave.up:0) : 0);
  p.mix = +(o.hug ?? o.read ?? 0); p.wave = o.wave ? o.wave.up : 0; p.lift = o.up ? o.up*(1-down) : 0; return p;
}
/* 走路：一只脚踩在地上不滑动，另一只脚抬起来往前迈。每走 110 个单位迈一步 */
function gait(step, i){ const u = (((step+Math.PI/2+(i?Math.PI:0))/(2*Math.PI))%1+1)%1; if(u<.5) return { x:lerp(55,-55,u*2), up:0, tilt:u>.38?(u-.38)*160:0 };
  const v = (u-.5)*2, e = v*v*(3-2*v); return { x:lerp(-55,55,e), up:Math.sin(v*Math.PI), tilt:lerp(20,-14,v) }; }

/* ---------- 坐下和起身 ----------
   坐下：身体先往前倾，同时屈膝往下坐，坐稳以后上身再直起来。起身正好反过来：先前倾，腿再撑起来，最后站直。
   set({ sit, dip, y })：sit 坐了多少，dip 前倾多少，y 身体在“站的地方”和“座位”之间走了多少 */
const evenly = k => .5-Math.sin(Math.asin(clamp(1-2*k,-1,1))/3), ramp = (u,a,b) => { const t = clamp((u-a)/(b-a),0,1); return t*t*(3-2*t); };
const sitAt = u => ({ sit:ramp(u,.14,.76), dip:ramp(u,0,.4)*(1-ramp(u,.6,1)), y:ramp(u,.14,.76) });
const sitDown = (set, ms=1050) => anim(ms, k => set(sitAt(evenly(k)))), standUp = (set, ms=1050) => anim(ms, k => set(sitAt(1-evenly(k))));

/* ---------- 挥手 ----------
   手先抬起来，上臂停住，只有前臂慢慢地左右摆，最后放下来。up 抬起多少；sw 摆到哪边（-1 到 1） */
const WAVE = { kid:{ e:[39,-24], f:60, hand:[[4,58],[20,8],[56,-38]], bend:[[40,42],[43,34],[45,2]] }, big:{ e:[42,8], f:72, hand:[[44,150],[92,72],[98,2]], bend:[[24,82],[42,66],[48,36]] }, ms:2700, tuck:15 };
/* e：手肘离肩膀多远；f：前臂多长。hand、bend：抬手的路上（1/4、1/2、3/4 的地方）手和手肘经过哪里，都从肩膀算起。
   孩子的手从胸前抬上去，再往外举，不会平着甩出去。tuck：另一只手把东西一起搂住 */
const through = (A,k) => { const n = A.length-1, i = Math.min(n-1,Math.floor(k*n)), t = k*n-i, a = A[i], b = A[i+1], p = A[i-1]||a, q = A[i+2]||b; return [0,1].map(j => .5*(2*a[j]+(b[j]-p[j])*t+(2*p[j]-5*a[j]+4*b[j]-q[j])*t*t+(3*a[j]-p[j]-3*b[j]+q[j])*t*t*t)); }; // 平滑地经过每一个点
const waveHand = (kind,sw) => { const { e, f } = WAVE[kind], a = .24+.3*sw; return [e[0]+f*Math.sin(a), e[1]-f*Math.cos(a)]; };
const waveAt = t => ({ up:ramp(t,0,640)*(1-ramp(t,2130,2700)), sw:Math.sin((t-420)/1000*Math.PI*2*1.4)*ramp(t,420,700)*(1-ramp(t,1900,2250))*(LESS.matches?.35:1) });
/* 一整段动作：f 收到的是过了多少毫秒，每只手、眼睛、身体各走各的时间 */
const along = (ms, f) => anim(ms, k => f(evenly(k)*ms));
const waveHello = set => anim(WAVE.ms, k => set(waveAt(evenly(k)*WAVE.ms)));

/* ---------- 自己卷袖子 ----------
   要卷的那只手臂收到身前，另一只手抓住袖口往上推。arm：手臂收过来多少；grip：另一只手抓住多少；slip：松一下手，往手腕那边退多少，再抓一把 */
const ROLLING = { hand:[18,-134], bend:[6,50], cuff:v => { const S = [-51,-212], E = plus(S,ROLLING.bend); return part(S,E,ROLLING.hand,lerp(.9,.22,v)).p; } };

/* ---------- 慢慢过渡 ---------- */
/* 眼睛先看过去，头再转，身体最后跟上：头跟着目标，身体跟着头。走路时要快一点朝向前面 */
const FLAT = p => [p.yaw,p.gaze,p.turn,p.sit,p.bow,p.amp,...p.L,...p.R,p.open[0],p.open[1],p.ears,p.yaw,...p.own,p.dip,p.straight,...p.holds,p.mix,p.wave,p.lift], SPEED = [10,16,7,11,8,11,19,19,19,19,14,14,12,11,7,7,45,12,9,9,19,19,19];
function snap(key,p){ NOW[key] = { v:FLAT(p), s:FLAT(p).map(()=>0), epoch:EPOCH, blink:1500+Math.random()*3000 }; return NOW[key]; }
/* pose(角度)：身体转到那个角度时的姿势。身体转多少，手和手里的东西就跟着挪多少，不会慢半拍 */
function move(n, pose, dt){ const p = pose(n.v[0]), t = FLAT(p), walk = p.amp>0, from = n.v[0]; if(Math.abs(t[0])===180) for(const i of [0,13]) if(n.v[i]<0) t[i] = -180; let far = false; const aim = t[0];
  for(let left=dt; left>0; left-=12){ const h = Math.min(12,left)/1000; if(!walk) t[0] = n.v[13]; t.forEach((g,i) => { const w = i===3 && p.track ? 45 : walk && (i===0||i===13) ? (i?12:9) : i>5&&i<10&&!p.quick[i>7?1:0] ? 12 : SPEED[i]; n.s[i] += ((g-n.v[i])*w*w-2*w*n.s[i])*h; n.v[i] += n.s[i]*h; }); }
  if(n.v[0]!==from){ const b = FLAT(pose(n.v[0])); for(const i of [6,7,8,9]){ n.v[i] += (b[i]-t[i])*p.own[i>7?1:0]; t[i] = b[i]; } }
  if(n.leanTo!=null){ for(let left=dt; left>0; left-=12){ const h = Math.min(12,left)/1000; n.leanV += ((n.leanTo-n.lean)*196-28*n.leanV)*h; n.lean += n.leanV*h; } if(Math.abs(n.leanTo-n.lean)>.02 || Math.abs(n.leanV)>.1) far = true; else { n.lean = n.leanTo; n.leanV = 0; } }
  t[0] = aim; t.forEach((g,i) => { const e = i===0||i===13||i>5&&i<10 ? .15 : .004; if(Math.abs(g-n.v[i])>e || Math.abs(n.s[i])>e*8) far = true; else { n.v[i] = g; n.s[i] = 0; } }); return far; }
/* 场景每一格都会说“现在这个人是什么姿势”，留下一个空位。这里把上一格画好的同一个人放回去，只改动了的地方。
   blank：有空位还没画。画面更新以后马上补上（fillRigs），不会有一格是空的 */
let blank = false; const DRAWN = {}, fillRigs = () => { if(blank) rigTick(0); };
new MutationObserver(fillRigs).observe(document.body,{ childList:true, subtree:true });
function rigTick(dt){ blank = false;
  // 先把每个人都放回画面里，再一个一个改：不然后面那个人的纹理图会被前面的人拿走
  [...document.querySelectorAll("#stage [data-rig], .lift [data-rig]")].map(e => { const r = RIGS.get(+e.dataset.rig); if(!r) return e; if(r.fresh){ const slot = r.key+(r.o.over||"")+(r.o.still?"-still":""), old = DRAWN[slot]; if(old && old!==e && !old.isConnected){ old.dataset.rig = e.dataset.rig; e.replaceWith(old); e = old; } DRAWN[slot] = e; } return e; }).forEach(e => { const r = RIGS.get(+e.dataset.rig); if(!r) return; let n = NOW[r.key]; if(!n) return; if(n.epoch!==EPOCH) n = snap(r.key,goal(r.kind,r.o,r.A)); // 换了画面：直接摆好新的姿势，不从上一个画面的姿势转过来
   
    const was = n.shut; if(n.t!==lastT){ n.t = lastT; n.far = move(n,y => goal(r.kind,r.o,r.A,y),dt); n.blink -= dt; n.shut = n.blink<130; if(n.blink<0) n.blink = 2600+Math.random()*3200; n.dirty = n.far || was!==n.shut || !!r.o.bookAt; }
    if(n.dirty && !(r.o.over==="keep" || r.o.still && was===n.shut) || r.fresh){ r.fresh = false; redraw(e,fast(paint(r,n),r.key+(r.o.over||"")+(r.o.still?"-still":""))); const m = e.querySelector("#mouth-"+r.key), s = LIPS[r.key]; if(m && (m.mood!==s.mood || !m.firstChild)){ m.mood = s.mood; redrawLips(r.key,s); } } });
  if(RIGS.size>600) for(const k of RIGS.keys()){ if(RIGS.size<300) break; if(!document.querySelector(`[data-rig="${k}"]`)) RIGS.delete(k); else break; }
}
function person(kind, key, o, A){
  if(VIEW.back) o = { ...o, back:true };
  const r = { kind, key, o, A, fresh:true }; if(o.raw){ const p = goal(kind,o,A); return paint(r,{ v:FLAT(p) }); }
  let n = NOW[key]; if(!n || n.epoch!==EPOCH) n = snap(key,goal(kind,o,A)); RIGS.set(++rigN,r); blank = true; return `<g data-rig="${rigN}"></g>`;
}
const child = (o={}) => person("kid","kid",o,null), adult = (o={}) => { const A = LOOKS[o.look||"caregiver"]; return person("big",A.id,o,A); };

/* 手现在真正在哪里（手是慢慢跟过去的，和“要去哪里”差一点点）。手里的东西都按这个位置画，才不会从手里脱开 */
const handOf = (key,i) => { const n = NOW[key]; return n ? [n.v[i?8:6],n.v[i?9:7]] : [0,0]; };

/* ---------- 画 ---------- */
/* 手肘和膝盖在哪里：a 到 b，两段一样长；弯的方向尽量朝 pref */
function joint(a, b, len, pref){ const dx = b[0]-a[0], dy = b[1]-a[1], d = Math.hypot(dx,dy)||1, h = Math.sqrt(Math.max(0,len*len-d*d/4)), m = [(a[0]+b[0])/2,(a[1]+b[1])/2], n = [-dy/d,dx/d], q = n[0]*pref[0]+n[1]*pref[1]<0?-1:1; return [m[0]+n[0]*h*q, m[1]+n[1]*h*q]; }
/* 沿着手臂走到 f（0 肩膀，1 手） */
function part(S,E,H,f){ const a = Math.hypot(E[0]-S[0],E[1]-S[1]), b = Math.hypot(H[0]-E[0],H[1]-E[1]), t = f*(a+b), mix = (p,q,k) => [lerp(p[0],q[0],k),lerp(p[1],q[1],k)]; return t<=a ? { p:mix(S,E,t/a), d:`M${S}L${mix(S,E,t/a)}`, a:Math.atan2(E[1]-S[1],E[0]-S[0]) } : { p:mix(E,H,(t-a)/b), d:`M${S}L${E}L${mix(E,H,(t-a)/b)}`, a:Math.atan2(H[1]-E[1],H[0]-E[0]) }; }
const line = (d,c,w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* 手：平时是放松的，open 是张开手掌。先画整只手的外线，再上颜色，手指之间就不会有多余的线 */
function handArt(H, ang, r, skin, open, side){ const deg = ang*180/Math.PI-90, q = (r *= lerp(1,r<16?.76:.88,open))/15, wide = open>.05, f = v => (v*q).toFixed(1), ts = side*(1-2*open); // 张开时手心朝着我们，拇指转到另一边
  const palm = wide ? `M${f(-10)} ${f(-10)}C${f(-14)} ${f(-1)} ${f(-14)} ${f(9)} ${f(-11)} ${f(14)}Q0 ${f(18)} ${f(11)} ${f(14)}C${f(14)} ${f(9)} ${f(14)} ${f(-1)} ${f(10)} ${f(-10)}Z` : `M${f(-10)} ${f(-10)}C${f(-17)} ${f(2)} ${f(-12)} ${f(18)} 0 ${f(18)}C${f(12)} ${f(18)} ${f(17)} ${f(2)} ${f(10)} ${f(-10)}Z`;
  const fingers = wide ? [[-9.3,-15.5,25],[-3.2,-5.4,30],[3.2,5.2,29.5],[9.3,15,24]].map(([a,b,l]) => `M${f(a)} ${f(11)}L${f(lerp(a,b,open))} ${f(lerp(16,l,open))}`).join("") : "", thumb = `M${f(ts*7)} ${f(wide?3:1)}L${f(ts*lerp(15.5,20,open))} ${f(lerp(11,12,open))}`, w = r*.47, tw = r*lerp(.58,.5,open);
  return `<g transform="translate(${H[0].toFixed(1)} ${H[1].toFixed(1)}) rotate(${deg.toFixed(1)})">${fingers?ln(fingers,w+5.2,INK,1):""}${ln(thumb,tw+5.2,INK,1)}<path d="${palm.slice(0,-1)}" fill="none" stroke="${INK}" stroke-width="5.200" stroke-linejoin="round"/>${fingers?ln(fingers,w,skin,1):""}${ln(thumb,tw,skin,1)}<path d="${palm}" fill="${skin}"/><path d="${palm}" fill="url(#wash)"/>${wide?ln(`M${f(ts*5)} ${f(-2)}Q${f(ts*1)} ${f(4)} ${f(ts*3)} ${f(10)}`,1.7,INK,.35*open):ln(`M${f(-4)} ${f(9)}v${f(7)}M${f(4)} ${f(9)}v${f(7)}`,1.8,INK,.5)}</g>`; }
/* 从玩具后面绕过来的手：和平时放松的手一样圆圆的，不画一根一根的手指。k：绕过来多少 */
function wrapArt(H, skin, k, m=1){ const n = v => v.toFixed(1), l = v => n(-v*k), P = `M1-14C12-15 17-8 17 0C17 9 12 15 1 14C${l(12)} 13 ${l(16)} 7 ${l(16)} 0C${l(16)}-7 ${l(12)}-13 1-14Z`;
  return `<g transform="translate(${n(H[0])} ${n(H[1])})${m<0?" scale(-1 1)":""} rotate(-8)" opacity="${ramp(k,0,.3).toFixed(2)}"><path d="${P}" fill="none" stroke="${INK}" stroke-width="5.200" stroke-linejoin="round"/><path d="${P}" fill="${skin}"/><path d="${P}" fill="url(#wash)"/>${ln("M-8-4h-6M-8 4h-6",1.8,INK,.5*ramp(k,.6,1))}</g>`; }
/* 从后面握着细的东西（检查灯、棉签）：手在后面，只有手指从旁边绕到前面来，圆圆的一小块 */
const fingers = ([x,y],skin) => { const P = "M7-10C10-6 10 6 7 11C0 14-9 13-11 8C-13 3-13-4-11-8C-8-13 1-13 7-10Z"; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="${P}" fill="${skin}" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="${P}" fill="url(#wash)"/></g>`; };
function headArt(o, n, A, yaw, shut, turn, live){
  return headDraw({ mood:o.mood||(A?"okay":"neutral"), gaze:n, skin:A?A.skin:kid.skin, hair:A?A.hair:kid.hair, style:A?A.style:"curly", yaw, shut, blush:A?A.blush||.2:.24, live, id:A?A.id:live?"kid":"", extra:(A&&A.face||"")+(A&&A.freckles?`<g fill="#b5683f" fill-opacity=".6">${[[-38,12],[-32,16],[-28,10],[29,11],[34,16],[39,11]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.700"/>`).join("")}</g>`:"") });
}
const FOOT = (c,t=1) => turnFoot(t, P => { const b = P(TOE.bare), l = P(TOE.toes); return sh(`M${b[0]}Q${b[1]} ${b[2]}Q${b[3]} ${b[4]}Q${b[5]} ${b[6]}Z`,c,{w:2.4})+ln(`M${l[0]}L${l[1]}M${l[2]}L${l[3]}`,1.8,INK,.5); });
const FOLDER = sh("M-44-52H42V52H-44Z","#d99a4a")+sh("M-36-42H34V44H-36Z","#fffaf0",{w:2.2,edge:.06})+sh("M-14-58H12V-46H-14Z","#9fb0b4",{w:2.2})+ln("M-26-26q10-3 24 0t22 0M-26-8q10-3 24 0t22 0M-26 10q8-3 20 0t10 0",3,"#8fa3a0",.8);
/* 身体：孩子和大人 */
const BIGBODY = "M-24-415Q-44-410-52-394C-60-352-57-290-63-216Q0-198 63-216C57-290 60-352 52-394Q44-410 24-415Q0-404-24-415Z";
const kidBody = () => at(0,-170,1,sh(TORSO,SHIRTS[kid.shirt],{ in:dark("M46-4Q46 40 38 90H80V-4Z",.09) })+ln("M-48 58Q-38 66-28 62M42-14Q36 26 43 54",2,INK,.35));
const bigBody = A => sh(BIGBODY,A.shirt,{ in:(A.inside||"")+dark("M50-340Q52-260 40-190H80V-340Z",.09) })+(A.rib?sh("M-65-228Q0-210 65-228L66-210Q0-190-66-210Z",tone2(A.shirt,-.2),{w:2.4})+ln([...Array(12)].map((_,i)=>`M${-56+i*10.2} -219v11`).join(""),1.6,INK,.3):ln("M-54-228Q-40-218-30-221M48-380Q40-330 49-280",2,INK,.3));
/* 身体右边的轮廓线，从脖子到下摆。alongY：在高度 y 的地方，这条线在哪里 */
const SIDE = { kid:[[22,-223],[38.7,-216],[49,-206],[53.5,-170],[56.5,-132],[60,-98]], big:[[24,-415],[41,-407],[52,-394],[57,-341],[58.8,-278],[63,-216]] };
const MEET = .16; const alongY = (L,y) => { let a = L[0]; for(const b of L){ if(b[1]>=y) return b===a||b[1]-a[1]<.5 ? b[0] : lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])); if(b[1]>a[1]) a = b; } return a[0]; };
function paint(r, n){
  const { kind, o, A } = r, B = BODY[kind], [yaw0,gaze,turn,sit,bow,amp,lx,ly,rx,ry,oL,oR,ears,look0=yaw0,ownL=0,ownR=0,dip=0,str=0,holdL=0,holdR=0,mixed=0,raise=0,lift=0] = n.v, yaw = seen(yaw0), look = clamp(look0,yaw0-34,yaw0+34), // 头先转，但不会比身体多转太多，不然像拧脖子
    s = Math.sin(yaw*Math.PI/180), c = Math.cos(yaw*Math.PI/180), side = Math.abs(s), back = c<-.15, K = kind==="kid", q = clamp((side-.22)/.38,0,1); // q：0 正对着我们，1 已经侧过身
  const skin = K?kid.skin:A.skin, top = K?SHIRTS[kid.shirt]:A.shirt, pants = K?PANTS[kid.pants]:A.pants, calm = LESS.matches, stepNow = o.step ? n.step = o.step : amp>.01 ? n.step : 0, legs = [0,1].map(i => stepNow ? gait(stepNow,i) : { x:0, up:0, tilt:0 }); // 停下来的时候，抬着的脚慢慢放下
  // 走路时肩膀和胯往相反的方向转一点点
  const twist = i => calm ? 0 : legs[i].x/55*amp*s;
  const low = amp*B.drop*Math.abs(legs[0].x)/55 + bow*(K?34:46), hip = B.hip+(K?0:62*sit)+amp*B.drop*Math.abs(legs[0].x)/55, tall = 1-.13*dip, SH = (B.sh-B.hip)*tall; // tall：往前倾的时候，从正面看上身会短一点
  // 手够不到的时候，上半身跟着侧过去一点
  const cw = Math.max(.35,Math.abs(c))*(c<0?-1:1), hands = [[lx,ly],[rx,ry]]; let lean = calm ? 0 : amp*s*3+(o.tilt||0); const straightL = str>.5, sho = (i,l) => { const x = (i?1:-1)*B.sw*cw-twist(i)*(K?3.5:5), y = SH, a = l*Math.PI/180; return [x*Math.cos(a)-y*Math.sin(a), hip+low+x*Math.sin(a)+y*Math.cos(a)]; };
  // 伸手去够东西时，上半身跟过去一点，不是只有手臂在动
  if(!calm) for(const i of [0,1]){ if(straightL && !i) continue; const d = i?1:-1, far = clamp((d*hands[i][0]-B.sw*Math.abs(cw)-24)/(B.up+B.fo-24),0,1.1); lean += d*far*far*(K?6:7)*(1-amp)*(1-(i?ownR:ownL)); }
  // 不去碰东西的手，跟着身体一起动
  const seatY = B.hip+(K?0:62*sit), ride = (x,y) => { const a = lean*Math.PI/180, h = (y-seatY)*tall; return [x*Math.cos(a)-h*Math.sin(a)-x, hip+low+x*Math.sin(a)+h*Math.cos(a)-y]; }, own = [ownL,ownR];
  const free = hands.map(h => [...h]), follow = () => { for(const i of [0,1]){ const [dx,dy] = ride(...free[i]); const w = i&&o.roll ? Math.max(own[1],o.roll.grip) : own[i]; hands[i] = [free[i][0]+dx*w,free[i][1]+dy*w]; } }; follow();
  for(let t=0;t<6;t++) for(const i of [0,1]){ if(straightL && !i || own[i]>.5 || i&&o.roll) continue; const S = sho(i,lean), d = Math.hypot(hands[i][0]-S[0],hands[i][1]-S[1])-(B.up+B.fo); if(d>0) lean = clamp(lean+Math.sign(hands[i][0]-S[0])*d/-SH*50,-24,24); }
  // 上半身慢慢侧过去，不会一格里就歪过去
  if(n.s){ if(n.lean==null){ n.lean = lean; n.leanV = 0; } n.leanTo = lean; lean = n.lean; } follow();
  // 放松的手如果慢了半拍、离肩膀太远，就把手拉近一点，不让身体歪过去够它
  for(const i of [0,1]) if(own[i]>.2){ const S = sho(i,lean), dx = hands[i][0]-S[0], dy = hands[i][1]-S[1], k = lerp(1,(B.up+B.fo-1)/(Math.hypot(dx,dy)||1),ramp(own[i],.2,.8)); if(k<1) hands[i] = [S[0]+dx*k,S[1]+dy*k]; }
  const upper = html => `<g transform="translate(0 ${(hip+low).toFixed(2)}) rotate(${lean.toFixed(2)})${dip>.001?` scale(1 ${tall.toFixed(4)})`:""} translate(0 ${-B.hip})">${html}</g>`,
    upperHead = html => `<g transform="translate(0 ${(hip+low+(B.head-B.hip)*(tall-1)+dip*(K?6:9)).toFixed(2)}) rotate(${lean.toFixed(2)}) translate(0 ${-B.hip})">${html}</g>`; // 头只往下移，不压扁

  /* 腿和脚 */
  const LEGS = [];
  const leg = i => { const d = i?1:-1, w = d*B.hw*(.35+.65*Math.abs(c))*(c<0?-1:1), g = legs[i], lift = (o.lift?o.lift[i]:0), fx = w+g.x*amp*s*1.18, fy = B.foot-g.up*amp*(K?20:22)*(.6+.4*side)-lift-(K?DANGLE*sit:0)+(g.x*amp*.1)*c, h = [w*.9+twist(i)*1.8,K?-112:hip+(sit>.5?26*sit:0)+0];
    const kn = joint(h,[fx,fy],B.th,[s||.01,0]), mid = [(h[0]+fx)/2,(h[1]+fy)/2], bend = side*(1-sit)*Math.max(amp,Math.min(1,bow*1.4)), kx = [lerp(mid[0],kn[0],bend),lerp(mid[1],kn[1],bend)], on = K ? kid.shoes && (o.shoesOn?o.shoesOn[i]:1) : 1;
    const front0 = d*(back?-1:1)*.74, turn0 = Math.sign(s)*(.72+.28*side), to = clamp((side-.18)/.5,0,1), toe = lerp(front0,turn0,to*to*(3-2*to)), // 脚尖慢慢转过去
     art = on ? shoe(K?SHOES[kid.shoes]:A.shoes,toe) : FOOT(skin,toe), P = soften([h,kx,[fx,fy+(on||!K?(K?1.5:2):-9)]],.3), cuff = sub(P,1,K?.86:.94);
    const shoeG = `<g transform="translate(${fx} ${fy-B.foot}) scale(${K?.96:1.08}) translate(0 -8) rotate(${g.tilt*amp*Math.sign(s)*q}) translate(0 6)">${art}</g>`; LEGS[i] = { fx, fy, shoe:shoeG, bare:!on&&K };
    return `${on||!K?"":paintTube([[kx[0],kx[1]],[fx,fy-8],[fx,fy+4]],B.legW-15,B.legW-17,skin,i*9)}${shoeG}${paintTube(P,B.legW+3,B.legW-3,pants,i*11+3)}${K?paintTube(cuff,B.legW+1,B.legW+2,tone2(pants,-.25),i*5):""}`; };

  /* 手臂：手和皮肤，再是袖子和袖口。手里有东西时，前臂和手再在东西前面画一次 */
  /* 手肘：手离身体近的时候，上臂自然往下垂，只有前臂弯上来；手伸远了才按长度伸开。tuck：手肘收起来，不碰到旁边的东西 */
  const elbow = (i,S,H) => { const d = i?1:-1, D = Math.hypot(H[0]-S[0],H[1]-S[1]), half = D/2, tk = o.tuck?o.tuck[i]:0, low = (i?o.lowR:o.lowL)||0, out = (i?o.outR:o.outL)||0, pref = mix2(mix2([d*c*.9-s,.75],[-d*.7,.75],low),[d,.3],out), far = joint(S,H,Math.min(Math.max(B.up,half),Math.hypot(half,lerp(lerp(lerp(K?22:30,40,low),K?46:62,out),3,tk))),pref), mx = (S[0]+H[0])/2, my = (S[1]+H[1])/2, el = Math.hypot(far[0]-mx,far[1]-my), ease = el>1 ? clamp(((far[0]-mx)*pref[0]+(far[1]-my)*pref[1])/el*3.1,0,1) : 1; // 手肘要换到另一边弯的时候，先伸直，再慢慢弯过去
    far[0] = lerp(mx,far[0],ease); far[1] = lerp(my,far[1],ease);
    const near = clamp((B.up*1.96-D)/(B.up*.36),0,1)*clamp((H[1]-S[1])/30,0,1)*(1-out), vx = d*lerp(lerp(lerp(.2,.43,(i?holdR:holdL)*(1-q)),.08,low),-.12,tk)*Math.max(.3,Math.abs(c))*(c<0?-1:1)-s*.26, l = B.up*.95/Math.hypot(vx,1); return [lerp(far[0],S[0]+vx*l,near),lerp(far[1],S[1]+l,near)]; };
  // 手臂抬高时，肩膀也跟着抬一点、往前送一点
  const lifted = i => { const S = sho(i,lean), H = hands[i], a = Math.atan2(Math.abs(H[0]-S[0]),H[1]-S[1]), up = calm ? 0 : clamp((a-.8)/1.3,0,1); return [S[0]+clamp((H[0]-S[0])/16,-1,1)*up*(K?2:3), S[1]-up*(K?4:6)]; };
  // 这个点是不是已经在衣服外面：m 是画面上的哪一边（1 右，-1 左）
  const pressed = 1-(K?.115+.29*bow:.1)*sit, away = m => { const a = -lean*Math.PI/180, wide = 1-.24*side; return ([x,y]) => { const h = y-hip-low, X = x*Math.cos(a)-h*Math.sin(a), Y0 = (x*Math.sin(a)+h*Math.cos(a))/tall+B.hip, t0 = K?-222:-415, Y = t0+(Y0-t0)/pressed; return m*X > alongY(SIDE[kind],Y)*wide-.6; }; };
  const sleeves = i => K ? (o.sleeve!=null && !i ? lerp(.9,.22,o.sleeve) : .9) : A.sleeve||.92, arm = i => { const sl = sleeves(i), S = lifted(i), H = hands[i], d = i?1:-1, flat = i?0:str, straight = flat>.5, E = elbow(i,S,H); if(flat) for(const k of [0,1]) E[k] = lerp(E[k],(S[k]+H[k])/2,flat); if(!i && lift>.001){ const to = through([[...E],...WAVE.kid.bend.map(([x,y]) => [S[0]-x,S[1]+y]),[...E]],clamp(lift,0,1)); E[0] = to[0]; E[1] = to[1]; } if(!i && o.roll) for(const k of [0,1]) E[k] = lerp(E[k],S[k]+ROLLING.bend[k],o.roll.arm); if(i && raise){ const { e, bend } = WAVE[kind], to = through([E,...[...bend,e].map(p => plus(S,p))],clamp(raise,0,1)); E[0] = to[0]; E[1] = to[1]; }
    const dl = Math.hypot(E[0]-S[0],E[1]-S[1])||1, OPEN = lerp(.1,K?.36:.3,clamp(((E[1]-S[1])/dl+.3)/1.3,0,1))/Math.max(sl,.36), roll = K&&!i&&o.sleeve!=null?o.sleeve:0, w = B.armW, a = Math.atan2(H[1]-E[1],H[0]-E[0])-(i&&raise&&n.s?clamp(n.s[8]*.0012,-.2,.2)*raise:0), sp = part(S,E,H,.42), deg = sp.a*180/Math.PI-90, S1 = [S[0]-d*8*Math.abs(c)-Math.sign(s)*(K?4.5:7)*q,S[1]+5-(K?5:7)*q], a0 = lean*Math.PI/180, nx = d*(K?30:32)*cw, ny = ((K?-219.5:-411)-5*clamp(side*1.3,0,1)-B.hip)*tall, NP = [nx*Math.cos(a0)-ny*Math.sin(a0), hip+low+nx*Math.sin(a0)+ny*Math.cos(a0)], P = flat>.99?[S1,E,H]:soften([S1,E,H],.42), u = Math.min(sl,1), Q = sub(P,u), band = sub(P,Math.min(1,u+.03),Math.max(0,u-(K?.1:.07))), we = lerp(w-1,w-8,u);
    const bend = P[P.length>3?4:1], T = sub(P,1,Math.max(0,u-.12)), step = P.length>3?1:0, after = A => { const j = A.indexOf(bend); return j<0?j:j+step; }, tj = Math.max(0,after(T)), qj = after(Q), full = u>.97, W = i?o.wrapR:o.wrapL, hand = W&&(W.k>.3&&(!W.over||W.plain)||W.plain&&!W.over) ? (W.plain&&!W.over ? wrapArt(H,skin,1,d) : "") : handArt(H,a,B.hand,skin,i?oR:oL,(-d+d*2*clamp((d*Math.cos(a)-.2)/.35,0,1))*((i?o.outR:o.outL)>.5?-1:1));
    const D = cw<0?-d:d, hem = we/2, qe = Q[Q.length-1], qa = Math.atan2(qe[1]-Q[Q.length-2][1],qe[0]-Q[Q.length-2][0]), cuffs = A&&A.sleeve?ln(`M${(qe[0]-Math.sin(qa)*hem).toFixed(1)} ${(qe[1]+Math.cos(qa)*hem).toFixed(1)}Q${(qe[0]+Math.cos(qa)*4).toFixed(1)} ${(qe[1]+Math.sin(qa)*4).toFixed(1)} ${(qe[0]+Math.sin(qa)*hem).toFixed(1)} ${(qe[1]-Math.cos(qa)*hem).toFixed(1)}`,2.8,INK,.9):paintTube(band,we+3+3*roll,we+2+2*roll,tone2(top,-.25),i*5+2), fore = k => full?"":armBit(T,w-9,w-14,skin,D,k,i*7+20,1);
    // arm：整条手臂。front：只有前臂和手，画在东西前面，和 arm 完全重合
    const band0 = K&&!i&&o.band&&sl<.55 ? `<g transform="translate(${sp.p}) rotate(${deg-23+2})">${BANDAID}</g>` : "";
    return { H, a, hand, cuff:qe, along:qa, arm:`${fore(0)}${band0}${K&&!i&&o.clean?`<ellipse rx="8" ry="12" transform="translate(${sp.p}) rotate(${deg})" fill="#fff" opacity="${.4*o.clean}"/>`:""}${hand}${sleeve(Q,w-3,we,top,D,NP,OPEN,i*13+31,away(D))}${cuffs}`,
      front:() => straight ? "" : `${fore(tj)}${band0}${hand}${qj>0?armBit(Q,w-3,we,top,D,qj,i*13+31)+cuffs:""}`, whole:() => straight ? "" : `${fore(0)}${band0}${hand}${sleeve(Q,w-3,we,top,D,NP,OPEN,i*13+31,away(D),2)}${cuffs}`, up:!back?"":Math.abs(H[0])<Math.abs(E[0])-10&&P.length>3&&qj>0 ? sleeve(Q.slice(0,Q.indexOf(bend)+1),w-3,lerp(w-3,we,.5),top,D,NP,OPEN,i*13+31,away(D)) : sleeve(Q,w-3,we,top,D,NP,OPEN,i*13+31,away(D))+cuffs }; };
  const pocketedItem = h => o.inPocket ? `<g clip-path="url(#${clipOf("M-400-900H600V-248H-400Z")})">${h}</g>` : h;
  const turned = q>0, L = arm(0); if(o.roll) hands[1] = mix2(hands[1],[L.cuff[0]+Math.cos(L.along)*(o.roll.slip||0)+5,L.cuff[1]+Math.sin(L.along)*(o.roll.slip||0)],ramp(o.roll.grip,.4,1)); const R = arm(1), it = [[],[]], mid = []; let toyTop = ""; // 手一直贴着袖口
  if(K){
    const T = kid.toy && !o.bare && !o.noToy && !inAir("toy") && (o.hug==null||o.swap==="toy"), Bk = kid.book && !o.bare && !o.noBook && !inAir("book") && o.read==null, bookG = s<0?grab("book",1,0):under("book",sideK(s),grab("book",1,0)), bookC = (to,k) => mix2(plus(heldAt("book",s,c),bookG),to,k), put = (i,id,art,sc) => { const g0 = grab(id,i?1:-1,0), G = (i?o.gripR:o.gripL)||(!back&&(s>=0)===(i===1)?under(id,sideK(s),g0):g0), q = id==="toy"&&o.toyPin || plus(hands[i],back?[-G[0],G[1]]:i?G:[G[0]-WAVE.tuck*raise,G[1]]); const sw = !i||calm ? 0 : o.swing||0, pin = a => a && (sw ? `<g transform="rotate(${sw.toFixed(2)} ${hands[i][0].toFixed(1)} ${hands[i][1].toFixed(1)})">${at(...q,sc,a)}</g>` : at(...q,sc,a)); it[i].push(pin(art)); if(id==="toy" && !back) toyTop = pin(faceOnly(kid.toy)); };
    if(T) put(o.swap==="toy"?1:0,"toy",TOYS[kid.toy],TOY_S); if(Bk && raise>.001 && !back){ const q = bookC([2,-162],raise), m = ride(...q); it[1].push(at(q[0]+m[0],q[1]+m[1],BOOK_S,BOOKS[kid.book])); } else if(Bk) put(o.swap==="book"?0:1,"book",BOOKS[kid.book],BOOK_S);
    if(o.hug!=null && kid.toy && !T) { mid.push(at(...CHEST,TOY_S,TOYS[kid.toy])); const m = ride(0,-158); toyTop = at(CHEST[0]+m[0],CHEST[1]+m[1],TOY_S,faceOnly(kid.toy)); } if(o.read!=null && kid.book) mid.push(at(...bookC([0,-158],mixed),1,openingBook(kid.book,mixed)));
    if(o.toyAt && !T && o.hug==null && kid.toy) it[1].push(at(...o.toyAt,TOY_S,TOYS[kid.toy])); // 玩具还在床上，手正从它后面绕过去：玩具画在手臂前面
    if(o.bookAt) it[1].push(at(...o.bookAt(),BOOK_S,BOOKS[kid.book])); // 大人正拿着、递过来的书
    if(o.ball!=null) it[1].push(`<g transform="translate(${rx+BALL.at[0]-BALL.hand[0]} ${ry+BALL.at[1]-BALL.hand[1]}) scale(${1+.18*o.ball} ${1-.28*o.ball})">${ballArt(24)}</g>`);
  } else {
    if(o.folder) { const G = folderAt(s).G; it[0].push(`<g transform="translate(${hands[0][0]+G[0]} ${hands[0][1]+G[1]}) rotate(-4)">${FOLDER}</g>`); };
    if(o.hold && (o.reach||o.hR)) it[1].push(o.behind ? pocketedItem(at(rx+(o.holdAt?o.holdAt[0]:3),ry+(o.holdAt?o.holdAt[1]:-20),1,o.hold)+(o.pinch===0 ? "" : o.pinch ? fingers([rx+o.pinch[0],ry+o.pinch[1]],skin) : o.holdAt?wrapArt([rx,ry],skin,o.squeeze??1,o.holdAt[0]<0?1:-1):fingers([rx+9,ry+1],skin))) : at(rx+6,ry-6,1,o.hold)); if(o.holdL) it[0].push(at(lx-2,ly-6,1,o.holdL));
  }
  if(o.itemL) it[0].push(at(lx,ly,1,o.itemL)); if(o.itemR) it[1].push(at(rx,ry,1,o.itemR));
  const limbs = i => (i?R:L).arm+it[i].join(""), chestMove = mid.length ? ride(0,-158) : 0, midArt = mid.length ? `<g transform="translate(${chestMove[0].toFixed(2)} ${chestMove[1].toFixed(2)})">${mid.join("")}</g>` : "", any = it[0].length+it[1].length+mid.length>0 || (o.steth&&A), inArm = i => K && kid.toy && !o.bare && !o.noToy && !inAir("toy") && (o.swap==="toy")===(i===1) || K && kid.toy && o.hug!=null, // 这只手臂抱着玩具
    // wrapR、wrapL：手臂从东西后面绕过去。整条手臂在东西后面，只有手指在前面；over：抱到胸前以后，手换到前面来，原来的手指慢慢隐去；plain：手在东西后面时，也画成简单的圆手
    W = [o.wrapL,o.wrapR], wrapped = i => K && W[i] && W[i].k>0 ? wrapArt(hands[i],skin,W[i].k,i?1:-1) : "",
    front = i => !any || o.behind&&i ? "" : W[i] && !W[i].over ? ((o.swap==="toy"||o.hug!=null)===(i===1) ? toyTop : "")+wrapped(i) : bare(i)+wrapped(i),
    bare = i => inArm(i) ? (i?R:L).whole()+((o.swap==="toy"||o.hug!=null)===(i===1) ? toyTop : "") : (i?R:L).front();
  // 抱着玩具的手臂，从上臂到手是完整的一条，画在玩具前面，中间没有接缝；玩具的头再画在手臂前面，脸不会被挡住

  /* 东西飞过来时，小人分成几层画，只有抬起来的手臂需要重画，电脑慢也不会卡：
     still：身体，不动，不画正在抬的手臂。over "arm"：抬着的整条手臂，在东西后面，留出领子的位置。
     over "hands"：抬着的前臂和手，在东西前面。over "keep"：已经抱着的那样东西和它的手，不动，也在前面 */
  const up = i => inAir(i?"book":"toy");
  if(o.over==="arm"){ const [cx,cy] = ride(0,-222), X = x => (x+s*7+cx).toFixed(1), Y = y => (y+cy).toFixed(1); return `<g clip-path="url(#${clipOf(`M-130-400H130V25H-130ZM${X(-31)} ${Y(-219.5)}Q${X(0)} ${Y(-190)} ${X(31)} ${Y(-219.5)}L${X(20)} ${Y(-227)}V-262H${X(-20)}V${Y(-227)}Z`)})">${[0,1].filter(up).map(i => (i?R:L).arm).join("")}</g>`; }
  if(o.over==="front") return [0,1].filter(i => o.which[i]).map(i => (i?R:L).whole()).join(""); // 手臂盖在桌上的玩具前面
  if(o.over==="hands") return [0,1].filter(up).map(i => (i?R:L).front()).join("");
  if(o.over==="keep") return `${up(1)?it[0].join(""):""}${kid.toy&&!up(0)?front(0):""}${kid.book&&!up(1)?R.front():""}`;
  const off = i => o.still && up(i);

  /* 身体 */
  const w = 1-.24*side, shirt = html => sit>.001 ? `<g transform="translate(0 ${K?-222:-415}) scale(1 ${1-(K?.115+.29*bow:.1)*sit}) translate(0 ${K?222:415})">${html}</g>` : html, body = shirt(K ? `<g transform="scale(${w.toFixed(4)} 1)">${kidBody()}${back&&kid.shirt!=="stripe"?"":`<g transform="translate(0 -170)">${onShirt(kid.shirt,s*17/w)}</g>`}</g>`
    : `<g transform="scale(${w} 1)">${bigBody(A)}</g>`), front2 = A&&A.on&&!back ? `<g transform="translate(${o.look==="doctor"||A.id==="doctor"?0:s*7} 0) scale(${w} 1)">${A.on}</g>` : "";
  let neckBody = "";
  const neckKind = K?"crew":A.neck||"crew", coll = neckArt(K,skin,K?SHIRTS[kid.shirt]:A.shirt,s,side,back,neckKind);
  neckBody = back ? pt(K?"M-15-256H15L19-216H-19Z":"M-18.5-470H18.5L23-406H-23Z",skin)+body : body+front2; // 正面的脖子和领子画在袖子后面一步，盖住肩膀的接口
  const hs = Math.sin(look*Math.PI/180), head = `<g transform="translate(${(10*turn+hs*7).toFixed(2)} ${(B.head+bow*16).toFixed(2)}) rotate(${(9*turn+lean*-.5+s*amp*2).toFixed(2)})">${headArt(o,gaze,A,look+turn*16,n.shut,turn,!!n.s)}${K&&o.tears!=null?[-24,24].map((x,i)=>{ const p = (o.tears+i*.4)%1; return `<path transform="translate(${x+(i?3:-3)*p} ${14+30*p})" d="M0-9Q8 2 0 7Q-8 2 0-9Z" fill="#7fc0e0" stroke="#4f8fb0" stroke-width="1.500" opacity="${Math.min(1,4*p,4*(1-p))}"/>`; }).join(""):""}</g>`;
  // 坐着：裤子是一整条，有胯和裆，大腿朝着我们，膝盖弯下来；衣服下摆盖在上面
  const satNow = sit>.001 && !back, both = satNow ? leg(0)+leg(1) : "";
  const seat = satNow ? LEGS.map((F,i) => F.bare?paintTube([[F.fx,F.fy-34],[F.fx,F.fy-8],[F.fx,F.fy+4]],B.legW-15,B.legW-17,skin,i*9):"").join("")+LEGS.map(F => F.shoe).join("")+`<g opacity="${clamp(sit/.06,0,1).toFixed(3)}">${seatPants(LEGS.map(F => [F.fx,F.fy+(F.bare?-9:1.5)]),pants,K?"kid":"big",sit,K)}</g>`+(sit<MEET ? `<g opacity="${clamp((MEET-sit)/.1,0,1).toFixed(3)}">${both}</g>` : "") : ""; // 快站直的时候，坐姿的裤子和站姿的两条腿形状已经一样，再慢慢换过去
  /* 医生的听诊器。没用的时候挂在脖子上，和衣服是一组：走路、弯腰、转身都跟着身体，不会掉下来。
     用的时候耳塞在耳朵里，管子从手臂下面绕过去（画在手臂前面，不会从手臂里穿过去），手捏着圆头 */
  const tubeArt = d => ln(d,8.5,INK,1)+ln(d,4.5,"#5f7079",1), disk = (x,y) => `<circle cx="${x}" cy="${y}" r="14" fill="#dfe5e8" stroke="${INK}" stroke-width="3.500"/><circle cx="${x}" cy="${y}" r="8" fill="none" stroke="#8fa0a6" stroke-width="2"/>`, DR = A && A.id==="doctor";
  let STRAP = "", neckTube = "";
  if(DR && back) neckTube = tubeArt("M-29-409Q-27-428 0-424Q27-428 29-409");
  else if(DR && !o.steth) neckTube = `<g transform="translate(${(s*11).toFixed(1)} 0) scale(${(1-.3*side).toFixed(3)} 1)">${tubeArt("M-27-424C-40-398-26-368 0-360C26-368 40-398 27-424M0-360Q3-335 0-306")}${disk(0,-306)}</g>`;
  else if(DR){ const k0 = clamp((rx-50)/50,0,1), p = o.reach ? [rx-lerp(10,-24,k0), ry-lerp(16,6,k0)] : o.steth, u = clamp((p[0]-30)/150,0,1), ex = lerp(27,57,ears), ey = lerp(-424,-488,ears), B0 = (x,y) => { const m = ride(x,y); return `${(x+m[0]).toFixed(1)} ${(y+m[1]).toFixed(1)}`; };
    STRAP = tubeArt(`M${B0(-ex,ey)}C${B0(-42,-404)} ${B0(-26,-370)} ${B0(0,-360)}C${B0(26,-370)} ${B0(42,-404)} ${B0(ex,ey)}M${B0(0,-360)}C${lerp(-4,16,u).toFixed(1)} ${lerp(-318,-226,u).toFixed(1)} ${(p[0]-lerp(26,58,u)).toFixed(1)} ${(p[1]+lerp(46,112,u)).toFixed(1)} ${p[0]} ${p[1]+8}`)+R.hand+disk(...p); }
  // 手伸进口袋：口袋口下面的那一截看不见
  const pocketed = h => o.inPocket ? `<g clip-path="url(#${clipOf("M-400-900H600V200H-400ZM14-248V-150H58V-248Z")})">${h}</g>` : h;

  /* 前后顺序：转身时，远的那只手和腿在身体后面 */
  const nearI = s>=0 ? 0 : 1, farI = 1-nearI;
  if(back) return `${limbs(0)}${limbs(1)}${leg(0)}${leg(1)}${upper(neckBody)}${[L,R].map((a,i) => q>0 && i===(s>=0?0:1) && !it[i].length && !mid.length ? a.arm : a.up).join("")}${upper(coll+neckTube)}${upperHead(head)}`;
  // 转身时，远的那只手臂慢慢隐到身体后面。抱在胸前的东西一直在身体前面，只露出托着它的那只手，不会半路换到身体后面去
  if(turned){ const F = [L,R][farI], fade = 1-q*q*(3-2*q), over = h => h && fade>.004 ? `<g opacity="${fade.toFixed(3)}">${h}</g>` : "", has = it[farI].length>0, topped = has && K && toyTop && (o.swap==="toy")===(farI===1);
    return `${F.arm}${satNow?seat:leg(farI)+leg(nearI)}${upper(neckBody)}${over(F.arm)}${midArt}${[L,R][nearI].arm}${upper(coll+neckTube)}${it[farI].join("")}${over(front(farI))}${has&&!mid.length&&!back?F.hand+(topped?toyTop:""):""}${it[nearI].join("")}${front(nearI)}${STRAP}${upperHead(head)}`; }
  return `${satNow?seat:leg(0)+leg(1)}${upper(neckBody)}${off(0)?"":L.arm}${off(1)?"":pocketed(R.arm)}${upper(coll+neckTube)}${o.cross?it[0].join("")+front(0)+it[1].join("")+(o.helper||"")+R.whole():`${it[1].join("")}${it[0].join("")}${midArt}${o.helper||""}${off(0)?"":front(0)}${off(1)?"":pocketed(front(1))}`}${STRAP}${o.over||""}${upperHead(head)}`;
}

const mix2 = (a,b,k,h=0) => [lerp(a[0],b[0],k), lerp(a[1],b[1],k)-Math.sin(k*Math.PI)*h], minus = (a,b) => [a[0]-b[0],a[1]-b[1]];
/* 手搂在东西外侧的哪里（离东西中心多远）。d：外侧是哪一边（1 右，-1 左） */
const outer = (id,d) => id==="book" ? [29*d,12] : [d*({ bear:33, bunny:27, dino:d>0?27:23, blocks:d>0?31:30, car:33, plane:d>0?32:30 }[kid.toy]||32), sizeOf("toy").flat?8:20];
