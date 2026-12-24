'use strict';
const $=id=>document.getElementById(id),cv=$('game'),c=cv.getContext('2d'),ui=$('ui'),pic={},W=960,H=540,tau=Math.PI*2;
const saveKey='godsmith.nexerath.chapter1',dist=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),at=a=>({x:a[0],y:a[1]}),near=(p,list)=>list.filter(q=>q.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0];
let mode='loading',party=[],mob=[],shots=[],fx=[],rings=[],held=new Set(),press=new Set(),touch={},joy=[0,0],time=0,z=0,D,chosen=[0,1,2],players=1,cam={x:0,y:0},note='',ttl=0,scene=0,fade=0,clock=0,active=[],saved,dialogNext,shake=0,padOld=[],returnTo,alerted=false;
const keys=[['KeyA','KeyD','KeyW','KeyS','KeyJ','KeyK','KeyL','KeyE'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Numpad1','Numpad2','Numpad3','Numpad0'],['KeyF','KeyH','KeyT','KeyG','KeyV','KeyB','KeyN','KeyR']];
const touchOK=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
try{saved=JSON.parse(localStorage.getItem(saveKey));if(!saved?.team||saved.team.length!==3)saved=null}catch{}
function save(){D.team=party.map(p=>p.id);D.players=players;D.zone=z;saved=JSON.parse(JSON.stringify(D));try{localStorage.setItem(saveKey,JSON.stringify(saved))}catch{if(!alerted){alerted=true;notify('Storage unavailable · this run is temporary')}}}
function showUI(kind,html=''){mode=kind;ui.innerHTML=html;held.clear();press.clear();touch={};joy=[0,0];$('stick').firstElementChild.style.transform='';$('pause').hidden=kind!=='play';$('touch').hidden=kind!=='play'||!touchOK}
function btn(label,fn,primary=false,root='opts'){let b=document.createElement('button');b.textContent=label;b.onclick=fn;if(primary)b.className='primary';$(root).append(b);return b}
function modal(kind,tag,h,body,wide=false){showUI(kind,'<div class="veil"><section class="panel '+(wide?'wide':'')+'"><small>'+tag+'</small><h2>'+h+'</h2>'+body+'<div class="row" id="opts"></div></section></div>')}
function title(){party=[];c.clearRect(0,0,W,H);showUI('title','<section class="start"><div class="brand"><small>✦　 Tales of Nexerath　 ✦</small><h1>GODSMITH</h1><div class="cap">The Eighth Knock</div><div class="buttons" id="opts"></div></div><div class="stamp">Z.O.É　 ×　 KETH’AR　　 /　　 I</div></section>');
if(saved)btn('Continue　·　Lv '+saved.level,()=>begin(saved),true);
btn('New adventure',()=>select(false),!saved);btn('How to play',()=>help(title))}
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
function position(x,y){party.forEach((p,i)=>{p.x=x+(i===1?-55:i===2?55:0);p.y=clamp(y+(i?18:0),115,933);if(!clearAt(z,p.x,p.y)){p.x=x;p.y=clamp(y,115,933)}p.stride=p.phase=p.travel=p.walking=0;p.path=[];p.vx=p.vy=p.dash=0;p.inv=1});camera(1)}
function begin(prev){D=prev?JSON.parse(JSON.stringify(prev)):{team:chosen.slice(),players,level:1,xp:0,ores:0,bread:3,link:0,stamps:0,visits:0,chests:0,upgrade:0,won:false,dead:[],marks:[0,0,0,0,0]};
players=D.players;party=D.team.map(hero);let zone=prev&&!D.won?D.zone:0;enter(zone,...[[768,687],[1444,500],[86,501],[768,114],[768,915]][zone])}
function enter(id,x,y){z=id;if(D.marks[3]!==7)D.marks[3]=0;mob=[];shots=[];fx=[];rings=[];ttl=0;active=[];clock=0;fade=.55;scene=2.4;shake=0;
 enemies[z].forEach(([type,u,v],i)=>{if(!D.dead.includes(z*100+i)&&!(z===4&&D.won))spawn(type,u,v,z*100+i)});
 position(x,y);let first=!(D.visits&1<<z);D.visits|=1<<z;save();if(first)talk(lines[z]);else play()}
function spawn(id,x,y,uid){let max=[49,58,87,84,108,74,1280][id];mob.push({x,y,id,uid,hp:max,max,dx:1,dy:0,cd:.7,hit:0,stun:0,anim:0,walking:0,phase:0,ai:0,slow:0,step:0})}
function goal(){if(D.won)return 'The forge rests　·　Explore Nexerath';if(z===0)return D.stamps===3?'Enter the northern kiln':'West · Wind　 East · Roots　 South · Ice';
 if(z===4)return 'Break the endless shift';if(D.marks[z]===7)return 'Seal restored　·　Return to Nexerath';
 return ['','Clear nearby foes and wind 3 posts','Touch the stones in order　I → II → III','Wake 3 vents within 13 seconds'][z]}
function sites(){let out=paths[z].map(a=>({...at(a),label:a[5],gate:a}));
 if(!z)out.push({x:351,y:891,label:'Bakery · Rest',kind:'bread'},{x:461,y:345,label:'Forge · Temper weapons',kind:'smith'},{x:1194,y:366,label:'Granary Mill',kind:'mill'},{x:923,y:502,label:'Talk to Oren',kind:'npc'});
 if(!(D.chests&1<<z))out.push({...at(stash[z]),label:'Open chest',kind:'loot'});
 wards[z].forEach((a,i)=>{if(!(D.marks[z]&1<<i))out.push({...at(a),kind:'ward',i,label:['','Wind post','Read rune','Light vent'][z]+' '+['I','II','III'][i]})});return out}
function closest(p){return sites().filter(o=>dist(p,o)<(o.gate?119:82)).sort((a,b)=>dist(p,a)-dist(p,b))[0]}
function use(p){let o=closest(p);if(!o)return notify('Move closer to a marker');if(o.gate){if(o.gate[2]===4&&D.stamps<3)return talk([[4,'The kiln has three locks. West to the wheat fields. East to the old tree. South to the ice.']]);return enter(...o.gate.slice(2,5))}
 if(o.kind==='loot'){D.chests|=1<<z;D.bread+=2;D.ores+=3;burst(o,'#ffe071',23);notify('Found 2 loaves and 3 copper shards')}
 if(o.kind==='npc')return talk([[7,D.stamps===3?'I can hear it now. That eighth blow comes from the kiln. Take the north road.':'Try the west road first. Wind the three posts once the beetles are gone. The bakery’s just south of the smithy.']]);
 if(o.kind==='mill')return talk([[2,'The Gale Hoist pulls grain from the terraces. Here, even the air has a job.'],[3,'I applied to be a breeze. They said I was overqualified.']]);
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
 let g=ui.querySelector('.map').getContext('2d');g.drawImage(pic[maps[z]],0,0,480,320);for(let [list,col] of [[mob,'#f34'],[sites(),'#ffe65b'],[party,'#32fff8']])for(let o of list){g.fillStyle=col;g.beginPath();g.arc(clamp(o.x/3.2,6,474),clamp(o.y/3.2,6,314),6,0,tau);g.fill();g.stroke()}
 btn('Resume',play,true);btn('Tactics',tactics);if(!z)btn('Party',()=>select(true));btn('Controls',()=>help(pauseMenu));if(z)btn('Return home',()=>enter(0,768,690));btn('Save & quit',()=>{save();title()})}

function tactics(){
 let skills=['A stunning hammer blow hits everything nearby.','A shockwave strikes every foe in a wide circle.','Heal and shield the whole party, including fallen allies.','Fire twelve exploding stars in a circle.','Stop nearby foes and erase incoming shots.'];
 modal('tactics','Time suspended　 /　 Link '+D.link+'%',D.link===100?'Words forge worlds':'Call an art','<div class="row" id="arts"></div><p>'+(D.link===100?'Any ready art triggers Threefold. The party strikes together, then heals.':'Choose an ally’s art without changing your leader. Press 1, 2 or 3.')+'</p>',true);
 for(let [i,p] of party.entries()){
 let ready=p.art<=0&&p.hp>0&&p.dash<=0;
 let b=btn('',()=>{play();strike(p,true)},false,'arts');b.disabled=!ready;b.className='card on';b.style.setProperty('--tone',cast[p.id][4]);b.style.width='21cqw';b.style.minHeight='24cqw';
 b.innerHTML='<i>'+(i+1)+'</i><canvas width="215" height="250"></canvas><strong>'+cast[p.id][2]+'</strong><span>'+(!ready?(p.hp?Math.ceil(Math.max(p.art,p.dash))+'s to recharge':'Rebooting'):skills[p.id])+'</span>';
 portrait(b.querySelector('canvas'),p.id)}
 btn('Back',play,true)}

function award(a){if(a.uid!=null)D.dead.push(a.uid);D.xp+=22;D.ores++;if(D.xp>=D.level*60){D.xp-=D.level*60;D.level++;for(let p of party){p.max+=15;if(p.hp)p.hp=p.max}notify('Level '+D.level+'　·　The party grows stronger')}if(a.id===6)ending()}
function ending(){D.won=true;save();shots=[];rings=[];mob=[];talk([[2,'It’s cooling. Wait. There’s another sound.'],[0,'Somebody’s knocking from the bakery.'],[7,'I promised you a loaf. I had to hammer on the door eight bloody times.'],[1,'Go on, Godsmith. For once, somebody made something for you.']],()=>{modal('ending','Nexerath　 /　 Three seals restored','The eighth knock','<p>At dawn, seven strokes ring out over the Wind Commons.<br>For the eighth, the smith sets down his hammer and opens the door.</p><p><b>Merci d’avoir répondu, mon ami.　— Zoé</b></p>');btn('Back to the village',()=>enter(0,768,690),true);btn('Title',title)})}
function hurt(a,n,enemy=false){if(a.hp<=0||a.inv>0||mode!=='play')return;
 n=Math.round(n);a.hp=Math.max(0,a.hp-n);a.hit=.13;fx.push({x:a.x,y:a.y-56,txt:n,col:enemy?'#fff3b1':'#ff9677',life:.65,vy:-57,vx:0});
 if(enemy){D.link=Math.min(100,D.link+4);if(!a.hp){burst(a,'#ffb74a',14);award(a)}}else{shake=.12;a.inv=.86;if(!a.hp){a.down=10;if(a===party[0]){let i=party.findIndex((q,j)=>j>=players&&q.hp>0);if(i>0)swap(i)}}}
}
function burst(p,col,n=10){for(let i=0;i<n;i++){let a=tau*i/n,v=55+Math.random()*125;fx.push({x:p.x,y:p.y-20,life:.25+Math.random()*.38,vx:Math.cos(a)*v,vy:Math.sin(a)*v,col})}}
function circle(p,r,col,delay=0,power=0){rings.push({x:p.x,y:p.y,r,col,delay,power,life:delay||.38,max:delay||.38})}
function shoot(p,angle,speed,power,bad,col,size=7,range=400,splash=0){shots.push({x:p.x,y:p.y-6,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),life:range/speed,power,bad,col,size,splash})}
function strike(p,spell){if(!p.hp||p.dash>0||p.stun>0)return;let [,,name,,col,,pow,range,cd]=cast[p.id],foe=near(p,mob),within=foe&&dist(p,foe)<range+44,ang=within?Math.atan2(foe.y-p.y,foe.x-p.x):Math.atan2(p.dy,p.dx);
 pow*=1+.15*D.upgrade+.09*(D.level-1);
 if(spell){if(p.art>0)return;p.art=p.id===2?14:8;
 if(D.link===100){D.link=0;notify('THREEFOLD　✦　Words forge worlds');for(let q of party){circle(q,224,cast[q.id][4]);q.inv=2;burst(q,col,20);q.hp=Math.min(q.max,q.hp+35)}for(let a of mob)if(party.some(q=>dist(q,a)<360))hurt(a,132,true)}
 else{
 notify(cast[p.id][0]+'　·　'+name);
 if(p.id===2){for(let q of party){circle(q,70,col);q.hp=Math.min(q.max,q.hp+62);q.down=0;q.inv=1.6;burst(q,col)}}
 else if(p.id===4){for(let a of mob)if(dist(p,a)<325){a.stun=a.id===6?1.8:4;hurt(a,pow*1.7,true)}circle(p,325,col);shots=shots.filter(s=>!s.bad)}
 else if(p.id===3){for(let j=0;j<12;j++)shoot(p,ang+j*tau/12,370,pow*1.6,false,col,11,330,66);circle(p,70,col)}
 else{let r=p.id?278:194;circle(p,r,col);burst(p,col,26);shake=.18;for(let a of mob)if(dist(a,p)<r){hurt(a,pow*(p.id?3.4:3),true);a.stun=.95}}}
 p.anim=.3;return}
 if(p.cd>0)return;p.cd=cd;p.anim=.23;p.angle=ang;
 if(within){p.dx=Math.cos(ang);p.dy=Math.sin(ang)}
 if(p.id===0){for(let a of mob)if(dist(a,p)<range+12&&(Math.cos(Math.atan2(a.y-p.y,a.x-p.x)-ang)>-.23||dist(a,p)<56)){hurt(a,pow,true);burst(a,col,5)}}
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
 if(!a.phase&&a.hp<a.max*.5){a.phase=1;notify('The Endless Shift　·　Overheat');spawn(5,433,509);spawn(5,1100,509)}
 if(a.cd<=0){a.step++;a.cd=a.phase?1.3:1.9;circle(p,87,'#ff6638',1,32);
 if(a.step%2===0)for(let j=0;j<10;j++)shoot(a,angle+j*tau/10,160,20,true,'#ff6439',10,570);
 if(a.phase)for(let q of party)if(q!==p)circle(q,65,'#ff9144',1.25,22)}
 if(d>90)follow(a,p,49,dt);if(d<61)hurt(p,21);return}
 if(d>340){a.walking=0;return}
 let ranged=[1,2,5].includes(id);if(d>(ranged?155:41))follow(a,p,[70,115,40,82,130,135][id],dt);
 if(a.cd<=0){
 if(ranged&&d<245){a.cd=2.1;shoot(a,angle,173,id===2?17:13,true,'#ff5647',8,340)}
 if(!ranged&&d<59){a.cd=1.36;circle(a,60,'#ff7754',.38,id===4?21:15);a.stun=.44}}
}
function update(dt){
 for(let a of [...party,...mob])for(let f of ['hit','cd','anim','stun','roll','inv','art','dash'])if(a[f]>0)a[f]-=dt;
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
 for(let s of shots){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(!clearAt(z,s.x,s.y)){s.life=0;continue}
 let a=near(s,s.bad?party:mob);
 if(a&&dist(s,a)<(a.id===6?60:25)+s.size){s.life=0;hurt(a,s.power,!s.bad);burst(s,s.col,6);
 if(s.splash){circle(s,s.splash,s.col);for(let q of mob)if(q!==a&&dist(s,q)<s.splash)hurt(q,s.power*.7,true)}}}
 for(let r of rings){r.life-=dt;if(r.power&&r.life<=0){for(let p of party)if(dist(r,p)<r.r)hurt(p,r.power);burst(r,r.col,14)}}
 mob=mob.filter(a=>a.hp>0);shots=shots.filter(s=>s.life>0);rings=rings.filter(r=>r.life>0);
 if(mode==='play'&&!party.some(p=>p.hp>0)){modal('fallen','Party down','I don’t die. I refine.','<p>Rest at the village fountain. Your seals and experience stay with you.</p>');btn('Get back up',()=>{party.forEach(p=>p.hp=p.max);D.bread=Math.max(2,D.bread);enter(0,768,687)},true)}
 camera(Math.min(1,dt*9))}
