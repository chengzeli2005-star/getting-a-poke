"use strict";
/* 第 3 幕：见到医生。诊室是一整个画面，门在左边，检查床在中间；第 4、5 幕也用这个诊室 */
const ROOM = { y:705, s:.85, door:190, bed:640, left:440, right:858, sitY:600 }; // left、right：站在小人两边的位置；sitY：坐在床上时的高度

/* 请孩子点一样东西。早点也算数，会等这句话说完再动；一直没点，过一会儿再轻轻说一次 */
async function ask(id, lines){
  let done = false; const first = sayAll(lines);
  (async () => { await first; for(;;){ await wait(9000); if(done) return; await sayAll(lines.slice(-1)); } })();
  while(await tapped()!==id);
  done = true; const r = $("#r-"+id); if(r) r.remove(); tone(380,500,.2,.04); await first; hush(); replayId++;
}
/* 从门里走出来：和进门的动作正好反过来 */
const comeOut = async (ms, who) => { $(who.g).setAttribute("opacity",0); const at0 = { ...who, from:who.to, to:who.from };
  await anim(350, k => { stepPose(at0,0); $(who.g).setAttribute("opacity",k); }); await stepIn(ms, at0); };
const stepPose = ({g,make,from:[x,y,s]}) => { $(g).setAttribute("transform",`translate(${x} ${y}) scale(${s})`); $(g).innerHTML = make(0); };

const DOC = 462; // 医生站的位置，伸手刚好够到小人
const LIGHT = sh("M-7-8H7V38Q0 46-7 38Z","#5f7079",{w:2.4})+sh("M-11-27H9L32-19V-12L9-4H-11Z","#7b8d95",{w:2.4})+`<circle cx="35" cy="-15" r="6" fill="#fff3c4" stroke="${INK}" stroke-width="2"/>`; // 看耳朵的小灯

