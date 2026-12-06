// SPEC 2 additions: the guard names (q in a list's rank line: never guessed into another answer, only a button),
// a place with its state or country after it (geography prompts only, level A), "isle of" / "island of" / "desert"
// stripped, and no plural made from a two-letter spelling.
const {load,ok,eq,done}=require('./lib');
const g=load({bank:['l-eu','l-europe','l-states','p13','l-deserts','l-islands','l-animals','l-capitals']});
const P=q=>{const p=g.P.find(p=>p.q===q);if(!p)throw new Error('no prompt '+q);return p};
const hit=(p,t)=>{const e=g.check(p,t);return e?e.n+' '+g.check.how:null};
const eu=P('Name a country in the European Union'),europe=P('Name a country in Europe');

// ---- guard names
eq(hit(eu,'iceland'),'ireland fix','without q, Iceland is guessed as Ireland (the old behaviour)');
g.ctx.DW_EXT.rank('eu',{q:'iceland;australia;republic of iceland'});
eq(hit(eu,'iceland'),null,'with q, Iceland is not guessed into Ireland');
ok(g.suggest(eu,'iceland').some(e=>e.n==='ireland'),'... but Ireland is offered as a button');
eq(hit(eu,'australia'),null,'Australia is not Austria');
eq(hit(eu,'ireland'),'ireland exact','Ireland itself still counts');
eq(hit(eu,'irelnd'),'ireland fix','a real slip of the finger is still guessed');
eq(hit(eu,'austrai'),'austria fix','... and another');
eq(hit(eu,'Iceland '),null,'the guard matches the typed answer after norm (spaces, case)');
eq(hit(europe,'iceland'),'iceland exact','another list is not touched by eu\'s q');
g.ctx.DW_EXT.rank('eu',{q:''});
eq(hit(eu,'iceland'),'ireland fix','an empty q is no guard');
g.ctx.DW_EXT.rank('eu',{});

// ---- a place with its state or country after it
const tx=P('Name a city in Texas');
for(const t of ['Houston Texas','houston, texas','Houston TX','Houston, TX, USA','houston texas united states'])eq(hit(tx,t),'houston same',t);
eq(hit(tx,'Texas'),null,'the qualifier alone is nothing');
eq(hit(tx,'Houston Ohio'),'houston same','any state or country is taken off (the place before it decides)');
eq(hit(tx,'Springfield Texas'),hit(tx,'Springfield')&&hit(tx,'Springfield').replace(/ \w+$/,' same'),'the place must be an answer by itself');
const cap=P('Name a capital city');
for(const t of ['Paris France','paris, france','London England','Tokyo Japan'])ok(/ (same|exact)$/.test(hit(cap,t)||''),t+' -> '+hit(cap,t));
const an=P('Name an animal');
eq(hit(an,'lion texas'),null,'not on a prompt outside geography');

// ---- isle of, island of, desert
eq(hit(P('Name a desert'),'Sahara Desert'),'sahara same','Sahara Desert');
ok(/^crete /.test(hit(P('Name an island'),'Island of Crete')||''),'Island of Crete -> '+hit(P('Name an island'),'Island of Crete'));
ok(/^crete /.test(hit(P('Name an island'),'the isle of crete')||''),'the isle of crete');

// ---- no plural from a two-letter spelling
const st=P('Name a US state');
g.ctx.DW_EXT.rank('states',{a:'georgia|ga;hawaii|hi'});
eq(hit(st,'ga'),'georgia exact','a state code added as a spelling counts');
eq(hit(st,'gas'),null,'"gas" is not GA');
eq(hit(st,'his'),null,'"his" is not HI');
eq(hit(st,'georgias'),'georgia same','a plural of a longer name still counts');
g.ctx.DW_EXT.rank('states',{});
done('t11-guard-places');
