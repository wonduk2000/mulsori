/* Mulsori shared music engine: sampled instruments, 100 pieces, real field recordings.
   Used by index.html (Korean) and pi/index.html (English). Set window.MS_BASE before loading ('' or '../').
   Sample credits: Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0);
   other instruments from FluidR3_GM via soundfont-for-samplers (MIT);
   rain/water recordings from the sounds-for-focus collection (MIT, based on Moodist). */
(function(){
const BASE=window.MS_BASE||'';
const KO=(document.documentElement.lang||'ko').startsWith('ko');

/* ---------- instruments ---------- */
const INS={
 piano:{ko:'그랜드 피아노',en:'Grand piano',g:1.55},
 harp:{ko:'하프',en:'Harp',g:4.2},
 guitar:{ko:'클래식 기타',en:'Nylon guitar',g:4.0},
 epiano:{ko:'일렉트릭 피아노',en:'Electric piano',g:5.0},
 marimba:{ko:'마림바',en:'Marimba',g:4.6},
 cello:{ko:'첼로',en:'Cello',g:2.2,sus:1},
 strings:{ko:'현악 합주',en:'Strings',g:2.1,sus:1},
 flute:{ko:'플루트',en:'Flute',g:2.3,sus:1},
 shaku:{ko:'대나무 피리',en:'Bamboo flute',g:1.9,sus:1},
 pad:{ko:'포근한 신스 패드',en:'Warm pad',g:2.8,sus:1},
 choir:{ko:'허밍 합창',en:'Soft choir',g:3.2,sus:1}};
const SN=[0,3,6,9],SNAME={0:'C',3:'Ds',6:'Fs',9:'A'};
const BUF={},LOADING={};
function sampleFor(m){let best=null,bd=99;for(let o=1;o<=7;o++)for(const s of SN){const mm=12*(o+1)+s,d=Math.abs(mm-m);if(d<bd){bd=d;best=[SNAME[s]+o,mm]}}return best}
function loadIns(ac,id){if(BUF[id]||LOADING[id]||!INS[id])return LOADING[id];BUF[id]=null;
  const jobs=[];for(let o=1;o<=7;o++)for(const s of SN){const n=SNAME[s]+o;jobs.push(fetch(BASE+'snd/'+id+'/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(b=>b?new Promise(res=>ac.decodeAudioData(b,x=>res([n,x]),()=>res(null))):null).catch(()=>null))}
  return LOADING[id]=Promise.all(jobs).then(a=>{const m={};a.forEach(x=>{if(x)m[x[0]]=x[1]});if(Object.keys(m).length)BUF[id]=m;LOADING[id]=null})}
function play(ac,dest,id,t,m,dur,v){const set=BUF[id];if(!set){loadIns(ac,id);return false}
  let [n,mm]=sampleFor(m);let b=set[n];
  if(!b){const k=Object.keys(set);if(!k.length)return false;n=k[0];b=set[n];mm=null}
  if(mm===null){const mt=/^(C|Ds|Fs|A)(\d)$/.exec(n);mm=12*(+mt[2]+1)+{C:0,Ds:3,Fs:6,A:9}[mt[1]]}
  const I=INS[id],src=ac.createBufferSource(),g=ac.createGain();src.buffer=b;src.playbackRate.value=2**((m-mm)/12);
  if(I.sus&&dur>2.2){src.loop=true;src.loopStart=.9;src.loopEnd=2.5}
  const peak=v*I.g*2.6,rel=I.sus?.9:(id==='piano'?.6:.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+(I.sus?.08:.004));
  const off=t+Math.max(.15,dur);g.gain.setValueAtTime(peak,off);g.gain.setTargetAtTime(0,off,rel/3);
  src.connect(g);g.connect(dest);src.start(t);src.stop(off+rel*2+.1);return true}

/* ---------- pieces ---------- */
const NI={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mid=n=>{const x=/^([A-G])(#|b)?(-?\d)$/.exec(n);return 12*(+x[3]+1)+NI[x[1]]+(x[2]==='#'?1:x[2]==='b'?-1:0)};
const CQ={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],sus4:[0,5,7],dim:[0,3,6]};
function chordNotes(name){const x=/^([A-G])(#|b)?(.*)$/.exec(name);const r=NI[x[1]]+(x[2]==='#'?1:x[2]==='b'?-1:0);return {r,iv:CQ[x[3]]||CQ['']}}
function parseMel(str,ev,ins,vel,tr=0){let t=0,d=1;str.trim().split(/\s+/).forEach(tok=>{const [n,ds]=tok.split(':');if(ds)d=+ds;if(n!=='r')n.split('+').forEach((x,k)=>ev.push({t,m:mid(x)+tr,d,v:vel,k,ins}));t+=d});return t}
/* accompaniment from chord names per bar; 'A/B' splits a bar; 'r' rests */
function accomp(chords,meter,style,ev,ins,vel,lo=48){let t=0;chords.trim().split(/\s+/).forEach(bar=>{const parts=bar.split('/'),len=meter/parts.length;
  parts.forEach(cn=>{if(cn!=='r'){const {r,iv}=chordNotes(cn);let root=lo+((r-lo%12)+120)%12;if(root>lo+7)root-=12;const tones=iv.map(i=>root+12+i);pat(style,t,len,root,tones,ev,ins,vel)}t+=len})});return t}
function pat(style,t,len,root,tones,ev,ins,vel){const P=(tt,m,d,v=vel,k=0)=>ev.push({t:tt,m,d,v,k,ins});
  if(style==='block'){P(t,root,len,vel*.9);tones.slice(0,3).forEach((m,k)=>P(t,m,len,vel*.7,k+1));return}
  if(style==='waltz'){P(t,root,len,vel);for(let b=1;b<len;b++)tones.slice(1,3).forEach((m,k)=>P(t+b,m,1,vel*.6,k));return}
  if(style==='sparse'){P(t,root,len,vel*.9);P(t,tones[2]||tones[1],len,vel*.5,1);if(len>=3)P(t+len/2,tones[1]+12,len/2,vel*.4,2);return}
  if(style==='harp'){const up=[root,root+7,tones[0],tones[1],tones[2],tones[0]+12,tones[1]+12,tones[2]+12];const step=len/8;up.forEach((m,i)=>P(t+i*step,m,len-i*step,vel*(.9-i*.05),0));return}
  if(style==='pick'){const seq=[root,tones[2],tones[1]+12,tones[2]];const step=.5;for(let i=0;i*step<len-.01;i++)P(t+i*step,seq[i%4]+(i%4===0&&i>0?7:0),1.2,vel*(i%4===0?.9:.6));return}
  /* arp (default): broken chord in eighths */
  const seq=[root,root+7,tones[0],tones[1],tones[2],tones[1],tones[0],root+7];for(let i=0;i*.5<len-.01;i++)P(t+i*.5,seq[i%8],1.5,vel*(i%4===0?.9:.65))}
function mk(o){const ev=[];let len=0;const reps=o.rep||1;
  for(let r=0;r<reps;r++){const off=len;const sub=[];let l=0;
    if(o.mel)l=Math.max(l,parseMel(o.mel,sub,o.mi||o.ins,o.mv||.5,o.tr||0));
    if(o.ch)l=Math.max(l,accomp(o.ch,o.meter||4,o.st||'arp',sub,o.ai||o.ins,o.av||.3,o.lo||48));
    if(o.ch2)l=Math.max(l,accomp(o.ch2,o.meter||4,o.st2||'block',sub,o.ai2,o.av2||.18,o.lo2||48));
    sub.forEach(e=>{e.t+=off;ev.push(e)});len=off+l}
  ev.sort((a,b)=>a.t-b.t);return {nm:o.nm,en:o.en,by:o.by||'',byEn:o.byEn||o.by||'',c:o.c||'classic',bpm:o.bpm,hold:o.hold||1.1,ev,len,ins:o.ai||o.ins}}

const CLASSIC=[
 mk({nm:'환희의 송가',en:'Ode to Joy',by:'베토벤',byEn:'Beethoven',bpm:62,ins:'piano',rep:2,
  mel:'E5:1 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 E5:1.5 D5:.5 D5:2 E5:1 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2 D5:1 D5 E5 C5 D5 E5:.5 F5 E5:1 C5 D5 E5:.5 F5 E5:1 D5 C5 D5 G4:2 E5:1 E5 F5 G5 G5 F5 E5 D5 C5 C5 D5 E5 D5:1.5 C5:.5 C5:2',
  ch:'C G C G C G C G/C G/C G/C G C/G C G C G/C',st:'arp'}),
 mk({nm:'그린슬리브스',en:'Greensleeves',by:'잉글랜드 민요',byEn:'English folk',bpm:96,ins:'guitar',mi:'flute',meter:3,mv:.42,av:.34,
  mel:'r:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:3 A4:2 r:1 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:3 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:3 A4:3',
  ch:'r Am C G G Am E E Am Am C G G Am E Am Am C C G G Am E E E C C G G Am E Am Am',st:'pick'}),
 mk({nm:'고요한 밤',en:'Silent Night',by:'그루버',byEn:'Gruber',bpm:60,ins:'harp',mi:'piano',meter:3,av:.3,
  mel:'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:3 C4:3',
  tr:12,ch:'C C C C G G C C F F C C F F C C G G C C C G C C',st:'harp',lo:43}),
 mk({nm:'어메이징 그레이스',en:'Amazing Grace',by:'미국 찬송가',byEn:'American hymn',bpm:66,ins:'piano',mi:'cello',meter:3,mv:.42,
  mel:'r:2 D4:1 G4:2 B4:.5 G4:.5 B4:2 A4:1 G4:2 E4:1 D4:2 D4:1 G4:2 B4:.5 G4:.5 B4:2 A4:1 D5:3 D5:2 B4:1 D5:1.5 B4:.5 D5:.5 B4:.5 G4:2 D4:1 E4:1.5 G4:.5 G4:.5 E4:.5 D4:2 D4:1 G4:2 B4:.5 G4:.5 B4:2 A4:1 G4:3 G4:3',
  ch:'r G G C G G G D D G G C G G D G G',st:'waltz',lo:43}),
 mk({nm:'스카버러 페어',en:'Scarborough Fair',by:'잉글랜드 민요',byEn:'English folk',bpm:84,ins:'harp',mi:'flute',meter:3,mv:.4,
  mel:'D4:2 D4:1 A4:2 A4:1 E4:1.5 F4:.5 E4:1 D4:3 r:1 A4:1 C5:1 D5:2 C5:1 A4:1 B4:1 G4:1 A4:3 r:2 D5:1 D5:2 D5:1 C5:2 A4:1 A4:1 G4:1 F4:1 E4:1 C4:2 D4:2 A4:1 G4:2 F4:1 E4:1 D4:1 C4:1 D4:3 D4:3',
  tr:12,ch:'Dm Dm C Dm Dm F G Dm Dm Dm F F C Dm C C Dm Dm',st:'harp',lo:38}),
 mk({nm:'올드 랭 사인',en:'Auld Lang Syne',by:'스코틀랜드 민요',byEn:'Scottish folk',bpm:66,ins:'piano',mi:'strings',mv:.32,av:.3,
  mel:'r:3 D4:1 G4:1.5 G4:.5 G4:1 B4:1 A4:1.5 G4:.5 A4:1 B4:.5 A4:.5 G4:1.5 G4:.5 B4:1 D5:1 E5:3 E5:1 D5:1.5 B4:.5 B4:1 G4:1 A4:1.5 G4:.5 A4:1 B4:.5 A4:.5 G4:1.5 E4:.5 E4:1 D4:1 G4:3 E5:1 D5:1.5 B4:.5 B4:1 G4:1 A4:1.5 G4:.5 A4:1 E5:1 D5:1.5 B4:.5 B4:1 D5:1 E5:3 G5:1 D5:1.5 B4:.5 B4:1 G4:1 A4:1.5 G4:.5 A4:1 B4:.5 A4:.5 G4:1.5 E4:.5 E4:1 D4:1 G4:4',
  ch:'r G D G C G D C/D G G D G C G D C/D G',st:'arp',lo:43}),
 mk({nm:'아침 기분 (주제)',en:'Morning Mood (theme)',by:'그리그',byEn:'Grieg',bpm:54,ins:'harp',mi:'flute',meter:3,mv:.4,rep:2,
  mel:'G#5:1 E5:.5 D#5:1 C#5:.5 D#5:1 E5:.5 G#5:1 E5:.5 D#5:1 C#5:.5 D#5:1 E5:.5 D#5:1 E5:.5 G#5:1 E5:.5 G#5:1 A5:.5 F#5:1 A5:.5 G#5:1 E5:.5 D#5:1 C#5:.5 B4:3',
  ch:'E E E E E E A/E B',st:'harp',meter:1.5,lo:40}),
 mk({nm:'인간 소망의 기쁨 (주제)',en:'Jesu, Joy of Man\'s Desiring (theme)',by:'바흐',byEn:'Bach',bpm:66,ins:'strings',mi:'piano',meter:3,mv:.42,av:.16,rep:2,
  mel:'G4:.3333 A4:.3333 B4:.3334 D5:.3333 C5 C5:.3334 E5:.3333 D5 D5:.3334 G5:.3333 F#5 G5:.3334 D5:.3333 B4 G4:.3334 A4:.3333 B4 C5:.3334 D5:.3333 E5 D5:.3334 C5:.3333 B4 A4:.3334 B4:.3333 G4 F#4:.3334 G4:.3333 A4 B4:.3334 E4:.3333 G4 F#4:.3334 G4:1',
  ch:'G C G G G C D D D G Em G',meter:1,st:'block',lo:43}),
 mk({nm:'평균율 1번 전주곡 (하프)',en:'Prelude in C (harp)',by:'바흐',byEn:'Bach',bpm:52,ins:'harp',av:.42,
  ch:'C Dm7 G7 C Am D7 G Cmaj7 Am7 D7 G Gdim Dm Fdim C F Dm7 G7 C C7 F Fmaj7 Dm7 G7 C',st:'harp',lo:36}),
 mk({nm:'캐논 (현악과 하프)',en:'Canon in D (strings & harp)',by:'파헬벨',byEn:'Pachelbel',bpm:54,ins:'harp',ai2:'strings',av:.34,av2:.14,rep:3,
  ch:'D A Bm F#m G D G A D A Bm F#m G D G A',st:'harp',ch2:'D A Bm F#m G D G A D A Bm F#m G D G A',st2:'block',lo:38}),
 mk({nm:'짐노페디 1번 (기타)',en:'Gymnopédie No. 1 (guitar)',by:'사티',byEn:'Satie',bpm:62,ins:'guitar',mi:'guitar',meter:3,mv:.5,av:.4,
  mel:'r:12 F#5:1 A5 G5 F#5 C#5 B4 C#5 D5 A4:3 F#4:9 r:3 F#5:1 A5 G5 F#5 C#5 B4 C#5 D5 A4:3 C#5:3 F#5:3 E5:6',
  tr:-12,ch:'Gmaj7 Dmaj7 Gmaj7 Dmaj7 Gmaj7 Dmaj7 Gmaj7 Dmaj7 Gmaj7 Dmaj7 Gmaj7 Dmaj7 Gmaj7 Dmaj7',st:'waltz',lo:43}),
 mk({nm:'자장가 (뮤직 박스 느낌)',en:'Brahms Lullaby (music-box style)',by:'브람스',byEn:'Brahms',bpm:64,ins:'marimba',mi:'marimba',meter:3,mv:.5,av:.28,rep:2,
  mel:'A4:.5 A4 C5:2 A4:.5 A4 C5:2 A4:.5 C5 F5:1 E5:1.5 D5:.5 D5:1 C5:1 G4:.5 A4 Bb4:1 G4:1 G4:.5 A4 Bb4:2 G4:.5 Bb4 E5:.5 D5 C5:1 E5:1 F5:2',
  tr:12,ch:'F F F C C C C F',st:'waltz',lo:41}),
 mk({nm:'꿈속의 고향 (첼로)',en:'Going Home (cello)',by:'드보르자크',byEn:'Dvořák',bpm:44,ins:'piano',mi:'cello',mv:.42,av:.26,rep:2,
  mel:'E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4:1 E4 G4 E4 D4:4 E4:1.5 G4:.5 G4:2 E4:1.5 D4:.5 C4:2 D4:1 E4 D4 C4 C4:4',
  ch:'C C/F C G C C/F G C',st:'arp',lo:36}),
 mk({nm:'엘리제를 위하여 (일렉트릭 피아노)',en:'Für Elise (electric piano)',by:'베토벤',byEn:'Beethoven',bpm:100,ins:'epiano',mi:'epiano',mv:.5,av:.3,rep:2,meter:3,
  mel:'r:2 E5:.5 D#5 E5:.5 D#5 E5 B4 D5 C5 A4:1 r:.5 C4:.5 E4 A4 B4:1 r:.5 E4:.5 G#4 B4 C5:1 r:.5 E4:.5 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:1 r:.5 C4:.5 E4 A4 B4:1 r:.5 E4:.5 C5 B4 A4:3',
  ch:'r r Am E Am r Am E Am',st:'sparse',lo:45})];
CLASSIC.forEach(p=>p.c='classic');

/* ---------- generated calm / sleep pieces (original, by Claude) ---------- */
const ADJ_K=['달빛','별빛','새벽','고요한','포근한','잔잔한','푸른','은빛','따뜻한','느린','구름','바람','이슬','호수','숲속','창가','겨울','봄비','여름밤','가을'];
const ADJ_E=['Moonlit','Starlit','Dawn','Quiet','Cozy','Gentle','Blue','Silver','Warm','Slow','Cloud','Breeze','Dew','Lake','Forest','Window','Winter','Spring Rain','Summer Night','Autumn'];
const NOUN_K=['산책','자장가','꿈','편지','노래','왈츠','정원','오솔길','물결','숨결','쉼표','안개','등불','이불','별','섬','강가','오두막','기도','다락방'];
const NOUN_E=['Walk','Lullaby','Dream','Letter','Song','Waltz','Garden','Path','Ripples','Breath','Pause','Mist','Lantern','Blanket','Star','Island','Riverside','Cabin','Prayer','Attic'];
const PROGS=[[0,4,5,3],[0,5,3,4],[5,3,0,4],[0,3,5,4],[0,2,3,4],[1,4,0,5],[0,4,5,2,3,0,3,4],[5,4,3,4],[0,3,0,4],[3,4,2,5],[0,5,1,4],[3,0,4,5]];
const SCALE=[0,2,4,5,7,9,11];
const COMBOS={calm:[['piano','piano','arp'],['harp','flute','harp'],['guitar','cello','pick'],['piano','cello','arp'],['epiano','epiano','arp'],['harp','harp','harp'],['strings','piano','block'],['marimba','flute','arp'],['guitar','guitar','pick'],['piano','strings','waltz'],['harp','piano','harp'],['epiano','flute','arp'],['guitar','shaku','pick']],
 sleep:[['pad','piano','block'],['piano','piano','sparse'],['harp','harp','harp'],['choir','harp','block'],['pad','shaku','block'],['strings','cello','block'],['piano','','sparse'],['harp','','harp'],['epiano','','sparse'],['pad','','block'],['guitar','','pick'],['choir','piano','block'],['marimba','','sparse']]};
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function gen(i,kind){const r=rng(9973*(i+1)+(kind==='sleep'?77:0)),pick=a=>a[Math.floor(r()*a.length)];
  const key=pick([0,2,3,5,7,8,10,-2,-4,-5]),prog=pick(PROGS),meter=kind==='sleep'?pick([3,4,4]):pick([3,4]),
    [ai,mi,st0]=COMBOS[kind][i%COMBOS[kind].length],st=meter===3&&st0==='arp'?'waltz':st0,
    bpm=kind==='sleep'?Math.round(46+r()*12):Math.round(58+r()*18),bars=prog.length===8?8:8;
  const chordAt=b=>{const d=prog[b%prog.length];return [0,2,4].map(k=>SCALE[(d+k)%7]+12*Math.floor((d+k)/7))};
  const ev=[],lo=45,len=bars*meter,base=60+key;
  const P=(t,m,d,v,ins,k=0)=>ev.push({t,m,d,v,k,ins});
  /* accompaniment */
  for(let rep=0;rep<4;rep++)for(let b=0;b<bars;b++){const t=(rep*bars+b)*meter,cs=chordAt(b),rootPc=(base+cs[0])%12;let root=lo+((rootPc-lo%12)+120)%12;if(root>lo+7)root-=12;
    const tones=cs.map(x=>root+12+x-cs[0]);pat(st,t,meter,root,tones,ev,ai,kind==='sleep'?.26:.3)}
  /* melody: phrase A, A', B, A */
  if(mi){const deg=[];let cur=7+Math.floor(r()*3);
    const RH=meter===4?(kind==='sleep'?[[4],[2,2],[3,1],[2,1,1]]:[[2,2],[1,1,2],[3,1],[1,1,1,1],[2,1,1],[1.5,.5,2]]):(kind==='sleep'?[[3],[2,1]]:[[2,1],[1,1,1],[3],[1.5,.5,1]]);
    const phrase=()=>{const out=[];for(let b=0;b<4;b++){const rh=b===3?(meter===4?[4]:[3]):pick(RH);let t=0;rh.forEach((d,j)=>{const ct=chordAt(b).map(x=>SCALE.indexOf(x%12)+7*Math.floor(x/12)).filter(x=>x>=0);
        if(j===0){let best=cur,bd=99;for(const c of ct)for(const o of [0,7,14]){const dd=Math.abs(c+o-cur);if(dd<bd&&c+o>=5&&c+o<=13){bd=dd;best=c+o}}cur=best}else cur=Math.max(5,Math.min(13,cur+pick([-2,-1,-1,1,1,2,0])));
        out.push([b*meter+t,cur,d]);t+=d})}return out};
    const A=phrase(),B=phrase();const A2=A.map(x=>[...x]);A2[A2.length-1][1]=7;
    const toM=d=>base+12+SCALE[((d%7)+7)%7]+12*Math.floor(d/7)-12;
    const sect=[A,A2,B,A2];for(let rep=0;rep<2;rep++)sect.forEach((ph,si)=>ph.forEach(([t,d,du])=>P((rep*4+si)*4*meter+t,toM(d),du,kind==='sleep'?.36:.42,mi)))}
  ev.sort((a,b)=>a.t-b.t);const total=Math.max(4*bars*meter,...ev.map(e=>e.t+e.d));
  const ni=i%20,nj=(i*7+Math.floor(i/20)*3+(kind==='sleep'?11:0))%20;
  return {nm:ADJ_K[ni]+' '+NOUN_K[nj],en:ADJ_E[ni]+' '+NOUN_E[nj],by:'',byEn:'',c:kind,bpm,hold:kind==='sleep'?1.4:1.15,ev,len:total,ins:ai}}
const GEN=[];const seen=new Set();for(let i=0;GEN.length<38;i++){const p=gen(i,'calm');if(seen.has(p.nm))continue;seen.add(p.nm);GEN.push(p)}
for(let i=0;GEN.length<76;i++){const p=gen(i+100,'sleep');if(seen.has(p.nm))continue;seen.add(p.nm);GEN.push(p)}

/* ---------- seasonal pieces (played automatically on special dates, never listed) ---------- */
const NN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const xc=(s,n)=>s.replace(/\b([A-G])(#|b)?/g,(m,a,b)=>NN[((NI[a]+(b==='#'?1:b==='b'?-1:0)+n)%12+12)%12]);
const slow=s=>s.replace(/:([\d.]+)/g,(m,d)=>':'+(+d*2));
const XMAS=[
 mk({nm:'징글벨',en:'Jingle Bells',by:'🎄',c:'xmas',bpm:72,ins:'harp',mi:'marimba',tr:12,mv:.4,st:'sparse',rep:2,
  mel:'E4:1 E4 E4:2 E4:1 E4 E4:2 E4:1 G4 C4:1.5 D4:.5 E4:4 F4:1 F4 F4:1.5 F4:.5 F4:1 E4 E4 E4:.5 E4:.5 E4:1 D4 D4 E4 D4:2 G4:2 E4:1 E4 E4:2 E4:1 E4 E4:2 E4:1 G4 C4:1.5 D4:.5 E4:4 F4:1 F4 F4:1.5 F4:.5 F4:1 E4 E4 E4:.5 E4:.5 G4:1 G4 F4 D4 C4:4',
  ch:'C C C C F C D7 G7 C C C C F C G7 C'}),
 mk({nm:'기쁘다 구주 오셨네',en:'Joy to the World',by:'🎄',c:'xmas',bpm:54,ins:'piano',st:'sparse',rep:2,
  mel:'C5:2 B4:1.5 A4:.5 G4:3 F4:1 E4:2 D4:2 C4:3 G4:1 A4:3 A4:1 B4:3 B4:1 C5:3 C5:1 C5:1 B4 A4 G4 G4:1.5 F4:.5 E4:1 C5:1 C5:1 B4 A4 G4 G4:1.5 F4:.5 E4:1 E4:1 E4:1 E4 E4 E4:.5 F4:.5 G4:3 F4:.5 E4:.5 D4:1 D4 D4 D4:.5 E4:.5 F4:3 E4:.5 D4:.5 C4:1 C5:2 A4:1 G4:1.5 F4:.5 E4:1 F4:1 E4:2 D4:2 C4:4',
  ch:'C F G7 C F G C C C C C C C G7 G7 C/F C C/G7 C'}),
 mk({nm:'참 반가운 성도여',en:'O Come, All Ye Faithful',by:'🎄',c:'xmas',bpm:58,ins:'piano',mi:'strings',mv:.36,st:'arp',
  mel:'r:3 G4:1 G4:2 D4:1 G4 A4:2 D4:2 B4:1 A4 B4 C5 B4:2 A4:1 G4 G4:2 F#4:1 E4 F#4:1 G4 A4 B4 F#4:2 E4:1.5 D4:.5 D4:4 D5:2 C5:1 B4 C5:2 B4:2 A4:1 B4 G4 A4 F#4:1.5 E4:.5 D4:1 G4 G4 F#4 G4 A4 G4:2 D4:1 B4 B4 A4 B4 C5 B4:2 A4:1 B4 C5 B4 A4 G4 F#4:2 G4:1 C5 B4:2 A4:1.5 G4:.5 G4:4',
  ch:'r G D G G D D D D G C/G D D/G G/D G G/C G C/G D/C G/D G'}),
 mk({nm:'천사 찬송하기를',en:'Hark! The Herald Angels Sing',by:'🎄',c:'xmas',bpm:60,ins:'harp',mi:'flute',mv:.4,st:'harp',
  mel:'D4:1 G4 G4:1.5 F#4:.5 G4:1 B4 B4 A4 D5 D5 D5:1.5 C5:.5 B4:1 A4 B4:2 D4:1 G4 G4:1.5 F#4:.5 G4:1 B4 B4 A4 D5 A4 A4:1.5 F#4:.5 F#4:1 E4 D4:2 D5:1 D5 D5 G4 C5 B4 B4:2 D5:1 D5 D5 G4 C5 B4 B4:2 E5:1 E5 E5 D5 C5 B4 C5:2 A4:1 B4:.5 C5 D5:1.5 G4:.5 G4:1 A4 B4:2 E5:1.5 E5:.5 E5:1 D5 C5 B4 C5:2 A4:1 B4:.5 C5 D5:1.5 G4:.5 G4:1 A4 G4:2',
  ch:'G G/D7 G D/G G G/D D A7/D G C/G G C/G C C D7 G/D7 C C D7 G'}),
 mk({nm:'저 들 밖에 한밤중에',en:'The First Noel',by:'🎄',c:'xmas',bpm:72,ins:'harp',mi:'cello',mv:.42,meter:3,st:'waltz',
  mel:'r:2 E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 A4:.5 B4:.5 C5:1 B4 A4 G4:2 A4:.5 B4:.5 C5:1 B4 A4 G4 A4 B4 C5 G4 F4 E4:2 E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 A4:.5 B4:.5 C5:1 B4 A4 G4:2 A4:.5 B4:.5 C5:1 B4 A4 G4 A4 B4 C5 G4 F4 E4:2 E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 C5:.5 B4:.5 A4:2 A4:1 G4:2 C5:1 B4 A4 G4 A4 B4 C5 G4 F4 E4:1 r:3',
  ch:'r C C F C F C C/G7 C C C F C F C C/G7 C C C F C G F G7/C C'}),
 mk({nm:'데크 더 홀',en:'Deck the Halls',by:'🎄',c:'xmas',bpm:64,ins:'guitar',tr:12,st:'pick',rep:2,
  mel:'G4:1.5 F4:.5 E4:1 D4 C4 D4 E4 C4 D4:.5 E4 F4 D4 E4:1.5 D4:.5 C4:1 B3 C4:2 G4:1.5 F4:.5 E4:1 D4 C4 D4 E4 C4 D4:.5 E4 F4 D4 E4:1.5 D4:.5 C4:1 B3 C4:2 D4:1.5 E4:.5 F4:1 D4 E4:1.5 F4:.5 G4:1 D4 E4:.5 F#4 G4:1 A4:.5 B4 C5:1 B4 A4 G4:2 G4:1.5 F4:.5 E4:1 D4 C4 D4 E4 C4 A4:.5 A4 A4 A4 G4:1.5 F4:.5 E4:1 D4 C4:2',
  ch:'C C F/C G7/C C C F/C G7/C G7 C D7 G C C F G7/C'}),
 mk({nm:'우리 모두 메리 크리스마스',en:'We Wish You a Merry Christmas',by:'🎄',c:'xmas',bpm:72,ins:'marimba',tr:12,mv:.42,meter:3,st:'waltz',rep:2,
  mel:'r:2 C4:1 F4 F4:.5 G4 F4 E4 D4:1 D4 D4 G4 G4:.5 A4 G4 F4 E4:1 C4 C4 A4 A4:.5 Bb4 A4 G4 F4:1 D4 C4:.5 C4 D4:1 G4 E4 F4:2 C4:1 F4 F4 F4 E4:2 E4:1 F4 E4 D4 C4:2 G4:1 A4 G4 F4 C5 C4 C4:.5 C4 D4:1 G4 E4 F4:3',
  ch:'r F Bb G7 C7 F Bb C7 F F C C7 F F Bb C7 F'}),
 mk({nm:'소나무야',en:'O Christmas Tree',by:'🎄',c:'xmas',bpm:66,ins:'epiano',tr:12,meter:3,st:'waltz',rep:2,
  mel:'r:2 G3:1 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1 G3:1 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1 G4:1 G4:.5 E4:.5 A4:1.5 G4:.5 G4:.5 F4:.5 F4:1.5 F4:.5 F4:.5 D4:.5 G4:1.5 F4:.5 F4:.5 E4:.5 E4:1 G3:1 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:2',
  ch:'r C C G7 C C C G7 C C G7 G7 C C C G7 C'}),
 mk({nm:'그 어린 주 예수',en:'Away in a Manger',by:'🎄',c:'xmas',bpm:62,ins:'harp',mi:'piano',tr:12,meter:3,st:'waltz',rep:2,
  mel:'r:2 C4:1 F4 F4 G4:.5 A4:.5 F4:1 F4 A4:.5 Bb4:.5 C5:1 C5 D5 Bb4:2 G4:.5 A4:.5 Bb4:1 Bb4 C5 A4 A4 F4:.5 A4:.5 G4:1 D4 F4 E4:2 C4:1 F4 F4 G4:.5 A4:.5 F4:1 F4 A4:.5 Bb4:.5 C5:1 C5 D5 Bb4:2 G4:.5 A4:.5 Bb4:1 Bb4 C5 A4 F4 A4:.5 G4:.5 F4:1 D4 E4 F4:3',
  ch:'r F F F Bb Bb F C7 C7 F F F Bb Bb F/C7 Bb/C7 F'}),
 mk({nm:'기뻐하라 신사들이여',en:'God Rest Ye Merry, Gentlemen',by:'🎄',c:'xmas',bpm:60,ins:'piano',mi:'cello',mv:.42,st:'arp',rep:2,
  mel:'r:3 E4:1 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 E4:1 E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4:3 B4:1 C5 A4 B4 C5 D5 E5 B4 A4 G4 E4 F#4 G4 A4:2 G4:1 A4 B4:2 C5:1 B4 B4 A4 G4 F#4 E4:2 G4:.5 F#4 E4:1 A4:2 G4:1 A4 B4 C5 D5 E5 B4 A4 G4 F#4 E4:4',
  ch:'r Em C/B7 Em/D Em Em C/B7 Em/D G Am G Em/D D Em Em/B7 Em D C B7 Em'}),
 mk({nm:'천사들의 노래가',en:'Angels We Have Heard on High',by:'🎄',c:'xmas',bpm:62,ins:'harp',mi:'choir',mv:.4,st:'harp',rep:2,
  mel:'B4:1 B4 B4 D5 D5:1.5 C5:.5 B4:2 B4:1 A4 B4 D5 B4:1.5 A4:.5 G4:2 B4:1 B4 B4 D5 D5:1.5 C5:.5 B4:2 B4:1 A4 B4 D5 B4:1.5 A4:.5 G4:2 D5:3 E5:.5 D5:.5 C5:3 D5:.5 C5:.5 B4:3 C5:.5 B4:.5 A4:3 B4:.5 A4:.5 G4:2 A4:1 D4 D4:2 G4:1 A4 B4:2 A4:2 D5:3 E5:.5 D5:.5 C5:3 D5:.5 C5:.5 B4:3 C5:.5 B4:.5 A4:3 B4:.5 A4:.5 G4:2 A4:1 D4 D4:2 G4:1 A4 G4:4',
  ch:'G D/G G/D D/G G D/G G/D D/G G C G D C/D G G/D G C G D C/D G/D G'}),
 mk({nm:'착한 임금 벤체슬라스',en:'Good King Wenceslas',by:'🎄',c:'xmas',bpm:62,ins:'guitar',mi:'flute',mv:.38,st:'pick',rep:2,
  mel:'G4:1 G4 G4 A4 G4 G4 D4:2 E4:1 D4 E4 F#4 G4:2 G4:2 G4:1 G4 G4 A4 G4 G4 D4:2 E4:1 D4 E4 F#4 G4:2 G4:2 D5:1 C5 B4 A4 B4 A4 G4:2 E4:1 D4 E4 F#4 G4:2 G4:2 D4:1 D4 E4 F#4 G4 G4 A4:2 D5:1 C5 B4 A4 G4:2 C5:2 G4:4',
  ch:'G G C/D G G G C/D G G/D G C/D G D G/D G/D G/C G'}),
 mk({nm:'곧 오소서 임마누엘',en:'O Come, O Come, Emmanuel',by:'🎄',c:'xmas',bpm:54,ins:'harp',mi:'cello',mv:.42,st:'harp',ai2:'strings',av2:.14,rep:2,
  mel:'r:3 E4:1 G4 B4 B4 B4 A4 C5 B4 A4 G4:3 A4:1 B4 G4 E4 G4 A4 F#4 E4 D4 E4:3 A4:1 A4 E4 E4 F#4 G4:2 F#4:1 E4 D4:3 G4:1 A4 B4 B4 B4 A4 C5 B4 A4 G4:3 D5:1 D5:3 B4:1 B4:3 B4:1 A4 C5 B4 A4 G4:3 A4:1 B4 G4 E4 G4 A4 F#4 E4 D4 E4:4',
  ch:'r Em Am G/D Em D Em/Am Am/D Em D/G G Am G/D G G Am G/D Em D Em',ch2:'r Em Am G/D Em D Em/Am Am/D Em D/G G Am G/D G G Am G/D Em D Em'}),
 mk({nm:'동방박사 세 사람',en:'We Three Kings',by:'🎄',c:'xmas',bpm:66,ins:'harp',mi:'epiano',meter:3,st:'waltz',rep:3,
  mel:'B4:2 A4:1 G4:2 E4:1 F#4 G4 F#4 E4:3 B4:2 A4:1 G4:2 E4:1 F#4 G4 F#4 E4:3 G4:2 G4:1 A4:2 A4:1 B4:2 B4:1 D5 C5 B4 A4 B4 A4 G4:2 F#4:1 E4:3',
  ch:'Em Em B7 Em Em Em B7 Em G D G G D Em/B7 Em'}),
 mk({nm:'종소리 캐롤',en:'Carol of the Bells',by:'🎄',c:'xmas',bpm:60,ins:'harp',mv:.4,meter:3,st:'sparse',ai2:'pad',av2:.12,rep:2,
  mel:'Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 D5:1 C5:.5 D5:.5 Bb4:1 D5:1 C5:.5 D5:.5 Bb4:1 D5:1 C5:.5 D5:.5 Bb4:1 D5:1 C5:.5 D5:.5 Bb4:1 G5:1 G5:.5 G5:.5 F5:.5 Eb5:.5 D5:1 D5:.5 D5:.5 C5:.5 Bb4:.5 C5:1 C5:.5 C5:.5 D5:.5 C5:.5 G4:3 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1 Bb4:1 A4:.5 Bb4:.5 G4:1',
  ch:'Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Eb Bb F Gm Gm Gm Gm Gm',ch2:'Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Gm Eb Bb F Gm Gm Gm Gm Gm'}),
 mk({nm:'산타 할아버지께',en:'Jolly Old St. Nicholas',by:'🎄',c:'xmas',bpm:68,ins:'marimba',tr:12,mv:.42,st:'sparse',rep:2,
  mel:'E4:1 E4 E4 E4 D4 D4 D4:2 C4:1 C4 C4 C4 E4:4 G4:1 G4 G4 G4 F4 F4 F4:2 E4:1 D4 C4 E4 D4:4 E4:1 E4 E4 E4 D4 D4 D4:2 C4:1 C4 C4 C4 E4:4 G4:1 G4 G4 G4 F4 F4 F4:2 E4:1 D4 C4 D4 C4:4',
  ch:'C G7 C C C F C G7 C G7 C C C F C/G7 C'}),
 mk({nm:'고요한 밤 (허밍 합창)',en:'Silent Night (humming choir)',by:'🎄',c:'xmas',bpm:100,ins:'harp',mi:'choir',mv:.38,meter:6,st:'waltz',rep:2,
  mel:'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:3 G4:1 E4:2 G4:3 F4:1 D4:2 C4:6 C4:6',
  ch:'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C'}),
 mk({nm:'이 아기는 누구인가',en:'What Child Is This?',by:'🎄',c:'xmas',bpm:80,ins:'harp',mi:'cello',meter:3,mv:.4,av:.3,st:'harp',
  mel:'r:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:3 A4:2 r:1 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:3 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:3 A4:3',
  ch:'r Am C G G Am E E Am Am C G G Am E Am Am C C G G Am E E E C C G G Am E Am Am'}),
];
/* Happy Birthday (Hill sisters, public domain) in gentle arrangements */
const HB='r:2 C4:.75 C4:.25 D4:1 C4 F4 E4:2 C4:.75 C4:.25 D4:1 C4 G4 F4:2 C4:.75 C4:.25 C5:1 A4 F4 E4 D4 Bb4:.75 Bb4:.25 A4:1 F4 G4 F4:3',HBC='r F C7 C7 F F Bb F/C7 F';
const BDAY=[
 ['하프',"Harp",0,{bpm:72,ins:'harp',st:'waltz'}],
 ['오르골',"Music box",7,{bpm:66,ins:'marimba',st:'sparse',mv:.42}],
 ['기타',"Guitar",2,{bpm:70,ins:'guitar',st:'pick'}],
 ['첼로 자장가',"Cello lullaby",-2,{bpm:96,ins:'piano',mi:'cello',mv:.42,st:'waltz',meter:6,slow:1}],
 ['허밍 합창',"Humming choir",0,{bpm:60,ins:'pad',mi:'choir',mv:.4,st:'block'}],
 ['플루트와 하프',"Flute & harp",5,{bpm:66,ins:'harp',mi:'flute',mv:.38,st:'harp'}],
 ['일렉트릭 피아노',"Electric piano",-5,{bpm:64,ins:'epiano',st:'arp'},12],
 ['현악 자장가',"Strings lullaby",2,{bpm:90,ins:'harp',mi:'strings',mv:.36,st:'harp',meter:6,slow:1}]
].map(([ko,en,k,o,oct])=>mk(Object.assign({nm:'생일 축하 노래 ('+ko+')',en:'Happy Birthday ('+en+')',by:'🎂',c:'bday',rep:2,meter:3,
  mel:o.slow?slow(HB):HB,ch:xc(HBC,k),tr:k+(oct||0)},o)));

/* ---------- real recordings (looped with crossfade) ---------- */
const RECS={rain:{calm:'light-rain',drizzle:['light-rain',2600,.7],window:'rain-on-window',tent:'rain-on-tent',forest:'rain-on-leaves',umbrella:'rain-on-umbrella'},
 heavy:{_:'heavy-rain'},stream:{brook:'river',valley:'waterfall'},waves:{calm:'waves',big:['waves',0,1.35],pebble:'waves'},
 cat:{_:'cat-purring'},frog:{_:'frog'},cricket:{_:'crickets'},owl:{_:'owl'},bird:{_:'birds'},whale:{_:'whale'},gull:{_:'seagulls'},sheep:{_:'sheep'},cow:{_:'cows'},wood:{_:'woodpecker'},bee:{_:'beehive'}};
const RB={},RL={};
function recBuf(ac,name){if(RB[name])return RB[name];if(RL[name])return null;RL[name]=fetch(BASE+'snd/rec/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>new Promise((res,rej)=>ac.decodeAudioData(b,res,rej))).then(b=>{RB[name]=b}).catch(()=>{RL[name]=null});return null}
const REC={};
/* equal-power fade curves: two different/unaligned recordings crossfaded this way keep a steady loudness (no dip) */
const CV={};function curve(up){const k=up?'u':'d';if(!CV[k]){const n=128,a=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1);a[i]=up?Math.sin(x*Math.PI/2):Math.cos(x*Math.PI/2)}CV[k]=a}return CV[k]}
function recSetup(ac,dest){for(const id in RECS){const g=ac.createGain();g.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=20000;lp.connect(g);g.connect(dest);REC[id]={g,lp,name:null,cur:null,gain:1,next:0,srcs:[],ready:false,sw:4}}}
/* choosing another recording: keep the old one playing until the new one is loaded, then crossfade */
function recSelect(ac,id,opt,fade){const R=REC[id];if(!R)return;let e=RECS[id][opt]||RECS[id]._||Object.values(RECS[id])[0];if(typeof e==='string')e=[e,0,1];
  const [name,lp,gm]=e;R.gain=gm;R.lp.frequency.setTargetAtTime(lp||20000,ac.currentTime,fade&&fade>4?2.5:1.2);if(R.name===name)return;
  R.name=name;R.sw=fade||4;recBuf(ac,name)}
function recTick(ac,id,on){const R=REC[id];if(!R)return false;if(!on||!R.name){R.ready=false;return false}
  const now=ac.currentTime;let b=RB[R.name];if(!b)recBuf(ac,R.name);
  if(b&&R.cur!==R.name){const live=R.srcs.filter(x=>x.end>now+.2);
    if(live.length){const t=now+.1,d=R.sw;live.forEach(x=>{try{x.w.gain.setValueCurveAtTime(curve(false),t,d);x.s.stop(t+d+.1)}catch(e){}});R.fadeIn=d;R.next=t}else{R.fadeIn=0;R.next=0}
    R.srcs=[];R.cur=R.name}
  b=R.cur&&RB[R.cur];if(!b){R.ready=false;return false}
  const xf=Math.min(4,b.duration/4);if(!R.next||R.next<now-1){R.next=now+.05;R.fadeIn=R.fadeIn||1.5}
  while(R.next<now+4){const t=R.next,s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain();s.buffer=b;s.connect(g);g.connect(w);w.connect(R.lp);
    const fi=Math.min(R.fadeIn||xf,b.duration-xf-.1);R.fadeIn=0;g.gain.setValueCurveAtTime(curve(true),t,fi);g.gain.setValueCurveAtTime(curve(false),t+b.duration-xf,xf);
    s.start(t);s.stop(t+b.duration+.05);R.srcs.push({s,g,w,end:t+b.duration});R.next=t+b.duration-xf}
  R.srcs=R.srcs.filter(x=>x.end>now);R.ready=true;return true}

window.MS={INS,loadIns,play,CLASSIC,GEN,XMAS,BDAY,recSetup,recSelect,recTick,REC,RECS,KO};
})();