/* 医生拿听诊器：手在身体前面时从下面捏着，伸出去时从后面捏着 */
const STETH = p => { const k = clamp((p[0]-40)/70,0,1); return [p[0]+lerp(10,-24,k), p[1]+lerp(16,6,k)]; };
const act3 = {
  drawRoom(){
    this.lap = 0;
    // 背景是提前画好的水彩图（原稿在 art-source）；门板单独一张，可以打开
    draw(`${bg("exam.jpg","world")}<g id="inside"></g>
      <g transform="translate(${ROOM.door} 0)"><g id="rdoor">${img("exam-door.png")}</g></g>
      <g id="K"></g><g id="A"></g><g id="N"></g><g id="R"></g>`);
    bubbleMax = 230;
  },
  pose(g, html, x, y=ROOM.y){ $(g).setAttribute("transform",`translate(${x} ${y}) scale(${ROOM.s})`); $(g).setAttribute("opacity",1); $(g).innerHTML = html; },
  lap:0, // 坐着时，怀里的东西放低多少：听心跳时放到腿上，露出胸口
  sitting(o={}){ this.pose("#K", child({sit:true,mood:"okay",gaze:-.6,low:this.lap,...o}), ROOM.bed, ROOM.sitY); },
  lower(on,o){ const to = on?34:0, from = this.lap; return anim(600, k => { this.lap = lerp(from,to,k); this.sitting(o); }); },
  door(open){ tone(open?300:380,open?380:300,.3,.03); return anim(700, k => { const q = open ? k : 1-k; $("#rdoor").setAttribute("transform",`translate(${-90*q} 0) scale(${1-.84*q} 1)`); }); },
  spot(g, make){ return { g, make, from:[ROOM.door,ROOM.y,ROOM.s], to:[ROOM.door,578,.64] }; }, // 门前 → 门里
  walk(g, make, from, to, ms){ return anim(ms, k => walker($(g),make,ROOM.y,ROOM.s)(from,to,k)); },
  /* 走到门口，开门，走出去，关门 */
  async leave(g, make, from){ await this.walk(g,make,from,ROOM.door,1700); await this.door(true); await stepIn(1300,this.spot(g,make)); await fadeOut(600,g); $(g).innerHTML = ""; await this.door(false); },

  /* 1. 进诊室：三个人一个接一个从门里走进来 */
  async enter(){
    await fadeAway("exam.jpg"); this.drawRoom(); fadeBack(); $("#rdoor").setAttribute("transform","translate(-90 0) scale(.16 1)");
    const nurse = step => adult({look:"nurse",gaze:.8,folder:true,step}), kidM = step => child({mood:"okay",gaze:.8,step}), big = step => adult({gaze:.8,step});
    // 前一个人走开了，后一个人才出来，不会挤在一起
    const come = async (g,make,to,ms,late) => { await wait(late); await comeOut(1000,this.spot(g,make)); await this.walk(g,make,ROOM.door,to,ms); };
    await wait(300);
    await Promise.all([come("#N",nurse,700,2500,0), come("#K",kidM,500,1700,2700), come("#A",big,300,900,5200)]); // 护士带路，然后是小人，最后是大人
    await this.door(false); await wait(200); this.pose("#N",adult({look:"nurse",gaze:-.8,folder:true}),700); bubbleSide = { nurse:"left" }; await sayAll(ACT3.enter); await wait(300);
    // 三个人一起走到身高尺前面就停下，谁也不越过尺子
    await Promise.all([this.walk("#N",nurse,700,790,1500), this.walk("#K",kidM,500,590,1500), this.walk("#A",big,300,390,1500)]); await wait(300);
  },

  /* 小凳子和旁边的小桌子。Y、S：地面和人的大小；SEAT：凳子的位置；UP：坐着时脚离地多高 */
  LOW:{ Y:668, S:1.05, SEAT:722, UP:24, VIEW:[-8,164,ROOM.s/1.05] }, mine:{}, // VIEW：整个画面缩到和诊室一样大（往右、往下、缩放），小人不会忽大忽小
  atStool(o){ const { Y,S,SEAT,UP } = this.LOW, K = $("#K"); Object.assign(this.mine,o); K.setAttribute("transform",`translate(${SEAT} ${Y-UP}) scale(${S})`); K.innerHTML = child({mood:"okay",sit:true,...this.mine}); },
  /* 玩具和书在桌上的位置（小人自己的坐标）：玩具在后面，书在前面，手臂都够得到 */
  tops(){ const { Y,S,SEAT,UP } = this.LOW, to = (x,y,h) => [(x-SEAT)/S,(y-(Y-UP))/S-h]; return { toy:to(566,480,sizeOf("toy").h), book:to(613,486,58*BOOK_S) }; },
  onTable(L){ const { Y,S,SEAT,UP } = this.LOW, P = this.tops(); $("#things").innerHTML = ["toy","book"].filter(id => L.includes(id)).map(id => at(SEAT+P[id][0]*S, Y-UP+P[id][1]*S, (id==="toy"?TOY_S:BOOK_S)*S, id==="toy"?TOYS[kid.toy]||"":BOOKS[kid.book]||"")).join(""); },
  /* 把玩具和书放到小桌子上，和第 4 幕放到床上是同一个姿势，换成左手：手移到外侧搂住，手臂在后面，带过去放稳，再从后面抽回来。
     先放玩具，右手一直拿着书；左手回来搂住书以后，右手才松开。back：倒过来，从桌上拿起来抱好 */
  async tidy(back){
    const P = this.tops(), CT = [-4,CHEST[1]], CB = [2,-158], eT = outer("toy",-1), eB = outer("book",-1), g0 = grab("toy",-1,0), two = grab("book",1,TWO), ALL = 5880, lapL = [-34,-116], lapR = [34,-116];
    const way = (C,p) => [C,[lerp(C[0],p[0],.33),lerp(C[1],p[1],.35)-6],[lerp(C[0],p[0],.68),lerp(C[1],p[1],.75)-12],p], wayT = way(CT,P.toy), wayB = way(CB,P.book), HT = plus(P.toy,eT), HB = plus(P.book,eB), homeT = [HT,[HT[0]+42,HT[1]+12],[-84,-134],plus(CB,eB)], homeB = [HB,[HB[0]+36,HB[1]+12],[-68,-126],lapL];
    const set = o => this.atStool({ bare:false, noToy:false, noBook:false, swap:null, toyPin:null, toyAt:null, bookAt:null, hL:null, hR:null, gripL:null, gripR:null, wrapL:null, swing:0, ...o });
    await along(ALL, T0 => { const T = back ? ALL-T0 : T0, t = T-180, look = (a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));
      const lean = look(650,1650,1950,2800), book = (c,g) => ({ gripR:g, hR:minus(plus(c,[-25*lean,2*lean]),g), swing:-5*lean }); // book：身体歪过去的时候，胸前的书跟着一起歪，不会从手臂里穿出来
      const o = { gaze:-.8*(back ? Math.max(look(700,1300,2450,2950), look(3300,3800,5380,5700)) : Math.max(look(150,650,2050,2650), look(3300,3800,4950,5550))), tilt:-Math.max(6*lean, 3*look(3550,4350,4800,5500)), lowL:Math.max(look(700,1350,2050,2650), look(3400,4050,4900,5500)) };
      if(t<520){ const c = mix2(REST.toy,CT,ramp(T,60,620)); this.onTable([]); set({ toyPin:c, hL:mix2(minus(c,g0),plus(c,eT),ramp(T,40,660),-5), wrapL:{ k:ramp(T,330,640), over:true, plain:true }, ...o }); }
      else if(t<1740){ this.onTable([]); set({ gripL:minus([0,0],eT), hL:plus(through(wayT,ramp(t,540,1620)),eT), wrapL:{ k:1 }, ...book(REST.book,grab("book",1,0)), ...o }); } // 玩具固定在手里，跟着手走
      else if(t<3120){ // 手松开，从玩具后面抽回来，搂住书的外侧；书也挪到中间来
        const k = ramp(t,2250,2950), g = grab("book",1,TWO*k), hL = through(homeT,ramp(t,1780,2920)), out = hL[0]>P.toy[0]+56; this.onTable(out?["toy"]:[]);
        set({ noToy:true, toyAt:out?null:P.toy, hL, wrapL:{ k:out ? ramp(t,2880,3100) : 1-ramp(t,1740,1940), plain:hL[0]<P.toy[0] }, ...book(mix2(REST.book,CB,k),g), ...o }); }
      else if(t<4530){ this.onTable(["toy"]); set({ noToy:true, swap:"book", gripL:minus([0,0],eB), hL:plus(through(wayB,ramp(t,3300,4380)),eB), wrapL:{ k:1 }, hR:mix2(minus(CB,two),lapR,ramp(t,3120,3750),-4), ...o }); }
      else { const hL = through(homeB,ramp(t,4600,5600)), out = hL[0]>P.book[0]+48; this.onTable(out?["toy","book"]:["toy"]); set({ noToy:true, noBook:true, bookAt:out?null:() => P.book, hL, hR:lapR, wrapL:{ k:1-ramp(t,4530,4740), plain:hL[0]<P.book[0] }, ...o }); }
    });
    this.onTable(back?[]:["toy","book"]); set({ gaze:0, tilt:0, lowL:0, ...(back ? {} : { noToy:true, noBook:true }) });
  },

  /* 2. 量身高。从左到右：大人、靠墙的小桌子、小凳子、护士、尺子。整段都在一个画面里，人和诊室里一样大，画面不移动。护士站在尺子左边，不越过尺子 */
  async height(){
    const { Y, S, SEAT, UP, VIEW:[VX,VY,VZ] } = this.LOW, RULER = 1100, BESIDE = 884, BIG = 405, TOP = Y-375*S, seen = (x,y) => [VX+x*VZ,VY+y*VZ]; // BESIDE：护士站的位置；seen：换算成画面上的位置；UP：坐着时脚离地多高；TOP：站着时头顶的高度
    await fadeAway("corner.jpg"); const color = SHOES[kid.shoes||(kid.shoes="red")];
    draw(`${bg("corner.jpg","",{ at:this.LOW.VIEW, mirror:400 })}<g id="world" transform="translate(${VX} ${VY}) scale(${VZ})">
      <g id="A"></g><g id="N"></g><g id="things"></g><g id="K"></g><g id="board">${sh("M1085-46H1115V-14H1085Z","#a84a37",{w:2.6})}${sh("M1020-22H1180V0H1020Z","#d9634c")}</g><g id="shoes"></g></g>`);
    bubbleMax = 210; bubbleSide = { nurse:"left" };
    const board = y => $("#board").setAttribute("transform",`translate(0 ${y})`), K = $("#K");
    const me = (x,up,o={}) => { K.setAttribute("transform",`translate(${x} ${Y-up}) scale(${S})`); K.innerHTML = child({mood:"okay",...o}); };
    board(150);
    const wn = walker($("#N"), step => adult({look:"nurse",gaze:.8,folder:true,step}), Y, S), wa = walker($("#A"), step => adult({gaze:.8,step}), Y, S), wk = walker(K, step => child({mood:"okay",gaze:.8,step}), Y, S);
    fadeBack(); await anim(4300, k => { wn(-60,BESIDE,k); wk(-265,SEAT,k); wa(-540,BIG,k); }); // 接着上一个画面，从左边走过来：护士带路
    $("#N").innerHTML = adult({look:"nurse",folder:true,gaze:-.7});
    // 坐到小凳子上，把玩具和书放到旁边的小桌子上
    await wait(250); await sitDown(({sit,dip,y}) => me(SEAT,UP*y,{sit,dip,gaze:-.5})); await wait(250);
    const hands = o => me(SEAT,UP,{sit:true,bare:true,play:true,gaze:-.3,...o});
    this.mine = {}; await this.tidy(); hands(); await wait(300);

    // 一只一只来：脚抬起来，鞋子离开脚，放到凳子前面的地上。穿的时候反过来
    const on = [1,1], floor = [0,0], foot = i => SEAT+(i?27:-27)*S, shoes = () => { $("#shoes").innerHTML = [0,1].map(i => on[i] ? "" : at(foot(i)+floor[i].dx, floor[i].y, S*.96, shoe(color,i?.74:-.74))).join(""); };
    const DOWN = Y+40, oneShoe = async (i,off) => {
      const lift = v => i ? [0,v] : [v,0], put = k => { floor[i] = { dx:(i?14:-14)*k, y:lerp(Y-UP-(44+2+DANGLE)*S,DOWN,k) }; shoes(); }, H = i?"hR":"hL", d = i?1:-1, rest = [d*30,-118], at1 = [d*36,-80], down = k => [d*(36+8*k),-80+30*Math.min(1,k*1.4)];
      // 弯腰，把脚抬起来，手抓住鞋子；鞋子跟着手走
      const pose = (k,h) => hands({ shoesOn:on, lift:lift(44*k), bow:k, [H]:h }), bend = back => anim(550, k => { const q = back?1-k:k; pose(q, mix2(rest,at1,q)); });
      if(off){ await bend(); await wait(120); on[i] = 0; put(0); await anim(750, k => { put(k); pose(1,down(k)); }); tone(200,150,.1,.03); await anim(500, k => pose(1-k, mix2(down(1),rest,k))); }
      else { await anim(500, k => pose(k, mix2(rest,down(1),k))); await anim(750, k => { put(1-k); pose(1,down(1-k)); }); on[i] = 1; shoes(); tone(200,240,.1,.03); await wait(150); await bend(true); }
      await wait(200); };
    const shoeRing = y => { const [x,cy] = seen(SEAT,y), [ax,ay] = seen(SEAT-120,Y-160); add(ring("shoes","Shoes",x,cy,66,[ax,ay,240*VZ,290*VZ])); };
    shoeRing(Y-34); await ask("shoes",ACT3.shoes); await oneShoe(0,true); await oneShoe(1,true); await wait(300);

    // 护士：站在尺子旁边，伸手拉横板。手只是平平地搭着，不张开手指
    const nurseStand = () => { $("#N").innerHTML = adult({look:"nurse",folder:true,gaze:.8}); }, handY = y => (y-10-Y)/S, nurseArm = y => { $("#N").innerHTML = adult({look:"nurse",folder:true,gaze:.8,reach:[(RULER-74-BESIDE)/S,y],fist:true}); };
    // 光着脚走到尺子前面，背靠着尺子站好
    const walkBare = (from,to,ms,g) => anim(ms, k => { const n = Math.max(2,Math.round(Math.abs(to-from)/115)); me(lerp(from,to,k),0,{bare:true,shoesOn:on,gaze:k<1?g:0,step:k>0&&k<1?k*n*Math.PI+.001:0}); });
    await standUp(({sit,dip,y}) => me(SEAT,UP*y,{bare:true,shoesOn:on,sit,dip,gaze:.6})); await wait(400); nurseStand();
    await walkBare(SEAT,RULER,2600,.8); await wait(300);
    { const [x,y] = seen(RULER,150), [ax,ay] = seen(RULER-120,60); add(ring("ruler","Ruler",x,y,68,[ax,ay,240*VZ,650*VZ])); } await ask("ruler",ACT3.ruler);
    await anim(700, k => nurseArm(lerp(-250,handY(150),k))); await anim(2600, k => { const y = lerp(150,TOP,k); board(y); nurseArm(handY(y)); }); tone(260,230,.18,.03); await wait(900); // 轻轻碰到头顶，停一下
    await anim(1200, k => { const y = lerp(TOP,150,k); board(y); nurseArm(handY(y)); }); await anim(600, k => nurseArm(lerp(handY(150),-250,k))); me(RULER,0,{bare:true,shoesOn:on,gaze:-.7});
    // 护士把身高记在本子上
    const pen = `<path d="M-2 4-18-22" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`, write = (x,y) => { $("#N").innerHTML = adult({look:"nurse",folder:true,gaze:-.1,hR:[x,y],itemR:pen}); }; await anim(500, k => write(lerp(70,2,k),lerp(-250,-296,k))); await anim(1300, k => write(2+16*Math.abs(Math.sin(k*Math.PI*3)), -296+18*k)); nurseStand(); await sayAll(ACT3.measured);

    // 走回小凳子，自己把鞋子穿上，再拿好玩具和书
    await wait(600); wait(900).then(() => { $("#N").innerHTML = adult({look:"nurse",folder:true,gaze:-.7}); }); await walkBare(RULER,SEAT,2600,-.8); await wait(300); await sitDown(({sit,dip,y}) => me(SEAT,UP*y,{bare:true,shoesOn:on,sit,dip,gaze:.3})); hands({shoesOn:on});
    shoeRing(Y+16); await ask("shoes",ACT3.shoesOn); await oneShoe(0,false); await oneShoe(1,false);
    this.mine = {}; await this.tidy(true); me(SEAT,UP,{sit:true,gaze:.6}); await wait(300);
    await standUp(({sit,dip,y}) => me(SEAT,UP*y,{sit,dip,gaze:.6})); await wait(600);
  },

  /* 3. 坐上检查床，护士先离开 */
  async table(){
    await fadeAway("exam.jpg"); this.drawRoom(); fadeBack(); const nurse = step => adult({look:"nurse",folder:true,gaze:step?-.8:.8,step}), K = $("#K");
    this.pose("#N",nurse(0),330); this.pose("#K",child({mood:"okay",gaze:-.6}),500,712); this.pose("#A",adult({gaze:-.8}),ROOM.right);
    await wait(500); add(ring("bed","Exam table",ROOM.bed+80,510,74,[450,440,380,270])); await ask("bed",ACT3.table);
    const walk = walker(K, step => child({mood:"okay",gaze:.8,step}), 712, ROOM.s);
    await anim(900, k => walk(500,ROOM.bed,k));
    // 面朝床，踩上小台阶；转过身来，再坐下
    const up = (o,y) => this.pose("#K",child({mood:"okay",gaze:0,...o}),ROOM.bed,y); up({back:true},712); await wait(500);
    await anim(900, k => up({back:true,step:k<1?k*2*Math.PI+.001:0},lerp(712,668,k))); await wait(200); up({},668); await wait(650);
    await sitDown(({sit,dip,y}) => up({sit,dip},lerp(668,ROOM.sitY,y)));
    this.sitting(); await wait(500); bubbleSide = { nurse:"left" }; bubbleMax = 180; await sayAll(ACT3.soon); await wait(300);
    await this.leave("#N",nurse,330); this.sitting({gaze:.7}); await wait(900);
  },

  /* 从这里往后，如果是单独打开某一步，先把人摆好 */
  ready(){ if(!$("#rdoor") || !$("#K").innerHTML || !$("#A").innerHTML){ this.drawRoom(); this.pose("#A",adult({gaze:-.8}),ROOM.right); this.sitting(); } bubbleSide = { doctor:"left", nurse:"left" }; bubbleMax = 180; },
  doctor(o={}){ return step => adult({look:"doctor",gaze:.8,...o,step}); },

  /* 4. 医生敲门进来，打招呼 */
  async hello(){
    this.ready();
    for(let i=0;i<3;i++){ tone(190,130,.09,.09); const g = add(`<g fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"><path d="M${ROOM.door+108} 300Q${ROOM.door+124} 318 ${ROOM.door+108} 336"/><path d="M${ROOM.door+126} 288Q${ROOM.door+150} 318 ${ROOM.door+126} 348"/></g>`); if(i===0) this.sitting({gaze:-.9}); await wait(170); g.remove(); await wait(210); }
    await wait(400); await this.door(true); await comeOut(1200,this.spot("#R",this.doctor())); this.door(false);
    await this.walk("#R",this.doctor(),ROOM.door,DOC,1500);
    let waved = false; add(ring("hand","Wave",ROOM.bed+58,478,56,[ROOM.bed-90,280,180,320]));
    (async () => { while(await tapped()!=="hand"); waved = true; $("#r-hand").remove(); tone(420,560,.2,.04); await waveHello(wave => this.sitting({gaze:-.8,wave})); this.sitting({gaze:-.8}); waved = "done"; })();
    await sayAll(ACT3.hello); for(let i=0; i<40 && !waved; i++) await wait(100); // 等一等，不挥手也会继续
    while(waved===true) await wait(100);
    tapRes = null; const r = $("#r-hand"); if(r) r.remove(); await wait(300);
  },

  /* 5. 听心跳。chest：听诊器贴在小人胸口的哪里（从医生那边看） */
  chest(){ return [(ROOM.bed+14*ROOM.s-DOC)/ROOM.s, (ROOM.sitY-190*ROOM.s-ROOM.y)/ROOM.s]; },
  async heart(){
    this.ready(); if(!$("#R").innerHTML) this.pose("#R",this.doctor()(0),DOC);
    const X = DOC, S = ROOM.s, spot = this.chest(), rest = [30,-330], hold = p => this.pose("#R",this.doctor({reach:STETH(p),steth:p})(0),X);
    await anim(700, k => hold([lerp(64,rest[0],k),lerp(-240,rest[1],k)])); // 医生把听诊器拿在手里
    add(ring("steth","Stethoscope",X+rest[0]*S,ROOM.y+rest[1]*S,58,[X-90,190,210,500])); await ask("steth",ACT3.listen);
    await this.lower(true,{gaze:-.3}); await wait(150); await anim(1500, k => hold([lerp(rest[0],spot[0],k),lerp(rest[1],spot[1],k)])); await wait(400);
    // 心跳：很轻的两下一组，胸口的小爱心跟着变大一点，不闪
    const h = add(sh("M0 26C-44-4-24-32 0-12C24-32 44-4 0 26Z","#e58a72")); h.setAttribute("pointer-events","none"); const HX = ROOM.bed+100, HY = 330;
    const size = s => h.setAttribute("transform",`translate(${HX} ${HY}) scale(${s})`); size(1); let beating = true; await anim(400, k => h.setAttribute("opacity",k));
    const beats = (async () => { while(beating){ tone(120,72,.13,.12); await anim(170, k => size(1+.2*Math.sin(k*Math.PI))); await wait(90); tone(105,64,.13,.08); await anim(170, k => size(1+.12*Math.sin(k*Math.PI))); await wait(560); } })();
    await wait(2200); await sayAll(ACT3.heard); await wait(1500); beating = false; await beats;
    await anim(400, k => h.setAttribute("opacity",1-k)); h.remove();
  },

  /* 听呼吸：吸气、吐气。听诊器还在胸前，换一个地方 */
  async breathe(){
    this.ready(); if(!this.lap){ this.lap = 34; this.sitting(); } const X = DOC, S = ROOM.s, A = this.chest(), B = [A[0]-24,A[1]-3], hold = p => this.pose("#R",this.doctor({reach:STETH(p),steth:p})(0),X);
    await anim(500, k => hold([lerp(A[0],B[0],k),lerp(A[1],B[1],k)]));
    add(ring("breath","Breathe",ROOM.bed,ROOM.sitY-140,70,[ROOM.bed-90,ROOM.sitY-330,180,340])); await ask("breath",ACT3.breathe);
    const puff = v => { this.sitting({gaze:0,mood:v<0?"blow":"okay"}); const g = 1+.05*Math.abs(v); $("#K").setAttribute("transform",`translate(${ROOM.bed} ${ROOM.sitY}) scale(${ROOM.s*(1+.02*Math.abs(v))} ${ROOM.s*g})`); };
    for(let i=0;i<2;i++){
      const a = i ? null : sayAll(ACT3.breatheIn); await anim(1900, k => puff(k)); if(a) await a; await wait(200);
      const b = i ? null : sayAll(ACT3.breatheOut), air = add(`${ln("M0 0Q16-9 32 0T64 0M6 20Q20 12 34 20T62 20",10,"#7fb0bd",.75)}${ln("M0 0Q16-9 32 0T64 0M6 20Q20 12 34 20T62 20",5.5,"#fff",1)}`); air.setAttribute("pointer-events","none");
      await anim(2300, k => { puff(-(1-k)-.001); air.setAttribute("transform",`translate(${ROOM.bed+62+36*k} ${ROOM.sitY-245})`); air.setAttribute("opacity",Math.sin(k*Math.PI)); }); air.remove(); if(b) await b; this.sitting({gaze:0}); await wait(350);
    }
    this.sitting(); await anim(1100, k => hold([lerp(B[0],0,k),lerp(B[1],-306,k)])); this.pose("#R",this.doctor()(0),X); await this.lower(false); await wait(300);
  },

  /* 看耳朵和嘴巴：医生手里拿着小灯。先说，再碰 */
  tool(p, o={}){ this.pose("#R",this.doctor({reach:p,hold:LIGHT,behind:true,...o})(0),DOC); },
  /* 小灯从白大褂的口袋里拿出来，用完放回去 */
  /* 手先到口袋上面，伸进口袋，停一下，拿着小灯从口袋里提出来，再举到身前。放回去正好反过来。小灯和手都是一点一点从口袋口露出来的 */
  async pocket(out, p){ const X = DOC, IN = [37,-218], TOP = [41,-264], UP = [50,-306], rest = [72,-236], bare = (q,inPocket) => this.pose("#R",this.doctor({ hR:q, gaze:.2, inPocket })(0),X), lit = (q,inPocket,gaze) => this.tool(q,{ inPocket, gaze });
    const steps = [[520, k => bare(mix2(rest,TOP,k,14))], [380, k => bare(mix2(TOP,IN,k),true)], [620, k => lit(mix2(IN,UP,k),true,.2)], [620, k => lit(mix2(UP,p,k),false,lerp(.2,.8,k))]];
    for(const [i,[ms,f]] of (out?steps:[...steps].reverse()).entries()){ await anim(ms, k => f(out?k:1-k)); if(i===1) await wait(220); }
    if(!out) this.pose("#R",this.doctor()(0),X); },
  earAt(){ return [(ROOM.bed-66*ROOM.s-DOC)/ROOM.s-45, (ROOM.sitY-289*ROOM.s-ROOM.y)/ROOM.s+35]; }, // 手在这里时，小灯的头刚好到耳朵边上
  async ear(){
    this.ready(); const X = DOC, S = ROOM.s, rest = [80,-330], E = this.earAt();
    await this.pocket(true,rest);
    add(ring("light","Little light",X+(rest[0]+20)*S,ROOM.y+(rest[1]-10)*S,58,[X-90,190,215,500])); await ask("light",ACT3.ear);
    this.sitting({gaze:0}); await anim(1500, k => this.tool([lerp(rest[0],E[0],k),lerp(rest[1],E[1],k)])); tone(300,330,.15,.02); await wait(1600);
    await sayAll(ACT3.earDone); await anim(1000, k => this.tool([lerp(E[0],rest[0],k),lerp(E[1],rest[1],k)])); this.sitting(); await wait(300);
  },
  async mouth(){
    this.ready(); const rest = [80,-330], near = [82,-372]; this.tool(rest);
    add(ring("open","Open your mouth",ROOM.bed,ROOM.sitY-280*ROOM.s,62,[ROOM.bed-90,ROOM.sitY-330,180,340])); await ask("open",ACT3.mouth);
    this.sitting({gaze:-.2,mood:"ahh"}); tone(330,320,1.4,.03); await anim(900, k => this.tool([lerp(rest[0],near[0],k),lerp(rest[1],near[1],k)])); await wait(1700);
    this.sitting({gaze:-.6}); await sayAll(ACT3.mouthDone);
    await this.pocket(false,near); await wait(300);
  },

  /* 最后：医生离开，护士回来 */
  async handover(){
    this.ready(); const X = DOC; if(!$("#R").innerHTML) this.pose("#R",this.doctor()(0),X);
    await sayAll(ACT3.done.slice(0,1)); this.sitting({mood:"neutral",gaze:-.6}); await sayAll(ACT3.done.slice(1));
    await waveHello(wave => this.pose("#R",this.doctor({wave})(0),X)); // 挥挥手
    await this.leave("#R",this.doctor({gaze:-.8}),X);
    // 只剩孩子和大人，安静地等几秒：互相看一看，再看看门
    await wait(900); this.sitting({mood:"neutral",gaze:.8}); await wait(1600); this.sitting({mood:"okay",gaze:.8}); await wait(1500); this.sitting({mood:"neutral",gaze:-.8}); await wait(1000);
    const nurse = step => adult({look:"nurse",gaze:.8,step});
    await this.door(true); await comeOut(1200,this.spot("#N",nurse)); this.door(false); await this.walk("#N",nurse,ROOM.door,ROOM.left-20,1500);
    await sayAll(ACT3.back); await wait(300);
  },
};
