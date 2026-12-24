"use strict";
/* 第 1 幕：出发 */
const PAIR = { adult:[120,705], child:[305,715] };
const pair = mood => `<ellipse id="zone" cx="305" cy="552" rx="150" ry="222" opacity="0" fill="#fffaf0" fill-opacity=".75" stroke="#2f7f79" stroke-width="8" stroke-dasharray=".1 24" stroke-linecap="round"/><g transform="translate(${PAIR.adult})">${adult({gaze:.8})}</g><g id="kid" transform="translate(${PAIR.child})">${child({mood,gaze:.8})}</g>`;


const act1 = {
  /* 1. 开场：大人站在小人身边 */
  livingRoom(people){ draw(`${bg("home.jpg")}<g id="sofa"></g>${people}`); }, // 背景是一张画好的图
  async opening(){
    this.livingRoom(`<g transform="translate(660 714)">${child({gaze:-.8})}</g><g transform="translate(430 706)">${adult({gaze:.8})}</g>`);
    await wait(700); await sayAll(ACT1.opening); await wait(300);
  },

  /* 2. 换衣服：想换几次都可以 */
  async dress(){
    const rows = [["shirt","sun","stripe","heart"],["pants","blue","gray","brown"],["shoes","red","teal","purple"]], art = { shirt:shirtArt, pants:pantsArt, shoes:shoesArt }; await fadeAway("closet.jpg");
    draw(`${bg("closet.jpg")}${pair("neutral")}`
      + rows.map(([k,...ids],r)=>ids.map((id,i)=>card(`${k}-${id}`,`${id} ${k}`,536+i*208,50+r*217,198,200,`<g transform="scale(${r<1?.88:r<2?1.1:1})">${art[k](id)}</g>`,"onshelf stay")).join("")).join(""));
    fadeBack(); await this.pick(rows.map(r=>r[0]), ACT1.dress, ACT1.dressed);
  },

  /* 3. 选玩具和书 */
  async pack(){
    // 一个一层的矮柜：书在柜子里，玩具站在柜子上面。foot：东西的底边落在哪里；h：能点的高度；s：大小；FOOT：每样东西自己的底边
    const FOOT = { bear:74, bunny:75, dino:75, blocks:70, car:56, plane:56, moon:60, boat:60, cat:60 };
    const row = (k,set,x,w,foot,h,s) => Object.keys(set).map((id,i) => card(`${k}-${id}`,`${id} ${k}`,x+i*w+2,foot+9-h,w-4,h,
      `<g transform="translate(${id==="dino"?-10:0} ${h/2-9-FOOT[id]*s}) scale(${s})">${set[id]}</g>`,"onshelf")).join("");
    await fadeAway("shelf.jpg"); draw(`${bg("shelf.jpg")}${pair("okay")}${row("toy",TOYS,508,112,466,160,.78)}${row("book",BOOKS,528,210,684,176,1.2)}`);
    fadeBack(); await this.pick(["toy","book"], ACT1.pack, null);
  },

  /* 拖到小人身上，或者点一下，就穿上或拿起来。
     每一类都选了以后：有 done 台词的，说完自动往下走；没有的，出现箭头 */
  async pick(kinds, first, done){
    bubbleMax = 226; dropZone = { x:20, y:230, w:480, h:520 }; sayAll(first);
    const [KX,KY] = PAIR.child, POSE = { mood:"okay", gaze:.8 }, scene = EPOCH, want = {}, full = () => kinds.every(x => want[x] || (kid[x] && kid[x]!=="pajama")), wearable = k => k!=="toy" && k!=="book"; // want：选了、但可能还在路上的衣服
    /* 穿上：先把旧的样子做成贴纸盖住，下面换成新的，再让旧的样子和飞来的衣服很快淡掉，所以不会突然跳一下 */
    const fade = (e,ms,late) => e.animate([{ opacity:1 },{ opacity:0 }],{ duration:ms, delay:late, fill:"forwards" }).finished.then(() => e.remove(), () => {});
    const wear = (g,k,late=0) => { const K = $("#kid"); if(!K) return g && g.remove();
      if(wearable(k)){ const c = K.cloneNode(true); for(const e of [c,...c.querySelectorAll("[id]:not(clipPath),[data-rig]")]){ e.removeAttribute("id"); e.removeAttribute("data-rig"); } const old = lift(c.outerHTML.replace(/(id="|url\(#)w(\w+)/g,"$1x$2"),[KX-130,KY-400,260,425]); dye(old); if(g) g.before(old); fade(old,130,late); }
      if(want[k]) kid[k] = want[k]; K.innerHTML = child(POSE); if(g) fade(g,160,late+70); };
    /* 玩具和书：手先抬起来张开一点，东西从手的后面滑进怀里，手同时合上。
       air：正在飞的贴纸；hands：盖在最上面的前臂和手，跟着小人一起动。停稳了才换成小人身上画的，这时两边完全一样，看不出来 */
    const air = {}, layer = {}, KBOX = [KX-130,KY-400,260,425], flying = () => Object.keys(air).length>0, body = () => { $("#kid").innerHTML = child(flying() ? { ...POSE, still:true } : POSE); };
    const cover = () => { ["arm","keep","hands"].forEach(over => { let e = layer[over]; if(!flying()){ if(e) e.remove(); delete layer[over]; return; }
      const h = child({ ...POSE, over }); if(e) e.querySelector("g").innerHTML = h; else layer[over] = lift(`<g transform="translate(${KX} ${KY})">${h}</g>`,KBOX); });
      if(flying()) (air.toy ? ["hands","keep"] : ["keep","hands"]).forEach(n => $("#veil").before(layer[n])); }; // 右手总在左手前面，和平时一样
    const hold = (k,id,g,ms) => { air[k] = g; kid.fly = { ...kid.fly, [k]:1 }; const mine = () => air[k]===g && EPOCH===scene && kid.fly; cover(); (k==="book" && air.toy ? air.toy : air.toy || k==="toy" ? layer.hands : layer.keep).before(g); body();
      wait(ms-170).then(() => { if(mine()) kid.fly[k] = 0; });
      wait(ms+190).then(() => { if(!mine()) return; delete air[k]; delete kid.fly[k]; body(); cover(); g.remove(); }); };
    const letGo = k => { if(air[k]){ fade(air[k],120,0); delete air[k]; } else if(kid[k]) fade(lift(`<g transform="translate(${TO(k).slice(0,2)}) scale(${TO(k)[2]})">${(k==="toy"?TOYS:BOOKS)[kid[k]]}</g>`,KBOX),120,0); }; // 换一个：原来那个先淡掉
    // 东西飞到哪里、飞到时多大：和穿在身上的位置、大小一样
    const TO = k => !wearable(k) ? [KX+restAt(k,POSE.gaze)[0],KY+restAt(k,POSE.gaze)[1],k==="toy"?TOY_S:BOOK_S] : { shirt:[KX,KY-170,1], pants:[KX,KY-79,.8], shoes:[KX+2,KY-27,.6] }[k];
    const choose = t => { const [k,id] = t.split("-"), here = dragged ? dropped : [0,0]; tone(380,500,.2,.04); want[k] = id; const same = !wearable(k) && kid[k]===id; if(!wearable(k) && !same){ letGo(k); kid[k] = id; }
      document.querySelectorAll(`[id^="c-${k}-"]`).forEach(e => e.classList.toggle("on", e.id===`c-${t}`)); if(same) return; // 已经抱着了
      // 从架子上（或者松手的地方）移过去，轻轻落到身上。远一点的多用一点点时间
      const src = $(`#c-${t}`).lastElementChild, [mx,my] = src.getAttribute("transform").match(/-?[\d.]+/g).map(Number), own = src.firstElementChild.getAttribute("transform")||"", s0 = +(own.match(/scale\(([\d.]+)/)||[,1])[1], [ox,oy] = (own.match(/translate\(([-\d. ]+)/)||[,"0 0"])[1].split(" ").map(Number);
      const [tx,ty,z] = TO(k), end = z/s0, x = tx-ox*end-mx, y = ty-oy*end-my, far = Math.hypot(x-here[0],y-here[1]), up = wearable(k) ? 0 : 1, ms = clamp(240+far*.25,up?340:260,up?460:440), g = lift(src.outerHTML,[mx-115,my-115,230,230],mx,my);
      g.animate([...Array(9)].map((_,i) => { const q = i/8, e = 1-(1-q)**2.2; return { transform:g.to(lerp(here[0],x,e), lerp(here[1],y,e)-Math.min(30,far*.08)*Math.sin(q*Math.PI), lerp(1,end,e)) }; }),{ duration:ms, fill:"forwards" });
      if(up) return hold(k,id,g,ms);
      wait(ms-60).then(() => want[k]===id ? wear(g,k,60) : fade(g,120,0)); }; // 途中又选了别的，这件就不穿了
    while(!full()) choose(await tapped());
    if(done){
      let over = false; (async () => { while(!over){ const t = await tapped(); if(!over) choose(t); } })(); // 说话的时候还可以换
      await wait(500); await sayAll(done); await wait(900); over = true; Object.assign(kid,want); return;
    }
    add(arrow(446,652,54));
    for(;;){ const t = await tapped(); if(t==="next"){ tone(420,520); hush(); replayId++; Object.assign(kid,want); return; } choose(t); }
  },

  /* 街道、房子、诊所和车。第 1 幕往右开，第 6 幕回家往左开（show 的 back） */
  street(){
    const CX = 880, DRIVE = 1420;
    // 自己家的门、诊所的玻璃门会动，所以单独画；其他都在图片里
    const door = sh("M25-225H145V0H25Z","#5b9893",{in:ln("M42-206H128V-128H42ZM42-106H128V-18H42Z",3,INK,.3)})+`<circle cx="128" cy="-114" r="7" fill="#f3c95c" stroke="${INK}" stroke-width="2"/>`;
    const glass = d => `<g id="cd${d}">${sh(`M${d<0?-80:0}-285H${d<0?0:80}V0H${d<0?-80:0}Z`,"#7fbcb5",{w:2.4})}${sh(`M${d<0?-70:10}-274H${d<0?-10:70}V-12H${d<0?-70:10}Z`,"#d3e8ee",{w:2,in:ln(`M${d*40-14}-60L${d*40+16}-210`,12,"#fff",.4)})}${ln(`M${d*16}-152V-108`,7,INK,.85)}</g>`;
    // 车从左往右平着开。远处的山和小房子动得很慢，云不动。最前面的草地和路一起动
    draw(`${bg("sky.jpg")}${bg("far.webp","L1")}${bg("hills.webp","L2")}${bg("street.webp","world")}
      <g id="world"><g transform="translate(300 576)"><g id="door">${door}</g></g><svg x="2700" y="200" width="240" height="400" viewBox="2700 200 240 400"><clipPath id="gate"><path d="M2724 235H2916V576H2724Z"/></clipPath><g clip-path="url(#gate)"><g transform="translate(2820 576) scale(1.2)">${glass(-1)}${glass(1)}</g></g></svg>
        <clipPath id="curb"><rect x="-1500" y="-600" width="7000" height="1230"/></clipPath><g clip-path="url(#curb)"><g id="walkA" opacity="0"></g><g id="walkC" opacity="0"></g></g></g>${bg("verge.webp","world",{ fore:true })}`);
    const car = () => { const chairBack = (x,w) => sh(hand4(x,-236,w,110,22),"#8a94a8",{w:2.4}), belt = d => ln(d,6,"#4a5262",.95);
      return `${img("car-top.webp")}
        <g id="inC" opacity="0">${chairBack(-138,84)}${sh("M-124-150Q-122-172-94-172Q-66-172-64-150V-120H-124Z",SHIRTS[kid.shirt]||SHIRTS.sun,{w:2.4})}${belt("M-112-168-98-138M-76-168-90-138")}${at(-94,-198,.5,face(kid.after||"okay",.8))}${at(-60,-158,.42,TOYS[kid.toy]||"")}</g>
        <g id="inA" opacity="0">${chairBack(-4,78)}${sh("M2-146Q4-172 34-172Q64-172 68-146V-116H2Z",ADULT.shirt,{w:2.4})}${belt("M10-166 56-130")}${at(36,-204,.5,face("okay",.8,ADULT.skin,ADULT.hair))}${ln("M90-172Q104-160 106-138",9,INK,.95)}</g>
        ${img("car-body.webp")}`; };
    const drive = putCar([-290,-330,580,360],car(),[[-140,-40],[140,-40]]); // 车只画一次，之后只移动，不重画，所以更顺
    const show = (x,d,back) => { drive(x,690+(d?Math.sin(d/60)*1.5:0),back?-1:1,d/44*57.3); };
    const wa = $("#walkA"), wc = $("#walkC"); // 平着走，大小不变
    const put = (g,x,html,o,down=0) => { g.setAttribute("transform",`translate(${x} ${610+down}) scale(.6)`); g.setAttribute("opacity",o); g.innerHTML = html; };
    const seat = (g,x,html,down,inside,out) => anim(800, k => { const q = out ? 1-k : k; put(g,x,html,1,down*q); $(inside).setAttribute("opacity",q); });
    const walk = (from,to,k,D=330) => { const x = lerp(from,to,k); return [x, k*Math.max(1,Math.round(Math.abs(to-from)/D*5))*Math.PI+.001]; }; // 整数步，停下时两脚正好并拢
    const go = (id,x) => shift(id.slice(1),-x);
    return { CX, DRIVE, show, wa, wc, put, seat, walk, go };
  },

  /* 4. 出发：走出家门，上车，开到诊所，下车，走向诊所大门 */
  async travel(){
    lastPrompt = []; $("#cap").textContent = ""; await fadeAway("sky.jpg","far.webp","hills.webp","street.webp","verge.webp"); // 这一步没有台词
    const { CX, DRIVE, show, wa, wc, put, seat, walk, go } = this.street();
    show(CX,0); fadeBack(); await wait(700);
    tone(260,330,.3,.03); await anim(700, k => $("#door").setAttribute("transform",`translate(${25*k} 0) scale(${1-.82*k} 1)`));
    // the child comes out first, the grown-up right behind
    // 上车：人往下坐，车窗里慢慢出现；下车正好反过来
    await anim(4800, k => { const [x,p] = walk(385,790,k), [ax,ap] = walk(385,680,clamp((k-.46)/.54,0,1)); put(wc,x,child({mood:"okay",gaze:.8,step:k<1?p:0}),clamp(k*14,0,1)); put(wa,ax,adult({gaze:.8,step:k>.46&&k<1?ap:0}),clamp((k-.44)*14,0,1)); });
    await wait(300); tone(220,180,.2,.03);
    await seat(wc,790,child({mood:"okay",gaze:.8}),70,"#inC"); wc.setAttribute("opacity",0); // buckled in the back seat
    await anim(1700, k => { const [x,p] = walk(680,930,k); put(wa,x,adult({gaze:.8,step:k<1?p:0}),1); });
    tone(220,180,.2,.03);
    await seat(wa,930,adult({gaze:.8}),150,"#inA"); wa.setAttribute("opacity",0);
    await anim(700, k => $("#door").setAttribute("transform",`translate(${25*(1-k)} 0) scale(${.18+.82*k} 1)`));
    await wait(300);
    await anim(6000, k => { const sx = lerp(CX,430,clamp(k*3,0,1)), cam = CX+k*DRIVE-sx;
      go("#L1",cam*.04); go("#L2",cam*.12); go("#world",cam); show(sx,k*DRIVE); });
    await wait(700);
    // 下车：大人先下来，走到后门旁边，孩子再下来，然后一起走向大门。HERE：车停下以后，画面左边在路上的位置
    const HERE = CX+DRIVE-430, big = (x,p,gaze=.8) => put(wa,HERE+x,adult({gaze,step:p}),1), small = (x,p) => put(wc,HERE+x,child({mood:"okay",gaze:.8,step:p}),1);
    tone(220,180,.2,.03); await seat(wa,HERE+480,adult({gaze:.8}),150,"#inA",true);
    await anim(1500, k => { const [x,p] = walk(480,235,k); big(x,k<1?p:0,k<1?-.8:.8); });
    tone(220,180,.2,.03); await seat(wc,HERE+340,child({mood:"okay",gaze:.8}),70,"#inC",true);
    await wait(300);
    await anim(5200, k => { const [x,p] = walk(340,905,k), [ax,ap] = walk(235,780,k); small(x,k<1?p:0); big(ax,k<1?ap:0); });
    await wait(500);
  }
};
