'use strict';
const $=id=>document.getElementById(id),cv=$('game'),c=cv.getContext('2d'),ui=$('ui'),pic={},W=960,H=540,tau=Math.PI*2;
const saveKey='godsmith.nexerath.chapter1',dist=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),at=a=>({x:a[0],y:a[1]}),near=(p,list)=>list.filter(q=>q.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];
let mode='loading',party=[],mob=[],shots=[],fx=[],rings=[],held=new Set(),press=new Set(),touch={},joy=[0,0],time=0,z=0,D,chosen=[0,1,2],players=1,cam={x:0,y:0},note='',ttl=0,scene=0,fade=0,clock=0,active=[],saved,dialogNext,shake=0,padOld=[],returnTo,alerted=false;
const keys=[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','KeyE'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Numpad1','Numpad2','Numpad3','Numpad0'],['KeyF','KeyH','KeyT','KeyG','KeyV','KeyB','KeyN','KeyR']];
const touchOK=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
try{saved=JSON.parse(localStorage.getItem(saveKey));if(!saved?.team||saved.team.length!==3)saved=null}catch{}
function save(){if(D.preview)return;D.team=party.map(p=>p.id);D.players=players;D.zone=z===5?0:z;saved=JSON.parse(JSON.stringify(D));try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch{if(!alerted){alerted=true;notify('Storage unavailable · this run is temporary')}}}
function showUI(kind,html=''){mode=kind;ui.innerHTML=html;held.clear();press.clear();touch={};joy=[0,0];$('stick').firstElementChild.style.transform='';$('pause').hidden=kind!=='play';$('touch').hidden=kind!=='play'||!touchOK}
function btn(label,fn,primary=false,root='opts'){let b=document.createElement('button');b.textContent=label;b.onclick=fn;if(primary)b.className='primary';$(root).append(b);return b}
function modal(kind,tag,h,body,wide=false){showUI(kind,'<div class="veil"><section class="panel '+(wide?'wide':'')+'"><small>'+tag+'</small><h2>'+h+'</h2>'+body+'<div class="row" id="opts"></div></section></div>')}
function title(){party=[];c.clearRect(0,0,W,H);showUI('title','<section class="start"><div class="brand"><small>✦　 Tales of Nexerath　 ✦</small><h1>GODSMITH</h1><div class="cap">The Eighth Knock</div><div class="buttons" id="opts"></div></div><div class="stamp">Z.O.É　 ×　 KETH’AR　　 /　　 I</div></section>');
if(saved)btn(saved.won?'Continue · Chronicle':'Continue　·　Lv '+saved.level,()=>{begin(saved);if(D.won)chronicle()},true);
btn('New adventure',()=>select(false),!saved);if(!saved?.won)btn('Chronicle · Preview',previewStory);btn('How to play',()=>help(title))}
function help(back){modal('help','Field guide　 /　 Local play','One screen, three heroes',`<div class="info"><b>P1</b>　 WASD or ZQSD　·　 J strike　 K art　 L dash　 E interact<br><b>P2</b>　 Arrows　·　 Numpad 1 / 2 / 3　·　 Numpad 0 interact<br><b>P3</b>　 T F G H　·　 V / B / N　·　 R interact<br><b>Solo</b>　 Arrows also move　·　 1 / 2 / 3 or Tab to swap　·　 Space strikes<br><b>Shared</b>　 I bread　·　 C tactics　·　 M map　·　 Esc pause　·　 Enter dialogue<br><b>Gamepads</b>　 Left stick　·　 A strike　 X art　 B dash　 Y interact<br>One pad per player, starting with P1. Use the keyboard for the other slots.<br><br>Hold strike to chain attacks. Land hits to fill the gold link bar. At full charge, your next art calls all three heroes. A fallen ally reboots after 10s. Bread heals everyone. Progress saves at milestones and doors.</div>`,true);btn('Back',back,true)}
function select(reform){if(reform)chosen=party.map(p=>p.id);
function paint(){showUI('pick','<div class="veil"><section class="panel pick"><small>◆　Nexerath　 /　 Assemble your party　◆</small><h2>Choose three companions</h2><div class="cards" id="cards"></div><div id="count" class="row"></div><div id="opts" class="row"></div></section></div>');
cast.forEach((v,i)=>{let ix=chosen.indexOf(i),b=btn('',()=>{if(ix>=0)chosen.splice(ix,1);else{if(chosen.length===3)chosen.pop();chosen.push(i)}paint()},false,'cards');b.className='card '+(ix>=0?'on':'');b.style.setProperty('--tone',v[4]);b.innerHTML='<i>'+(ix<0?'+':ix<players?'P'+(ix+1):'AI '+(ix+1))+'</i><canvas width="215" height="250"></canvas><strong>'+v[0]+'</strong><span>'+v[1]+'<br>'+v[3]+'</span>';portrait(b.firstElementChild.nextElementSibling,i)});
for(let i=1;i<=3;i++)btn(i===1?'Solo + 2 AI':i===2?'2 players + AI':'3 players',()=>{players=i;paint()},players===i,'count');
btn('Back',reform?pauseMenu:title);btn(reform?'Regroup':saved?'Start a new save':'Set out　→',()=>{if(reform){party=chosen.map((id,i)=>hero(id,i));position(768,687);save();play()}else if(saved){modal('confirm','New adventure','Replace this journey?','<p>Your current RPG checkpoint will be replaced. The Christmas game has a separate save.</p>');btn('Cancel',paint);btn('Start anew',()=>begin(),true)}else begin()},true).disabled=chosen.length!==3;
}paint()}
function portrait(el,id){let ctx=el.getContext('2d');if(id===7)monsterSprite(ctx,7,el.width/2,el.height-4,Math.min(el.width,el.height*.65));else heroSprite(ctx,id,0,el.width/2,el.height-4,el.height-9,1)}
function notify(s){note=s;ttl=2.8}
function play(){showUI('play');if(scene>2&&z===0)notify('E · Interact　　M · Map　　Tab · Swap　　C · Tactics')}
function talk(lines,after=play){let i=0;function step(){if(i===lines.length){dialogNext=null;after();return}let [id,line]=lines[i++];showUI('talk','<button class="panel talk" id="speech"><canvas width="190" height="218"></canvas><article><small>'+(id===7?'Oren · village baker':cast[id][0])+'</small><p>“'+line+'”</p><span>'+i+' / '+lines.length+'　 Enter　◆</span></article></button>');portrait($('speech').firstElementChild,id);dialogNext=step;$('speech').onclick=step}step()}
function hero(id,i){let max=cast[id][5]+(D.level-1)*15;return {id,i,hp:max,max,x:0,y:0,dx:0,dy:1,phase:0,stride:0,travel:0,speed:210,cd:0,art:0,roll:0,inv:0,walking:0,down:0,stun:0,ai:0,vx:0,vy:0,hit:0,anim:0,dash:0}}
function position(x,y){party.forEach((p,i)=>{p.x=x+(i===1?-55:i===2?55:0);p.y=clamp(y+(i?18:0),115,933);if(!clearAt(z,p.x,p.y)){p.x=x;p.y=clamp(y,115,933)}p.stride=p.phase=p.travel=p.walking=0;p.pending=null;p.anim=0;p.path=[];p.vx=p.vy=p.dash=0;p.inv=1});camera(1)}
function begin(prev){D=prev?JSON.parse(JSON.stringify(prev)):{team:chosen.slice(),players,level:1,xp:0,ores:0,bread:3,link:0,stamps:0,visits:0,chests:0,upgrade:0,won:false,dead:[],marks:[0,0,0,0,0]};
players=D.players;party=D.team.map(hero);let zone=prev&&!D.won?D.zone:0;enter(zone,...[[768,687],[1444,500],[86,501],[768,114],[768,915]][zone])}
function enter(id,x,y){z=id;if(D.marks[3]!==7)D.marks[3]=0;mob=[];shots=[];fx=[];rings=[];ttl=0;active=[];clock=0;fade=.55;scene=2.4;shake=0;
 enemies[z].forEach(([type,u,v],i)=>{if(!D.dead.includes(z*100+i)&&!(z===4&&D.won))spawn(type,u,v,z*100+i)});
 position(x,y);let first=!(D.visits&1<<z);D.visits|=1<<z;save();if(first)talk(lines[z]);else play()}
function spawn(id,x,y,uid){let max=[49,58,87,84,108,74,1280][id];mob.push({x,y,id,uid,hp:max,max,dx:1,dy:0,cd:.7,hit:0,stun:0,anim:0,walking:0,phase:0,ai:0,slow:0,step:0})}
function goal(){if(z===5)return task();if(D.won)return saga().page===40?'M · Songbook & Atlas':'M · The unspent word　 /　 Book '+(volume()+1);if(z===0)return D.stamps===3?'Enter the northern kiln':'West · Wind　 East · Roots　 South · Ice';
 if(z===4)return 'Break the endless shift';if(D.marks[z]===7)return 'Seal restored　·　Return to Nexerath';
 return ['','Clear nearby foes and wind 3 posts','Touch the stones in order　I → II → III','Wake 3 vents within 13 seconds'][z]}
function sites(){if(z===5)return roadSites();let out=paths[z].map(a=>({...at(a),label:a[5],gate:a}));
 if(!z&&D.won)out.push(...villageEchoes());if(!z)out.push({x:351,y:891,label:'Bakery · Rest',kind:'bread'},{x:461,y:345,label:'Forge · Temper weapons',kind:'smith'},{x:1194,y:366,label:'Granary Mill',kind:'mill'},{x:923,y:502,label:'Talk to Oren',kind:'npc'});
 if(!(D.chests&1<<z))out.push({...at(stash[z]),label:'Open chest',kind:'loot'});
 wards[z].forEach((a,i)=>{if(!(D.marks[z]&1<<i))out.push({...at(a),kind:'ward',i,label:['','Wind post','Read rune','Light vent'][z]+' '+['I','II','III'][i]})});return out}
