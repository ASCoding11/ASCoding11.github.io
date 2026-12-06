// (4) Matching: level A (same answer written differently, any depth), level B (a guess, known answers only),
// level C (suggest(): buttons; one deep button at most), word prompts (exact only). Real list "animals" (prompt 59,
// about 26,000 answers) with an injected curated payload, plus dogs, cheeses, mountains and two word prompts.
const {load,ok,eq,done}=require('./lib');
const g=load({bank:['l-animals','l-dogs','l-cheeses','l-mountains','words','l-rhcake']});
const A=g.P[59],DOG=g.P[63],CH=g.P[114],MT=g.P[25],W=g.P[156],RH=g.P[198];
g.ctx.DW_EXT.rank('animals',{v:1,
  s:'dog;cat;lion;elephant;tiger;horse;giraffe;zebra;monkey;bear;wolf;cow;pig;kangaroo;hippo;rhino;crocodile;penguin;dolphin;whale;shark;snake;rabbit;fox;deer;mouse;panda;koala;gorilla;chimpanzee;cheetah;leopard;camel;sheep;goat;octopus;flamingo;polar bear;orangutan;jellyfish;platypus;zorata;zorita',
  l:'axolotl;quokka;narwhal',g:'binturong;okapi;pangolin;tapir',
  a:'Blobfish;Naked Mole-Rat;Zorata;Zorita;Zed Ray;Zedr Ay;Colourised Zzmoth;Colorized Zzmoth;Travelling Zzcrab;Jeweled Zzbeetle;Centre Zzfish;Organised Zzant;Analyser Zzbug;Anaemic Zzeel;Filling Zzfish;Toez;Zzgrey;Zorbfisha;Zorbfishe;Zzyzzyvas'});
// what each answer scores here, to be sure the cases mean what they say
const R=n=>g.rankInfo(A,g.byN(A).get(n),'').R;
eq([R('zebra'),R('chimpanzee'),R('axolotl'),R('binturong'),R('aardwolf'),R('wolverine'),R('blobfish'),R('hammerhead shark'),R('grey heron'),R('coelacanth')],[30,50,30,90,90,90,90,90,90,90],'setup: zebra/chimpanzee said, axolotl a lure, the rest deep');