function swap(i){if(i===0||players===3||i<players||!party[i].hp)return;[party[0],party[i]]=[party[i],party[0]];party.forEach((p,j)=>p.i=j);notify(cast[party[0].id][0]+'　·　'+cast[party[0].id][2])}
function camera(f){let a=party.slice(0,players).filter(p=>p.hp);if(!a.length)a=party;for(let k of ['x','y']){let v=a.map(p=>p[k]),n=(Math.min(...v)+Math.max(...v))/2-(k==='x'?480:255);cam[k]+=(clamp(n,0,k==='x'?576:484)-cam[k])*f}}

function input(i){let codes=keys[i],pad=navigator.getGamepads?.()[i],ax=pad?.axes||[],button=j=>!!pad?.buttons[j]?.pressed;
 let heldAt=j=>held.has(codes[j])||(i===0&&(players===1&&j<4&&held.has(keys[1][j])||held.has(['KeyQ','','KeyZ','','Space','KeyX','ShiftLeft','Enter'][j])));
 let x=+heldAt(1)-heldAt(0),y=+heldAt(3)-heldAt(2);
 if(!i){x+=joy[0];y+=joy[1]}
 if(Math.abs(ax[0])>.2)x+=ax[0];if(Math.abs(ax[1])>.2)y+=ax[1];x+=+button(15)-button(14);y+=+button(13)-button(12);
 return [x,y,heldAt(4)||button(0)||!i&&touch.hit,heldAt(5)||button(2)||!i&&touch.skill,heldAt(6)||button(1)||!i&&touch.roll,press.has(codes[7])||press.has('pad'+i)||!i&&(touch.use||press.has('Enter'))]}