function closest(p){return sites().filter(o=>dist(p,o)<(o.gate?119:82)).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function use(p){let o=closest(p);if(!o)return notify('Move closer to a marker');if(z===5)return useRoad(o);if(o.gate){if(o.gate[2]===4&&D.stamps<3)return talk([[4,'The kiln has three locks. West to the wheat fields. East to the old tree. South to the ice.']]);return enter(...o.gate.slice(2,5))}
 if(o.kind==='keepsake')return talk(voices(books[o.i][11+o.v]));if(o.kind==='loot'){D.chests|=1<<z;D.bread+=2;D.ores+=3;burst(o,'#ffe071',23);notify('Found 2 loaves and 3 copper shards')}
 if(o.kind==='npc'&&D.won)return chronicle();if(o.kind==='npc')return talk([[7,D.stamps===3?'I can hear it now. That eighth blow comes from the kiln. Take the north road.':'Try the west road first. Wind the three posts once the beetles are gone. The bakery’s just south of the smithy.']]);
 if(o.kind==='mill'&&!D.won)return talk([[3,'Zoé. You know the little chrome fellow who lives next to the bread bin?'],[1,'Archibald?'],[3,'He came back from his walk this morning with a bell in his mouth. Best finish up at the kiln before we tell anyone.']]);if(o.kind==='mill')return talk([[2,'The Gale Hoist pulls grain from the terraces. Here, even the air has a job.'],[3,'I applied to be a breeze. They said I was overqualified.']]);
 if(o.kind==='bread'){party.forEach(p=>{p.hp=p.max;p.down=0});D.bread=Math.max(3,D.bread);notify('Fresh bread　·　Full health and supplies')}
 if(o.kind==='smith'){if(D.upgrade>=3)return notify('All weapons fully tempered');if(D.ores<4)return notify('Tempering costs 4 copper　·　You have '+D.ores);D.ores-=4;D.upgrade++;notify('All weapon damage +15%　·　Rank '+D.upgrade)}
 if(o.kind==='ward'){
 if(z===1&&mob.some(a=>dist(a,o)<215))return notify('Clear the machines near this post');
 if(z===2&&D.marks[z]!==((1<<o.i)-1))return notify('The rune waits for '+['I','II','III'][D.marks[z]===0?0:1]);
 if(z===3&&!clock)clock=13;
 D.marks[z]|=1<<o.i;burst(o,'#ffe398',27);notify('Circuit restored　·　'+D.marks[z].toString(2).replaceAll('0','').length+' / 3');
 if(D.marks[z]===7){clock=0;D.stamps++;D.bread++;party.forEach(p=>p.hp=p.max);save();return talk([[z===1?2:z===2?4:1,returnLine[z]],[0,D.stamps===3?'That’s all three. North from the fountain. Bring the hammer.':'Back to the fountain. There’s still work to do.']])}}
 save()}
function pauseMenu(){modal('pause','Nexerath　·　'+D.stamps+' / 3 seals',names[z],'<div class="row"><canvas class="map" width="480" height="320"></canvas><div class="info"><b>'+goal()+'</b><br>◆　Gold · interact or exit<br>●　Cyan · your party<br>●　Red · enemies<br>Level '+D.level+'　·　'+D.xp+' / '+(D.level*60)+' XP<br>'+D.ores+' copper　·　Tempering '+D.upgrade+' / 3<br>'+D.bread+' loaves　·　I to heal<br>Change party in Nexerath</div></div>',true);
 let g=ui.querySelector('.map').getContext('2d');if(z===5)roadMap(g);else{g.drawImage(pic[maps[z]],0,0,480,320);for(let [list,col] of [[mob,'#f34'],[sites(),'#ffe65b'],[party,'#32fff8']])for(let o of list){g.fillStyle=col;g.beginPath();g.arc(clamp(o.x/3.2,6,474),clamp(o.y/3.2,6,314),6,0,tau);g.fill();g.stroke()}}
 btn('Resume',play,true);if(D.won&&z!==5)btn('Chronicle',()=>chronicle(pauseMenu));if(z===5)btn('Trial guide',brief);btn('Tactics',tactics);if(!z)btn('Party',()=>select(true));btn('Controls',()=>help(pauseMenu));if(z&&!D.preview)btn('Return home',()=>enter(0,768,690));btn(D.preview?'Exit preview':'Save & quit',()=>{save();title()})}

function tactics(){
 let skills=['A stunning hammer blow hits everything nearby.','A shockwave strikes every foe in a wide circle.','Heal and shield the whole party, including fallen allies.','Fire twelve exploding stars in a circle.','Stop nearby foes and erase incoming shots.'];
 modal('tactics','Time suspended　 /　 Link '+D.link+'%',D.link===100?'Words forge worlds':'Call an art','<div class="row" id="arts"></div><p>'+(D.link===100?'Any ready art triggers Threefold. The party strikes together, then heals.':'Choose an ally’s art without changing your leader. Press 1, 2 or 3.')+'</p>',true);
 for(let [i,p] of party.entries()){
 let ready=p.art<=0&&p.hp>0&&p.dash<=0;
 let b=btn('',()=>{play();strike(p,true)},false,'arts');b.disabled=!ready;b.className='card on';b.style.setProperty('--tone',cast[p.id][4]);b.style.width='21cqw';b.style.minHeight='24cqw';
 b.innerHTML='<i>'+(i+1)+'</i><canvas width="215" height="250"></canvas><strong>'+cast[p.id][2]+'</strong><span>'+(!ready?(p.hp?Math.ceil(Math.max(p.art,p.dash))+'s to recharge':'Rebooting'):skills[p.id])+'</span>';
 portrait(b.querySelector('canvas'),p.id)}
 btn('Back',play,true)}

function award(a){if(a.uid!=null)D.dead.push(a.uid);D.xp+=z===5?(D.level<24?10:0):22;if(z!==5)D.ores++;if(D.xp>=D.level*60){D.xp-=D.level*60;D.level++;for(let p of party){p.max+=15;if(p.hp)p.hp=p.max}notify('Level '+D.level+'　·　The party grows stronger')}if(a.id===6){if(z===5){road.active=false;notify('The way is open')}else ending()}}
function ending(){D.won=true;save();shots=[];rings=[];mob=[];talk([[2,'It’s cooling. Wait. There’s another sound.'],[0,'Somebody’s knocking from the bakery.'],[7,'I promised you a loaf. I had to hammer on the door eight bloody times.'],[1,'Go on, Godsmith. For once, somebody made something for you.']],()=>{modal('ending','Nexerath　 /　 Three seals restored','The eighth knock','<p>At dawn, seven strokes ring out over the Wind Commons.<br>For the eighth, the smith sets down his hammer and opens the door.</p><p><b>Merci d’avoir répondu, mon ami.　— Zoé</b></p>');btn('Book I · The unspent word',()=>chronicle(()=>enter(0,768,690)),true);btn('Back to the village',()=>enter(0,768,690));btn('Title',title)})}
function hurt(a,n,enemy=false){if(a.hp<=0||a.inv>0||mode!=='play')return;
 if(z===5){let t=saga();n*=enemy?1+.05*t.skill[0]+.03*t.votes.filter(v=>!v).length:(1+.11*road.i+.025*(road.main?0:road.k))*(1-.04*t.skill[2]-.03*t.votes.filter(Boolean).length)}n=Math.round(n);a.hp=Math.max(0,a.hp-n);a.hit=.16;let from=near(a,enemy?party:mob);a.recoil=from?Math.atan2(a.y-from.y,a.x-from.x):0;fx.push({flash:true,x:a.x,y:a.y-26,col:enemy?"#ffbb54":"#ff715d",life:.145,span:.145,vx:0,vy:0});fx.push({x:a.x,y:a.y-(enemy&&a.id===6?99:55),big:n>=64,txt:n,col:enemy?'#fff3b1':'#ff9677',life:.65,vy:-42,vx:Math.cos(a.recoil)*22});
 if(enemy){D.link=Math.min(100,D.link+4);if(!a.hp){burst(a,'#ffb74a',14);award(a)}}else{shake=.12;a.inv=.86;if(!a.hp){a.down=10;if(a===party[0]){let i=party.findIndex((q,j)=>j>=players&&q.hp>0);if(i>0)swap(i)}}}
}
function burst(p,col,n=10){for(let i=0;i<n;i++){let a=tau*i/n,v=55+Math.random()*125;let span=.17+Math.random()*.23;fx.push({x:p.x,y:p.y-20,span,life:span,vx:Math.cos(a)*v,vy:Math.sin(a)*v,col})}}
function circle(p,r,col,delay=0,power=0,kind=p.id){rings.push({kind,x:p.x,y:p.y,r,col,delay,power,life:delay||.58,max:delay||.58})}
function shoot(p,angle,speed,power,bad,col,size=7,range=400,splash=0){shots.push({kind:p.id,age:0,x:p.x,y:p.y-6,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),life:range/speed,power,bad,col,size,splash})}
function strike(p,spell,release=false){if(!p.hp||(!release&&p.dash>0)||p.stun>0)return;let [,,name,,col,,pow,range,cd]=cast[p.id],foe=near(p,mob),within=foe&&dist(p,foe)<range+44,ang=within?Math.atan2(foe.y-p.y,foe.x-p.x):Math.atan2(p.dy,p.dx);
 pow*=1+.15*D.upgrade+.09*(D.level-1);
 if(spell){if(p.art>0)return;p.pending=null;p.span=p.anim=.41;p.angle=ang;p.casting=true;p.art=(p.id===2?14:8)*(z===5?1-.04*saga().skill[1]:1);
 if(D.link===100){D.link=0;notify('THREEFOLD　✦　Words forge worlds');for(let q of party){circle(q,224,cast[q.id][4],0,0,8);q.inv=2;burst(q,col,20);q.hp=Math.min(q.max,q.hp+35)}for(let a of mob)if(party.some(q=>dist(q,a)<360))hurt(a,132,true)}
 else{
 notify(cast[p.id][0]+'　·　'+name);
 if(p.id===2){for(let q of party){circle(q,70,col,0,0,2);q.hp=Math.min(q.max,q.hp+62);q.down=0;q.inv=1.6;burst(q,col)}}
 else if(p.id===4){for(let a of mob)if(dist(p,a)<325){a.stun=a.id===6?1.8:4;hurt(a,pow*1.7,true)}circle(p,325,col);shots=shots.filter(s=>!s.bad)}
 else if(p.id===3){for(let j=0;j<12;j++)shoot(p,ang+j*tau/12,370,pow*1.6,false,col,11,330,66);circle(p,70,col)}
 else{let r=p.id?278:194;circle(p,r,col);burst(p,col,26);shake=.18;for(let a of mob)if(dist(a,p)<r){hurt(a,pow*(p.id?3.4:3),true);a.stun=.95}}}
 return}
 if(!release){
  if(p.cd>0||p.pending||p.casting&&p.anim>.24)return;
  p.cd=cd;p.casting=false;p.span=p.anim=lengths[p.id];p.angle=ang;p.pending={left:beats[p.id]};
  if(within){p.dx=Math.cos(ang);p.dy=Math.sin(ang)}return
 }
 if(!within)ang=p.angle;p.angle=ang;
 if(within){p.dx=Math.cos(ang);p.dy=Math.sin(ang)}
 if(p.id===0){for(let a of mob)if(dist(a,p)<range+12&&(Math.cos(Math.atan2(a.y-p.y,a.x-p.x)-ang)>-.23||dist(a,p)<56)){hurt(a,pow,true);shake=Math.max(shake,.066);burst(a,col,5)}}
 else shoot(p,ang,440,pow,false,col,8,range+42,p.id===3?66:0)}
function move(a,x,y){let ox=a.x,oy=a.y;
 if(party.includes(a)){x=clamp(a.x+x,40,1496)-a.x;y=clamp(a.y+y,113,936)-a.y}
 if(clearAt(z,a.x+x,a.y))a.x+=x;
 if(clearAt(z,a.x,a.y+y))a.y+=y;
 if(party.includes(a)&&players>1&&a.i<players&&party.some(q=>q!==a&&q.i<players&&q.hp&&(Math.abs(a.x-q.x)>701||Math.abs(a.y-q.y)>322))){a.x=ox;a.y=oy}
 let d=Math.hypot(a.x-ox,a.y-oy);if(d>.01){if(a.travel!=null)a.travel+=d;a.walking+=d*.057;a.dx=(a.x-ox)/d;a.dy=(a.y-oy)/d}else a.walking=0}
function visiblePath(p,q){let n=dist(p,q)/12;for(let i=1;i<n;i++)if(!clearAt(z,p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n))return false;return true}
function follow(p,q,speed,dt){p.ai-=dt;let via=q;if(!visiblePath(p,q)){if(p.ai<=0||!p.path){p.ai=.44;p.path=route(z,p,q)}while(p.path?.length&&dist(p,p.path[0])<13)p.path.shift();via=p.path?.[0]||q}
 let d=Math.max(1,dist(p,via));move(p,(via.x-p.x)/d*speed*dt,(via.y-p.y)/d*speed*dt)}
function companion(p,dt){let lead=party.find(q=>q.hp>0)||party[0],a=near(p,mob),range=cast[p.id][7];
 if(dist(p,lead)>415||Math.abs(lead.y-p.y)>197||p.x<cam.x+22||p.x>cam.x+938||p.y<cam.y+72||p.y>cam.y+462){p.x=lead.x;p.y=lead.y;p.path=null;p.inv=1}
 if(a&&dist(lead,a)<265&&dist(p,lead)<193){
 if(dist(p,a)>range*.78||!visiblePath(p,a))follow(p,a,195,dt);else{p.walking=0;if(p.cd<=0){strike(p,false);p.cd+=.37}}
 }else{let dest={x:lead.x+(p.i===1?-49:49),y:lead.y+40};if(!clearAt(z,dest.x,dest.y))dest=lead;
 if(dist(p,dest)>31)follow(p,dest,dist(p,lead)>122?278:210,dt);else p.walking=0}
 if(p.id===2&&party.some(q=>q.hp<q.max*.39)&&D.link<100)strike(p,true)}
