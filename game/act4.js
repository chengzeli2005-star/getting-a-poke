"use strict";
/* 第 4 幕：打针前。还是第 3 幕的诊室和位置，大小也一样，直接接上。针不出现。
   孩子的选择记在 kid 里，第 5 幕接着用：feel（感受）、way（方法）、look（看或不看） */
const NEAR = { z:1, x:0, y:0, nurse:ROOM.left-20, right:905 }; // 和第 3 幕一样大，不放大；护士和大人站的位置
const nearPt = (x,y) => [x*NEAR.z+NEAR.x, y*NEAR.z+NEAR.y]; // 诊室里的位置 → 屏幕上的位置

/* 护士手里的东西：手在后面捏着，东西在前面，看得清楚。hold 画什么；holdAt 东西离手多远；pinch 手指在哪里；tip 碰到小人的那一头离手多远 */
const tool = (art,holdAt,pinch,tip) => ({ hold:art, behind:true, holdAt, pinch, tip, item:at(...holdAt,1,art) });
const SWAB = tool(`${ln("M-24 5L34-7",7,INK,.95)}${ln("M-24 5L34-7",3.4,"#ecdcb8",1)}${sh("M27-13C38-19 52-17 53-10C54-2 41 1 30 0C24-1 22-10 27-13Z","#fffdf8",{w:2.4})}`,[6,-3],[8,0],[52,-13]); // 棉签

/* 请孩子选一张卡片：先问，再一张一张读，读到哪张哪张亮。随时可以点；一直没点，过一会儿再轻轻问一次 */
async function choose(ids, ask, names){
  let done = false, ended = false; const lines = [...ask, ...(names ? ids.map(id => [V,names[id]]) : [])], lit = i => { const p = $("#poptext"); if(!done && p && i<0 && ended) p.textContent = ask[ask.length-1][1]; if(!done) ids.forEach((id,k) => { const e = $("#c-"+id); if(e) e.classList.toggle("on",k===i); }); };
  (async () => { await sayAll(lines, i => { ended = i<0; lit(i-ask.length); }); for(;;){ await wait(10000); if(done) return; await sayAll(ask.slice(-1)); } })();
  const id = await tapped(); lit(ids.indexOf(id)); done = true; replayId++; hush(); tone(420,520,.2,.04); return id;
}
/* 卡片：选中的留一会儿，其他的先淡掉 */
const cardsIn = async html => { const g = add(html); g.id = "cards"; g.setAttribute("opacity",0); anim(400, k => g.setAttribute("opacity",k)); return g; };
const keepOnly = (ids,id) => anim(400, k => ids.forEach(i => { if(i!==id) $("#c-"+i).setAttribute("opacity",1-k); }));
const cardsOut = async () => { const g = $("#cards"); await anim(400, k => g.setAttribute("opacity",1-k)); g.remove(); };

/* 故事外的弹框：旁白在这里说话、问问题，后面的诊室变淡一点。先是一小条字，有卡片时再变高 */
const POP = { line:[270,560,660,104], wide:[170,560,860,104], cards:[50,412,1100,326] };
let popNow = POP.line; const popSize = v => { popNow = v; const [x,y,w,h] = v, d = hand4(x,y,w,h,34); $("#popbox").setAttribute("d",d); $("#popgrain").setAttribute("d",d); $("#poptext").setAttribute("y",y+(h<200 ? h/2+10 : 50)); };
async function popIn(size=POP.line){
  const g = add(`<rect id="popdim" x="-1500" y="-600" width="4200" height="2200" fill="#3b2418" opacity="0"/><g id="popin" opacity="0"><path id="popbox" fill="#fdf5e4" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path id="popgrain" fill="url(#paper)"/><text id="poptext" x="600" text-anchor="middle" role="status"></text></g>`), box = $("#popin"); // 一开始就是透明的，不会闪
  g.id = "pop"; popSize(size); await wait(700); await anim(900, k => $("#popdim").setAttribute("opacity",.22*k)); // 先慢慢变淡，再出现框
  await anim(800, k => { box.setAttribute("opacity",k); box.setAttribute("transform",`translate(0 ${26*(1-k)})`); }); await wait(300);
}
async function popCards(html){ const now = popNow; if(now[3]<200) await anim(400, k => popSize(now.map((v,i) => lerp(v,POP.cards[i],k)))); const g = await cardsIn(html); $("#popin").append(g); }
/* 选好以后，那张卡片移到弹框中间 */
async function popPick(ids, id){ await keepOnly(ids,id); const c = $("#c-"+id), f = c.querySelector(".frame"), dx = 600-f.dataset.mid; if(dx) await anim(450, k => c.setAttribute("transform",`translate(${dx*k} 0)`)); }
const popOut = async () => { const g = $("#pop"); await anim(400, k => $("#popin").setAttribute("opacity",1-k)); await anim(400, k => $("#popdim").setAttribute("opacity",.22*(1-k))); g.remove(); };

