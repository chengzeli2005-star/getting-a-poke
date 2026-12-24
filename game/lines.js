"use strict";
/* 孩子听到的所有英文都在这里。改台词只改这个文件。
   来源：docs/script.md 定稿。标记 NEW 的不在剧本里。 */
const N = "nurse", V = "narrator", C = "caregiver", D = "desk", R = "doctor";
const WHO = { doctor:"Doctor: ", desk:"Front desk: ", nurse:"Nurse: ", caregiver:"Caregiver: ", kid:"Child: ", narrator:"" };
const ACT1 = {
  opening: [[C,"Today, we are going to the clinic for a check-up."],
            [C,"You will get a poke too."],
            [C,"A poke keeps your body healthy and strong."],
            [C,"First, let’s put on some comfy clothes!"]],
  dress:   [[C,"Let’s put on a loose shirt. The sleeves can roll up."]],
  dressed: [[C,"Looks great! Do you feel comfy?"]],
  pack:    [[C,"Let’s bring a toy and a book with us."]]
};
const ACT2 = {
  arrive:  [[C,"Here is the clinic. Let’s go in."]],
  checkIn: [[D,"Hi! Welcome."],
            [C,"Hi! We are here for a check-up and a poke."],
            [D,"Thank you. You can sit and wait here."]],
  wait:    [[C,"Now we wait for our turn."]],
  bored:   [[V,"You may feel a little bored or worried."],
            [V,"Here are a few things you can do."]],
  ideas:   { toy:"Play with your toy.", talk:"Talk with your grown-up.", book:"Read a book." },
  turn:    [[N,"Hi! I’m your nurse. It’s your turn!"]],
  walk:    [[N,"Let’s walk to your room."]]
};
const ACT3 = {
  enter:   [[N,"First, let’s see how tall you are."]],
  shoes:   [[N,"Shoes off, please."]],
  ruler:   [[N,"Stand tall. This will touch your head."]],
  shoesOn: [[N,"You can put your shoes back on."]], // NEW
  measured:[[N,"All done. You stood very still."]],
  table:   [[N,"You can sit up here."]],
  soon:    [[N,"The doctor will come soon. I will come back, too."]],
  hello:   [[R,"Hi! I’m your doctor."]],
  listen:  [[R,"I will listen to your heart."],
            [R,"You may feel a little push here."]],
  heard:   [[R,"I hear it! Thump, thump."]],
  breathe: [[R,"Now I will listen to you breathe."]], // NEW 从这里到 mouthDone
  breatheIn: [[R,"Take a big breath in."]],
  breatheOut:[[R,"And blow it out."]],
  ear:     [[R,"Next, I will look in your ear."],
            [R,"This light helps me see. It may tickle."]],
  earDone: [[R,"I can see inside. All done."]],
  mouth:   [[R,"Last one! Open your mouth wide."],
            [R,"Say ahh!"]],
  mouthDone:[[R,"I see your teeth. Thank you!"]],
  done:    [[R,"My part is done. Next is the poke."],
            [R,"Your nurse will help you."]],
  back:    [[N,"Hi again! I’m back."]]
};
const ACT4 = {
  plan:    [[N,"I will wipe your arm."],
            [N,"It may feel cold and wet."],
            [N,"Then comes the poke. It may feel like a quick pinch."],
            [N,"Keep this arm soft and still. I will tell you before I start."]],
  sleeve:  [[N,"Let’s roll up your sleeve."]],
  soon:    [[V,"The poke is coming soon."]],
  feel:    [[V,"How do you feel right now?"]],
  feelings:{ scared:"Scared.", mad:"Mad.", okay:"Okay.", notsure:"Not sure." },
  felt:    { scared:"Many kids feel scared before a poke.", mad:"You can feel mad about a poke.", okay:"Some kids feel okay.", notsure:"You may not be sure how you feel." },
  choose:  [[V,"Here are three things you can do."],
            [V,"Which one do you want to try to help you calm down?"]],
  ways:    { ball:"Squeeze a ball.", bubbles:"Blow bubbles.", spy:"Play I Spy." }, // NEW 读出每张图是什么
  picked:  { ball:"We will squeeze the ball when the poke comes.", bubbles:"We will blow bubbles when the poke comes.", spy:"We will play I Spy when the poke comes." },
  clean:   [[N,"Your arm is clean. We are ready for the poke."]],
  look:    [[N,"You can look, or look away."]]
};
const ACT5 = {
  start:   [[N,"Here we go."]],
  still:   [[V,"Remember to keep your poke arm soft and still."]],
  ball:    { intro:[[V,"Let’s squeeze together."],[V,"Hold the ball in your other hand."]], one:[[V,"Squeeze… and let go."]], again:[[V,"Try again! Squeeze… and let go."]] },
  bubbles: { intro:[[V,"Let’s blow bubbles together."],[V,"Here is your bubble wand."],[V,"Press it!"]], one:[[V,"Breathe in… now blow out slowly."]],
             again:[[V,"Look, bubbles! Let’s blow again."],[V,"Breathe in… and out."]], last:[[V,"Breathe in… and out."]] },
  spy:     { intro:[[V,"Let’s play I Spy!"]], ask:x => `I spy ${x}. Can you find it?`, other:(c,n) => `You found ${/^[aeiou]/.test(c)?"an":"a"} ${c} ${n}! Let’s keep looking.`,
             found:(c,n) => `You found the ${c} ${n}!`, next:x => `Now let’s look for ${x}.` },
  done:    [[N,"The poke is done."]],
  feelings:[[N,"All your feelings are okay."]]
};
const ACT6 = {
  rest:    [[C,"Let’s rest for a bit."]],
  sore:    [[N,"Your arm may feel a little sore."]],
  pick:    [[C,"You can hug your toy, or read your book."]], // NEW 请孩子选
  feel:    [[V,"How do you feel now?"]],
  feelings:{ scared:"Scared.", mad:"Mad.", okay:"Okay.", happy:"Happy." },
  felt:    { scared:"You can still feel scared after a poke.", mad:"You can feel mad about a poke.", okay:"Some kids feel okay.", happy:"You can feel happy that it is done." },
  praise:  [[N,"You did an excellent job!"],
            [N,"You kept your arm still."]],
  bye:     [[N,"You are all done. Bye!"]],
  thanks:  [["kid","Thank you!"],[C,"Thank you!"]], // 小人和大人一起谢谢护士
  real:    [[V,"One day, you may get a real poke."]],
  choose:  [[V,"Which one do you want to try to help you calm down?"]],
  picked:  { ball:"You can squeeze a ball.", bubbles:"You can blow bubbles.", spy:"You can play I Spy." },
  card:    [[V,"This card is for your grown-up."]]
};
/* 家长小卡片上的字，不朗读 */
const CARD = {
  title:   "Your child wants to try:",
  ball:    { name:"Squeeze a ball", how:["Bring a soft ball and practice at home. Some clinics have one, too.","Before the nurse gets ready for the poke, put the ball in the hand that is not getting the poke. Squeeze and let go slowly until the bandage is on."], say:"Squeeze… and let go." },
  bubbles: { name:"Blow bubbles", how:["Bring bubbles and practice at home. Ask the clinic first if bubbles are okay. If not, bring a pinwheel, or try the ball or I\u00a0Spy.","Before the nurse gets ready for the poke, hold the wand for your child. Blow slowly until the bandage is on."], say:"Breathe in… now blow out slowly." },
  spy:     { name:"Play I\u00a0Spy", how:["You do not need a phone or tablet. Look around the room, or bring a picture book.","Start before the nurse gets ready for the poke. Your child can say the answer, or point with the hand that is not getting the poke."], say:"I spy something [color]. Can you find it?" },
  you:     "You can say:",
  every:   "In the game, we start at the poke. At a real visit, start before the nurse gets ready for the poke. Your child may still feel scared or cry. That is okay."
};