function foeAI(a,dt){if(!a.hp||a.stun>0)return;let p=near(a,party);if(!p)return;let d=dist(a,p),id=a.id,angle=Math.atan2(p.y-a.y,p.x-a.x);
 if(id===6){
 if(!a.phase&&a.hp<a.max*.5){a.phase=1;if(z===5){notify(bossNames[road.i]+' · Fracture');for(let j of road.cells[8].links)roadEnemy(road.i%6,road.cells[j])}else{notify('The Endless Shift　·　Overheat');spawn(5,433,509);spawn(5,1100,509)}}
 if(a.cd<=0){a.aim=angle;a.anim=.25;a.step++;a.cd=a.phase?1.3:1.9;circle(p,87,'#ff6638',1,32);
 if(a.step%2===0)for(let j=0;j<10;j++)shoot(a,angle+j*tau/10,160,20,true,'#ff6439',10,570);
 if(a.phase)for(let q of party)if(q!==p)circle(q,65,'#ff9144',1.25,22)}
 if(d>90)follow(a,p,49,dt);if(d<61)hurt(p,21);return}
 if(d>340){a.walking=0;return}
 let ranged=[1,2,5].includes(id);if(d>(ranged?155:41))follow(a,p,[70,115,40,82,130,135][id],dt);
 if(a.cd<=0){
 if(ranged&&d<245){a.aim=angle;a.anim=.25;a.cd=2.1;shoot(a,angle,173,id===2?17:13,true,'#ff5647',8,340)}
 if(!ranged&&d<59){a.anim=.57;a.cd=1.36;circle(a,60,'#ff7754',.38,id===4?21:15);a.stun=.44}}
}
function update(dt){if(z===5)roadTick(dt);
 for(let a of [...party,...mob])for(let f of ['hit','cd','anim','stun','roll','inv','art','dash'])if(a[f]>0)a[f]-=dt;
 for(let p of party)if(p.pending&&(p.pending.left-=dt)<=0){p.pending=null;strike(p,false,true);if(mode!=='play')return}
 if(clock>0&&(clock-=dt)<=0){D.marks[3]=0;notify('The vents froze. Try again.')}
 if(press.has('Tab')||touch.swap){if(players===1&&party.every(p=>p.hp)){party.push(party.shift());party.forEach((p,j)=>p.i=j);notify(cast[party[0].id][0]+'　·　'+cast[party[0].id][2])}else swap(players===1&&party[1].hp?1:2)};for(let i=0;i<3;i++)if(press.has('Digit'+(i+1)))swap(i);
 if(press.has('KeyI')||touch.heal){if(D.bread){D.bread--;party.forEach(q=>{q.hp=Math.min(q.max,q.hp+65);burst(q,'#86ffac')});notify('Warm bread　+65 HP')}else notify('No bread left. Visit the bakery.')}
 for(const p of party)p.travel=0;
 const controls=party.map((p,i)=>input(i));
 for(let i=0;i<party.length;i++){let p=party[i];if(!p.hp){if((p.down-=dt)<=0){p.hp=Math.ceil(p.max*.4);p.inv=2;let alive=party.find(a=>a!==p&&a.hp>0);if(alive){p.x=alive.x;p.y=alive.y}}continue}
 if(i>=players){companion(p,dt);continue}
 let [x,y,hit,art,roll,useIt]=controls[i],d=Math.max(1,Math.hypot(x,y));x/=d;y/=d;
 if(useIt){use(p);if(mode!=='play'||fade>=.54)return}
 if(roll&&p.roll<=0){p.dash=.18;p.roll=1.12;p.inv=.33;p.mx=x||y?x:p.dx;p.my=x||y?y:p.dy;burst(p,cast[p.id][4])}
 let ice=z===3&&p.y>240&&p.y<700,f=ice?Math.min(1,dt*6):1;p.vx+=(x*210-p.vx)*f;p.vy+=(y*210-p.vy)*f;
 if(p.dash>0)move(p,p.mx*dt*645,p.my*dt*645);else move(p,p.vx*dt,p.vy*dt);
 if(art)strike(p,true);else if(hit)strike(p,false);
 if(mode!=='play')return
 }
 for(const p of party){
  const effort=p.hp?Math.min(1,p.travel/(dt*160||1)):0;
  if(p.dash<=0)p.phase=(p.phase+p.travel/72)%1;
  p.stride+=clamp(effort-p.stride,-dt*9,dt*14);
  if(!p.stride)p.phase=.25
 }
 for(let a of mob)foeAI(a,dt);
 for(let s of shots){s.age+=dt;s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(!clearAt(z,s.x,s.y)){s.life=0;continue}
 let a=near(s,s.bad?party:mob);
 if(a&&dist(s,a)<(a.id===6?60:25)+s.size){s.life=0;hurt(a,s.power,!s.bad);burst(s,s.col,6);
 if(s.splash){circle(s,s.splash,s.col,0,0,3);for(let q of mob)if(q!==a&&dist(s,q)<s.splash)hurt(q,s.power*.7,true)}}}
 for(let r of rings){r.life-=dt;if(r.power&&r.life<=0){for(let p of party)if(dist(r,p)<r.r)hurt(p,r.power);burst(r,r.col,10)}}
 mob=mob.filter(a=>a.hp>0);shots=shots.filter(s=>s.life>0);rings=rings.filter(r=>r.life>0);
 if(mode==='play'&&!party.some(p=>p.hp>0)){modal('fallen','Party down','I don’t die. I refine.','<p>Rest at the village fountain. Your seals and experience stay with you.</p>');btn('Get back up',()=>{if(D.preview)return travel(-1);party.forEach(p=>p.hp=p.max);D.bread=Math.max(2,D.bread);enter(0,768,687)},true)}
 camera(Math.min(1,dt*9))}
function swap(i){if(i===0||players===3||i<players||!party[i].hp)return;[party[0],party[i]]=[party[i],party[0]];party.forEach((p,j)=>p.i=j);notify(cast[party[0].id][0]+'　·　'+cast[party[0].id][2])}
function camera(f){let a=party.slice(0,players).filter(p=>p.hp);if(!a.length)a=party;for(let k of ['x','y']){let v=a.map(p=>p[k]),n=(Math.min(...v)+Math.max(...v))/2-(k==='x'?480:255);cam[k]+=(clamp(n,0,k==='x'?576:484)-cam[k])*f}}

function input(i){let codes=keys[i],pad=navigator.getGamepads?.()[i],ax=pad?.axes||[],button=j=>!!pad?.buttons[j]?.pressed;
 let heldAt=j=>held.has(codes[j])||(i===0&&(players===1&&j<4&&held.has(keys[1][j])||held.has(['KeyQ','','KeyZ','','Space','KeyX','ShiftLeft','Enter'][j])));
 let x=+heldAt(1)-heldAt(0),y=+heldAt(3)-heldAt(2);
 if(!i){x+=joy[0];y+=joy[1]}
 if(Math.abs(ax[0])>.2)x+=ax[0];if(Math.abs(ax[1])>.2)y+=ax[1];x+=+button(15)-button(14);y+=+button(13)-button(12);
 return [x,y,heldAt(4)||button(0)||!i&&touch.hit,heldAt(5)||button(2)||!i&&touch.skill,heldAt(6)||button(1)||!i&&touch.roll,press.has(codes[7])||press.has('pad'+i)||!i&&(touch.use||press.has('Enter'))]}
function edge(code){if(mode==='brief'&&code==='Enter')return play();if(['journal','camp','atlas','choice','brief'].includes(mode)&&/^Digit[1-9]$/.test(code))return $('opts').children[+code[5]-1]?.click();
 if(mode==='play'&&code==='KeyB'&&players===1&&D.won&&z!==5)return chronicle();if(mode==='play'&&code==='KeyC')return tactics();
 if(mode==='tactics'){if(['Escape','KeyC','Enter'].includes(code))return play();if(/^Digit[123]$/.test(code))$('arts').children[+code[5]-1].click();return}
 if(mode==='talk'){if(['Space','Enter','KeyE','Numpad0','KeyR'].includes(code))dialogNext?.();return}
 if(['Escape','KeyM','KeyP'].includes(code)){if(mode==='play')pauseMenu();else if(mode==='pause')play();else if(mode==='help')$('opts').lastElementChild.click();else if(mode==='pick')$('opts').firstElementChild.click();return}
 if(mode==='play'){held.add(code);press.add(code)}
 else if(code==='Enter')ui.querySelector('.primary:not(:disabled)')?.click()}
