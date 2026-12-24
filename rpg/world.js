'use strict';
const cast=[
 ['Keth’ar','Godsmith','Forge quake','Hammer · Shockwave','#ffd37b',180,32,118,.73],
 ['Zoé','Riffbreaker','Feedback','Guitar · Sonic blast','#ff8eb6',125,18,285,.43],
 ['Lumina','Engineer','Heartlight','Pulse · Party heal','#72f7ed',140,15,263,.49],
 ['Loupe','Chaos scribe','Fireworks','Bomb · Star shower','#ff91db',116,24,235,.68],
 ['Trisignal2','Artificer','Still hour','Staff · Time freeze','#c4a4ff',125,21,305,.58]
];
const names=['Nexerath','Wind Commons','Moonroot','Nightwell','Glasswright’s Kiln'];
const maps=['village','wind','grove','lake','kiln'];
const paths=[
 [[21,503,1,1455,500,'West · Wind Commons'],[1515,503,2,78,500,'East · Moonroot'],[765,1004,3,762,100,'South · Nightwell'],[768,20,4,768,927,'North · Kiln']],
 [[1515,500,0,85,503,'Nexerath']],[[20,500,0,1450,503,'Nexerath']],[[768,20,0,766,937,'Nexerath']],[[768,1000,0,770,91,'Nexerath']]
];
const stash=[[583,858],[565,173],[1203,773],[1260,465],[355,648]];
const wards=[[],[[202,352],[676,674],[1292,558]],[[286,215],[1080,728],[1276,331]],[[383,463],[755,555],[1150,428]],[]];
const lines=[
 [[7,'Every morning, before the first loaf goes in, the mill answers the forge. Seven hammer blows. Today there was an eighth.'],[1,'I know that knock. I made it with a screwdriver, on the other side of a wall.'],[7,'Well, it’s coming from under the kiln. The wheat’s stopped moving and the fountain’s running backwards.'],[0,'West for wind. East for roots. South for water. Bring all three back to the north gate. And save me a loaf.']],
 [[7,'The Copper Sail fed every oven in the village. Now the clockwork beetles are chewing through its lines.'],[3,'Three brass posts. I’ll wind them up. You explain to the beetles that lunch is cancelled.']],
 [[4,'Look at the marks on the stones. The scribe left a path across the river.'],[1,'One by the mushrooms. Two beyond the lower bridge. Three under the old tree. I can count. Usually.']],
 [[2,'The Pond Lung is under this ice. It remembers pressure. Light all three vents before the first one freezes.'],[0,'The village needs that water. Keep moving. We can dash between the vents.']],
 [[0,'That’s my hammer mark on its chest. I built this thing to keep the fires lit while I was gone.'],[4,'It learned your hours. It thinks stopping for even a minute means somebody goes cold.'],[1,'Keth. Let’s teach it how to clock out.']]
];
const returnLine=['','The Copper Sail catches the wind. From a mile away you can smell bread.','The roots pass your knock from tree to tree. Something knocks back, deep below the kiln.','The first water runs under the ice. A whole village takes a breath.'];
const enemies=[[],
 [[3,1165,538],[1,1310,635],[3,761,622],[0,621,730],[3,269,382],[1,364,344],[3,461,476]],
 [[0,270,346],[2,376,206],[1,438,649],[2,935,730],[0,1117,722],[1,1175,400],[2,1308,340],[0,1007,265]],
 [[4,439,411],[0,294,493],[4,1041,404],[0,1164,480],[4,800,442],[0,600,319]],
 [[6,768,477]]];
const inside=(x,y,l,t,r,b)=>x>=l&&x<=r&&y>=t&&y<=b;
function clearAt(zone,x,y){if(zone===5)return roadFloor(x,y);
 const R=(a,b,c,d)=>inside(x,y,a,b,c,d),E=(a,b,c,d)=>((x-a)/c)**2+((y-b)/d)**2<1;
 if(!R(12,18,1524,1010))return false;
 if(zone===0)return (R(710,0,825,1024)||R(0,464,1536,541)||R(75,108,1460,948))&&
 !(R(71,75,627,308)||R(1053,34,1493,328)||R(95,603,515,874)||E(1228,788,278,149)||E(768,505,118,102));
 if(zone===1)return (R(48,85,1492,960)||R(1450,456,1536,533))&&
 !(R(80,43,299,285)||R(295,211,438,307)||R(1199,641,1418,894)||R(1073,799,1166,866)||R(66,747,164,897)||R(1240,250,1380,406)||R(920,81,1094,207));
 if(zone===2){
 if(R(0,470,220,524))return true;
 if(!R(169,127,1417,875)||R(1065,0,1430,295))return false;
 if(R(586,247,918,299)||R(514,693,856,749))return true;
 if(y<340&&x>590&&x<907)return false;
 if(y>=340&&y<=655&&x>543&&x<823)return false;
 if(y>655&&x>524&&x<841)return false;
 return !(R(1000,760,1163,858)||R(1253,730,1431,846)||R(1164,583,1282,665));
 }
 if(zone===3)return (R(716,0,817,296)||R(334,247,1190,678)||R(164,359,1365,516)||R(352,508,480,895)||R(1064,507,1193,897)||R(363,889,1150,956)||R(677,854,854,945))&&!R(557,606,985,851);
 return R(700,765,844,1024)||R(229,369,1311,740)||R(328,286,1210,769)||R(603,242,935,797)
}
// Walkable grid for companion pathfinding through narrow bridges.
function route(z,start,end){
 const size=24,cols=64,id=(x,y)=>Math.floor(y/size)*cols+Math.floor(x/size),src=id(start.x,start.y),dest=id(end.x,end.y);
 const seen=new Map([[src,-1]]),queue=[src];let best=src,score=Infinity;
 for(let a=0;a<queue.length;a++){let i=queue[a],x=i%cols*size+12,y=Math.floor(i/cols)*size+12,d=Math.hypot(x-end.x,y-end.y);
 if(d<score){score=d;best=i}if(i===dest||d<22)break;
 for(let v of [i-1,i+1,i-cols,i+cols])if(!seen.has(v)&&Math.abs(i%cols-v%cols)<2&&clearAt(z,v%cols*size+12,Math.floor(v/cols)*size+12)){seen.set(v,i);queue.push(v)}}
 let path=[];while(best!==src){path.push({x:best%cols*size+12,y:Math.floor(best/cols)*size+12});best=seen.get(best)}return path.reverse()
}