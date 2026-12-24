"use strict";
/* 按顺序播放，以及上面一排按钮 */
const STORY = [[act1,"opening","dress","pack","travel"], [act2,"arrive","checkIn","waiting","doing","hallway"], [act3,"enter","height","table","hello","heart","breathe","ear","mouth","handover"], [act4,"opening","sleeve","feelings","ways","wipe","look"], [act5,"signal","method","done","feelings"], [act6,"rest","feelings","praise","leave","home","question","card"]];
/* from：从第几幕开始（1、2……）。step：从那一幕的第几个画面开始，只在测试时用 */
async function play(from=1, step=1, set={}){
  reset(); stage.innerHTML = ""; freshKid(); act2.idea = null;
  if(from>1 || step>2) Object.assign(kid,{ shirt:"sun", pants:"blue", shoes:"red" });
  if(from>1 || step>3) Object.assign(kid,{ toy:"bear", book:"moon" });
  Object.assign(kid,set);
  for(const [i,[act,...names]] of STORY.entries()) if(i+1>=from) for(const [k,n] of names.entries()) if(i+1>from || k+1>=step) await act[n]();
}
function setPaused(p){ if(!started || p===paused) return; paused = p; document.body.classList.toggle("paused",p); $("#cover").hidden = !p; $("#note").textContent = "";
  if(p){ if(cur) cur.gen++; if(synth) synth.cancel(); rest(); $("#go").focus(); } else { lastT = performance.now(); speakCur(); } }
const begin = (from, step, set) => { if(!ac){ try { ac = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){} } if(ac) ac.resume();
  if(started) return setPaused(false);
  if(synth){ const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); } // iPad 要在手指点下去的这一刻先念一次（听不到），后面才肯出声
  started = true; paused = false; lastT = performance.now(); $("#cover").hidden = true; $("#jump").remove(); play(from, step, set); };
$("#go").onclick = () => begin(1);
$("#act2").onclick = () => begin(2); $("#act3").onclick = () => begin(3); $("#act4").onclick = () => begin(4); $("#act6").onclick = () => begin(6);
for(const way of ["ball","bubbles","spy"]) $("#try-"+way).onclick = () => begin(4,6,{ way, feel:"scared" }); // 从“看或不看”开始，直接试这个方法 // 试玩时直接跳到某一幕
$("#pause").onclick = () => setPaused(true);
$("#replay").onclick = replay;
$("#home").onclick = () => { if(started) play(); };
$("#voice").onclick = e => { voiceOn = !voiceOn; e.currentTarget.setAttribute("aria-pressed", !voiceOn); if(cur) speakCur(); };
$("#sfx").onclick = e => { sfxOn = !sfxOn; e.currentTarget.setAttribute("aria-pressed", !sfxOn); };
document.addEventListener("visibilitychange", () => { if(document.hidden) setPaused(true); }); // 离开页面自动暂停
if(synth) synth.getVoices();
freshKid(); draw(img("home.jpg")); requestAnimationFrame(tick);