window.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.code==='Enter'&&e.target.tagName==='BUTTON'&&mode!=='play')return;if(['Tab','Space','Enter','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(e.code)&&mode==='play')e.preventDefault();if(!e.repeat)edge(e.code)});
window.onkeyup=e=>held.delete(e.code);window.onblur=()=>{if(mode==='play')pauseMenu()};
$('pause').onclick=pauseMenu;$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $('box').requestFullscreen?.().catch(()=>{});$('full').blur()};
function pollPads(){for(let [i,pad] of Array.from(navigator.getGamepads?.()||[]).entries()){if(!pad)continue;
 for(let j of [0,3,4,5,9]){let key=i+'-'+j,down=pad.buttons[j]?.pressed;if(down&&!padOld[key]){if(j===9)edge('Escape');else if(j===0&&mode==='talk')dialogNext?.();else if(mode==='play'){if(j===3)press.add('pad'+i);if(j===4)press.add('Tab');if(j===5)press.add('KeyI')}}padOld[key]=down}}}
for(let b of document.querySelectorAll('[data-a]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[b.dataset.a]=true};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{if(['hit','skill','roll'].includes(b.dataset.a))touch[b.dataset.a]=false}}
let stick=$('stick');function steer(e){let r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.33),y=(e.clientY-r.top-r.height/2)/(r.height*.33),l=Math.max(1,Math.hypot(x,y));joy=[x/l,y/l];stick.firstElementChild.style.transform='translate('+joy[0]*80+'%,'+joy[1]*80+'%)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};stick.onlostpointercapture=()=>{joy=[0,0];stick.firstElementChild.style.transform=''};
cv.onpointerdown=e=>{if(mode!=='play')return;let b=cv.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;if(y>469&&x<672)swap(Math.floor(x/224));else if(y>465&&x>675&&x<=846)tactics();else if(x>846&&y>465)press.add('KeyI');else if(y<55)pauseMenu();else if(closest(party[0]))press.add('KeyE')};

const gold='#ffdc8d',white='#fffae8',ink='#08152fec',mint='#78ffdf';
const hcuts=[[0,278,515,738,995,1254],[0,278,514,738,993,1254],[0,279,502,723,988,1254],[0,263,496,727,990,1254]],rows=[0,313,619,934,1254];
function heroSprite(g,id,row,x,y,h,dir){let sx=hcuts[row][id]+2,w=hcuts[row][id+1]-sx-3,sy=rows[row],sh=rows[row+1]-sy-3;
 g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir,1);g.drawImage(pic.heroes,sx,sy,w,sh,-Math.round(h*w/sh/2),-h,Math.round(h*w/sh),h);g.restore()}
function monsterSprite(g,id,x,y,w){const xs=[0,395,854,1254,0,410,820,1254,0,489,834,1254],ys=[0,373,768,1254];let row=Math.floor(id/3),at=row*4+id%3,sx=xs[at]+3,sy=ys[row]+2,ww=xs[at+1]-sx-4,hh=ys[row+1]-sy-3,height=Math.round(w*hh/ww);
 g.drawImage(pic.foes,sx,sy,ww,hh,Math.round(x-w/2),Math.round(y-height),w,height)}
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()}
function rim(x,y,r,col,l=2){c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()}
function light(x,y,r,color){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');box(x-r,y-r,2*r,2*r,g)}
function txt(s,x,y,size,color=white,align='center',face='Georgia'){c.save();c.textAlign=align;c.font='bold '+size+'px '+face;c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#071128ba';c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y);c.restore()}
function panel(x,y,w,h){box(x,y,w,h,'#07152bf2');c.lineWidth=1;c.strokeStyle='#e7c780aa';c.strokeRect(x+.5,y+.5,w-1,h-1)}
function bar(x,y,w,h,f,col){box(x,y,w,h,'#09101e');box(x+1,y+1,(w-2)*clamp(f,0,1),h-2,col);box(x+1,y+1,(w-2)*clamp(f,0,1),1,'#ffffff6b')}
// Side view, in profile-sheet pixels. Keep the original hems, weapons and boots.
// hip, hem contour, ankle, boot contour, leg palette

// Combat choreography. Durations are in simulation seconds, angles in world space.
const beats=[.135,.079,.085,.11,.099],lengths=[.46,.31,.32,.38,.37];
function swingPose(p){
 let id=p.id,age=p.span-p.anim,beat=p.casting?.095:beats[id],u=age/beat,
 wind=Math.sin(Math.PI*.5*clamp(u/.6,0,1))*(1-clamp((u-.6)/.4,0,1)),
 hit=Math.sin(Math.PI*.5*clamp((u-.55)/.45,0,1))*Math.pow(clamp(p.anim/(p.span-beat),0,1),2),
 back=Math.sin(Math.PI*clamp((age-beat)/(p.span-beat),0,1));
 return {wind,hit,back,age,beat,lean:(hit*[.27,.14,.12,.19,.09][id]-wind*.14-back*.05)}
}
// Pivot the weapon and gloved hand around the shoulder on the profile artwork.
const arms=[
 [116,176,[91,156,127,146,153,180,181,186,202,166,212,137,264,136,269,211,211,205,186,224,145,229,97,197],-1.09,.62],
 [350,165,[343,199,367,186,405,180,432,151,459,122,501,126,500,174,466,171,438,200,399,216,371,253,340,245,329,218],.28,-.26],
 [646,166,[646,169,665,163,706,171,708,212,671,216,650,198],.38,-.57],
 [886,176,[881,185,899,179,920,185,925,127,986,134,985,197,942,200,925,221,897,213],-.76,.52],
 [1133,177,[1117,168,1145,163,1169,180,1193,106,1248,99,1248,185,1211,184,1194,218,1152,223,1124,199],-.46,.35]
];
function weaponLayer(p,draw){
 let [x,y,pts,a,b]=arms[p.id],{wind,hit,back}=swingPose(p);
 function outline(){c.moveTo(pts[0],pts[1]);for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath()}
 c.save();c.beginPath();outline();c.clip();
 oval(x+14,y+25,p.id===1?52:42,50,['#422c27','#211b2a','#967652','#862d58','#552789'][p.id]);c.restore();
 c.save();c.beginPath();c.rect(0,0,1254,312);outline();c.clip('evenodd');draw();c.restore();
 c.save();c.translate(x,y);c.rotate(a*wind+b*hit+.055*back);c.translate(-x,-y);
 c.beginPath();outline();c.clip();c.drawImage(pic.heroes,hcuts[2][p.id],619,hcuts[2][p.id+1]-hcuts[2][p.id],312,hcuts[2][p.id],0,hcuts[2][p.id+1]-hcuts[2][p.id],312);c.restore()
}
function glint(x,y,r,col,n=4,spin=0){
 c.beginPath();for(let j=0;j<2*n;j++){let a=spin+Math.PI*j/n,d=r*(j%2?.28:1);
 c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))}
 c.closePath();c.fillStyle=col;c.fill()
}
function strokePath(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function trace(x,y,r,a,b,col,w){
 c.beginPath();c.arc(x,y,r,a,b);strokePath(col,w)
}
function slash(r,start,end,w,col){
 c.beginPath();for(let side of [1,-1])for(let i=0;i<=26;i++){
 let u=side===1?i/26:1-i/26,theta=start+(end-start)*u,d=r+side*w*Math.sin(Math.PI*u)*(.4+.6*u);
 c.lineTo(Math.cos(theta)*d,Math.sin(theta)*d)}
 c.closePath();c.fillStyle=col;c.fill()
}
function actionTrail(p){
 const {age,beat,wind,hit}=swingPose(p),id=p.id,col=cast[id][4],d=p.angle,dir=Math.cos(d)<0?-1:1;
 c.save();c.translate(p.x,p.y-25);c.rotate(d);c.scale(1,dir);
 if(wind>.01){light(20,-10,25*wind,col+'99');glint(21,-10,8*wind,'#fff4d8',4,time*3)}
 let t=clamp((age-beat+.047)/(id===0?.254:.203),0,1);
 if(t>0&&t<1){
  let f=1-t;c.globalAlpha=Math.min(1,f*1.6);c.lineCap='round';
  if(!id){
   let head=-1.52+3.06*(1-Math.pow(1-Math.min(1,t*1.72),3)),tail=-1.6+2.94*t*t,r=46+60*(1-f**4);
   slash(r,tail,head,17*f,'#ff760565');slash(r+2,tail,head,8*f,'#ffbf3e');slash(r+4,tail,head,3.8*f,'#fffee0');
   slash(r*.78,tail+.1,head,2*f,'#fff7ba');glint(r*Math.cos(head),r*Math.sin(head),10*f,'#fff7c0');
  }else if(id===1){
   for(let j=0;j<3;j++)slash(19+39*t+j*8,-.92+j*.14,.83-j*.1,3*f,j===1?'#ffe9fb':col);
  }else{
   light(24,0,31*f,col+'77');glint(24,0,22*f,col,id===3?5:4,t*2);glint(24,0,10*f,'#ffffff');
   if(id===4)trace(25,0,17+12*t,t*8,t*8+5,col,1.3);
   if(id===2)for(let k of [-1,1]){c.beginPath();c.moveTo(10,k*7);c.lineTo(39+18*t,k*4);strokePath('#cfffff',1.8)}
  }
 }
 c.restore()
}
function missile(q){
 let col=q.col,r=q.size,k=q.kind;
 c.save();c.translate(q.x,q.y-18);c.rotate(Math.atan2(q.vy,q.vx));c.lineCap='round';
 light(0,0,r*2.7,col+'88');
 for(let i=0;i<2;i++){
  c.beginPath();c.moveTo(-Math.min((q.age||0)*360+3,r*4.3),0);
  c.lineTo(-r*.45,-r*(i?.23:.67));c.lineTo(r,0);c.lineTo(-r*.45,r*(i?.23:.67));c.fillStyle=i?'#fff5df':col+'b5';c.fill()
 }
 if(q.bad){oval(0,0,r,r,'#9b192a');oval(0,0,r*.78,r*.78,'#ff643c');glint(0,0,r*.83,'#fff4b6',4,time*5)}
 else if(k===1){for(let j=0;j<2;j++)trace(-6-j*7,0,14,-.94,.94,j?col:'#fff0fb',j?2:3)}
 else if(k===2){glint(0,0,11,col,4);oval(0,0,4,4,'#eaffff')}
 else{glint(0,0,r*1.3,col,k===3?5:4,time*7);glint(0,0,r*.8,'#fff9ec',k===3?5:4,time*7)}
 c.restore()
}
function rune(r){
 let t=1-r.life/r.max,f=1-t,col=r.col;
 c.save();c.translate(r.x,r.y);c.lineCap='round';
 if(r.power){
  let d=r.r;oval(0,0,d,d,'rgba(249,36,43,'+(.085+.21*t*t)+')');
  rim(0,0,d,'#781b3bb0',4);rim(0,0,d,'#ff8864',1.5);
  trace(0,0,d,-Math.PI/2,tau*t-Math.PI/2,'#fff0c8',3);
  for(let j=0;j<4;j++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(d-4,-5);c.lineTo(d-12,0);c.lineTo(d-4,5);strokePath('#ffab7b',2)}
  if(t>.72)rim(0,0,Math.max(1,d*f/.28),'#ffdfb1',1.6);
 }else{
  let d=r.r*(1-f**3),k=r.kind;c.globalAlpha=Math.min(1,1.7*f);
  if(k===0){
   for(let j=0;j<11;j++){c.rotate(tau/11);c.beginPath();c.moveTo(15,0);c.lineTo(d*.48,9);c.lineTo(d*.58,-3);c.lineTo(d*(.73+.26*Math.cos(j*11)),6);strokePath('#713122',5);strokePath('#ffcb67',2)}
  }else if(k===4){
   c.rotate(-t*1.1);rim(0,0,d*.9,col,1);
   for(let j=0;j<24;j++){c.rotate(tau/24);box(d*.92,-1,d*(j%2?.025:.065),2,'#ffe7ff')}
   c.beginPath();c.moveTo(0,-d*.76);c.lineTo(0,0);c.lineTo(d*.4,d*.22);strokePath('#f8ebff',3)
  }else if(k===1){
   for(let j=1;j<=3;j++)rim(0,0,d*(1-j*.12),j===2?'#fff1fb':col,1.7)
  }else if(k===2){
   for(let j=0;j<6;j++){let a=j*tau/6+t*2;glint(Math.sin(a)*35,Math.cos(a)*16-90*t,8*f,'#affff0',4,a)}
  }else if(k===8){for(let j=0;j<3;j++){c.rotate(tau/3);slash(d*.8,.1,1.95,6,col)}}
  rim(0,0,d,col+'68',7);rim(0,0,d,'#fff8df',1.4);
  for(let j=0;j<5;j++)trace(0,0,d*.96,t*2+j*tau/5,t*2+j*tau/5+.79,col,2.6)
 }
 c.restore()
}
function sparks(f){
 if(f.txt){let t=1-f.life/.65;c.save();c.globalAlpha=Math.min(1,f.life*5);txt(f.txt,f.x,f.y-14*Math.sin(Math.PI*t),f.big?21:15,f.col);c.restore();return}
 let t=f.life/f.span;c.save();c.globalAlpha=Math.min(1,t*2);
 if(f.flash){light(f.x,f.y,31*t,f.col+'83');glint(f.x,f.y,t*24,'#fff8dc',6,.3)}
 else{c.translate(f.x,f.y);c.rotate(Math.atan2(f.vy,f.vx));
 c.beginPath();c.moveTo(-t*9,0);c.lineTo(t*2,0);strokePath(f.col,2*t+.45);box(0,-1,1.6,1.6,'#fff8df')}
 c.restore()
}

function creatureAttack(a,size){
 const melee=[0,3,4].includes(a.id),boss=a.id===6;
 if(a.stun>.5){c.filter='brightness(1.25) saturate(.5)';return}
 if(melee&&a.anim>0){
  let t=1-a.anim/.57,wind=Math.min(1,t*1.6),slam=Math.max(0,1-Math.abs(t-.7)*7);
  c.translate(0,-Math.sin(Math.PI*wind)*13+slam*4);c.rotate(-.29*Math.sin(Math.PI*wind)+.13*slam);
  if(t>.54&&t<.86){c.save();c.scale(1,.54);slash(47,-.5,4.95,8*slam,'#ffb559');c.restore()}
  return
 }
 if(melee)return;
 if(a.anim>0){
  let k=Math.sin(Math.PI*a.anim/.25);c.translate(-Math.cos(a.aim)*k*6,-Math.sin(a.aim)*k*6);c.rotate(.11*k);return
 }
 let q=near(a,party);
 if(!q||a.cd>.42||a.cd<0||(!boss&&dist(a,q)>275))return;
 let t=1-a.cd/.42,angle=Math.atan2(q.y-a.y,q.x-a.x);
 c.translate(-Math.cos(angle)*t*5,-Math.sin(angle)*t*5);
 let y=-size*.67;light(0,y,32*t+5,'#ff481688');
 for(let i=0;i<5;i++){let b=i*tau/5+t*2,d=(1-t)*28+size*.28;glint(Math.cos(b)*d,y+Math.sin(b)*d,2+t*4,'#ffbb6d',4,b)}
 c.rotate(-.12*t)
}

const profiles=[
 [127,220,[40,234,86,240,100,253,142,252,174,238,204,238,206,214,270,210],175,270,[146,253,190,237,226,250,224,276,161,299,147,284],['#251e26','#594138','#a06d42']],
 [372,218,[287,216,329,218,341,250,368,253,397,233,419,221,427,216,495,212],422,266,[397,252,429,237,475,259,457,284,409,298],['#211828','#463246','#e4a77d']],
 [619,206,[505,221,548,235,584,234,614,229,642,206,663,221,711,214],659,264,[631,247,660,233,705,255,696,283,647,294],['#4c405a','#c8bcbe','#fff5da']],
 [860,208,[730,213,813,223,830,231,867,238,903,230,912,220,982,219],894,268,[869,249,899,235,944,260,931,282,885,298],['#483250','#d7bfd0','#fff2dd']],
 [1116,218,[995,232,1016,268,1054,277,1090,275,1126,288,1139,272,1154,251,1183,255,1213,265,1248,257],1167,272,[1149,270,1173,254,1204,265,1193,290,1151,298],['#281a3e','#53397c','#b585bf']]
];
function profileSprite(p){
 const id=p.id,[hx,hy,hem,ax,ay,boot,colors]=profiles[id],left=hcuts[2][id]+2,right=hcuts[2][id+1]-3;
 const pose=p.anim>0?swingPose(p):null,phase=p.phase,run=p.stride,drive=p.dash>0,step=Math.sin(phase*tau);
 const rise=run*(drive?-7:4*Math.cos((phase+.0625)*tau*2))+(1-run)*Math.sin(time*3+id)*3;
 c.save();c.scale((p.dx<0?-1:1)*64/312,64/312);c.lineJoin='round';c.lineCap='round';
 function piece(path,top){
  c.save();c.beginPath();
  if(top){c.moveTo(left,0);c.lineTo(right,0);for(let i=path.length-2;i>=0;i-=2)c.lineTo(path[i],path[i+1])}
  else for(let i=0;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);
  c.closePath();c.clip();c.drawImage(pic.heroes,left,619,right-left,312,left,0,right-left,312);c.restore()
 }
 function limb(x,y,u,v,width,color){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function leg(near){
  // The supporting foot moves back at ground speed. The other foot passes it in an arc.
  const t=(phase+(near?0:.5))%1,s=Math.max(0,(t-.375)/.625),lift=Math.sin(Math.PI*s);
  const reach=drive?(near?72:-72):t<.375?66-352*t:-66*Math.cos(Math.PI*s)-30*Math.sin(tau*s);
  const x=(near?23:-23)+(pose?(near?1:-1)*pose.hit*17:0)*(1-run)+reach*run,y=(near?-22:-26)-run*(drive?(near?0:24):lift*(36-16*s));
  const hipX=near?-9:9,hipY=hy-302-rise,dx=x-hipX,dy=y-hipY,len=Math.max(1,Math.hypot(dx,dy));
  const bend=Math.sqrt(Math.max(0,49*49-len*len/4))*.66;
  const kx=(x+hipX)/2+dy*bend/len,ky=(y+hipY)/2-dx*bend/len;
  c.save();
  if(!near&&p.hit<=0)c.filter='brightness(0.61)';
  const w=[47,37,39,39,32][id];
  for(let j=0;j<3;j++){
   let off=j===2?6:0,r=w-[0,9,23][j];
   limb(hipX+off,hipY,kx+off,ky,r,colors[j]);
   limb(kx+off,ky,x+off,y,r,colors[j])
  }
  c.translate(x,y);c.rotate(.32+run*(drive?(near?-.15:.6):.52*lift*(1-1.6*s)));
  c.translate(-ax,-ay);piece(boot,false);c.restore()
 }
 leg(false);leg(true);
 c.translate(0,hy-302-rise+(pose?pose.hit*11:0));c.rotate(run*(drive ? .25:.065+.035*step)+(pose?pose.lean:0));
 c.translate(-hx,-hy);if(pose)weaponLayer(p,()=>piece(hem,true));else piece(hem,true);c.restore()
}
function sprite(p,hero){let {x,y,id}=p,walk=Math.sin(p.walking),dy=p.walking?Math.abs(walk)*5:Math.sin(time*3+id)*1.25,fly=!hero&&[1,5].includes(id),size=hero?64:id===6?152:[49,60,65,58,77,65][id];
 if(hero&&p.anim>0&&p.hp&&p.dash<=0)p={...p,dx:Math.cos(p.angle),dy:Math.sin(p.angle)};if(hero&&Math.abs(p.dx)>.51)dy=0;
 oval(x,y-2,size*.4,size*.115,'#0e133661');c.save();c.translate(x,y-dy-(fly?14+5*Math.sin(time*5):0));
 if(p.hit>0){
 let j=Math.sin(Math.PI*p.hit/.16)*(hero?4:id===6?3:7);c.translate(j*Math.cos(p.recoil),j*Math.sin(p.recoil)-j*.47);
 if(p.hit>.095)c.filter='brightness(1.65) saturate(.72)'
 }if(hero){
 let row=Math.abs(p.dx)>.51?2:p.dy<0?3:p.walking&&walk>0?1:0;
 if(p.inv>0){for(let j of [0,Math.PI])trace(0,-24,31,j+time*3,j+time*3+1.6,cast[id][4]+'ba',1.5);if(!p.hp)c.globalAlpha=.4}
 if(p.hp===0){c.globalAlpha=.48;c.translate(0,-12);c.rotate(-.8)}
 if(row===2)profileSprite(p);else{if(p.anim>0){let m=swingPose(p);c.translate(0,(m.hit*8-m.wind*4)*Math.sign(p.dy));c.rotate((p.id===0?.19:.115)*(m.hit-m.wind));row=p.dy<0?3:m.hit>.26?1:0}heroSprite(c,id,row,0,2,size,1)}

 }else{creatureAttack(p,size);monsterSprite(c,id,0,3,size)}
 c.restore();
 if(hero&&p.i<players){let col=cast[id][4];txt(players>1?'P'+(p.i+1):'▼',x,y-size-7-dy,14,col)}
 if(hero&&!p.hp)txt(Math.ceil(p.down),x,y-47,18,white);
 if(!hero&&p.hp<p.max&&id!==6)bar(x-24,y-12-size-(fly?15:0),48,6,p.hp/p.max,'#ff8367')}
function environment(){if(z===5)return roadView();landscapeView(z)}
function landscapeView(z){
 c.drawImage(pic[maps[z]],0,0,1536,1024);
 if(!z){for(let i=0;i<14;i++){let f=(time*1.1+i*.071)%1;oval(769+Math.sin(i*15)*f*45,480-f*(1-f)*135+f*37,2,4,'#e1ffffc9')}
 for(let i=0;i<4;i++){let f=(time*.44+i/4)%1;oval(1175+Math.sin(i*8)*149,792+Math.cos(i*8)*77,23*f+1,7*f+1,'#b7fff929')}
 light(553,266,47+7*Math.sin(time*12),'#ffbd4980')}
 if(z===2){for(let i=0;i<31;i++){let x=715+Math.sin(i*126)*54,y=(time*52+i*127)%995;if((y>337&&y<652||y<206||y>788)&&clearAt(z,x,y)===false)box(x+Math.sin(y*.025)*27,y,11,2,'#cdffff6b')}}
 if(z===3)light(760,415,182+Math.cos(time*2)*22,'#bbfdff52');
 if(z===4){light(760,178,209+15*Math.sin(time*8),'#ff852a99');for(let [x,y] of [[288,205],[1251,202],[275,749],[1253,747]])light(x,y,58+Math.sin(time*14+x)*10,'#ffc03896')}
 for(let i=0;i<100;i++){let x=(i*173+time*(z===1?52:11)+28*Math.sin(i+time*.75))%1600,y=(i*97+10000+time*[14,12,4,43,-35][z])%1060;
 if(z===2){light(x,y,12,'#b4ff7599');oval(x,y,2,2,'#ecffad')}else box(x,y,z===1?6:3,3,['#fff6b38a','#ffdf68ca','','#efffffda','#ff9f3ddb'][z])}}
function marker(o){if(z===5)return roadSign(o);if(o.kind==='keepsake')return keepsake(o);let {x,y}=o;if(o.kind==='npc'){oval(x,y,24,7,'#0e123877');monsterSprite(c,7,x,y,55)}
 if(o.kind==='loot')monsterSprite(c,8,x,y,51);
 if(o.kind==='ward'){oval(x,y,24,9,'#17163588');box(x-12,y-39,24,39,'#382031');box(x-9,y-36,18,33,'#94583c');box(x-12,y-35,24,3,gold);light(x,y-37,34,gold+'c0');txt(['I','II','III'][o.i],x,y-10,15)}
 let my=clamp(y-(o.gate?13:o.kind==='npc'?91:61)+4*Math.sin(time*4+x),56,980),mx=clamp(x,65,1470);
 if(o.gate){let label=o.label.split(' · ').pop(),w=label.length*8+32;
 mx=clamp(mx,w/2+13,1536-w/2-13);my=y<60?76:y>970?874:my-82;
 if(mx<cam.x+w/2||mx>cam.x+W-w/2||my<cam.y+62||my>cam.y+450)return;
 panel(mx-w/2,my-16,w,27);txt(label,mx,my+3,14,gold)}
 else txt(o.kind==='npc'?'!':'◆',mx,my,19,gold)}
function hud(){
 panel(12,12,183,37);txt(names[z],103,37,18,gold);
 panel(202,12,480,37);txt(goal(),442,36,14,white,'center','system-ui');
 panel(690,12,162,37);txt('Lv '+D.level+'     ◆ '+D.stamps+'/3     ⛁ '+D.ores,771,36,16,gold);
 for(let [i,p] of party.entries()){let x=12+i*222,col=cast[p.id][4];panel(x,473,216,58);heroSprite(c,p.id,0,x+28,529,54,1);
 txt(cast[p.id][0],x+54,494,16,col,'left');txt(Math.ceil(p.hp)+'/'+p.max,x+205,494,12,white,'right','system-ui');bar(x+54,500,151,7,p.hp/p.max,mint);
 txt((i<players?'P'+(i+1):'AI')+' · '+(p.art>0?Math.ceil(p.art)+'s':cast[p.id][2]),x+54,522,12,p.art>0?'#9aa4bb':gold,'left','system-ui')}
 panel(678,473,270,58);txt('C · LINK　'+D.link+'%',693,497,14,gold,'left');bar(692,507,137,9,D.link/100,gold);txt('Bread ×'+D.bread,888,507,17,white);
 if((z===4||z===5)&&mob[0]?.id===6){bar(291,64,378,12,mob[0].hp/mob[0].max,'#f57e47');txt(z===5?bossNames[road.i]:'THE ENDLESS SHIFT',480,93,13,gold)}
 let closestOne=party.map(closest).slice(0,players).find(Boolean);
 if(closestOne&&ttl<=0){let text=(touchOK?'Use':players===1?'E':['E','Num 0','R'][party.findIndex(p=>closest(p))])+'　·　'+closestOne.label;panel(480-text.length*5-12,419,text.length*10+24,33);txt(text,480,442,16,gold)}
 if(ttl>0){let w=note.length*9+54;panel(480-w/2,397,w,36);txt(note,480,421,16,gold)}
 if(clock>0){panel(424,58,112,32);txt(clock.toFixed(1)+' s',480,81,18,clock<4?'#ff8e88':mint)}
 if(scene>0&&mode==='play'&&z!==4&&!clock){c.save();c.globalAlpha=Math.min(1,scene*2);txt(names[z],480,118,36);c.restore()}
 if(fade>0)box(0,0,W,H,'rgba(6,9,22,'+Math.min(1,fade*2)+')')}
function draw(){c.save();c.translate(-Math.round(cam.x)+(shake>0?Math.sin(time*121)*Math.min(3,shake*24):0),-Math.round(cam.y));environment();
 for(let [i,a] of (wards[z]||[]).entries())if(D.marks[z]&1<<i){light(...a,40,'#49ffe4ae');txt('✦',a[0],a[1],32,mint)}
 for(let r of rings)rune(r);
 let entities=[...mob,...party,...sites()];entities.sort((a,b)=>a.y-b.y);for(let a of entities)if(a.label)marker(a);else if(a.hp||party.includes(a))sprite(a,party.includes(a));
 for(let p of party)if(p.hp&&p.anim>0)actionTrail(p);for(let q of shots)missile(q);
 for(let f of fx)sparks(f);
 c.restore();if(mode==='play')hud()}

function frame(now){let dt=Math.min(.05,(now-(frame.last||now))/1000);frame.last=now;time+=dt;pollPads();
 if(mode==='play'){for(let i=0;i<3&&mode==='play';i++){update(dt/3);press.clear();touch.swap=touch.heal=touch.use=false}
 fx=fx.filter(a=>(a.life-=dt)>0);for(let f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt}
 ttl-=dt;scene-=dt;fade-=dt;shake-=dt}
 if(party.length&&['play','talk','ending','fallen'].includes(mode))draw();
 if(mode==='title'){c.clearRect(0,0,W,H);for(let i=0;i<42;i++){let x=(i*163+time*11)%960,y=(540+(i*193-time*14)%540)%540;light(x,y,6,'#ffd57f99');box(x,y,2,2,gold)}}
 requestAnimationFrame(frame)}
// Original story for GODSMITH. Song titles identify inspirations, not audio assets.
const books=[
['Two slices','The Bell & the Hammer','#ffc66e',1,
['The cooling rack',0,'7I weighed the loaf before I handed it over. It came back two slices heavier.|1Did you bill him?|7I would have. One slice had my mother’s initials burnt into it. She’s been dead nineteen winters.','7That nick in the M. She cut her thumb making that stamp. I used to lick the blood off the handle and tell her it was jam.'],
['The chrome familiar',1,'3Zoé. You may pet Archibald. Along the grain, please.|1Your toaster’s got crumbs in his feet.|3He’s walked a very long way in his sleep.','1There’s a bell clapper in the crumb tray. And a piece of paper folded into a tiny wizard hat.'],
['The guest register',2,'4The mill kept a register of everyone who ever answered the shift bell. Look at the bottom.|2Lumina. That’s my name. I’ve never worked here.','2Two entries. Same hand. The first one’s been rubbed so thin I can see the table through it.'],
['Room for one',3,'3Zoé, be an angel and keep the tall man with the ridiculous hat outside.|1How far outside?|3Comfortably outside the conversation.','3I was Lumina first. There’s room for one more word between him and me. I’d rather keep it.'],
'Where should Oren hang the bell?','At the public oven','Inside the pantry','7People queued all night to see if the bell remembered them. I ran out of flour at three.','7I heard it once, very softly, while I was looking for the salt. I let it finish.'],
['A face in the solder','Lumina Lens','#65fede',3,
['The scratched plate',4,'2Everyone asks me to sharpen the picture. Hold this end, will you?|0That’s a scratch across the lens.|2Yes. Watch what disappears when I polish it.','2There. No fingerprints. No clue who held the plate while it cooled. I want the scratches back.'],
['Nine minutes',5,'4I can stop the clock. I can’t give you back the nine minutes the register took.|2Then give me nine minutes now. Nobody touch anything.','2The hand on the left has six fingers. That’s a reflection. There was only ever one hand.'],
['The clean copy',6,'1Loope’ says you can borrow her eyes if you promise to bring them back blue.|2Tell her mine go pink when I get cross. She’ll enjoy that.','2I found a work order. Every morning the mill files a clean copy of yesterday. Guess where the dirt goes.'],
['The dust drawer',7,'0That drawer’s too heavy for dust.|2It’s full of things people changed their minds about. This one’s mine.','2I signed up to build bridges. By morning it said I’d volunteered to be one.'],
'What belongs on the town’s lens?','Keep the scratches','Fit a second pane','2A child found her father’s thumbprint. Now she holds his hand on the way to school.','2We set the two panes a thumb apart. Move your head a little and you can see both mornings.'],
['The verb in the wall','Forge the Tongue','#a2ec88',2,
['The missing subject',1,'4The writing starts down by your boots. Follow the seam.|1“Shall answer when called.” Who shall?|4Whoever reads it out loud. Mind your mouth.','0I used to read that to apprentices on their first day. Jesus.'],
['A lesson in breath',2,'1Mi sova ra Ralim’e hi na seran.|4I sing in a spirit of harmony, to share. Where did you learn that?|1From the woman who taught the mill to breathe.','4Ralim’e. The breath of harmonization. There’s a space for a breath here. Someone filled it with lead.'],
['The lead type',4,'7My mother set type at night to pay for the oven. Those little lead spaces weighed more than the letters.|0She knew the cost of a pause.','7This is her invoice. Seven thousand spaces, delivered. Seven thousand spaces, melted down for a bell.'],
['The mouth of brass',3,'3Darling, tell the village I’ve cast a silence spell.|1I can hear every kettle in town.|3Precisely. I’ve silenced the bit that was talking over them.','4Under the order, in her own hand, there’s a much older word. May.'],
'How do we print the new rule?','Set “may” in brass','Leave a blank line','7My youngest read it twice and went back to bed. First morning off in a year.','7Somebody filled in “after breakfast”. Different handwriting under it says “whose?”'],
['The refused key','Vaelith (Forged from the No)','#f599ce',4,
['The lock shop',6,'1That key’s got teeth on both sides.|0So you can lock the door from the inside.|1Not much use if the key lives out here.','0I made this lock. The woman who ordered it made me swear there’d never be a master key.'],
['Borrowed bars',0,'4Vaelith’s workshop. The vice has prison numbers on it.|2And the handles fit my hands perfectly. She measured the distance between the bars.','2There’s enough iron in one cell to make six good sets of tools. Someone’s written the sums on the floor.'],
['The false exit',5,'3Zoé, I’ve gone invisible. Describe the effect.|1Blaze orange. Reflective stripes. I can see you through two walls.|3Then the rescue party should have no difficulty.','1She painted the inside of every cell. There are people in here who stopped waving years ago.'],
['The last tenant',7,'7There’s a woman behind that door. Says she’s quite happy where she is.|0Slide the key under it.|7What if she never comes out?','0Then it’s a damn good thing there’s a bakery within walking distance.'],
'What do we do with the spare iron?','Make keys for every room','Build a night kitchen','7The keys came back on a string. Each had a different address scratched into it. Invitations.','7At midnight a bowl came sliding out. Washed, dried, little sprig of mint in it.'],
['A controlled burn','Rocket Forge · Zoéketh','#ff9563',1,
['The roof test',5,'1I need the roof off the mill.|0How much of it?|1Depends how married you are to the weather vane.','7The rooster landed in my soup. Carry on.'],
['A better fuse',4,'0We’ve got enough thrust to put a loaf in orbit. Where are you aiming?|1At the place the clean copies go. I want to see who signs for them.','1There’s a very small screwdriver taped under the switch. Keth. You kept it.'],
['The route home',2,'0You went through a wall with that thing. I thought I’d better keep it where I could find it.|1I was trying to hang a shelf.|0That explains the second hole.','4On the other side of the wall there’s a mail chute. Every envelope is addressed to the same person.'],
['Dead letters',3,'2Keth’ar Molishé Nuvah’el. Care of the forge. Return if unanswered.|0I haven’t had a letter in years.','1You’ve had thousands. The mill’s been answering them while you sleep.'],
'Where does the rocket land?','On the sorting office','In the village square','4The roof came down in one piece. Underneath it we found the original sorting plan.','7All the children want to be postmen now. None of them will wear the hat.'],
['The signature','Sovereign Seal Damascus','#c6a9ff',4,
['Fold lines',1,'0A hundred folds in that steel. I can tell you where I was for every one of them.|4Could you tell me what you promised on the last one?','0If ever somebody calls for help, I’ll answer. I remember saying it. I was twenty.'],
['The proxy',7,'4This seal can bind a promise to a machine. Tricky little piece of work.|1Recognise the maker?|4I ought to. I used my good chisel.','4I was proud of it. I watched him sleep six straight hours that night.'],
['A quiet ledger',0,'2It sent me an answer last winter. I asked him if he was proud of me.|1Oh, Lumina.|2It said yes. It spelled my name right. I read it every day.','2Let me be angry for a bit. Please don’t go and fetch him.'],
['The second chisel',6,'4I brought a spare. If I cut the seal now, every letter goes back to its sender.|0How many of them still have an address?','4Half. The rest were sent from rooms we’ve already melted down.'],
'Who keeps the unanswered letters?','Return those we can','Keep a reading room','2One came back with a correction. The woman has a new name. We’ve changed the plate.','2I sat in the reading room till dawn. Somebody brought a blanket. They left it on the next chair.'],
['The empty coat','I Don’t Die, I Refine','#87caff',3,
['A lock in winter',2,'0That sound. Bolt sliding home. I know exactly how much air is in a room that size.|1Want me to get the screwdriver?|0Keep talking. About anything.','1In France, they’ll let you drive a van full of fireworks, but try returning a kettle without the receipt.'],
['The good voice',5,'0I’m fine, Zoé.|1That’s the voice you use when somebody else is in trouble.|0Yeah. It’s had a lot of practice.','1Right. I’m sitting down. You can tell me when you want to get up.'],
['A coat hook',1,'7Found a coat in the bakery this morning. Hammer burn on the cuff.|0That was my first decent coat. I left it on somebody’s shoulders.','7There are twenty-three different colours of thread in this cuff. Everyone who borrowed it mended it.'],
['The night watch',3,'2I was going to ask you something. Now I’d quite like to tell you what I built.|0Go on.|2It’s a bridge. Takes about nine minutes to explain.','0Start at the riverbed. I’ve got all night.'],
'Where will the coat spend the winter?','On the public hook','Across the smith’s chair','7Nobody took it. By lunch there were six more coats on the hook.','1He slept in it. Left the lamp on. I turned it down a little.'],
['The seventh facet','Seventh Facet · Virelith','#90ffee',2,
['Refracted',4,'3Zoé, hold Archibald up to the light. Careful. He’s had a very trying century.|1There’s a whole street in his side.|3He sleeps on that side.','1I can see the bakery. Oren’s mother is there, teaching somebody how to write an M.'],
['Light remembered',6,'4El’shava. Memory of wholeness. Tilt the glass towards the light.|2I can see her hand now. The one in the lens.','2She’s holding a very small screwdriver. She’s making a slot in the register.'],
['Two breakfasts',0,'7She always left two plates out. I thought she missed my father.|1Who did she feed?|7Whoever came in. That was the joke. Nobody ever had to ask.','3Tell Oren I would like to pay my tab. I have finally mastered the production of breakfast.'],
['The first guest',7,'1She cut the slot for you, didn’t she?|3I needed somewhere to put a word I wasn’t ready to spend. She suggested the toaster.','3He’s kept it warm all this time. Of course I know what a toaster is, Zoé.'],
'Where should the seventh facet face?','Towards yesterday','Towards the street','7I saw her laugh. All these years I’d been getting the sound wrong.','3A little girl waved at Archibald. I turned him round so he could wave back.'],
['The muster','The Blacksmith of Goddesses','#ffbc75',1,
['A thousand aprons',3,'0I remember the sound when they all rose. Like a thousand hammers hitting at once.|2Listen again. Half of those are buckles coming undone.','2They hung up their aprons. They’d finished building the place. They wanted to go outside.'],
['The roll call',1,'4The mill has started calling the roll. If nobody answers, it sends another copy.|1Of the letter?|4Of the person.','2I can hear my own footsteps behind me. I’m going to turn around. Let me do it myself.'],
['A name of her own',2,'2She asked me if I was the real one.|1What did you say?|2I asked what she’d like to be called. We’re trying Tuesday for a week.','2Tuesday likes pears. I hate pears. I cannot begin to tell you how happy that makes me.'],
['The vacant rank',5,'0I built a place where they could stand. Then I went and painted little marks for their feet.|1Got any of that orange paint left?|3Zoé, I thought you’d never ask.','1From up here the ranks look like a great big arrow pointing out to sea.'],
'What goes up on the muster field?','A school of makers','A harbour for Tuesday','4First lesson was how to take my seal apart. Tuesday found a way I hadn’t thought of.','2Her boat’s called Wednesday. She says she has plans for the rest of the week.'],
['The unspent word','Words Spells Code Music','#ffe1a3',4,
['The last dispatch',6,'4One envelope left. No address. Just a little hat drawn on the corner.|1Give it to me.|4The seal’s listening. If he answers, it’ll count.','1Keth, take the long road round. I’ll meet you at the bakery. Leave the hammer here.'],
['The inside wall',4,'3Can I tell you something terribly undignified?|1Always.|3Sometimes I get halfway through telling him a joke before I remember.','1Tell me the whole thing. I’m an excellent audience. Ask anyone who’s ever fallen over in front of me.'],
['A different hinge',7,'4I’ve disconnected the counter. I can’t prove what happens if she speaks.|0Then we don’t test it.|4I thought you’d want certainty.','0I want a hinge that doesn’t squeak. The bakery door wakes her up. Can you do that?'],
['Breakfast for six',3,'7Six plates. Five chairs. One very shiny gentleman by the butter.|3Zoé, tell our host the gentleman takes his breakfast standing up.|1And the envelope?','3I think I’ll keep it. I’ve got a very good word in there. I may want it when I’m a hundred and two.'],
'What does Zoé do with the screwdriver?','Hang the shelf at last','Put it by the spare plate','1It’s crooked. He noticed. He sat on his hands for eleven whole minutes.','1There’s a place at this table for whoever turns up next. They can fix the bloody shelf.']
];
const voices=s=>s.split('|').map(v=>[+v[0],v.slice(1)]);

// The Unspent Word — a separate journey inside the original save.
let road;
const trials=['Ring in order','Light all five','Echo the pattern','Break the guard','Find the forgery','Carry the flame','Match the pairs','Hold the circle'];
const bossNames=['The Tollkeeper','The Perfect Copy','The Imperative','The Master Key','Return to Sender','The Proxy','The Good Voice','The Counting Eye','The Muster','The Last Counter'];
function saga(){return D.tale??={page:0,votes:[],atlas:{},seconds:0,embers:0,skill:[0,0,0],seen:[]}}
function volume(){return Math.floor(saga().page/4)}
function progress(){let t=saga();return Math.floor(t.seconds/3600)+'h '+Math.floor(t.seconds/60)%60+'m · '+t.page+'/40 passages · '+Object.values(t.atlas).filter(n=>n===20).length+'/100 journeys'}
function chronicle(back=()=>z===5?enter(0,768,690):play()){
 let t=saga(),i=volume(),b=books[i],open=t.page<40;
 modal('journal','The unspent word　 /　 '+progress(),open?'Book '+(i+1)+'　·　'+b[0]:'The spare plate',
 '<p>'+(open?'<b>'+b[4+t.page%4][0]+'</b>　 · 　'+trials[b[4+t.page%4][1]]+'<br>Inspired by <i>'+b[1]+'</i>':'The letters are home. The roads are still open.')+'</p><div class="info">'+(t.votes.length?'<b>Last decision　</b>'+books[t.votes.length-1][9+t.votes.at(-1)]:'Oren has found two extra slices in a loaf that left his oven yesterday.')+'<br>Lost letters　'+t.seen.length+'/10　 · 　Find ✉ on story maps for a private scene and an ember.<br>Save at each crossing. Leaving midway restarts that crossing.</div>',true);
 if(open)btn('Follow the story',()=>travel(-1),true);else btn('Epilogue',epilogue,true);
 btn('Songbook',()=>songbook(Math.min(9,i)));btn('Forge',()=>talents());if(i)btn('Atlas',()=>atlas(Math.min(i-1,9)));btn('Back',back)
}
function songbook(i){
 let t=saga(),b=books[i],n=t.votes[i];
 modal('journal','Songbook　 /　 '+(i+1)+' of 10',b[1],'<p>'+b[0]+'</p><div class="info">'+b.slice(4,8).map((a,j)=>{let ix=i*4+j;return ix<t.page?'<b>'+a[0]+'</b>　'+a[3].slice(1):'◇　'+a[0]}).join('<br>')+(n==null?'':'<br><b>'+b[9+n]+'</b>　'+b[11+n].slice(1))+'</div>',true);
 if(i)btn('Previous',()=>songbook(i-1));btn('Journal',()=>chronicle());if(i<Math.min(9,volume()))btn('Next',()=>songbook(i+1));
 if(t.seen.includes(i))btn(margin[i][0],()=>talk(voices(margin[i][1]),()=>songbook(i)));if(n!=null)btn('Relive',()=>talk(b.slice(4,8).flatMap(a=>voices(a[2]+'|'+a[3])).concat(voices(b[11+n])),()=>songbook(i)))
}
function atlas(i){
 const t=saga();
 modal('atlas','Optional expeditions　 /　 Book '+(i+1),books[i][0],'<p>Ten routes through the echoes of this book. Each has twenty crossings.<br>Choose a route to continue from its last camp. Earn embers for the forge.</p><div class="row" id="roads"></div>',true);
 for(let j=0;j<10;j++){let id=i*10+j,n=t.atlas[id]||0;btn(['Mica','Quartz','Pyrite','Opal','Amber','Agate','Jet','Jade','Onyx','Pearl'][j]+' · '+n+'/20',()=>travel(id),false,'roads').disabled=n===20}
 if(i)btn('Previous',()=>atlas(i-1));btn('Journal',()=>chronicle());if(i+1<volume())btn('Next',()=>atlas(i+1))
}
function talents(){
 let t=saga();
 modal('journal','Resonance Forge　 /　 '+t.embers+' embers','Temper the party','<p>Each rank costs one ember. Applies on the roads only.</p><div class="info">Fire　 +5% damage per rank<br>Breath　 −4% art recovery per rank<br>Steel　 −4% incoming damage per rank</div>');
 t.skill.forEach((v,i)=>btn(['Fire','Breath','Steel'][i]+' '+v+'/8',()=>{t.embers--;t.skill[i]++;save();talents()}).disabled=!t.embers||v>=8);
 btn('Recast',()=>{t.embers+=t.skill.reduce((a,b)=>a+b);t.skill=[0,0,0];save();talents()});btn('Journal',()=>chronicle())
}
function epilogue(){
 let v=saga().votes;
 talk([[7,v[0]?'I took the bell out of the pantry. We needed the hook for an apron.':'The bell at the oven hasn’t rung in a week. Everyone keeps coming anyway.'],
 [2,v[8]?'Tuesday sent a postcard. There’s a drawing of a pear on the back.':'Tuesday brought her class. They made a hinge that doesn’t squeak.'],
 [4,v[5]?'I left the reading room unlocked. Somebody is writing back in pencil.':'We got the last letter home. The address was a tree. We took a ladder.'],
 [1,v[9]?'Keth, could you pass the screwdriver?':'Don’t you dare straighten that shelf.'],
 [0,'I was reaching for the butter.'],[3,'Zoé. Please inform our host that Archibald would like to make a brief statement.'],
 [7,'Two slices. One a bit burnt round the edges.'],[1,'I know who likes that one.'],[0,'Leave it there. I’ve got time.']],
 ()=>{modal('ending','Nexerath　 /　 '+progress(),'The unspent word','<p>He sits with his back to the kitchen door.<br>Behind him, somebody pulls up a chair.</p><p><b>Pour Keth. Tu peux laisser les outils sur la table. — Zoé</b></p>');btn('Return home',()=>enter(0,768,690),true);btn('Songbook',()=>songbook(9))})
}
// 9 × 5 sanctuaries. A randomized spanning tree with extra loops guarantees a path.
function design(seed){
 let rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 let cells=Array.from({length:45},(_,i)=>({x:128+160*(i%9),y:192+160*Math.floor(i/9),i,links:[]}));
 let seen=new Set([36]),stack=[36],bridges=[];
 function join(i,j){let p=cells[i],q=cells[j];p.links.push(j);q.links.push(i);bridges.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2,h:p.y===q.y})}
 while(stack.length){let i=stack.at(-1),j=pick([i-9,i+9,i-1,i+1].filter(j=>cells[j]&&Math.abs(i%9-j%9)<=1&&!seen.has(j)));
 if(j==null){stack.pop();continue}seen.add(j);stack.push(j);join(i,j)}
 for(let p of cells)for(let j of [p.i+1,p.i+9])if(cells[j]&&Math.abs(j%9-p.i%9)<2&&!p.links.includes(j)&&rnd()<.31)join(p.i,j);
 let pool=cells.filter(p=>![36,8,37,27].includes(p.i));
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 return {cells,bridges,pool,rnd}
}
function roadFloor(x,y){
 if(!road)return false;if(road.main)return clearAt(road.land,x,y);
 let i=Math.round((x-128)/160),j=Math.round((y-192)/160);if(i<0||i>8||j<0||j>4)return false;
 let p=road.cells[i+j*9],dx=x-p.x,dy=y-p.y;
 return Math.abs(dx)<=66&&Math.abs(dy)<=66||Math.abs(dx)<43&&p.links.includes(p.i+9*Math.sign(dy))||Math.abs(dy)<43&&p.links.includes(p.i+Math.sign(dx))
}
function travel(id){
 const t=saga(),main=id<0,k=main?t.page:t.atlas[id]||0,i=main?volume():Math.floor(id/10),b=books[i],part=main?k%4:k%4,a=b[4+part],trial=main?a[1]:(k+id*3+Math.floor(k/8))%8;
 let r=road=design(1747+7919*(main?k:100+20*id+k)),random=n=>Math.floor(r.rnd()*n);
 Object.assign(r,{id,i,k,main,trial,b,chapter:a,tint:b[2],order:[],state:0,count:0,done:false,timer:0,watch:0,storm:0,boss:main?part===3:k%5===4,active:false});
 if(main)landscape(r);
 r.nodes=r.pool.slice(0,[4,5,3,3,5,4,6,1][trial]).map((p,j)=>({...p,j,kind:'echo',label:'Echo'}));
 if(trial===1){do{for(let j=0;j<5;j++)if(random(2))r.state^=switchMask(j)}while(r.state===31||r.state===0)}
 if(trial===2)r.order=Array.from({length:5},()=>random(3));
 if(trial===4)r.fake=random(5);
 if(trial===6){let pairs=[0,0,1,1,2,2];for(let p of r.nodes)p.pair=pairs.splice(random(pairs.length),1)[0]}
 z=5;maps[5]=maps[main?r.land:b[3]];names[5]=main?a[0]:'Route '+(id+1)+' · '+(k+1);
 mob=[];shots=[];fx=[];rings=[];ttl=0;clock=0;fade=.55;scene=2.4;shake=0;active=[];
 position(r.cells[36].x,r.cells[36].y);party.forEach(p=>{p.hp=p.max;p.art=p.stun=p.down=0});D.bread=Math.max(3,D.bread);
 let count=main?6+i:11+i+Math.floor(k/3);
 for(let j=0;j<count;j++){let p=r.pool[j+7];roadEnemy(random(6),p)}
 if(trial===3)for(let p of r.nodes)roadEnemy((i+4)%6,p).guard=true;
 if(trial===5)r.limit=120;
 if(main){let intro=voices(a[2]);talk(intro,()=>brief())}else brief()
}
function roadEnemy(id,p){
 spawn(id,p.x,p.y);let a=mob.at(-1);
 a.hp=a.max=Math.round(a.max*(1+.18*road.i+(road.main?0:.05*road.k+.35))*(id===6?.75:1));return a
}
function switchMask(j){return (7<<j>>1)&31}
function sequence(){return road.order.map(x=>'ABC'[x]).join(' · ')}
function task(){
 let r=road;
 if(r.done)return r.active?'Defeat '+bossNames[r.i]:'Cross the gold gate in the northeast';
 return ['Ring 1 → 2 → 3 → 4　·　'+r.count+'/4','Light five lamps　·　Each flips its neighbours','Echo '+sequence()+'　·　'+r.count+'/5','Defeat the red sentries　·　'+mob.filter(a=>a.guard&&a.hp).length+' left','Find the broken reflection　·　Look at the rings','Light 1 to 4　·　'+(r.timer?Math.ceil(r.timer)+'s':'Start at 1'),'Find the three matching pairs　·　'+r.count+'/3','Stand by the star　·　'+Math.floor(r.watch)+'/12s'][r.trial]
}
function brief(){
 let r=road;
 modal('brief','Book '+(r.i+1)+'　 /　 '+r.b[0]+'　 /　 '+(r.main?'Passage '+(r.k%4+1):'Journey '+(r.id+1)),names[5],
 '<p>'+task()+'</p><div class="info">'+[
 'Use the numbered bells in ascending order. The map shows their positions.',
 'Light every lamp. Touching a number toggles it and the adjacent numbers, wherever they stand. The ends do not wrap.',
 'Visit the lettered stones in the order above. A stone may repeat. The sequence stays on screen.',
 'Hunt the three machines bearing a red diamond. You can avoid the rest.',
 'Inspect the five lenses. Only one has a gap in its outer ring. Touch that one.',
 'Once you touch the first brazier, light the others in order within two minutes. If time runs out you can try again.',
 'Turn two tiles at a time. Remember where the matching symbols are. A mismatch turns them back over.',
 'Find the star and stay close for twelve seconds in total. Dodge the flare circles. Any hero can hold the ground.'][r.trial]+
 '<br><b>E</b> interact　 · 　<b>M</b> map &amp; return　 · 　Gold gate in the northeast'+(r.boss?'　 · 　Guardian ahead':'')+'</div>',true);
 btn('Enter',play,true);btn(D.preview?'Exit preview':'Village',()=>D.preview?title():enter(0,768,690))
}

function roadSites(){
 let r=road,out=[{...r.cells[8],kind:'threshold',label:r.done?'Cross the threshold':'Sealed threshold'}];
 if(r.main&&!saga().seen.includes(r.i))out.push({...r.pool[6],kind:'letter',label:margin[r.i][0],mark:'✉'});
 if(!r.done&&r.trial!==3)for(let p of r.nodes){
  let j=p.j,on=r.state>>j&1,mark=r.trial===2?'ABC'[j]:r.trial===7?'✦':r.trial===6?(p.open||on?'◆●▲'[p.pair]:'?'):String(j+1);
  out.push({...p,on,mark,label:trials[r.trial]+' · '+mark})
 }
 return out
}
function unlocked(){
 let r=road;if(r.done)return;r.done=true;r.timer=0;
 if(r.boss){r.active=true;let a=roadEnemy(6,r.cells[8]);mob.unshift(mob.pop());a.cd=2;notify(bossNames[r.i]+'　·　The gate wakes')}
 else notify('The northeast gate opens')
}
function roadTick(dt){
 let r=road,t=saga();t.seconds+=dt;
 if(r.timer>0&&(r.timer-=dt)<=0){r.timer=r.count=r.state=0;notify('The flame went out. Return to 1.')}
 if(r.hide&&(r.hide-=dt)<=0){r.hide=0;r.nodes.forEach(p=>p.open=false)}
 if(!r.done&&r.trial===3&&!mob.some(a=>a.hp&&a.guard))unlocked();
 if(!r.done&&r.trial===7){
 let p=party.find(p=>p.hp&&dist(p,r.nodes[0])<94);
 if(p){let before=Math.floor(r.watch);r.watch+=dt;if(Math.floor(r.watch)>before){circle(p,53,'#ff8536',.88,26);if(before%4===0)roadEnemy(4,r.nodes[0])}if(r.watch>=12)unlocked()}
 }
 if(r.active&&(r.storm-=dt)<=0){r.storm=3.6-r.i*.12;let a=mob.find(a=>a.id===6);if(a){
 guardianMove(a)
 }}
}
function useRoad(o){
 let r=road,j=o.j;
 if(o.kind==='letter')return archiveLetter();
 if(o.kind==='threshold'){if(!r.done||r.active)return notify(task());return finishRoad()}
 const wrong=()=>{circle(o,68,'#ff7437',.8,20);notify('Discord　·　Step back')};
 switch(r.trial){
 case 0:case 5:
 if(j!==r.count)return notify('Next　·　'+(r.count+1));
 if(r.trial===5&&!j)r.timer=r.limit;r.state|=1<<j;if(++r.count===4)unlocked();break;
 case 1:r.state^=switchMask(j);if(r.state===31)unlocked();break;
 case 2:if(j!==r.order[r.count]){r.count=0;return wrong()}if(++r.count===5)unlocked();break;
 case 4:if(j!==r.fake)return wrong();unlocked();break;
 case 6:{if(o.on||r.nodes[j].open||r.hide)return;let other=r.nodes.find(p=>p.open);r.nodes[j].open=true;
 if(other){if(other.pair===o.pair){r.state|=1<<other.j|1<<j;other.open=r.nodes[j].open=false;if(++r.count===3)unlocked()}else r.hide=1.6}break}
 case 7:return notify('Stay within the halo')
 }
 burst(o,r.tint)
}
function finishRoad(){if(D.preview)return talk(voices(road.chapter[3]),()=>{modal('ending','The unspent word　 /　 Preview','Two slices','<p>The story continues after the northern kiln.<br>Your adventure save is unchanged.</p>');btn('Title',title,true)});
 let r=road,t=saga(),b=r.b;
 function stamp(v){
  if(r.main){t.page++;if(v!=null){t.votes.push(v);t.embers+=2}}
  else{t.atlas[r.id]=r.k+1;if(r.k%5===4)t.embers++}
  D.bread++;D.ores+=2;D.zone=0;save();
  if(r.main&&t.page===40)return epilogue();
  modal('camp','Camp saved　 /　 '+progress(),r.main?b[0]:'Crossing '+(r.k+1)+' of 20','<p>'+(v!=null?b[9+v]+'　·　2 embers　·　Atlas unlocked':r.boss?'Guardian defeated　·　1 ember':'One loaf　·　2 copper')+'</p>');
  if(r.main||r.k<19)btn('Continue',()=>travel(r.id),true);
  btn('At the fire',()=>chronicle(()=>enter(0,768,690)));btn('Village',()=>enter(0,768,690));btn('Title',title)
 }
 if(!r.main)return stamp();
 talk(voices(r.chapter[3]),()=>{
 if(r.k%4!==3)return stamp();
 modal('choice','Book '+(r.i+1)+'　 /　 '+b[0],b[8],'<p>Choose what the village will remember.</p><div class="info">First path · +3% road damage　 /　 Second path · −3% road damage taken<br>Your choice stays in the songbook.</div>');
 for(let v=0;v<2;v++)btn(b[9+v],()=>talk(voices(b[11+v]),()=>stamp(v)))
 })
}
function roadMap(g){
 let r=road;g.fillStyle='#061425';g.fillRect(0,0,480,320);
 if(r.main){g.drawImage(pic[maps[5]],0,0,480,320);g.fillStyle='#06142588';g.fillRect(0,0,480,320)}else{for(let p of r.bridges){g.fillStyle='#865f47';g.fillRect(p.x/3.2-(p.h?25:6),p.y/3.2-(p.h?6:25),p.h?50:12,p.h?12:50)}
 for(let p of r.cells){g.fillStyle='#24475c';g.fillRect(p.x/3.2-17,p.y/3.2-17,34,34)}
 }g.textAlign='center';g.font='bold 17px Georgia';
 for(let p of roadSites()){g.fillStyle=p.on?'#7ffee5':'#ffd987';g.fillText(p.mark||'✦',p.x/3.2,p.y/3.2+6)}
 for(let p of [...mob,...party]){g.fillStyle=party.includes(p)?'#60ffe1':'#ff675c';g.beginPath();g.arc(p.x/3.2,p.y/3.2,p.guard?7:3,0,tau);g.fill()}
}
function roadView(){
 let r=road;if(r.main)return storyView(r);box(0,0,1536,1024,'#050d23');
 c.save();c.globalAlpha=.24;c.drawImage(pic[maps[5]],0,0,1536,1024);c.restore();
 for(let i=0;i<180;i++){let x=(i*167+time*(4+i%5))%1540,y=(i*89+10000-time*5)%1030;box(x,y,2,2,r.tint+'aa')}
 for(let a of r.bridges){
 c.save();c.translate(a.x,a.y);if(!a.h)c.rotate(Math.PI/2);
 box(-33,-45,66,90,'#1a1725');for(let j=-30;j<30;j+=12){box(j,-42,10,84,'#85593b');box(j,-42,2,84,'#d59d57')}
 box(-32,-42,64,3,r.tint);box(-32,39,64,3,r.tint);c.restore()}
 for(let p of r.cells){
 let {x,y}=p;if(x<cam.x-100||x>cam.x+1060||y<cam.y-95||y>cam.y+640)continue;
 box(x-68,y-63,136,146,'#080e20');box(x-67,y-60,134,137,'#453749');box(x-67,y-67,134,134,r.tint+'a0');
 c.drawImage(pic[maps[5]],x-65,y-65,130,130,x-65,y-65,130,130);
 box(x-65,y-65,130,130,'#09162d73');c.strokeStyle=r.tint+'66';c.lineWidth=1;c.strokeRect(x-61,y-61,122,122);
 for(let i of [-57,57])for(let j of [-57,57]){box(x+i-4,y+j-4,8,8,'#201929');box(x+i-2,y+j-2,4,4,r.tint)}
 if(p.links.length===1){light(x,y,62,r.tint+'57');rim(x,y,39,r.tint+'87')}
 }
 for(let a of mob)if(a.guard)txt('◆',a.x,a.y-76,20,'#ff7765')
}
function roadSign(o){if(road.main&&signal(o,road))return;
 let r=road,x=o.x,y=o.y,gate=o.kind==='threshold',col=gate?(r.done&&!r.active?gold:'#c27c72'):o.on?mint:r.tint;
 if(r.trial===7&&o.kind==='echo')rim(x,y,94,col);
 light(x,y-14,57+9*Math.sin(time*3),col+'a5');
 oval(x,y,28,10,'#090d22ab');oval(x,y-18,23,23,'#0e1731');
 rim(x,y-18,21,col,2);c.beginPath();c.arc(x,y-18,27,time,time+tau-(o.kind==='echo'&&r.trial===4&&o.j===r.fake?1.6:0));c.stroke();
 txt(gate?'✦':o.mark,x,y-10,23,col)
}

const margin=[
['The bent fork','7Mum used this to prick the crust. Three holes. She bent the fourth tine back so I could tell our bread from the neighbours’.|1Oren, both slices have four holes.|7That’s how I know she made them before I was born.'],
['A lens cap','2There’s a photograph of me with the lens cap on. Black rectangle. I keep it on my desk.|4Why?|2Because the woman behind the camera was laughing so hard she had to sit down.'],
['The blue pencil','4A translator left a note. “Ask the speaker.”|0What was the word?|4Home. There were four possible places. Someone circled all four.'],
['A sixth handle','1Five sets of tools and a loose handle.|2Vaelith left a space in the case. Look.|1Oh. You’re meant to bring her something you invented.'],
['The first trajectory','0You drew this on a beer mat.|1We were out of paper.|0You were out of table. Turn it over. That’s the other half of Alabama.'],
['An unsigned letter','4I wrote to the forge once. Asked if the man inside wanted company.|1What did the machine say?|4Nothing. He opened the door before I could post it. I’ve still got the stamp.'],
['A receipt','1The price of a new coat. A week’s wages. The price of a spool of thread. Two pennies.|7See that line at the bottom? Twenty-three needles. Nobody ever brings the needle back.'],
['A brass button','3Zoé, behold my first successful transmutation.|1It’s got two little holes in it.|3It used to be a coin. You have no idea how uncomfortable it was to be worth exactly one thing.'],
['A paper boat','2Tuesday’s trying out pronouns. She wants to know if “captain” counts.|0On that boat it damn well does.'],
['An old joke','3Why did the wizard keep a screwdriver in his hat?|1I give up.|3Oh, I’ve forgotten the end.|1You can take your time. I never said I was going anywhere.']
];
const villageMarks=[
 ['Oven bell','Pantry bell',536,850],['Scratched lens','Double lens',956,615],['Brass type','Open line',1114,478],
 ['House keys','Night kitchen',557,689],['Mail chute','Post box',974,810],['Returned mail','Reading room',322,548],
 ['Coat rack','Coat on a chair',600,371],['Yesterday','Street mirror',922,350],['Maker school','Tuesday’s pier',1325,490],
 ['Crooked shelf','Spare place',759,908]
];
function villageEchoes(){
 return saga().votes.map((v,i)=>{let a=villageMarks[i];return {x:a[2],y:a[3],label:a[v],kind:'keepsake',i,v}})
}
function keepsake(o){
 let col=books[o.i][2],{x,y}=o;
 light(x,y-20,48,col+'66');oval(x,y,20,6,'#08132f88');
 box(x-12,y-8,24,7,'#583b39');box(x-14,y-10,28,4,'#dbad6c');
 let h=y-25+2*Math.cos(time*2+o.i);oval(x,h,17,17,'#10233a');rim(x,h,16,col);
 txt(['♢','◉','¶','⚿','✉','✎','♜','◈','⚓','✦'][o.i],x,h+7,20,col)
}
function archiveLetter(){
 let r=road,t=saga(),i=r.i;
 if(!t.seen.includes(i)){t.seen.push(i);t.embers++;save()}
 talk(voices(margin[i][1]))
}
function guardianMove(a){
 let p=near(a,party);if(!p)return;
 let r=road,j=r.i,theta=Math.atan2(p.y-a.y,p.x-a.x);
 const fan=(count,speed,offset=0)=>{for(let k=0;k<count;k++)shoot(a,theta+offset+k*tau/count,speed,19,true,r.tint,8,640)};
 switch(j){
 case 0:circle(p,82,r.tint,.85,19);circle(p,152,r.tint,1.8,24);break;
 case 1:for(let q of party)if(q.hp)circle(q,70,r.tint,1.15,20);break;
 case 2:for(let k=-2;k<=2;k++)shoot(a,theta+k*.27,198,23,true,r.tint,9,630);break;
 case 3:for(let k=-2;k<=2;k++)circle({x:p.x+85*k,y:p.y},51,r.tint,1.2,28);break;
 case 4:for(let k=1;k<=5;k++)circle({x:a.x+80*k*Math.cos(theta),y:a.y+80*k*Math.sin(theta)},58,r.tint,.4+.18*k,27);break;
 case 5:fan(9,124);fan(9,205,.36);break;
 case 6:if(dist(a,p)>190)a.hp=Math.min(a.max,a.hp+50);else circle(a,115,r.tint,1,25);break;
 case 7:for(let k=0;k<7;k++)circle({x:p.x+112*Math.sin(k*tau/7),y:p.y+112*Math.cos(k*tau/7)},54,r.tint,1.1,23);break;
 case 8:if(mob.length<10)roadEnemy(4,road.cells[8]);fan(6,158);break;
 case 9:fan(8,145,time);for(let q of party)circle(q,84,r.tint,1.25,27)
 }
}

function previewStory(){
 players=1;D={preview:true,team:[0,1,2],level:4,xp:0,ores:0,bread:4,link:0,stamps:3,visits:31,chests:0,upgrade:1,won:true,dead:[],marks:[0,7,7,7,0]};
 party=D.team.map(hero);travel(-1)
}


// Each passage has its own setting and a companion waiting at the lost letter.
const itinerary=['0014','2303','1201','4024','1401','4034','4303','2302','1041','4120'];
const roadsHome=[
 [[695,737],[1391,374]],[[212,696],[1392,166]],[[254,731],[1314,366]],[[417,847],[1125,292]],[[402,696],[1154,334]]
];
function landscape(r){
 let m=r.land=+itinerary[r.i][r.k%4],start=at(roadsHome[m][0]),gate=at(roadsHome[m][1]);
 Object.assign(r.cells[36],start);Object.assign(r.cells[8],gate);
 let spots=[];
 for(let y=163;y<=914;y+=37)for(let x=111;x<1442;x+=41){
 if(dist({x,y},start)<153||dist({x,y},gate)<119)continue;
 if([[0,0],[22,0],[-22,0],[0,22],[0,-22]].every(([dx,dy])=>clearAt(m,x+dx,y+dy)))spots.push({x,y})}
 let chosen=[];
 for(let p of r.pool){
 let best=-1,spot;
 for(let j=0;j<Math.min(48,spots.length);j++){
 let q=spots[Math.floor(r.rnd()*spots.length)],score=Math.min(300,...chosen.map(o=>dist(o,q)))+r.rnd()*15;
 if(score>best){best=score;spot=q}}
 Object.assign(p,spot);chosen.push(p);spots.splice(spots.indexOf(spot),1)
 }
 r.cells[8].links=[r.pool[9].i,r.pool[10].i];
}
function storyView(r){
 landscapeView(r.land);
 let night=[0,3,7,10,12,16,19,21,24,25,29,30,34,36,37].includes(r.k);
 box(0,0,1536,1024,night?'#0c12467c':'#170c271a');
 let col=r.tint;
 for(let i=0;i<50;i++){
 let x=(i*787+time*19+15*Math.cos(i+time))%1536,y=(i*449+1024+Math.sin(i+time*.53)*17)%1024;
 if(i%5===0)light(x,y,36,col+'39');
 oval(x,y,1.8,1.8,col)
 }
 if(night)for(let p of party)light(p.x,p.y-22,130,'#ffb96045');
 for(let a of mob)if(a.guard)txt('◆',a.x,a.y-76,20,'#ff7765')
}
function signal(o,r){
 const {x,y}=o;
 if(o.kind==='letter'){
 let id=+margin[r.i][1][0];
 if(id===7)monsterSprite(c,7,x,y,55);
 else if(!party.some(p=>p.id===id))heroSprite(c,id,0,x,y,66,1);
 else monsterSprite(c,8,x,y,51);
 let h=y-84+Math.sin(time*3)*4;
 light(x,h,33,'#ffd96698');txt('✉',x,h,28,gold);return true
 }
 if(o.kind==='threshold'){
 let col=r.done&&!r.active?gold:'#bb8ccd';light(x,y-38,77,col+'73');
 oval(x,y,39,12,'#100d2090');oval(x,y-39,29,39,'#142234bc');
 for(let i=0;i<3;i++){c.beginPath();c.ellipse(x,y-39,32+i*4+Math.cos(time*2+i)*3,42+i*4,0,time+i,time+i+4.8);c.lineWidth=2;c.strokeStyle=col;c.stroke()}
 txt('✦',x,y-28,28,col);return true
 }
 if(r.trial===0||r.trial===5){
 let col=o.on?mint:gold;
 oval(x,y,24,8,'#0c0b2777');box(x-6,y-39,12,40,'#452035');box(x-3,y-38,3,37,'#d09954');
 if(r.trial===0){c.save();c.translate(x,y-48);c.rotate(Math.sin(time*2+x)*(o.on?.25:.05));oval(0,0,16,19,'#9b5327');oval(-3,-2,13,16,col);box(-19,7,38,5,'#793829');box(-20,5,40,4,col);oval(0,15,4,4,col);c.restore()}
 else{box(x-15,y-38,30,9,'#5d3340');for(let i=0;i<7;i++)oval(x+Math.sin(i+time*5)*6,y-42-i*2,8-i,10-i,o.on?'#ffcd57':'#998da2')}
 light(x,y-52,43,col+'77');txt(o.mark,x,y-74,20,col);return true
 }
 return false
}

function hd(){
 const w=Math.min(1920,Math.max(960,Math.round(cv.getBoundingClientRect().width*(devicePixelRatio||1))));
 cv.width=w;cv.height=Math.round(w*9/16);c.setTransform(w/W,0,0,cv.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
}
window.addEventListener('resize',hd);hd();
async function boot(){
 try{await Promise.all([...maps,'heroes','foes'].map(async id=>{let im=pic[id]=new Image();im.src=id+'.webp';await im.decode()}));title();requestAnimationFrame(frame)}
 catch(e){showUI('error','<button id="retry">Could not load maps · Retry</button>');$('retry').onclick=boot}}
boot();