// [prompt, typed, answer it must count as (first spelling) or null, how, buttons (first spellings) when it does not count, the deep button]
const CHZ=g.entriesOf(CH).find(e=>e.core&&!g.mapOf(CH).has(e.n+' cheese')).n; // a cheese whose "… cheese" form isn't a listed spelling
const T=[
 // ---- level A: exact after norm (case, accents, punctuation, a leading "the")
 [A,'Zebra','zebra','exact'],
 [A,'  ÉLÉPHANT!! ','elephant','exact'],
 [A,'the Gila Monster','gila monster','exact'],
 [A,'sea-horse','seahorse','exact'],
 [A,"Hochstetter's Frog",'hochstetters frog','exact'],
 // ---- level A: a stray plural either way, also on deep answers
 [A,'elephants','elephant','same'],
 [A,'walruses','walrus','same'],
 [A,'mongooses','mongoose','same'],
 [A,'aardwolfs','aardwolf','same'],
 [A,'gila monsters','gila monster','same'],
 [A,"Hochstetter's frogs",'hochstetters frog','same'],
 [A,'zzyzzyva','zzyzzyvas','same'],
 // ---- level A: a generic word around the answer
 [DOG,'husky dog','husky','same'],
 [CH,CHZ+' cheese',CHZ,'same'],
 [MT,'Mount Denali','denali','same'],
 [DOG,'beagle dog','beagle','same'],
 // ---- level A: spaces and hyphens, any depth, only when one answer fits
 [A,'blobfish','blobfish','exact'],
 [A,'blob fish','blobfish','same'],
 [A,'Blob-Fish','blobfish','same'],
 [A,'honeybadger','honey badger','same'],
 [A,'mantaray','manta ray','same'],
 [A,'aye-aye','aye aye','exact'],
 [A,'ayeaye','aye aye','same'],
 [A,'prayingmantis','praying mantis','same'],
 [A,'star nosedmole','star nosed mole','same'],
 [A,'nakedmolerat','naked mole rat','same'],
 [A,'naked molerat','naked mole rat','same'],
 [A,'sea cucumbers','sea cucumber','same'],
 [A,'seacucumbers','sea cucumber','same'],
 [A,'zedray',null,'',[]],                       // "Zed Ray" and "Zedr Ay" both fit: neither counts
 // ---- level A: the safe British/American pairs, any depth, only when one answer fits
 [A,'gray heron','grey heron','same'],
 [A,'gray seal','grey seal','same'],
 [A,'gray wolf','wolf','same'],
 [A,'harbor seal','common seal','same'],
 [A,'celacanth','coelacanth','same'],
 [A,'traveling zzcrab','travelling zzcrab','same'],
 [A,'jewelled zzbeetle','jeweled zzbeetle','same'],
 [A,'center zzfish','centre zzfish','same'],
 [A,'organized zzant','organised zzant','same'],
 [A,'analyzer zzbug','analyser zzbug','same'],
 [A,'anemic zzeel','anaemic zzeel','same'],
 [A,'zzgray','zzgrey','same'],
 [A,'colorised zzmoth',null,'',[]],             // could be either of two answers: neither
 [A,'tez',null,'',[]],                          // "Toez" minus oe: too short to fold
 [A,'filing zzfish',null,'',['filling zzfish'],'filling zzfish'], // a different word: only a button
 // ---- level B: guesses, known answers only (said answers and lures)
 [A,'girafffe','giraffe','fix'],                // canon: doubled letters
 [A,'zebta','zebra','fix'],                     // one letter wrong, five letters
 [A,'tigre','tiger','same'],                    // re/er at the end is a level A pair (centre/center)
 [A,'snaek','snake','fix'],                     // two neighbours swapped
 [A,'camle','camel','fix'],
 [A,'horze','horse','fix'],
 [A,'leoprd','leopard','fix'],                  // one missing
 [A,'pengguin','penguin','fix'],                // one extra
 [A,'axolote','axolotl','fix'],                 // a lure is a known answer
 [A,'chimpansey','chimpanzee','fix'],           // two edits, nine letters or more
 [A,'crokodyle','crocodile','fix'],
 [A,'lyon',null,'',['lion']],                   // four letters: no guess, a button
 [A,'sebra',null,'',['zebra']],                 // first letter wrong: no guess, a button
 [A,'girovfe',null,'',['giraffe']],             // two edits under nine letters: a button
 [A,'zoruta',null,'',['zorata','zorita']],      // two known answers that close: two buttons, no guess
 // ---- deep answers never come from a guess: a button at most, and only from seven letters
 [A,'aardwulf',null,'',['aardwolf'],'aardwolf'],
 [A,'binturang',null,'',['binturong'],'binturong'],        // a gem
 [A,'wolverime',null,'',['wolverine'],'wolverine'],        // hand-written but not said: deep here
 [A,'blobfesh',null,'',['blobfish'],'blobfish'],
 [A,'hamerhead shrak',null,'',['hammerhead shark'],'hammerhead shark'], // two edits, eleven letters or more
 [A,'ardwulf',null,'',[]],                      // two edits from a deep answer, seven letters: nothing
 [A,'tapirr',null,'',[]],                       // a gem one letter away, six letters: nothing
 [A,'okapy',null,'',[]],
 [A,'vlobfish',null,'',[]],                     // first letter wrong for a deep answer: nothing
 [A,'zorbfishu',null,'',[]],                    // two deep answers that close: nothing
 // ---- made-up words
 [A,'xqzvkwj',null,'',[]],
 [A,'flurbadoodle',null,'',[]],
 [A,'zzz',null,'',[]],
 [A,'',null,'',[]],
 // ---- word prompts: the exact word only; buttons for familiar words one letter away, first letter right
 [W,'House','house','exact'],
 [W,'houze',null,'',['house']],
 [W,'horze',null,'',['horde','horse']],
 [W,'houses',null,'',['house']],              // not a five-letter word: refused, but one letter from one
 [W,'hqqqq',null,'',[]],
 [W,'mouse',null,'',[]],
 [RH,'bake','bake','exact'],
 [RH,'bakes',null,'',['bake']],                // word prompts take no stray plural: a button instead
 [RH,'baek',null,'',['bake']],
 [RH,'bakery',null,'',[]],
];
let n=0;
for(const [p,typed,want,how,sug,deep] of T){
  n++;const e=g.check(p,typed),got=e?e.n:null;
  eq([got,g.check.how],[want,how],'check "'+typed+'" on "'+p.q+'"');
  ok(g.check.typed===String(typed).trim(),'check.typed for "'+typed+'"');
  if(sug){const s=g.suggest(p,typed);eq(s.map(x=>x.n).sort(),sug.slice().sort(),'suggest "'+typed+'"');eq(s.deep?s.deep.n:null,deep||null,'deep button for "'+typed+'"');ok(s.length<=2,'two buttons at most')}
}
ok(n>=40,n+' cases');
// a deep button gives the full score when pressed (the game scores the entry it is handed)
eq(g.score(A,g.suggest(A,'binturang')[0],''),90,'pressing a deep button scores the answer in full');
// known + deep together: one of each, deep last
{const s=g.suggest(A,'zoratas');ok(s.length<=2,'never more than two')}
{const s=g.suggest(A,'wolverina');eq(s.map(x=>x.n),['wolverine'],'one deep button');ok(s.deep===s[0],'.deep marks it')}
// word prompt buttons: familiar words only (tier 3 or better)
{const s=g.suggest(W,'hause');ok(s.length>=1&&s.length<=2&&s.every(e=>e.core&&e.w>=3&&g.oneOff('hause',e.n)&&e.n[0]==='h'),'word buttons are familiar, one letter away, same first letter: '+s.map(e=>e.n))}
{const rare=g.entriesOf(W).filter(e=>g.absBand(e)>50);let tested=0;
 for(const e of rare.slice(0,400)){const t=e.n.slice(0,4)+'q';if(g.check(W,t))continue;const s=g.suggest(W,t);tested++;if(!s.every(x=>g.absBand(x)<=50)){ok(false,'unfamiliar word offered for '+t);break}}
 ok(tested>50,'no unfamiliar word is ever offered ('+tested+' typos tried)')}