function edge(code){
 if(mode==='play'&&code==='KeyC')return tactics();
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
const profiles=[
 [127,220,[40,234,86,240,100,253,142,252,174,238,204,238,206,214,270,210],175,270,[146,253,190,237,226,250,224,276,161,299,147,284],['#251e26','#594138','#a06d42']],
 [372,218,[287,216,329,218,341,250,368,253,397,233,419,221,427,216,495,212],422,266,[397,252,429,237,475,259,457,284,409,298],['#211828','#463246','#e4a77d']],
 [619,206,[505,221,548,235,584,234,614,229,642,206,663,221,711,214],659,264,[631,247,660,233,705,255,696,283,647,294],['#4c405a','#c8bcbe','#fff5da']],
 [860,208,[730,213,813,223,830,231,867,238,903,230,912,220,982,219],894,268,[869,249,899,235,944,260,931,282,885,298],['#483250','#d7bfd0','#fff2dd']],
 [1116,218,[995,232,1016,268,1054,277,1090,275,1126,288,1139,272,1154,251,1183,255,1213,265,1248,257],1167,272,[1149,270,1173,254,1204,265,1193,290,1151,298],['#281a3e','#53397c','#b585bf']]
];
function profileSprite(p){
 const id=p.id,[hx,hy,hem,ax,ay,boot,colors]=profiles[id],left=hcuts[2][id]+2,right=hcuts[2][id+1]-3;
 const phase=p.phase,run=p.stride,drive=p.dash>0,step=Math.sin(phase*tau);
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
  const x=(near?23:-23)*(1-run)+reach*run,y=(near?-22:-26)-run*(drive?(near?0:24):lift*(36-16*s));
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
 c.translate(0,hy-302-rise);c.rotate(run*(drive ? .25:.065+.035*step)+(p.anim>0 ? .13*Math.sin(p.anim*12):0));
 c.translate(-hx,-hy);piece(hem,true);c.restore()
}
function sprite(p,hero){let {x,y,id}=p,walk=Math.sin(p.walking),dy=p.walking?Math.abs(walk)*5:Math.sin(time*3+id)*1.25,fly=!hero&&[1,5].includes(id),size=hero?64:id===6?152:[49,60,65,58,77,65][id];
 if(hero&&Math.abs(p.dx)>.51)dy=0;
 oval(x,y-2,size*.4,size*.115,'#0e133661');c.save();c.translate(x,y-dy-(fly?14+5*Math.sin(time*5):0));
 if(p.hit>0)c.filter='brightness(2.4)';if(hero){
 let row=Math.abs(p.dx)>.51?2:p.dy<0?3:p.walking&&walk>0?1:0;
 if(p.inv>0){rim(0,-29,36,cast[id][4]+'bb');if(!p.hp)c.globalAlpha=.4}
 if(p.hp===0){c.globalAlpha=.48;c.translate(0,-12);c.rotate(-.8)}
 if(row===2)profileSprite(p);else{if(p.anim>0)c.rotate(.13*Math.sin(p.anim*12));heroSprite(c,id,row,0,2,size,1)}
 if(p.anim>0&&id===0){let a=p.angle||0;c.lineWidth=7;c.strokeStyle='#fff5bd';c.beginPath();c.arc(0,-21,87,a-1.25,a+1.25);c.stroke();c.lineWidth=2;c.strokeStyle='#fa9d45';c.stroke()}
 }else{if(p.stun>.5)c.filter='brightness(1.3) saturate(.4)';monsterSprite(c,id,0,3,size)}
 c.restore();
 if(hero&&p.i<players){let col=cast[id][4];txt(players>1?'P'+(p.i+1):'▼',x,y-size-7-dy,14,col)}
 if(hero&&!p.hp)txt(Math.ceil(p.down),x,y-47,18,white);
 if(!hero&&p.hp<p.max&&id!==6)bar(x-24,y-12-size-(fly?15:0),48,6,p.hp/p.max,'#ff8367')}
function environment(){
 c.drawImage(pic[maps[z]],0,0,1536,1024);
 if(!z){for(let i=0;i<14;i++){let f=(time*1.1+i*.071)%1;oval(769+Math.sin(i*15)*f*45,480-f*(1-f)*135+f*37,2,4,'#e1ffffc9')}
 for(let i=0;i<4;i++){let f=(time*.44+i/4)%1;oval(1175+Math.sin(i*8)*149,792+Math.cos(i*8)*77,23*f+1,7*f+1,'#b7fff929')}
 light(553,266,47+7*Math.sin(time*12),'#ffbd4980')}
 if(z===2){for(let i=0;i<31;i++){let x=715+Math.sin(i*126)*54,y=(time*52+i*127)%995;if((y>337&&y<652||y<206||y>788)&&clearAt(z,x,y)===false)box(x+Math.sin(y*.025)*27,y,11,2,'#cdffff6b')}}
 if(z===3)light(760,415,182+Math.cos(time*2)*22,'#bbfdff52');
 if(z===4){light(760,178,209+15*Math.sin(time*8),'#ff852a99');for(let [x,y] of [[288,205],[1251,202],[275,749],[1253,747]])light(x,y,58+Math.sin(time*14+x)*10,'#ffc03896')}
 for(let i=0;i<100;i++){let x=(i*173+time*(z===1?52:11)+28*Math.sin(i+time*.75))%1600,y=(i*97+10000+time*[14,12,4,43,-35][z])%1060;
 if(z===2){light(x,y,12,'#b4ff7599');oval(x,y,2,2,'#ecffad')}else box(x,y,z===1?6:3,3,['#fff6b38a','#ffdf68ca','','#efffffda','#ff9f3ddb'][z])}}
function marker(o){let {x,y}=o;if(o.kind==='npc'){oval(x,y,24,7,'#0e123877');monsterSprite(c,7,x,y,55)}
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
 if(z===4&&mob[0]?.id===6){bar(291,64,378,12,mob[0].hp/mob[0].max,'#f57e47');txt('THE ENDLESS SHIFT',480,93,13,gold)}
 let closestOne=party.map(closest).slice(0,players).find(Boolean);
 if(closestOne&&ttl<=0){let text=(touchOK?'Use':players===1?'E':['E','Num 0','R'][party.findIndex(p=>closest(p))])+'　·　'+closestOne.label;panel(480-text.length*5-12,419,text.length*10+24,33);txt(text,480,442,16,gold)}
 if(ttl>0){let w=note.length*9+54;panel(480-w/2,397,w,36);txt(note,480,421,16,gold)}
 if(clock>0){panel(424,58,112,32);txt(clock.toFixed(1)+' s',480,81,18,clock<4?'#ff8e88':mint)}
 if(scene>0&&mode==='play'&&z!==4&&!clock){c.save();c.globalAlpha=Math.min(1,scene*2);txt(names[z],480,118,36);c.restore()}
 if(fade>0)box(0,0,W,H,'rgba(6,9,22,'+Math.min(1,fade*2)+')')}
function draw(){c.save();c.translate(-Math.round(cam.x)+(shake>0?Math.sin(time*121)*4:0),-Math.round(cam.y));environment();
 for(let [i,a] of wards[z].entries())if(D.marks[z]&1<<i){light(...a,40,'#49ffe4ae');txt('✦',a[0],a[1],32,mint)}
 for(let r of rings){let f=clamp(r.life/r.max,0,1);if(r.power){oval(r.x,r.y,r.r,r.r,'#ff343449');rim(r.x,r.y,r.r,r.col);rim(r.x,r.y,r.r*f,white)}else{c.globalAlpha=f;rim(r.x,r.y,r.r*(1-f),r.col,6);c.globalAlpha=1}}
 let entities=[...mob,...party,...sites()];entities.sort((a,b)=>a.y-b.y);for(let a of entities)if(a.label)marker(a);else if(a.hp||party.includes(a))sprite(a,party.includes(a));
 for(let q of shots){light(q.x,q.y-15,25,q.col);oval(q.x,q.y-15,q.size,q.size,q.col);oval(q.x,q.y-15,3,3,white)}
 for(let f of fx)if(f.txt)txt(f.txt,f.x,f.y,18,f.col);else box(f.x,f.y,4,4,f.col);
 c.restore();if(mode==='play')hud()}

function frame(now){let dt=Math.min(.05,(now-(frame.last||now))/1000);frame.last=now;time+=dt;pollPads();
 if(mode==='play'){for(let i=0;i<3&&mode==='play';i++){update(dt/3);press.clear();touch.swap=touch.heal=touch.use=false}
 fx=fx.filter(a=>(a.life-=dt)>0);for(let f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt}
 ttl-=dt;scene-=dt;fade-=dt;shake-=dt}
 if(party.length&&['play','talk','ending','fallen'].includes(mode))draw();
 if(mode==='title'){c.clearRect(0,0,W,H);for(let i=0;i<42;i++){let x=(i*163+time*11)%960,y=(540+(i*193-time*14)%540)%540;light(x,y,6,'#ffd57f99');box(x,y,2,2,gold)}}
 requestAnimationFrame(frame)}
function hd(){
 const w=Math.min(1920,Math.max(960,Math.round(cv.getBoundingClientRect().width*(devicePixelRatio||1))));
 cv.width=w;cv.height=Math.round(w*9/16);c.setTransform(w/W,0,0,cv.height/H,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
}
window.addEventListener('resize',hd);hd();
async function boot(){
 try{await Promise.all([...maps,'heroes','foes'].map(async id=>{let im=pic[id]=new Image();im.src=id+'.webp';await im.decode()}));title();requestAnimationFrame(frame)}
 catch(e){showUI('error','<button id="retry">Could not load maps · Retry</button>');$('retry').onclick=boot}}
boot();