const act4 = {
  s:{}, // 小人现在的样子
  kidNow(o={}){ Object.assign(this.s,o); act3.pose("#K", child({sit:true,bare:true,...this.s}), ROOM.bed, ROOM.sitY); },
  nx:null, // 护士现在站的位置，平时是 NEAR.nurse
  nurse(o={}){ act3.pose("#N", adult({look:"nurse",gaze:.8,...o}), this.nx||NEAR.nurse); },
  toN([x,y]){ return [(ROOM.bed+x*ROOM.s-(this.nx||NEAR.nurse))/ROOM.s, (ROOM.sitY+y*ROOM.s-ROOM.y)/ROOM.s]; }, // 小人身上的位置 → 从护士那边看
  /* 护士转身，从小推车上拿东西，换到另一只手；用完再转身放回去 */
  async fetch(T){ const N = [-72,-234], C = [-104,-250], M = [26,-296];
    await anim(650, k => this.nurse({ gaze:-.8, hL:mix2(N,C,k,20) })); await wait(250); tone(240,220,.08,.02);
    await anim(700, k => this.nurse({ gaze:lerp(-.8,.4,k), hL:mix2(C,M,k,16), itemL:T.item })); await wait(120);
    await anim(550, k => this.nurse({ reach:mix2(M,[72,-300],k), ...T, hL:mix2(M,N,k) })); this.nurse({ reach:[72,-300], ...T }); },
  async putBack(T){ const N = [-72,-234], C = [-104,-250], M = [26,-296];
    await anim(550, k => this.nurse({ reach:mix2([72,-300],M,k), ...T, hL:mix2(N,M,k) })); await anim(700, k => this.nurse({ gaze:lerp(.4,-.8,k), hL:mix2(M,C,k,16), itemL:T.item }));
    await wait(200); tone(220,200,.08,.02); await anim(600, k => this.nurse({ gaze:-.8, hL:mix2(C,N,k,14) })); this.nurse(); },
  /* 走近一小步，手臂不用伸得笔直；做完再退回来。o：手里拿着的东西 */
  async near(on, o={}){ const a = this.nx||NEAR.nurse, b = on?NEAR.nurse+42:NEAR.nurse; if(a===b) return; await anim(700, k => { this.nx = lerp(a,b,k); this.nurse({ ...o, ...(k>0&&k<1 ? { step:(on?k:1-k)*Math.PI+.001, yaw:on?26:14 } : {}) }); }); if(!on) this.nx = null; },
  view({x,y}){ shift("world",x,y); },
  /* 玩具和书放在床上的位置（小人自己的坐标），和手里一样大 */
  spots(){ const low = sizeOf("toy").h, top = (506-ROOM.sitY)/ROOM.s; return { toy:[106,top-low], book:[155,(494-ROOM.sitY)/ROOM.s-58*BOOK_S] }; },
  things(L, book){ const P = { ...this.spots(), ...(book ? { book } : {}) }, S = ROOM.s; this.onBed = L; $("#things").innerHTML = ["book","toy"].filter(id => L.includes(id)).map(id => at(ROOM.bed+P[id][0]*S, ROOM.sitY+P[id][1]*S, (id==="toy"?TOY_S:BOOK_S)*S, id==="toy"?TOYS[kid.toy]||"":BOOKS[kid.book]||"")).join(""); },
  /* 把书和玩具放到床上，一口气做完。书和玩具用同一个姿势：手移到外侧搂住，整条手臂在它后面，带过去放稳，手再从后面抽回来。
     先放书，左手一直抱着玩具；右手回来搂住玩具以后，左手才松开。back：倒过来，从床上拿起来抱好（先拿玩具，再拿书） */
  async putAway(back){
    const P = this.spots(), M = act6.toyMoves(), far = M.far, set = o => this.kidNow(o), k0 = back ? 0 : sideK(Math.sin((this.s.gaze||0)*6*Math.PI/180)), ALL = 5880, B0 = [lerp(REST.book[0],50,k0),REST.book[1]-12*k0], edge = outer("book",1); // B0：书现在的位置；edge：手搂在书的外侧
    const front = minus(B0,grab("book",1,0)), way = [B0,[46,-164],[96,P.book[1]-14],P.book], H = plus(P.book,edge), home = [H,[H[0]-40,H[1]+10],[78,-128],plus(CHEST,far)], lap = [-34,-116], both = grab("toy",-1,TWO), calmly = { hug:null, swap:null, toyAt:null, swing:0 }; // 玩具在左手里，没有两只手一起抱
    await along(ALL, T0 => { const T = back ? ALL-T0 : T0, t = T-180, look = (a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));
      const o = { gaze:.8*(back ? Math.max(look(700,1300,2450,2950), look(3300,3800,5380,5700)) : Math.max(look(150,650,2050,2650), look(3300,3800,4950,5550))), tilt:Math.max(6*ramp(t,650,1650)*(1-ramp(t,1950,2800)), 2.5*ramp(t,3550,4350)*(1-ramp(t,4800,5500))), lowR:ramp(t,700,1350)*(1-ramp(t,2050,2650)) };
      if(t<520){ this.things([]); set({ ...calmly, bare:false, noToy:false, noBook:true, bookAt:() => B0, hR:mix2(front,plus(B0,edge),ramp(T,40,660),-5), wrapR:{ k:ramp(T,330,640), over:true, plain:true }, ...o }); }
      else if(t<1740){ this.things([]); set({ ...calmly, bare:false, noToy:false, noBook:false, bookAt:null, gripR:minus([0,0],edge), hR:plus(through(way,ramp(t,540,1620)),edge), wrapR:{ k:1 }, gripL:null, hL:null, ...o }); } // 书固定在手里，跟着手走
      else if(t<3120){ // 手松开，从书后面抽回来，搂住玩具的外侧；玩具也挪到中间来
        const k = ramp(t,2250,2950), g = grab("toy",-1,TWO*k), hR = through(home,ramp(t,1780,2920)), out = hR[0]<P.book[0]-52, hid = hR[0]>P.book[0]; this.things(out?["book"]:[]);
        set({ ...calmly, bare:false, noToy:false, noBook:true, gripR:null, bookAt:out?null:() => P.book, hR, wrapR:{ k:out ? ramp(t,2880,3100) : 1-ramp(t,1740,1940), plain:hid }, gripL:g, hL:minus(mix2(REST.toy,CHEST,k),g), ...o }); }
      else { this.things(["book"]);
        if(t<4530) M.carry(1-ramp(t,3300,4380), 1-ramp(t,3120,3700), { ...o, bookAt:null, gripL:null, hL:mix2(minus(CHEST,both),lap,ramp(t,3120,3750),-4), lowR:ramp(t,3400,4050), swing:(back?3:-3)*look(3400,3750,3850,4300) });
        else M.reach(1-ramp(t,4650,5600), 1-ramp(t,4530,4780), { ...o, hL:null, lowR:1-ramp(t,4900,5500) }); }
    });
    this.things(back?[]:["toy","book"]); set({ hL:null, hR:null, gripL:null, gripR:null, toyAt:null, bookAt:null, wrapR:null, hug:null, swap:null, swing:0, tilt:0, lowR:0, ...(back ? { bare:false, noToy:false, noBook:false } : {}) });
  },
  /* 大人站在小人身边。o：手的位置等 */
  ax:null,
  big(o={}){ act3.pose("#A",adult({gaze:-.8,...o}),this.ax||NEAR.right); },
  toA([x,y]){ return [(ROOM.bed+x*ROOM.s-(this.ax||NEAR.right))/ROOM.s, (ROOM.sitY+y*ROOM.s-ROOM.y)/ROOM.s]; },
  async bigGo(to){ const from = this.ax||NEAR.right; await act3.walk("#A",step => adult({gaze:step&&to>from?.8:-.8,step}),from,to,900); this.ax = to; this.big(); },
  set(){
    act3.drawRoom(); const w = document.createElementNS("http://www.w3.org/2000/svg","g"); w.id = "world"; w.append(...stage.childNodes); stage.append(w);
    this.view(NEAR); const t = document.createElementNS("http://www.w3.org/2000/svg","g"); t.id = "things"; $("#K").before(t); // 在小人后面：伸手去拿的时候，手在东西前面
    this.nx = this.ax = null; this.big(); this.nurse(); this.things(["toy","book"]);
    bubbleMax = 280; bubbleLift = 62;
  },
  /* 如果是单独打开某一步，先把前面的样子摆好 */
  ready(o){ if(!$("#things")){ this.s = { mood:kid.feel||"neutral", gaze:-.6, sleeve:1, ...o }; this.set(); this.kidNow(); } },

  /* 1-2. 开场：小人把玩具和书放在旁边，手空出来。护士说接下来会发生什么 */
  async opening(){
    EPOCH--; this.s = { mood:"neutral", gaze:.7, bare:false }; this.set(); this.things([]); this.kidNow(); // 接着第 3 幕最后的姿势，不重新开始
    // 从第 3 幕最后的样子开始：大人往旁边让一点，小人把东西放下
    act3.pose("#A",adult({gaze:-.8}),ROOM.right); await wait(500); await act3.walk("#A",step => adult({gaze:-.8,step}),ROOM.right,NEAR.right,800);
    await this.putAway(); await wait(200); await anim(700, k => this.kidNow({ bare:true, noToy:false, noBook:false, armDown:k, gaze:-.7*k })); this.kidNow({ sleeve:0 }); delete this.s.armDown; await wait(200); // 手臂慢慢放到身边
    await sayAll(ACT4.plan); await wait(400);
  },

  /* 3. 卷袖子 */
  async sleeve(){
    this.ready({ sleeve:0 }); this.kidNow({ gaze:-.8 }); await wait(300); // 护士站在旁边看着
    const [x,y] = nearPt(ROOM.bed+SPOT[0]*ROOM.s, ROOM.sitY+SPOT[1]*ROOM.s); add(ring("sleeve","Sleeve",x,y,62,[x-80,y-105,150,200]));
    await ask("sleeve",ACT4.sleeve); await this.roll(1); await wait(200);
  },

  /* 小人自己卷袖子：手臂收到身前，另一只手抓住袖口，一段一段往上推。to=0 是放下来 */
  async roll(to){
    const from = 1-to, N = 4, step = i => lerp(from,to,i/N), reach = k => this.kidNow({ gaze:-.7, bow:.12*k, roll:{ arm:ramp(k,0,.8), grip:ramp(k,.25,1) } });
    await anim(850, reach); await wait(150);
    for(let i=0;i<N;i++){ const a = step(i), b = step(i+1); tone(250+i*20,290+i*20,.22,.018);
      await anim(540, k => this.kidNow({ sleeve:lerp(a,b,k) }));
      if(i<N-1) await anim(300, k => this.kidNow({ roll:{ arm:1, grip:1, slip:(to?11:-8)*Math.sin(k*Math.PI) } })); } // 松一下手，再抓一把
    await wait(250); await anim(850, k => reach(1-k)); this.kidNow({ roll:null, bow:0 }); await wait(200);
  },

  /* 4. 感受：四张卡片上是小人自己的表情，没有对错 */
  async feelings(){
    this.ready({ mood:"neutral" }); this.kidNow({ mood:"neutral", gaze:-.9 }); await wait(500); await popIn(); await sayAll(ACT4.soon);
    const F = Object.keys(ACT4.feelings);
    await popCards(F.map((f,i) => card(f,ACT4.feelings[f],82+i*264,484,244,230,`<g transform="translate(0 8) scale(1.36)">${face(f)}</g>`)).join(""));
    kid.feel = await choose(F,ACT4.feel,ACT4.feelings); this.kidNow({ mood:kid.feel, gaze:0 }); const seen = popPick(F,kid.feel);
    await sayAll([[V,ACT4.felt[kid.feel]]]); await seen; await wait(400); await cardsOut(); $("#poptext").textContent = ""; // 弹框不收起，直接接着选方法
  },

  /* 5. 选方法。这里只选，第 5 幕才做 */
  async ways(){
    this.ready(); const W = Object.keys(ACT4.ways);
    if(!$("#pop")) await popIn(); await popCards(W.map((w,i) => card(w,ACT4.ways[w],138+i*317,484,290,230,WAYS[w])).join(""));
    kid.way = await choose(W,ACT4.choose,ACT4.ways); this.kidNow({ gaze:0 }); const seen = popPick(W,kid.way);
    await sayAll([[V,ACT4.picked[kid.way]]]); await seen; await wait(700); await popOut(); await wait(300);
  },

  /* 6. 擦手臂 */
  async wipe(){
    this.ready(); this.kidNow({ gaze:-.9 }); await wait(300); await this.swab(); await sayAll(ACT4.clean);
    await anim(900, k => this.kidNow({ clean:1-k })); await wait(200); // 手臂慢慢干了
  },
  async swab(){
    await this.fetch(SWAB); await wait(150); const rest = [72,-300]; await this.near(true,{ reach:rest, ...SWAB }); await wait(150);
    const on = minus(this.toN(SPOT),SWAB.tip), go = p => this.nurse({ reach:p, ...SWAB }); // 棉签头碰到手臂，沿着手臂上下轻轻擦
    await anim(1300, k => go(rest.map((v,i) => lerp(v,on[i],k)))); tone(180,210,.5,.015);
    await anim(2600, k => { const w = Math.sin(k*Math.PI*6); go([on[0]-w*5, on[1]+w*11]); this.kidNow({ clean:Math.min(1,k*2) }); });
    await anim(1000, k => go(rest.map((v,i) => lerp(on[i],v,k)))); await this.near(false,{ reach:rest, ...SWAB }); await this.putBack(SWAB); // 用过的棉签放下
  },

  /* 7. 看，或者不看。决定第 5 幕的画面 */
  async look(){
    this.ready(); this.kidNow({ gaze:-.6, clean:0 }); const L = ["look","away"], me = g => `<g transform="translate(14 292) scale(1.06)">${child({ raw:true, sit:true, bare:true, sleeve:1, mood:kid.feel||"neutral", gaze:g*1.15, turn:g })}</g>`;
    // 卡片里只露出上半身和手臂
    const pic = (id,g) => `<clipPath id="cp-${id}"><rect x="-136" y="-114" width="272" height="228" rx="24"/></clipPath><g clip-path="url(#cp-${id})">${me(g)}</g>`;
    cardsIn(card("look","Look",300,488,280,236,pic("look",-1)) + card("away","Look away",620,488,280,236,pic("away",1)));
    kid.look = await choose(L,ACT4.look); this.kidNow({ gaze:kid.look==="look" ? -1 : 1, turn:kid.look==="look" ? -.8 : .8 }); await keepOnly(L,kid.look); await wait(900); await cardsOut(); await wait(700);
  },
};