// the Brawl uses A and B through check() on a made prompt
{const bp=g.makePrompt({q:'An animal',L:'animals',f:''});
 ok(g.check(bp,'zebta')&&g.check(bp,'zebta').n==='zebra'&&g.check.how==='fix','Brawl prompt: level B');
 ok(g.check(bp,'honeybadger')&&g.check.how==='same','Brawl prompt: level A');
 ok(g.check(bp,'aardwulf')===null,'Brawl prompt: no guess at a deep answer')}
// level B in the uncurated fallback: every hand-written answer is known, data-only answers are not
{const g2=load({bank:['l-animals']}),p=g2.P[59];
 ok(g2.check(p,'wolverime')&&g2.check(p,'wolverime').n==='wolverine'&&g2.check.how==='fix','fallback: hand-written answers get guesses');
 ok(g2.check(p,'aardwulf')===null&&g2.suggest(p,'aardwulf').deep&&g2.suggest(p,'aardwulf').deep.n==='aardwolf','fallback: a data-only answer only comes back as a button')}
// speed: check() runs on every keystroke
{const gs=load({bank:['l-animals']}),As=gs.P[59];gs.entriesOf(As);gs.mapOf(As);const t0=Date.now();gs.check(As,'qqqqzzzzy');const build=Date.now()-t0;const words=['zebta','blob fish','aardwulf','hamerhead shrak','xqzvkwj','gray heron','chimpansey','flurbadoodle','colorised zzmoth','honeybadger'];
 const t1=Date.now();for(let i=0;i<20000;i++)g.check(A,words[i%words.length]);const per=(Date.now()-t1)/20000;
 console.log('  check on '+g.mapOf(A).size+' spellings: first failing call '+build+' ms (builds the maps), then '+per.toFixed(4)+' ms a call');
 ok(per<0.2,'check stays fast ('+per.toFixed(4)+' ms)');
 const t2=Date.now();for(let i=0;i<200;i++)g.suggest(A,words[i%words.length]);console.log('  suggest: '+((Date.now()-t2)/200).toFixed(3)+' ms a call')}
done('t4-matching');
