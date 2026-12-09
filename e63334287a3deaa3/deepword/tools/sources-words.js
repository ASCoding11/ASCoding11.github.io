/*
 * Word lists that a program can work out in full: the 22 rhyme lists (rhcat .. rhsock) and the letter-pattern lists
 * (palindromes, w_allvowels .. w_onevowel). sources.js loads this file for its one job (the CMU Pronouncing
 * Dictionary); build.js for the feeds. The synonym lists (sy*), ab_nato and ab_greekletters are left to the curators.
 * Nothing here is typed in from another game: every answer is computed from the files below.
 *
 * WHAT COUNTS AS A WORD (d.real): lower-case a-z, two letters or more, and
 *   - in ENABLE (cache/enable1.txt, public domain), or in the game's own word list (prompts.js `words`); or
 *   - in Linguabase's vocabulary as a lower-case single word of 3 to 15 letters (cache/lb_vocab_core.tsv.gz),
 *     familiar there (0.62 or more) and among Google Books' 150,000 most used words (cache/gw.txt): the rule
 *     build.js uses for the '@words' list, which brings "email", "website", "favourite". Linguabase is not a
 *     dictionary (it has "kindergarden" and "ummmm"), so its words are also dropped when they have no vowel letter
 *     ("mph"), a letter three times in a row ("awww"), a CMU pronunciation that just spells the letters out
 *     ("abc"), a capitalised twin that Linguabase knows at least as well ("tv"/"TV", "lego"/"Lego"), two first
 *     consonants no English word starts with ("bday", "hmu"), an "-ing" word written as said ("goin"), or when
 *     they are better known (by PART_OF) inside one of Linguabase's two-word entries ("quo" of "status quo").
 *   d.isWord, what a list may offer, is d.real less UNSAFE (below); build.js's entry() then also drops anything
 *   the school-safe blocklist refuses. UNSAFE words still count as words where a rule learns from words (how CMU
 *   says them, what compounds are made of, what a word spells backwards).
 *
 * RHYMES. A word rhymes with the target when, in at least one of its CMU pronunciations,
 *   1. the sounds from its LAST vowel to the end are the target's (cat: AE T; cold: OW L D), and
 *   2. that last syllable is not a weak one: CMU marks the vowel as stressed (1: "begat", "combat") or secondary
 *      (2: "acrobat", "habitat", "thermostat"); or marks it 0 but the vowel is one English does not reduce
 *      ("window" OW0, "endgame" EY0, "termite" AY0, "sonar" AA0: CMU's choice between 0 and 2 on such a syllable
 *      is not consistent, and the hand lists count them). The vowels that ARE reduced when unstressed never count
 *      at 0: AH (the "-on" of "skeleton", the "-ot" of "carrot"), IH (every "-ing" form for RING), ER, and a final
 *      IY (the "-y" of "happy" for BEE) unless the word is spelled with a final "ee" ("refugee", "pedigree",
 *      "employee", which CMU marks 0, and "coffee", "toffee", which the hand list has).
 *   The cot/caught pair counts as one vowel except before R (AA = AO), as the hand lists do: "caught" and "yacht"
 *   for HOT, "doll" for BALL, "walk" and "hawk" for SOCK.
 *   The target itself is never added ("cat" for CAT); a word that sounds the same is ("bawl" for BALL).
 *   Words CMU does not have (two thirds of ENABLE) are worked out three ways, each only from CMU's own entries,
 *   and the first that applies decides:
 *   a. compounds: "teardrop" = "tear" + "drop", "dragonfly", "jellybean", "retold", "deplane". The word is cut
 *      where the last part is longest: the first part a word of three letters or more or one of PREFIX (and, for a
 *      word CMU does not have, PREFIX_TOO), the last part a word CMU has that rhymes by rules 1 and 2 and that
 *      keeps its sound at the end of at least 4 in 5 of the compounds CMU has with it, and of at least half of all
 *      the CMU words spelled with it ("quinone" is not x + "one": "alone", "phone", "ozone"). A form of a shorter
 *      word ("abated", "frosty") is never cut;
 *   b. regular past tenses: "soled" = "sole" + d, "cajoled", "pigeonholed" (only COLD ends that way);
 *   c. word endings: a word with ONE vowel group whose spelling from that vowel on ("-ite" of "smite", "-awl" of
 *      "trawl", "-op" of "clop") is shared by at least four one-syllable CMU words, at least 95 in 100 of which
 *      rhyme; and a longer word, not a form of a shorter one, whose last 3 to 6 letters ("-oon" of "macaroon",
 *      "-ight") are shared by at least five CMU words of two syllables or more, at least 95 in 100 of which rhyme
 *      (the longest such ending decides; real compounds such as "bobcat" and "pancake" are not counted there).
 *   SAID_OTHERWISE lists the few words rules a and c get wrong. A compound also counts written as two words where
 *   Linguabase has it so ("door mat", "honey bee"), since word prompts take only the exact spelling.
 *   What does not fit the rule stays as the hand list has it (see NOT_BY_RULE at the end).
 *
 * PATTERNS. Exactly what each question says, on every word of isWord. Where a question leaves something open the
 * hand-written list decides it (Y is not a vowel in w_novowels and w_onlye; any Y rules a word out of w_onevowel;
 * "abbey" is in alphabetical order; the two doubles may be the same letter twice, as in "possess"). The hand lists
 * were cut from the game's word list with length limits the questions do not state (w_alpha and w_toprow 5,
 * w_backwards 4, w_novowels 3, w_animal 5): a player who types "dog" for "spells a different word backwards" or
 * "tree" for the top row is right, so the feeds have no such limit (MIN below is the one place to put one back).
 * A word hides an animal or a number when it holds one of the names without being just that name or its plural
 * ("elephant" hides "ant", "rates" "rat", "often" "ten"; "ants", "foxes", "oxen" and "tens" hide nothing), and
 * "an animal" and "a number" are more than the twenty animals and ten numbers the hand lists were cut with:
 * ANIMALS and NUMBERS below.
 *
 * FAME. A feed cannot carry familiarity (entry() keeps sl, pv, pop, q, w, hand, last, title) and does not need to
 * for most words: build.js looks every answer's spellings up in Linguabase itself (famOf) and ranks the list by
 * that and the hand weights. A word Linguabase does not have gets the low default; the Google Books fallback the
 * '@words' list uses would need a change in build.js. The feeds are ordered best known first all the same.
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const { hash } = require('./blocklist.js');
const CACHE = path.join(__dirname, 'cache');
const cacheFile = f => path.join(CACHE, f);

// ------------------------------------------------------------------ the lists
// rhyme list -> [target word, the sounds from its last vowel on, without stress marks]
const RHYMES = {
  rhcat: ['cat', 'AE T'], rhday: ['day', 'EY'], rhlight: ['light', 'AY T'], rhbee: ['bee', 'IY'], rhgo: ['go', 'OW'],
  rhring: ['ring', 'IH NG'], rhcake: ['cake', 'EY K'], rhrain: ['rain', 'EY N'], rhbear: ['bear', 'EH R'],
  rhmoon: ['moon', 'UW N'], rhfun: ['fun', 'AH N'], rhstar: ['star', 'AA R'], rhbed: ['bed', 'EH D'],
  rhhot: ['hot', 'AA T'], rhsky: ['sky', 'AY'], rhball: ['ball', 'AO L'], rhcold: ['cold', 'OW L D'],
  rhnice: ['nice', 'AY S'], rhgame: ['game', 'EY M'], rhtop: ['top', 'AA P'], rhgreen: ['green', 'IY N'],
  rhsock: ['sock', 'AA K'],
};
// The least letters a pattern answer may have where the question names no number (2: the word list has no
// one-letter words). The lengths the questions do state are in PATTERNS itself.
const MIN = { palindromes: 2, w_novowels: 2, w_alpha: 2, w_toprow: 2, w_backwards: 2 };
// Animals a player would call an animal, by their everyday names (the hand list used the first twenty).
const ANIMALS = ('cat dog ant rat bat owl hen pig cow ape bee eel emu fox elk yak ram bug cub pup ' +
  'ox asp boa cod doe ewe fly gnu hog jay ray sow ' +
  'bass bear bird boar buck bull calf carp clam colt crab crow deer dove duck fawn fish flea foal frog gnat goat ' +
  'gull hare hawk ibex ibis kiwi lamb lark lion loon lynx mare mink mite mole moth mule newt orca oryx pike pony ' +
  'puma rook seal shad slug stag swan tern tick toad tuna wasp wolf worm wren ' +
  'adder bison camel crane eagle finch gecko goose hippo horse hyena koala lemur llama louse moose mouse otter ' +
  'panda quail roach ' +
  'raven rhino robin shark sheep shrew skunk sloth snail snake squid stork tiger trout whale zebra ' +
  'badger beaver beetle bobcat condor cougar coyote donkey falcon ferret gibbon gopher iguana jaguar lizard ' +
  'locust monkey oyster parrot pigeon rabbit salmon shrimp spider turkey turtle walrus weasel ' +
  'buffalo cheetah chicken dolphin gazelle giraffe gorilla hamster leopard lobster octopus ostrich panther ' +
  'peacock pelican penguin raccoon rooster sparrow vulture antelope elephant flamingo kangaroo mosquito ' +
  'scorpion squirrel tortoise alligator crocodile butterfly').split(' ');
const NUMBERS = ('one two three four five six seven eight nine ten zero eleven twelve twenty thirty forty fifty ' +
  'hundred thousand million billion trillion').split(' ');
const reverse = w => w.split('').reverse().join('');
const count = (w, re) => (w.match(re) || []).length;
// w holds one of the names without being just that name or its plural: "elephant" hides "ant" and "rates" "rat"
// ("rates" is no plural of "rat"), "ants" and "foxes" hide nothing but themselves
const plural = (w, n) => w === n + 's' || (w === n + 'es' && /(s|x|z|ch|sh|o)$/.test(n)) || w === n + 'en' && n === 'ox';
const hides = (w, names, re) => re.test(w) && names.some(n => w !== n && w.includes(n) && !plural(w, n));
const ANIMAL_RE = new RegExp(ANIMALS.join('|')), NUMBER_RE = new RegExp(NUMBERS.join('|'));
// list -> does this word fit? (d is the word data: only w_backwards needs it)
const PATTERNS = {
  palindromes: w => w === reverse(w),
  w_allvowels: w => /a/.test(w) && /e/.test(w) && /i/.test(w) && /o/.test(w) && /u/.test(w),
  w_novowels: w => !/[aeiou]/.test(w),
  w_samefl: w => w.length >= 5 && w[0] === w[w.length - 1],
  w_twodoubles: w => count(w, /([a-z])\1/g) >= 2,
  w_alpha: w => { for (let i = 1; i < w.length; i++) if (w[i] < w[i - 1]) return false; return true; },
  w_toprow: w => /^[qwertyuiop]+$/.test(w),
  w_backwards: (w, d) => { const r = reverse(w); return r !== w && d.real(r); },
  w_onlye: w => count(w, /e/g) >= 3 && !/[aiou]/.test(w),
  w_animal: w => hides(w, ANIMALS, ANIMAL_RE),
  w_number: w => hides(w, NUMBERS, NUMBER_RE),
  w_isogram: w => w.length >= 9 && new Set(w).size === w.length,
  w_onevowel: w => w.length >= 7 && count(w, /[aeiou]/g) === 1 && !/y/.test(w),
};

// Words no list here adds. UNSAFE: what the school-safe blocklist lets through but a school game should not offer:
// sexual and vulgar words, slurs and insults, drugs and drug slang, alcoholic drinks and where they are served,
// tobacco, gambling, guns and explosives, killing and torture. Kept as FNV-1a hashes like blocklist.js
// (node -e "console.log(require('./blocklist.js').hash('word'))"), so this file does not spell them out. Found by
// reading every word the rhyme lists gained and every word, in any list, holding one of a long list of roots
// ("sexu", "drunk", "gun", "murder", "cocain", ...); words that only look alike were kept ("firefighter", "begun",
// "therapist", "europium", "liquorice").
const UNSAFE = new Set((
  'v7s6it qjoqc2 1gwkr1v hi6ogc 13zwmct d07mxb qwgtyo ru00e1 8ub8dh zn5i76 xyfglx rozh1b uc7x3o 9uukll 1l4vhls ' +
  '1rimck5 19w1jbr xs3j7f b06kus 4y1sj4 179ack0 wqup43 15xvy82 1wp4wjh 1295fl4 1152i4c c7etnn bo86bt i3xksi ' +
  'u8ez69 tlr8w6 1t82c8o fixsr4 1d141l0 6wdbgx 1i7u1s6 pqiq1v k8q4s9 lqfy4l tvgdxu 1tcju2q q45lyi 1no98nu ' +
  '1rnd1l6 jdqukx ivtu8r 1a5qt64 ikk13h 1rx6h8m l5sz5y qflfcf 178g0dt 10nvk3w n687po iw7m60 o0pnkr kw31p ' +
  '1669in2 uss3d2 1trnnpa 10qh7a5 eguyaf m1fgcn w10bw5 195wddl 1roah2v 1ohjlc5 1ebv1hl 1uy8wko 5oohzb 1ehddb0 ' +
  'eqg1s2 h1ki4y 1wp4tw2 t549fm 1lj1mut 1r48ynv 1rz4ujf 1vf1ms7 1e150it y67muh 13p9jew n0vofi 3mz2mi a4xa0q ' +
  'chxs9r usqd8q 1ebohrv 6fcllp y53ko1 5tp9vo sk4aat 1kbzh61 89lg5o u32lvh 5ihmpq r3xctu 14hlhmd 11zp2dm mzv0bh ' +
  '19cwe1m it6dtd t7mdgh 1lp7ib1 h5091t don0xm bpj4wa 5jelbl 1o42g81 h8ajxp 15fs9fu 1mrtikb 9jbp2m 1wzddrb ' +
  'kgbpzz o26k0m 1epmuzk b2a3h7 eyac3c uuu7ae 79is7g 5onfpq ticsqj 1syt6on 1wko0pa 158b12v sgd089 12e5hpq ' +
  '1dn8pu7 5k1pxq 694431 ou68ut 1j5efdl 1o7a84 w5nmc5 1kew3xl smpa0k 1oh8txo 2sitrs 969oq5 1pl78pk 1fcabun ' +
  '1qpx6sh 1bg2n4m 1r94uve 6pb02w rcvayp okza0z 6zalrv k2sy5p juvlv1 1tvba08 1ure2vv crrxrs 1q0wjzr c40zyk ' +
  'earkb4 159bcm5 1mov0o5 h2030z mvrqle 16xzhy6 1jiuq0q 1gqyp30 1pjq5o7 wwquj0 8blllz 370la4 1944p6r 1rx3emo ' +
  '19wwwe3 24c2e0 1nq8bty wicnf3 acshih 1140y8g 1dal449 16uspwu 1trb1df 1nfe1xc t79y1r 1k4haqt 12e32qa 1ddcx83 ' +
  '1sf8rjo 1gwpgcw 1du87ss 1mk6kdd 1dl5et4 8cpehk 6rpk2k 13yu647 2cfxdl 19g1r6a y6t7lv 1ch93pe j8y0n2 fluh4m ' +
  'j9fa7b ry58pe z8vko3 1mmltwt 1pzk5xq 184k0kf 1pxk1sg 15t0usg 15oitz8 1dihyib 1gadzg1 5w71pr 15hoqps 1h25l67 ' +
  'yqe3b4 1l5d04w 6fmb8 h1vuq2 1wy4dkr kq79qx 12xazi x8xamw 3r8ynl 1t29mzk eefe7h 1wiyuqx 17duj0s 17smc4o ' +
  '1revru5 2nftir koorsw x73f04 1a0ep2n 1a8zvtj lq2qe3 1ayl4fs 19ani9y 1029rxr 15ma096 ddm94q x4vk2c 15gabbi ' +
  '164rob3 114yttl 1gw3any 10uz84m 3vloqq cvi7m 11uzehf 1pxs6i2 19wozgt wegjx6 1cqbzld 7ch278 1ir3dpx 1d6juif ' +
  'lkzr4c 1ybmk6e 1dv3h1u qdowgl 1m7jd8y k9xn77 8l9k2x o9pw8e 2zsmz5 8ma26e 12aj3jl 1e413pk 1ee0pej 1kh35fc ' +
  '1bc52ru 1szpiv9 1kg01q3 1is2fk9 1bm4ogt 10k8otr 12fyudy ia2ren 12zjg5u 5f72gj cnuh3b kwr82k 5q4er0 pa579p ' +
  '1p9lipi 4ldnal ofaz1x 40pns5 16437mb anelxx 1kkkkxx 49nqzk 1g9hacc sbrrd9 hdox24 17nw59h k92e5l w9e5od ' +
  '1ypsrir oagn6o 12ab6h1 1x5a14t 17m9nm2 yhbrru 1bv1lsz pu03n4 5gsxef sw89d8 eze0q0 150zfe1 18awege 1f62yaj ' +
  '1r8ddu1 1xqujim 1ongl9g 1vnkad1 9epqb5 rn0u92 oi776v jrikzg 1x2jjrf pr05do 1cdtzht 1f7icm cnf52c 1pd7sqd ' +
  '1uemv0n 1evqeqk 19vxk92 3m9qsv 1jpkpg0 1ercxax x5xdho b9h3sd zhexu0 3ldmch d7fxdy 197szxr 3ojlee k4v2tb ' +
  '1bei7f9 axb861 oddmky vmi7p0 7dsojt 14z59sl 1wyxkpq 1g7luvr 1poljm nbzcpt 1dsz8ra 6fw87z 745xgz 1veatxl ' +
  '1p4vk7i 1u8sqcr 1uk3zd4 hykpat 1985wff 19kvxl0 ml8bh1 1647fe4 1aa1gsp 1sy86hh ifd1d7 gbuh1m q2kfuj d5zms2 ' +
  '5nd6lv 1f8reja 1qdocvz kqcjxy a7psnz 6yd0gj mk0rje ji54wp 1yy5arz iyt14k r7mqju 1y4fy6z 52tihq 1yeuabg ' +
  'l7no4d huy0az 19647x7 pgzjjh ra22re tyl57s 1np3kxt sh5hqp 1v89ohy 1ucaor 1p7dj20 13dw6w3 1khnzk zqrhru ' +
  '153nc6j 19gw149 1ml29m6 12tqk0f 189e5w 16q8bgf 1x094kk 1e3v2qi e362ff fxo1xa eypfw7 15ce57p b35vs2 z4n6mo ' +
  'vjpp21 rhxdyx n7cwgb ze4x9q 1nugji6 1t48zon zxsxdl 1wkzgaa pxbp77 17cawk9 4rvk7y 1k6con7 ql6bqd t32qz4 ' +
  '11hyy90 pqh7n1 18qfoai 1mvkcim jehja9 1aa8vrq 193ah9p vrofqy fin3kn 7e5lax c3yu3g 16i4ja1 4cw7z2 13o13bz ' +
  'y0orus d20sm9 19uwc7q 1p5n483 kmt5o0 1e5jxad 1q45y6k 1m6clff 1idg002 ojxd7s 16v0rs4 1aqv7hq 5uwy5j 1b0ut6p ' +
  '1cs7h2v 32phxo 418yki nmgstf 1nl5nyk 54e2jx s39omd 1wasb36 1w6eow2 1hn6i5f 1uc1ibt 1n16z9q 6a9p4q hkbn6g ' +
  '6ifvc 1dbds8h gi1kb jxqqu 1pg2y1e hwu3jn 1ny8faa 19yevbd ql41ih fk32t1 1kmd6ym f8qrr3 tgjo4a hnepz3 1o56gwf ' +
  '19xkmds 8yfn1g eaxuqd omd10 1sb669h stuoxw 187gher 1umff9m 34140n w7ds7m 1hqgfvm 16abodl 1jhcjwt 1kodp1b ' +
  '1hk3ues 188bmmo 19wk405 1xuhr66 77925s 1ffscko t9rtl8 r3k577 bpgke4 1fw4qql facjx 1u33590 6siyxx m32fy1 ' +
  '160fqm6 88gbmz 3lyn7f s8txsd nlsmo8 1aqaezl 1m2fjud 1fh8t2q y9wzca 4fi3mj 6da92v 1jj0l8l d9i6a 1n0k0h9 ' +
  '1ue07oq 19hc1ze 1o5ocv8 fjxkjq w4aiy7 pay44x 1s3k597 p7k04n 1gq6bng 16bwv9z exwzod c60yqn gy9nyp 4bqvgm ' +
  '1ozfwl8 nodi6u 4jpcrb 1aspfta 18v0xuu i01ndy 1fuh7l 19ujmm9 1vqlf4o 14znn33 mrvhyu 1bv5lt6 tkoivv o9o7bb ' +
  '1khngjz twoi12 1rbmvzj t5u5kd mtdh8a 1mudte5 ornivu 18mh33 15g6n7b 1cje9cc 15671ic zbdd3c 1lqlsjb p2sz9o ' +
  '1xl0clb v7xs87 bzb089 14usmem 7jxolf 172stpf zmi8k1 1hnkikm 13p5xdi 13otbdm 1jhhlx5 6kt7cu 1f0vg0n ggroye ' +
  'ckx98s 1q9w0dp 27tna9 9bhd7w cj87sh 8lxjqe n79hg9 18fh93b 13foelt hnhgva 135oswu pp3rt6 1k3tyop 1y8oeqm ' +
  'lh013t 1os50iq bo8eji 162np5i aie2ep ruj1ie 4r588o 15bpms4 10lwdzl 15w6par 1h9tk8l 1ikomq ng4nsv 15h38sa ' +
  '15zjkz4 1fvwm61 6q6fuw 1rrpe8x kxo6vy w9fwif 1p1ft2o 1mrhcmx sdn3or 7e6zew 1u55wus 1pfco29 51p05o 1nekymv ' +
  'cta65o ic3wnw x4sla5 tiqdo5 ig5kfm 1sx1lts 16eax5 4ly38s 1izvnt9 134n9pa 1c5irfb 43ww49 fzvwwu ad670f emcuh7 ' +
  'ppw5vx 1b2gly2 1v2s7fr 1osppzq 15k7mbj w87f8w pjzi9l of7o7b 1igr36k 1e7coq7 e0w7h0 8or3dg 1uwvvmt lk846y ' +
  '17waqcr nnrv4h qffurq 9hvjed 1s0h1bt 3oi8jq 15wqwa7 88d33a 1fq3d4c 1nelnyl 1kdplmy ay73ia 4qnwwz 1y27ohk ' +
  'ksv0y9 1ffqopu 1t47yfd 1tp5kwe z2r092 x3mckv 12dnmsa b9u5or 9p7glr 1in7cvo 101nqm7 13llwbo 1bcnit0 csh01x ' +
  '1e2xmf9 1okcepu iokcis 63kcol ojrj1c 16zl7zd awofca 1g40mmz 1uyes4f 136posk 1qkaxdm 1yublez eitgzu 17y1gor ' +
  'tx2b98 cafyi0 12li9kl 1gor8xl 1ah87sn 1eua7v0 j01cfh c5uh2y 1ib54e7 cjhfc4 3mo2rm 2gwwdf yuqvwo g7bdep ' +
  '177fzzw 1yru3zh 1d62iws 1dfvin1 143ksos 1lycs4d m1u4sc 1t4wue5 fp81n9 kkseop g5lpea xzgj4b 16z4nd4 42w3c1 ' +
  'rae7v1 4s078a 1ng07yo 1qdukjj 1ygaq5g 1q0iy70 o3rq52 azts73 12fs3ox tn50oh 1ax4ixk pv1y7t 1iw90am ya90oe ' +
  'r1ik13 91cm7v lrdok8 1c884ff 1faw4p4 1kgdnwa 15q3fu3 1am8j0r s37hmy 1nkljln vq270h ut1bhy 1pfvxxu xhr41f ' +
  '1v3zc6c 1o7ig51 1i29wpe 1lpoa0h e3ngx2 hc7ws7 ky2qsu 1ohg7lv 7b1ryo 1lcqbvx g6opwx 6bmeau ckw7t7 1sai7ss ' +
  'idhrt4 ghgnxn 1q13hjc kk64pq 1xlixi1 fopeiz 1njkdld wj7fuu 18trqz6 1uubve4 7nlgjx 1995ggn rtb3sy hk9zoj ' +
  '1pdtbjd 1a6vxpe 9psc03 37bptj 8cgx0u r9gaih 1wl7c72 1s5ofuo eh0nrd z72u22 1i07i5e fu2vib 1lg266f 17yh7wv ' +
  'z38rbf 1t19948 1klasun 4etx9w b4fpy1 114pn8e ypflc3 16gdekw 69hg1d 12naucm 1jc37zv glw5so tse6uk qzr9fx ' +
  'v7dc97 ikrktk zhtwwv 4362tg zhazx1 w217ma 1axgdjy 15tkcu9 1f9xf92 1wsu76i n3vuz 4iqjxs 1h5yemw 13jikfl ' +
  '1atdnzt xyko6t 1droupe hby41k nfpday 1qcepjf xo1su7 w9k122 fp4pzf 1xvwpq6 1lbr4tz 1lyoywg 3x4waq d3jecj ' +
  '1rfxzk8 cq99sx u9a16k 1om2g9j 11mrev6 1vkmswz ymbhxm 1h96omy 13d7cr3 1pbh8g2 va224z v9n8jb 5qy1q8 1gstv8 ' +
  'pf0ujz 4qp5ck 9rnest ke9w1m p0ppfa wpqb5e 83395f xcn0sl d6yll8 1hjturf 1u5dhmq 1wxrb44 10zb6qb v6rf1c ' +
  '15ucmz9 48z2i 9yqih6 yzjp1f vddvio 12krle9 hw5eme 1hfnbdv g8olyo 1vdp3qy 14s6hnv 16n3kse y867lj 1a5wjc2 ' +
  'y82hqb 1e2mlmq 11zrn4z 6gjkdh go5gki 8pzjz8 1wi3a2k zfgxl4 wxkicd f6sp0v 8t4zkh pu4c3q ugltp4 1gr794h 59nxdh ' +
  '1u6792v 1rfwy7f 1r5xcig kg8o35 mqcmxm kicnvv d60x6j 5rk6li 50ojmv 3kdam0 wqsjfc 1fzqe8s 1ew7ws3 197ydng ' +
  'cirkxt 1g9r3na 1qlvv2b 1a3gqc0 12cwl9d se2crj w9wsh5 x9gm26 vzx6s6 1ahhib6 16htuu9 8j06vz c4v0wm foy4du ' +
  '8r5too 1a5rn6p 7387iu 1bsivtj 1fedpu6 htsr96 1m11e8z 1n98wib kwd8vk g37xfw jz2d5i 1f2mpkv k91yuh 1uf5j5n ' +
  '1umbo4m v95d51 isash3 47q09f 14xkmi6 fmdc41 kc6kwk fy19h4 1w4kaig 377hsq 1m0y7ez 3h73hp snwdj3 1gsc45m ' +
  '1yzp0uz 1yppf60 1ci1twh 1w7szx9 1ep1uqy 1609hti qqejnz qgexz0 ba71ct lqlp6h 90o73y vq1rya 1c5m0mb 1wjly0r ' +
  '1anfnhq 12gw44n 149osjd 106pxoe 1hipesa j7zv78 1ncznlx cu908v 1rqjxt0 3cmib 6hty69 17jxqpq erl2we b5q8vr ' +
  '1c8m18p 1llp09x xaiqoq r6rhfc 1kiq8r5 rgr34b 1w1raiy 1o97f33 3lr2s3 1ohkdb6 1bcltvs 18g9u75 1qdfg1f x60j3j ' +
  's67om1 9i9zy f45g6m 8ma3c7 ma4q1u 10cmehe 198oia6 1ch4wdv 1f2xxb0 1ai5nfr 1twj4jl 16zyxx2 1toulha 1yyn1nr ' +
  '13ax38v qmea89 1hqkq6w 1la1re9 tbwbsh 111ktj4 17f9dfg 1czaq6u 1twzb29 1h64hug 1n9vr3u 1n91ei3 tvzkm7 1c13wvq ' +
  'iw4uir 8zf8b4 1n3qgr5 ww4yh2 1qzk8fh aixqzc rl3xgx gmp08q 1jh6oln fy0bu0 1ni2rof 10ea4xw tk2d53 2z0qrq ' +
  '1szjpm9 am9qcc qqh80o 1wpx2l5 1wb7xbk p5qlo1 1074ivm yz5foj 72iedq htxcmr 15vubwk ovnsb9 3bv0iv 1wrx1fg ' +
  '2hse0x 16byxdi mgy2eu ieq49r z86lj1 1tc9fre 1197gmu 73w8ld 1fwxpfq 1cqwrk7 17r3x2p z46zty 17ukfka 1t0kv ' +
  '1qrcsl6 1utmnwa 1opvemw bes375 1ozv0bv iucbh r96zag 104mngv 1npuis 1xn794g 1ql47b5 1pzg5g8 dja34v 121t186 ' +
  '16hao27 vkfh47 800pfd cpty7w 72i53k 1fbekjb 4ox9a 1t0hluf 37f4zi 4i1gta 124efci 18g7cde 1vkrogy fm9ern ' +
  '12cg340 i9i2mh 12mfosz 2a7gtx 65agxz 1mojf4t 86d20a 1ko6jdl 1pdwste 1vkadum 129yvpy 1e8q17y hvom2u ' +
  '1omtffm 15y5s3r 1josycv 12h84i9 1rprapp 1u7npyg kl581e 1470joy mthbct 1dwl0cf n23bmv 1kukrqj uk61fh 5x41i9 ' +
  'j5jkks hylkaw wou50k lwygfk m6y24j 7gfogc 1a2qytr 3n5kvf iqd2ko ' +
  'lg2gee 1930ddb bg6llm 181n6yz 188s0jh 1mo0say wmqkyr 1vjeh68 gg65tw 13usy1i 7bsm2o jek0cp q4taef xto137 1nrp58w ' +
  'cyxrx1 yn6rrm ac4dhp 1r3qjkq 1otaqfj iymfec ukes6c 1ia11bp kr9pzh 10ce522 wsc0id 1t8ytci xk7506 1l9e9rz h5j4cs ' +
  '4vupil 196q5lk 2swr3l ddk3yr j2hwkg dd7hyv 16w6i6k').split(' '));
// SAID_OTHERWISE: words the rules get wrong, found by reading the lists. Mostly words the spelling rules (a and c
// below) take for English compounds or endings they are not: "hassock" is no has + sock, "cornice" no corn + ice,
// "bannock", "charlock", "selfie" and "lascar" end weak, "passee", "flambee", "corvee" and "pensee" end like DAY,
// Greek -zoon has two syllables, "pavane" and "soutane" end like "swan", "ghat" and "skat" like "hot", the
// chemists' "-one" like "bone". And a few that CMU itself says oddly ("signori" with a stressed last "ee", "alar"
// like "star", "pistole" like "olé", "agin" only as a name).
const SAID_OTHERWISE = new Set((
  'ghat ghats skat skats mot mots trop pean peans sene zoon zoons ectozoon entozoon epizoon metazoon protozoon ' +
  'sporozoon spermatozoon bildungsromane lurdane lurdanes pavane pavanes soutane soutanes tzigane tziganes degame ' +
  'degames reagin reagins agin sabbat sabbats pensee pensees signori fer ricercare ricercari chinone chinones ' +
  'rotenone rotenones amidone amidones pistole pistoles selfie selfies microcurie microcuries millicurie ' +
  'millicuries multicurie corvee corvees passee flambee betaine betaines tisane tisanes lascar lascars subalar ' +
  'alar cribbled mobled unhouseled gentrice gentrices cornice cornices reclame reclames barretry barretries ' +
  'logomach logomachs bannock bannocks hassock hassocks winnock winnocks laverock laverocks lavrock lavrocks ' +
  'dornock dornocks charlock charlocks gavelock gavelocks').split(' '));

// ------------------------------------------------------------------ the word data, read once on first use
// build.js's rule for the '@words' list: Linguabase familiarity 0.62 or more and among Google Books' 150,000 most used
const LB_FAMILIAR = 0.62, GW_TOP = 150000;
// a Linguabase word better known (by this much) inside one of its two-word entries is part of a phrase: "quo"
// (status quo), "facto" (de facto), "utero" (in utero), "itty" (itty bitty)
const PART_OF = 0.1;
// two consonants an English word can start with ("bday", "hmu", "kbar" start otherwise: abbreviations)
const ONSET = /^(bl|br|ch|cl|cr|dj|dr|dw|fl|fr|gh|gl|gn|gr|gw|kh|kl|kn|kr|kv|ph|pl|pn|pr|ps|pt|qu|rh|sc|sh|sk|sl|sm|sn|sp|sq|st|sv|sw|th|tr|ts|tw|tz|vl|wh|wr|zw)/;
const LETTERS = { a: 'EY', b: 'B IY', c: 'S IY', d: 'D IY', e: 'IY', f: 'EH F', g: 'JH IY', h: 'EY CH', i: 'AY', j: 'JH EY', k: 'K EY', l: 'EH L',
  m: 'EH M', n: 'EH N', o: 'OW', p: 'P IY', q: 'K Y UW', r: 'AA R', s: 'EH S', t: 'T IY', u: 'Y UW', v: 'V IY', w: 'D AH B AH L Y UW', x: 'EH K S', y: 'W AY', z: 'Z IY' };
let DATA = null;
function data() {
  if (DATA) return DATA;
  const d = DATA = { missing: [], enable: new Set(), own: new Set(), lb: new Map(), twin: new Map(), phrase: new Map(), inPhrase: new Map(), gw: new Map(), cmu: new Map(), spelt: new Set() };
  const read = (f, how) => { if (!fs.existsSync(cacheFile(f))) { d.missing.push(f); return ''; } const b = fs.readFileSync(cacheFile(f)); return (how === 'gz' ? zlib.gunzipSync(b) : b).toString('utf8'); };
  for (const w of read('enable1.txt').split(/\s+/)) if (/^[a-z]{2,}$/.test(w)) d.enable.add(w);
  try { // the game's own words (prompts.js `words`, tiers 5..1)
    const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'prompts.js'), 'utf8'), ctx);
    const W = (ctx.DW_BANK && ctx.DW_BANK.words) || {};
    for (const t in W) for (const w of String(W[t]).split(/\s+/)) if (/^[a-z]{2,}$/.test(w)) d.own.add(w);
  } catch (e) { d.missing.push('../prompts.js (' + e.message + ')'); }
  // Linguabase: familiarity of lower-case single words, of the best-known other spelling of the same letters, and of
  // lower-case two-word entries ("door mat"), with the best-known such entry each word is part of
  const lines = read('lb_vocab_core.tsv.gz', 'gz').split('\n');
  const best = (m, k, s) => { if (!m.has(k) || m.get(k) < s) m.set(k, s); };
  for (let i = 1; i < lines.length; i++) {
    const c = lines[i].split('\t'); if (c.length < 3 || c[1] === '') continue;
    const s = +c[1];
    if (/^[a-z]+ [a-z]+$/.test(c[0])) { best(d.phrase, c[0], s); for (const p of c[0].split(' ')) best(d.inPhrase, p, s); continue; }
    if (!/^[A-Za-z]+$/.test(c[0])) continue;
    best(c[0] === c[0].toLowerCase() ? d.lb : d.twin, c[0].toLowerCase(), s);
  }
  for (const line of read('gw.txt').split('\n')) { const m = /^(\d+)\s+(\S+)/.exec(line); if (m && !d.gw.has(m[2])) d.gw.set(m[2], +m[1]); }
  // CMU: "word PH PH ..." or "word(2) PH ...", sometimes with a "# comment"; names and abbreviations are in it too
  for (const line of read('cmudict.dict').split('\n')) {
    const l = line.replace(/\s+#.*$/, '').trim(), sp = l.indexOf(' '); if (sp < 0) continue;
    const w = l.slice(0, sp).replace(/\(\d+\)$/, ''); if (!/^[a-z]+$/.test(w)) continue;
    const ph = l.slice(sp + 1).trim().split(/\s+/);
    // a pronunciation that just says the letters ("abc", "pcs", "ged" as G-E-D) marks an abbreviation and is not kept
    const got = ph.join(' ').replace(/[012]/g, ''), say = x => x.split('').map(c => LETTERS[c]).join(' ');
    if (w.length > 1 && (got === say(w) || (w.endsWith('s') && w.length > 2 && (got === say(w.slice(0, -1)) + ' Z' || got === say(w.slice(0, -1)) + ' S')))) { d.spelt.add(w); continue; }
    if (d.cmu.has(w)) d.cmu.get(w).push(ph); else d.cmu.set(w, [ph]);
  }
  const spelled = w => d.spelt.has(w);
  const base = w => d.enable.has(w) || d.own.has(w);
  const lbWord = w => {
    const f = d.lb.get(w); if (f == null || f < LB_FAMILIAR || w.length < 3 || w.length > 15) return false;
    if ((d.gw.get(w) || Infinity) > GW_TOP) return false; // as build.js reads them ("aww", "meh", "hmu" are not)
    if ((d.inPhrase.get(w) || 0) > f + PART_OF) return false;
    if (!/[aeiouy]/.test(w) || /(.)\1\1/.test(w) || (d.twin.get(w) || 0) >= f) return false;
    if (!/[aeiouy]/.test(w[0]) && !/[aeiouy]/.test(w[1]) && !ONSET.test(w)) return false;
    if (/in$/.test(w) && base(w + 'g')) return false; // "prayin", "goin": the -ing word written as said
    return !spelled(w);
  };
  // real: a word, to learn from (how CMU says it, what it is made of); isWord: a word a list may offer
  const memo = new Map();
  d.real = w => { let v = memo.get(w); if (v === undefined) memo.set(w, v = base(w) || lbWord(w)); return v; };
  d.isWord = w => d.real(w) && !UNSAFE.has(hash(w));
  // every word, best known first (Linguabase familiarity; a word it does not know last), then by the alphabet
  const all = new Set(d.enable); for (const w of d.own) all.add(w); for (const w of d.lb.keys()) if (lbWord(w)) all.add(w);
  d.fam = w => { const f = d.lb.get(w); return f == null ? -1 : f; };
  d.words = [...all].filter(d.isWord).sort((a, b) => d.fam(b) - d.fam(a) || (a < b ? -1 : a > b ? 1 : 0));
  return d;
}

// ------------------------------------------------------------------ rhymes
const WEAK = { AH: 1, IH: 1, ER: 1 };                 // vowels that are reduced when CMU marks them 0
// first parts a compound may have besides whole words of three letters or more
const PREFIX = { un: 1, re: 1, up: 1, in: 1, on: 1, by: 1, non: 1, pre: 1, mis: 1, sub: 1, out: 1, semi: 1, anti: 1 };
// and, for a word CMU does not have, these ("deplane", "belay", "entrain", "cochair"); not where CMU's own words are
// measured, where they would split words that are no compounds ("entree" is not en + tree, nor "despot" de + spot)
const PREFIX_TOO = { de: 1, be: 1, en: 1, em: 1, co: 1 };
// The end of one pronunciation: the last vowel, its stress and what follows, with AO read as AA except before R.
function ending(ph) {
  let i = ph.length - 1; while (i >= 0 && !/[012]$/.test(ph[i])) i--;
  if (i < 0) return null;
  let v = ph[i].slice(0, -1); const coda = ph.slice(i + 1);
  if (v === 'AO' && coda[0] !== 'R') v = 'AA';
  return { key: coda.length ? v + ' ' + coda.join(' ') : v, v, s: +ph[i].slice(-1), open: !coda.length };
}
const keyOfTarget = s => { const p = s.split(' '); if (p[0] === 'AO' && p[1] !== 'R') p[0] = 'AA'; return p.join(' '); };
// rule 2: is this last syllable strong enough to rhyme on? (a final IY: only with the main stress or spelled "ee")
const strong = (e, w) => e.v === 'IY' && e.open ? e.s === 1 || /ee$/.test(w) : e.s > 0 || !WEAK[e.v];
const TAIL_SURE = 0.8;  // a last part must keep its sound in 4 of 5 of the compounds CMU has (see `tails`)
const SPELL_SURE = 0.5; // and be said that way at the end of at least half the CMU words spelled with it (`endsIn`)
// The ending rule (c): [least words, share that must rhyme] for one-syllable words and for longer ones
const BY_ENDING = { mono: [4, 0.95], poly: [5, 0.95] };
// a last part this familiar (Linguabase) makes a compound a real one ("bobcat", "pancake"), whose ending says
// nothing about how other words with those letters sound
const COMMON = 0.9;
let RH = null;
// Every rhyme list at once: list -> { words: [...], how: Map(word -> 'cmu' | 'compound' | 'past' | 'ending') };
// RH.spaced: Map(compound -> "first last"), the compound written as two words
function rhymes() {
  if (RH) return RH;
  const d = data(), byKey = new Map(), lists = {};
  for (const L in RHYMES) { lists[L] = { words: [], how: new Map() }; byKey.set(keyOfTarget(RHYMES[L][1]), L); }
  const listsOf = (prons, w) => { // the lists these pronunciations rhyme with, by rules 1 and 2
    const out = [];
    for (const ph of prons) { const e = ending(ph); if (!e) continue; const L = byKey.get(e.key); if (L && strong(e, w) && out.indexOf(L) < 0) out.push(L); }
    return out;
  };
  const memo = new Map();
  const cmuLists = w => { let out = memo.get(w); if (!out) memo.set(w, out = listsOf(d.cmu.get(w) || [], w)); return out; };
  // does one of these pronunciations end in `key` on a syllable strong enough to rhyme on?
  const endsLike = (prons, key) => prons.some(ph => { const e = ending(ph); return e && e.key === key && (e.s > 0 || !WEAK[e.v]); });
  const keyOf = w => { const e = ending(d.cmu.get(w)[0]); return e && e.key; };

  // A form of a shorter word ("abated", "briefly", "frosty", "frothing"): never read as a compound, and never
  // guessed from its ending (an -ing, -ly or -y on the end is not stressed: "ripply" is not a rhyme for SKY)
  const inflected = w => {
    const cut = (n, add) => d.real(w.slice(0, -n) + (add || ''));
    const dbl = n => w.length > n + 3 && w[w.length - n - 1] === w[w.length - n - 2] && d.real(w.slice(0, -n - 1));
    if (/ed$/.test(w)) return cut(1) || cut(2) || dbl(2);
    if (/ing$/.test(w)) return cut(3) || cut(3, 'e') || dbl(3) || (/cking$/.test(w) && cut(4));   // "picnicking"
    if (/ly$/.test(w)) return cut(2) || cut(3, 'y') || cut(1, 'e') || cut(4);
    if (/ey$/.test(w)) return cut(2) || cut(2, 'y') || cut(2, 'ie');                               // "monkey", "pinkey"
    if (/y$/.test(w)) return cut(1) || cut(1, 'e') || dbl(1);
    return false;
  };
  // a. compounds. A word is read as first part + last part at the first place (the longest last part) where both
  // are words; a form of a shorter word is never read as one.
  const split = (w, more) => {
    for (let i = 2; i <= w.length - 3; i++) {
      const a = w.slice(0, i), b = w.slice(i);
      if (d.cmu.has(b) && d.real(b) && (PREFIX[a] || (more && PREFIX_TOO[a]) || (i >= 3 && d.real(a)))) return inflected(w) ? null : b;
    }
    return null;
  };
  // How far a last part can be trusted is measured on the compounds CMU does have: "ball" keeps its sound in all 25
  // ("baseball" .. "snowball"), "rot" in neither of 2 ("carrot", "parrot"), "try" in 1 of 13 ("pantry", "poetry"),
  // and "ling" and "ton" lose their stress ("duckling", "button": a weak vowel must keep a stress mark to count).
  const tails = new Map(); // last part -> { n, ok }
  for (const [w, prons] of d.cmu) {
    if (!d.real(w)) continue;
    const b = split(w); if (!b) continue;
    const kb = keyOf(b); if (!kb) continue;
    let t = tails.get(b); if (!t) tails.set(b, t = { n: 0, ok: 0 });
    t.n++; if (endsLike(prons, kb)) t.ok++;
  }
  // ...and on every CMU word that ends in the same letters, compound or not: "one" ends "anyone", but also
  // "alone", "phone", "ozone" and 120 more, so a word CMU does not have that merely looks like x + "one"
  // ("quinone", "debone") is not taken for one. Not measured for last parts that end like an inflection
  // (-ing, -ed, -s), where every participle would count against them.
  const endsIn = new Map(); // last part -> { n, ok }
  for (const [w, prons] of d.cmu) {
    if (!d.real(w)) continue;
    for (let k = 3; k < w.length; k++) {
      const b = w.slice(-k); if (!d.cmu.has(b) || /(?:ing|ed|s)$/.test(b)) continue;
      const kb = keyOf(b); if (!kb) continue;
      let t = endsIn.get(b); if (!t) endsIn.set(b, t = { n: 0, ok: 0 });
      t.n++; if (endsLike(prons, kb)) t.ok++;
    }
  }
  const sure = b => {
    const t = tails.get(b) || { n: 0, ok: 0 }, s = endsIn.get(b);
    if (s && s.n >= 3 && s.ok < s.n * SPELL_SURE) return false;
    return t.ok >= t.n * TAIL_SURE && (b.length > 3 || t.ok > 0); // a three-letter one needs a CMU compound behind it
  };
  // A last part that could be an "-ing" put on a word we do not know ("gasking" is not gas + king, nor "munting"
  // mun + ting) also needs a CMU compound with it, or Linguabase's two-word entry ("nose ring", "bull ring").
  const compound = (w, more) => {
    const b = split(w, more); if (!b || !sure(b)) return [];
    if (/^[^aeiou]ing$/.test(b) && !(tails.get(b) || {}).ok && !d.phrase.has(w.slice(0, -b.length) + ' ' + b)) return [];
    return listsOf([d.cmu.get(b)[0]], b);
  };

  // b. a regular past tense of a word CMU has: the stem's sounds, then D (T after a voiceless sound). When CMU has
  // the stem this decides, rhyme or not: "gambolled" is "gambol" + d, however other words in -olled sound.
  const past = w => {
    if (!/ed$/.test(w)) return null;
    let known = false; const out = [];
    for (const stem of [w.slice(0, -1), w.slice(0, -2), w.length > 4 && w[w.length - 3] === w[w.length - 4] ? w.slice(0, -3) : '']) {
      if (!stem || !d.cmu.has(stem) || !d.real(stem)) continue;
      known = true;
      for (const ph of d.cmu.get(stem)) {
        const last = ph[ph.length - 1]; if (last === 'T' || last === 'D' || /[012]$/.test(last)) continue;
        const e = ending(ph.concat(/^(P|K|F|TH|S|SH|CH)$/.test(last) ? 'T' : 'D')), L = e && byKey.get(e.key);
        if (L && strong(e, w) && out.indexOf(L) < 0) out.push(L);
      }
      if (out.length) break;
    }
    return known ? out : null;
  };

  // c. word endings, learnt from the CMU words that are words here and are neither real compounds nor forms of
  // other words (those two kinds have rules of their own, and the endings of compounds say nothing about other
  // words: "pancake" and "cupcake" do not make "shiitake" rhyme with CAKE, nor "bobcat" "ducat" with CAT). A real
  // compound ends in a familiar word and sounds like it; "arcane" (arc + ane) and "carrot" (car + rot) are no
  // compounds and count. A one-syllable word goes by its spelling from its only vowel group on; a longer one by its
  // last 3 to 6 letters, the longest ending with enough words behind it.
  const groups = w => count(w.replace(/e$/, ''), /[aeiouy]+/g) || 1; // vowel groups, a final silent e aside
  const rime = w => { const m = /[aeiouy]+[^aeiouy]*e?$/.exec(w); return m && groups(w) === 1 ? m[0] : null; };
  const wOnset = w => (/^(w|wh|qu|squ|sw|tw|dw|thw)/.test(w) ? 'w' : '');   // "what", "swat", "war": w changes the vowel
  const realCompound = w => { const b = split(w); return !!b && d.fam(b) >= COMMON && endsLike(d.cmu.get(w), keyOf(b)); };
  const mono = new Map(), poly = new Map(); // ending -> { n, hit: { list: count } }
  const tally = (m, k, ls) => { let t = m.get(k); if (!t) m.set(k, t = { n: 0, hit: {} }); t.n++; for (const L of ls) t.hit[L] = (t.hit[L] || 0) + 1; };
  for (const [w, prons] of d.cmu) {
    if (!d.real(w) || inflected(w)) continue;
    const ls = cmuLists(w), syl = Math.min(...prons.map(ph => ph.filter(p => /[012]$/.test(p)).length));
    if (syl === 1) { const r = rime(w); if (r) tally(mono, wOnset(w) + r, ls); }
    else if (!realCompound(w)) for (let k = 3; k <= 6 && k < w.length; k++) tally(poly, w.slice(-k), ls);
  }
  const byEnding = w => {
    if (groups(w) === 1) {
      const r = rime(w), t = r && mono.get(wOnset(w) + r); if (!t || t.n < BY_ENDING.mono[0]) return [];
      return Object.keys(t.hit).filter(L => t.hit[L] >= t.n * BY_ENDING.mono[1]);
    }
    for (let k = Math.min(6, w.length - 1); k >= 3; k--) {
      const t = poly.get(w.slice(-k));
      if (t && t.n >= BY_ENDING.poly[0]) return Object.keys(t.hit).filter(L => t.hit[L] >= t.n * BY_ENDING.poly[1]);
    }
    return [];
  };

  const add = (L, w, how) => { if (w !== RHYMES[L][0] && !lists[L].how.has(w) && !SAID_OTHERWISE.has(w)) { lists[L].how.set(w, how); lists[L].words.push(w); } };
  // an "-ing" put on a word is never stressed, though CMU marks a few IH2 ("texting", "puking", "coiling")
  const ingForm = w => /...ing$/.test(w) && inflected(w);
  for (const w of d.words) {
    const prons = d.cmu.get(w);
    if (prons) {
      for (const L of cmuLists(w)) if (L !== 'rhring' || !ingForm(w)) add(L, w, 'cmu');
      // CMU's marks on a final "ee" sound are a muddle ("latchkey" and "company" both 2): a compound says which
      if (prons.some(ph => { const e = ending(ph); return e && e.key === 'IY' && e.s === 2; })) for (const L of compound(w)) add(L, w, 'compound');
      continue;
    }
    // a word CMU does not have: a compound decides if it is one, else a past tense, else (not a form of another
    // word) its ending
    if (split(w, true)) { for (const L of compound(w, true)) add(L, w, 'compound'); continue; }
    const p = past(w);
    if (p) { for (const L of p) add(L, w, 'past'); continue; }
    if (inflected(w)) continue;
    for (const L of byEnding(w)) add(L, w, 'ending');
  }
  // A compound also counts written as two words where Linguabase has it that way, familiar (0.62 or more), both
  // parts words of three letters or more: "door mat", "group chat", "honey bee" (not "for mat", "in sight", "go on").
  // Word prompts take only the exact spelling, so the two-word one has to be listed.
  const spaced = new Map();
  for (const L in lists) for (const w of lists[L].words) {
    if (spaced.has(w)) continue;
    let two = null, f = LB_FAMILIAR;
    for (let i = 3; i <= w.length - 3; i++) {
      const a = w.slice(0, i), b = w.slice(i), g = d.phrase.get(a + ' ' + b);
      if (g != null && g >= f && d.isWord(a) && d.isWord(b)) { two = a + ' ' + b; f = g; }
    }
    if (two) spaced.set(w, two);
  }
  RH = lists; RH.spaced = spaced; RH._ = { tails, endsIn, sure, split, inflected, compound, past, byEnding, cmuLists, mono, poly };
  return RH;
}

// ------------------------------------------------------------------ patterns
const PAT = {};
function pattern(L) {
  if (PAT[L]) return PAT[L];
  const d = data(), test = PATTERNS[L], min = MIN[L] || 0;
  return PAT[L] = d.words.filter(w => w.length >= min && test(w, d));
}

// ------------------------------------------------------------------ jobs and feeds
const jobs = [
  // The CMU Pronouncing Dictionary (Carnegie Mellon University, BSD-style licence: keep the copyright notice with
  // any copy of the file; we keep none, only the words it lets us work out): about 135,000 entries, one
  // pronunciation a line ("acrobat AE1 K R AH0 B AE2 T"; the digit after a vowel is its stress).
  { id: 'cmudict', url: 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict', file: 'cmudict.dict' },
];
const feeds = {};
// Each feed keeps what build.js had for the list (Abyssal's hand-checked answers for palindromes and rhlight) and
// adds the computed words; entry() cleans each one and applies the school-safe filter. With a file missing the
// feed adds nothing (build.js itself refuses a real build then: every file here belongs to a job).
const feed = (words, also) => h => h.base().concat(words().map(w => h.entry(w, also(w))).filter(Boolean));
for (const L in RHYMES) feeds[L] = feed(() => rhymes()[L].words, w => { const two = rhymes().spaced.get(w); return two ? [two] : []; });
for (const L in PATTERNS) feeds[L] = feed(() => pattern(L), () => []);

module.exports = () => ({ jobs, feeds });
// for the tests and for anyone who wants to ask "why does this word count?"
module.exports.lab = { RHYMES, PATTERNS, MIN, ANIMALS, NUMBERS, data, rhymes, pattern, ending, strong };

// NOT_BY_RULE: hand-written rhymes the rule does not give, and why (they stay answers: the hand list is kept).
//   phrases (CMU is single words): "family tree", "teddy bear", "hot cross bun", "tick tock" and the like
//   a weak last syllable: RING "morning", "evening", "building", "wedding", "pudding", "ceiling", "clothing",
//     "bowling", "icing", "darling", "starling", "sibling", "sapling", "seedling", "duckling", "dumpling", "viking",
//     "earring", "something", "nothing" (IH0 NG); FUN "skeleton", "cinnamon", "comparison", "unison", "galleon"
//     (AH0 N); HOT "carrot", "parrot" (AH0 T); SOCK "hammock", "havoc" (AH0 K); SKY "passerby" (CMU has IY0, an
//     error); MOON "fortune" by its first pronunciation
//   another sound in CMU: FUN "mastodon" (AA N); NICE "merchandise" (AY Z); TOP "cyclops" (ends P S);
//     CAKE "sheikh" (CMU has only the "sheek" pronunciation); STAR "boudoir" (CMU's OY R is an error)
//   not in CMU and not a compound, a past tense or a safe ending: see the test notes with this change
