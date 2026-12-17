(() => {
'use strict';
const root = document.querySelector('#runner');
const $ = selector => root.querySelector(selector);
const canvas = $('canvas'), g = canvas.getContext('2d');
const play = $('#play'), pause = $('#pause'), sound = $('#sound'), panel = $('.run-awards');
const dark = matchMedia('(prefers-color-scheme: dark)');
const stages = [
  // name, start, speed, sky, horizon, distant hills, foreground, turf
  ['晨曦森林',0,202,'#86cbda','#fff0be','#8cbab3','#377b70','#aada82'],
  ['山谷遗迹',300,229,'#82b6cd','#ffd59f','#c49379','#825955','#ddaa69'],
  ['落日城镇',600,258,'#aa8eb7','#ffb47c','#96637b','#573f62','#efab80'],
  ['雪山之巅',1000,286,'#6e9dc5','#eaf9ff','#9fb8cf','#46678d','#efffff'],
  ['熔岩地牢',1500,312,'#32263f','#ff8053','#95434b','#492e44','#fb9157']
];
const awards = [
  ['初来乍到','完成第一局'],['今天不上班','跑过 500 m'],['逃离工位','跑过 1000 m'],
  ['拒绝内卷','连续踩怪 5 次'],['算法工程师','单局收集 128 枚金币'],
  ['喜提大结果','跑过 2000 m'],['极限生存','仅剩一颗心时跑过 500 m']
];
const buffs = {shield:'护盾',magnet:'磁铁',star:'无敌',feather:'羽毛',heart:'爱心'};
const icons = {shield:'◈',magnet:'U',star:'★',feather:'羽',heart:'♥'};
const pick = list => list[Math.floor(Math.random()*list.length)];
const ground = 254, px = 82, unit = 14;
let width=840, mode='ready', raf, last, audio, muted=true;
let fox, objects, particles, distance, clock, level, coins, score, lifeStart, streak;
let next, segment, landmark, landmarkIndex, notice, remaining, held, buffer, pointer;
let best=0, longest=0;
const unlocked=new Set();
try {
  best=Number(localStorage.getItem('fox-run-best'))||0;
  longest=Number(localStorage.getItem('fox-run-distance'))||0;
  for(const id of JSON.parse(localStorage.getItem('fox-run-awards')||'[]')) unlocked.add(id);
} catch {}
function save(){
  try {
    localStorage.setItem('fox-run-best',best);
    localStorage.setItem('fox-run-distance',longest);
    localStorage.setItem('fox-run-awards',JSON.stringify([...unlocked]));
  } catch {}
}
function tone(freq,length=.08,end=freq*1.4){
  if(muted || !audio) return;
  const o=audio.createOscillator(), v=audio.createGain(), t=audio.currentTime;
  o.type='triangle'; o.frequency.value=freq;
  o.frequency.exponentialRampToValueAtTime(end,t+length);
  v.gain.setValueAtTime(.11,t); v.gain.exponentialRampToValueAtTime(.001,t+length);
  o.connect(v).connect(audio.destination); o.start(); o.stop(t+length);
}
function announce(text){
  notice=text; remaining=1.65;
  $('.sr-only').textContent=text;
}
function unlock(id){
  if(unlocked.has(id)) return;
  unlocked.add(id); save(); announce('★ '+awards[id][0]); tone(640,.24,1280);
}
function reset(){
  fox={y:0,v:0,jumps:0,landed:true,hp:3,safe:0,shield:0,magnet:0,star:0,feather:0};
  objects=[]; particles=[];
  distance=clock=level=coins=score=streak=remaining=buffer=segment=0;
  held=false; lifeStart=null; next=300;
  landmark=1050+Math.random()*670; landmarkIndex=Math.floor(Math.random()*4);
  generate();
}
const meters=()=>Math.floor(distance/unit);
const total=()=>meters()+score;
function put(type,x,y=0,w=28,h=25){
  const obj={type,x,y,w,h,phase:Math.random()*6,age:0};
  objects.push(obj); return obj;
}
function row(x,y,count,spacing=31){
  for(let i=0;i<count;i++) put('coin',x+i*spacing,y);
}
// Each pattern ends with a clear landing zone. Route heights are measured from the trail.
function generate(){
  while(next<distance+width+480){
    const x=next, m=x/unit;
    const tier=stages.findLastIndex(s=>m>=s[1]);
    const speed=stages[tier][2];
    const pool=['pipe','spikes','bug','bridge','steps'];
    if(tier>=1) pool.push('pit','spring','rock','hopper');
    if(tier>=2) pool.push('fly','moving','flower','crumble');
    if(tier>=3) pool.push('double','ice','crumble','hopper');
    if(tier>=4) pool.push('fire','fire','double');
    const type=['pipe','bug','spikes','steps'][segment] ||
      (segment%11===8 ? 'chain' : segment%7===5 ? 'spring' : pick(pool));
    let length=0;
    if(type==='chain'){
      // The bounce flight lasts roughly 0.55 s.
      for(let i=0;i<5;i++) put('beetle',x+i*speed*.55);
      length=4*speed*.55;
    } else if(['bridge','moving','crumble','steps','spring'].includes(type)){
      const spring=type==='spring';
      if(spring) put('spring',x,0,36,14);
      else put('platform',x,58,94,13);
      const height=spring?148:112;
      put(type==='moving'?'moving':type==='crumble'?'crumble':'platform',x+143,height,126,14);
      put('gem',x+145,height+25);
      row(x+90,height+22,2);
      if(spring){
        put('platform',x+281,136,112,14);
        row(x+245,158,3);
        put('gem',x+328,162);
      }
      if(type==='steps'||spring) row(x+70,20,5);
      else put('spikes',x+128,0,46,20);
      length=spring?340:218;
    } else if(type==='pit'||type==='ice'){
      put('pit',x,0,type==='ice'?111:88);
      row(x-45,78,4);
    } else if(type==='double'){
      put('spikes',x,0,46,21); put('spikes',x+122,0,52,21);
      row(x,103,5); length=132;
    } else if(type==='rock'||type==='fire'){
      put(type,x,0,27,27); row(x-40,22,3);
    } else {
      if(type==='pipe'||type==='flower'){
        const h=pick([36,45,56]);
        put('pipe',x,0,43,h);
        if(type==='flower') put('flower',x,h,24,32);
      } else if(type==='spikes') put(type,x,0,pick([36,54,72]),22);
      else put(type,x,type==='fly'?81:0);
      row(x-32,type==='fly'?19:82,3);
    }
    if(segment%3===1) put(pick(Object.keys(buffs)),x+length+speed*.63,36);
    next+=length+speed*(1.42-tier*.084+Math.random()*.32);
    segment++;
  }
}
function burst(x,y,color,n=9){
  for(let i=0;i<n;i++) particles.push({x,y,color,vx:Math.random()*150-75,vy:Math.random()*130+30,t:.36});
}
function hurt(pit=false){
  if(!fox.safe&&!fox.star){
    if(fox.shield) fox.shield=0;
    else fox.hp--;
    fox.safe=1.5; streak=0;
    if(fox.hp===1 && lifeStart===null) lifeStart=meters();
    tone(250,.23,60);
    burst(distance+px,fox.y+20,'#ff805d');
    if(!fox.hp){
      best=Math.max(best,total()); longest=Math.max(longest,meters());
      unlock(0); save(); change('over'); return;
    }
  }
  if(pit){
    fox.y=63; fox.v=180; fox.jumps=1; fox.safe=Math.max(fox.safe,.8);
  }
}
function collect(o){
  o.dead=true;
  burst(o.x,o.y,'#ffdf78',5);
  if(o.type==='coin'){
    coins++; score+=5;
    if(coins%100===0){fox.hp++;announce('100 金币 · +1 ♥');}
    if(coins===128) unlock(4);
    tone(850,.065);
  } else if(o.type==='gem'){
    score+=100; tone(900,.15,1600);
  } else {
    if(o.type==='heart') fox.hp++;
    else fox[o.type]=o.type==='shield'?1:o.type==='star'?5:8;
    announce(buffs[o.type]); tone(500,.2,1250);
  }
  if(fox.hp>1) lifeStart=null;
}
function step(dt){
  clock+=dt; remaining-=dt;
  const speed=stages[level][2];
  distance+=speed*dt;
  const x=distance+px;
  if(level<4 && meters()>=stages[level+1][1]) announce(stages[++level][0]);
  if(meters()>=500) unlock(1);
  if(meters()>=1000) unlock(2);
  if(meters()>=2000) unlock(5);
  if(lifeStart!==null && meters()-lifeStart>=500) unlock(6);
  if(distance>landmark+230){
    landmark+=2600+Math.random()*1800; landmarkIndex=(landmarkIndex+1)%4;
  }
  generate();
  for(const k of ['safe','magnet','feather','star']) fox[k]=Math.max(0,fox[k]-dt);
  if(buffer>0 && fox.jumps<2 && fox.y<157){
    fox.v=fox.jumps?435:515; fox.jumps++;
    fox.landed=false; buffer=0; tone(fox.jumps===1?310:460);
    burst(x,fox.y,'#fff6d8',5);
  }
  buffer-=dt;
  const prev=fox.y, wasDown=fox.landed;
  fox.v-=(held&&fox.v>0?1290:1790)*dt;
  if(fox.feather && held && fox.v< -125) fox.v=-125;
  fox.y+=fox.v*dt;
  if(fox.y>191){fox.y=191; fox.v=0;}
  const gap=objects.some(o=>o.type==='pit'&&Math.abs(o.x-x)<o.w/2-6);
  let landing=gap&&!fox.star?-Infinity:0;
  for(const o of objects){
    const t=o.type;
    let dx=o.x-x, y=o.y;
    if(t==='pit') continue;
    if(t==='coin'||t==='gem'||t in buffs){
      if(t==='coin'&&fox.magnet&&Math.hypot(dx,y-fox.y)<150){
        o.x-=dx*dt*14; o.y+=(fox.y+17-y)*dt*14;
      }
      if(Math.abs(dx)<20 && Math.abs(y-fox.y-18)<25) collect(o);
      continue;
    }
    if(t==='moving') y+=Math.sin(clock*2.6+o.phase)*21;
    if(t==='crumble'&&o.age>0){ o.age+=dt; if(o.age>.32){o.dead=true;burst(o.x,y,'#eca66f'); continue;} }
    if(t==='bug') dx+=Math.sin(clock*3+o.phase)*23;
    if(t==='fly') y+=Math.sin(clock*4+o.phase)*24;
    if(t==='hopper') y+=Math.max(0,Math.sin(clock*4+o.phase))*54;
    if(t==='flower') y-=Math.max(0,Math.sin(clock*3+o.phase))*38;
    if(t==='fire') y= -34+Math.max(0,Math.sin(clock*3+o.phase))*137;
    if(t==='rock') y=(dx/speed+.06)*390;
    o.drawX=x+dx; o.drawY=y;
    if(Math.abs(dx)>=o.w/2+9) continue;
    if(['platform','moving','crumble'].includes(t)){
      if(prev>=y-3 && fox.y<=y+1 && fox.v<=0){
        landing=Math.max(landing,y);
        if(t==='crumble'&&!o.age) o.age=dt;
      }
      continue;
    }
    if(t==='spring'){
      if(fox.y<15&&fox.v<=0){
        fox.v=790; fox.jumps=1; fox.y=15; held=false; tone(280,.23,1100);
      }
      continue;
    }
    const top=y+o.h;
    if(t==='pipe'&&prev>=top-3&&fox.v<=0){
      if(fox.y<=top) landing=Math.max(landing,top);
      continue;
    }
    if(fox.y>=top-2||fox.y+32<=y||top<=0||(t==='flower'&&top<=o.y+3)) continue;
    const enemy=['bug','hopper','fly','beetle'].includes(t);
    if(enemy && (fox.star || (fox.v<0 && prev>=top-8))){
      o.dead=true; streak++; score+=20*(streak>=4?5:streak);
      if(streak>=5) unlock(3);
      if(!fox.star){fox.v=478;fox.y=top;fox.jumps=1;held=false;}
      tone(430+streak*50); burst(x,top,'#ffe4ae');
    } else if(!fox.star && !fox.safe){
      hurt();
      if(mode==='over') return;
      if(t==='pipe'){fox.y=top;fox.v=205;}
    }
  }
  fox.landed=fox.y<=landing&&fox.v<=0;
  if(fox.landed){
    if(!wasDown) burst(x,landing,'#fff1c3',4);
    fox.y=landing; fox.v=0; fox.jumps=streak=0;
  } else if(wasDown) fox.jumps=1;
  if(fox.y< -38) hurt(true);
  objects=objects.filter(o=>!o.dead && o.x>distance-130);
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=520*dt;p.t-=dt;}
  particles=particles.filter(p=>p.t>0);
}

function rect(x,y,w,h,c){
  g.fillStyle=c; g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
}
function label(s,x,y,size,color='#fff',align='left',font='monospace'){
  g.fillStyle=color; g.font='bold '+size+'px '+font;
  g.textAlign=align;g.fillText(s,Math.round(x),Math.round(y));
}
function disk(x,y,r,c){
  for(let i=-r;i<r;i+=2){
    const half=Math.sqrt(r*r-i*i);
    rect(x-half,y+i,half*2,2,c);
  }
}
function mix(a,b,t){
  const channels=[1,3,5].map(i=>{
    const v=s=>parseInt(s.slice(i,i+2),16);
    return Math.round(v(a)*(1-t)+v(b)*t);
  });
  return 'rgb('+channels.join(',')+')';
}
function cameo(x){
  if(x< -160||x>width+160) return;
  const base=209;
  if(!landmarkIndex){
    // Symmetric brick wings, recessed entrance and tall central colonnade.
    for(const side of [-1,1]){
      const a=x+(side<0?-126:34);
      rect(a,base-64,92,64,'#ad7358');
      rect(a-3,base-68,98,5,'#efc18c');
      for(let i=0;i<8;i++) for(let j=0;j<4;j++){
        rect(a+4+i*11,base-57+j*14,6,9,'#435361');
        rect(a+4+i*11,base-57+j*14,6,2,'#fac68a');
      }
    }
    rect(x-39,base-88,78,88,'#bd8663');
    rect(x-43,base-94,86,6,'#f7d49b');
    rect(x-34,base-71,68,71,'#604d47');
    for(let i=-3;i<=3;i++) rect(x+i*10-2,base-71,5,71,'#f2cd99');
    rect(x-43,base-5,86,6,'#f2d3a7');
    rect(x,base-122,2,28,'#555560');rect(x+2,base-122,22,13,'#e34636');
    label('北京航空航天大学',x,base-76,9,'#fff0bd','center','sans-serif');
  } else {
    const name=['','ByteDance','1024','DIDI'][landmarkIndex];
    for(const d of [-33,29]) rect(x+d,159,5,56,'#465361');
    rect(x-68,123,136,45,'#253c50');rect(x-65,126,130,39,'#fef5df');
    const c=['','#237688','#277452','#f27533'][landmarkIndex];
    rect(x-65,161,130,4,c);
    label(name,x,152,landmarkIndex===1?20:25,c,'center');
  }
}
function scene(){
  const stage=stages[level], before=stages[Math.max(0,level-1)];
  const blend=Math.min(1,(meters()-stage[1])/38);
  const color=i=>mix(before[i],stage[i],blend);
  const sky=g.createLinearGradient(0,0,0,192);
  sky.addColorStop(0,color(3)); sky.addColorStop(1,color(4));
  rect(0,0,width,300,sky);
  disk(width*.77,88,30,level===4?'#ffb854':'#fff4cc');
  for(let i=0;i<width+300;i+=230){
    const x=i-distance*.07%230,y=65+Math.sin((i-distance*.07%230+distance*.07)/230)*19;
    rect(x,y,86,5,'#fffbeb85');rect(x+13,y-7,52,7,'#fffbeb85');rect(x+21,y-13,27,6,'#fffbeb85');
  }
  const far=color(5),near=color(6);
  for(let i=0;i<width;i+=4){
    const t=i+distance*.13;
    const h=134+Math.sin(t/71)*26+Math.sin(t/26)*8+Math.cos(t/9)*3;
    rect(i,h,4,215-h,far);
    if(level===3&&h<128) rect(i,h,4,129-h+Math.sin(t/7)*5,'#edf9ff');
  }
  rect(0,195,width,60,level===4?'#ed693e':far);
  for(let i=0;i<11;i++) rect(width*.77+Math.sin(i*17+clock)*23-16,196+i*4,30+i,2,'#ffeda875');
  for(let i=-1;i<width/78+2;i++){
    const k=i+Math.floor(distance*.36/78),x=i*78-distance*.36%78;
    const h=Math.round(53+Math.sin(k*77)*35);
    const y=235-h;
    if(level===2){
      rect(x,y,65,h+20,near);rect(x+9,y-9,39,10,near);
      for(let a=0;a<5;a++)for(let b=0;b<h/12;b++){
        if((a+b+k)%3)rect(x+6+a*11,y+6+b*12,5,6,'#ffc47d');
      }
      rect(x+42,y-25,3,24,near);
    } else if(level===1||level===4){
      rect(x,y,23,h+20,near);rect(x-5,y-6,33,9,near);
      rect(x+6,y+3,4,h,'#00000021');
      if(level===4) for(let j=0;j<6;j++) rect(x+j*3,0,39-6*j,10+j*5,near);
    } else {
      rect(x-3,y+25,6,h,near);
      for(let j=0;j<h;j+=4){
        const r=3+j*.34-Math.floor(j/20)*3;
        rect(x-r,y+j,r*2,5,level===3&&j%20===0?'#eef8fa':near);
      }
    }
  }
  cameo(landmark-distance);
  if(level>=3) for(let i=0;i<48;i++){
    const y=(i*41+clock*36)%256;
    rect((width+i*151-distance*.24%width)%width,level===3?y:256-y,3,3,level===3?'#ffffffbc':'#ffbc51');
  }
  if(dark.matches) rect(0,0,width,300,'#0c182b52');
  for(let x=-distance%24;x<width;x+=24){
    const hole=objects.find(o=>o.type==='pit'&&Math.abs(o.x-distance-x-12)<o.w/2);
    if(hole){
      rect(x,ground,24,46,'#20283c');
      if(level===4) rect(x,ground+23+3*Math.sin(clock*5+x),24,28,'#fc6836');
    } else {
      rect(x,ground,24,46,'#243b43');rect(x,ground,24,6,color(7));
      rect(x,ground+6,24,7,near);rect(x+3,ground+18,13,6,'#ffffff1c');
      rect(x+12,ground+34,9,5,'#ffffff14');
    }
  }
}
function thing(o){
  const t=o.type,x=(o.drawX??o.x)-distance,y=ground-(o.drawY??o.y),w=o.w,h=o.h;
  if(x< -85||x>width+85||t==='pit')return;
  if(t==='coin'){
    const r=Math.round(5+Math.sin(clock*6+o.phase)*1.5);
    rect(x-r-1,y-6,2*r+2,12,'#b5691a');rect(x-r+1,y-8,2*r-2,16,'#b5691a');
    rect(x-r,y-5,2*r,10,'#ffca39');rect(x-r+2,y-7,2*r-4,14,'#ffde54');
    rect(x-2,y-5,2,7,'#ffffbf');
  } else if(t==='gem'){
    for(let i=-5;i<=5;i++)rect(x-12+2*Math.abs(i),y+i*2,24-4*Math.abs(i),2,i<0?'#aafaff':'#2d9ac8');
    rect(x-3,y-6,4,5,'white');
  } else if(t in buffs){
    disk(x,y,15,'#184853');disk(x,y,12,'#fff0d3');
    label(icons[t],x,y+6,17,'#c34b3f','center','sans-serif');
  } else if(['platform','moving','crumble'].includes(t)){
    rect(x-w/2,y,w,14,'#294352');rect(x-w/2,y,w,5,t==='moving'?'#49e0d6':t==='crumble'?'#fb9157':'#f7ce86');
    for(let i=4;i<w;i+=16) rect(x-w/2+i,y+6,10,5,'#996554');
    if(t==='crumble') label('⌁  ⌁',x,y+12,18,'white','center');
  } else if(t==='spring'){
    for(let i=0;i<3;i++)rect(x-12+i%2*5,y-4-i*4,20,3,'#fffadd');
    rect(x-18,y-15,36,6,'#e35545');
  } else if(t==='pipe'){
    rect(x-18,y-h,36,h,'#153e41');rect(x-15,y-h,30,h,'#218773');rect(x-10,y-h,6,h,'#73d69b');
    rect(x-22,y-h,44,15,'#153e41');rect(x-19,y-h+3,38,9,'#40ae91');rect(x-13,y-h+3,7,9,'#a6edbd');
  } else if(t==='spikes'){
    for(let a=0;a<w;a+=18)for(let j=0;j<7;j++){
      rect(x-w/2+a+8-j,y-h+j*3,2+j*2,4,'#753644');
      if(j>1)rect(x-w/2+a+10-j,y-h+j*3,j,3,'#ffab7f');
    }
  } else if(t==='flower'){
    if(y-h>=ground-o.y)return;
    rect(x-3,y-h,6,ground-o.y-y+h,'#247649');
    disk(x,y-h+10,11,'#db403b');rect(x-8,y-h+6,15,4,'white');
  } else if(t==='rock'||t==='fire'){
    if((t==='rock'&&y<42)||(t==='fire'&&Math.sin(clock*3+o.phase)<.28&&Math.cos(clock*3+o.phase)>0)) label('!',x,ground-5,24,'#ffce44','center');
    if(y-h<ground&&y>0){
      disk(x,y-14,14,t==='rock'?'#54465b':'#ee482e');
      rect(x-8,y-23,11,9,t==='rock'?'#978996':'#ffdf65');
    }
  } else {
    const tick=Math.floor(clock*9)%2;
    if(t==='fly')for(const s of [-1,1])rect(x+s*17-6,y-19-tick*9,12,12,'#fff8d4');
    rect(x-13+tick*4,y-6,7,6,'#29273d');rect(x+6-tick*4,y-6,7,6,'#29273d');
    const body=t==='hopper'?'#c4445a':'#663c77';
    rect(x-11,y-25,22,21,body);rect(x-15,y-19,30,15,body);
    for(const e of [-10,2]){
      rect(x+e,y-18,7,8,'white');rect(x+e,y-16,3,5,'#262638');
    }
  }
}

const sprite=[
  '.......o.....o.',
  '.......oo...oo.',
  '.......owooowo.',
  '.......ooooooo.',
  'w......oooooko.',
  'ww.....oooowwwk',
  'woo....owwwwww.',
  '.ooo.tttttttt..',
  '..oooottooow...',
  '...oooooooow...',
  '....ooooooo....'
];
const colors={o:'#ef692b',k:'#302c37',w:'#fff4db',t:'#007b80'};
function hero(){
  const tick=Math.floor(distance/17)%2, foot=ground-fox.y;
  if(fox.safe&&Math.floor(clock*10)%2)g.globalAlpha=.52;
  if(fox.star||fox.shield)disk(px-4,foot-19,28,fox.star?'#fff185ad':'#81f7f79c');
  sprite.forEach((row,j)=>[...row].forEach((p,i)=>{
    if(p!=='.')rect(px-26+i*3,foot-39+j*3+(i<5?tick*3:0),3,3,colors[p]);
  }));
  const stride=fox.landed?(tick?4:-1):fox.v>0?6:1;
  rect(px-12-stride,foot-6,8,6,colors.k);
  rect(px+stride,foot-6,8,6,colors.k);
  g.globalAlpha=1;
  if(streak>1) label('×'+(streak>=4?5:streak),px,foot-47,18,'#fff','center');
}
function draw(){
  scene();
  for(const o of objects)thing(o);
  for(const p of particles)rect(p.x-distance,ground-p.y,4,4,p.color);
  hero();
  const small=width<620;
  rect(10,10,small?291:377,39,'#102e39dc');
  label('♥ '+fox.hp,21,36,19,'#ff987f');
  label('● '+coins,74,36,17,'#ffdb6a');
  label(meters()+'m',148,36,17);
  label('BEST '+longest,small?211:228,36,small?14:16,'#bce9d5');
  if(!small)label(total(),376,36,16,'#fff','right');
  let pos=10;
  for(const k of ['shield','magnet','star','feather']){
    if(!fox[k])continue;
    rect(pos,54,72,24,'#183d46e8');
    label(buffs[k],pos+36,71,14,'white','center','sans-serif');
    rect(pos,78,k==='shield'?72:72*fox[k]/(k==='star'?5:8),3,'#ffce58');pos+=76;
  }
  if(mode!=='running'){
    const title=mode==='ready'?'晨曦森林':mode==='paused'?'已暂停':meters()+' m  ·  '+total()+' 分';
    const mid=width/2;
    rect(mid-115,90,230,42,'#143742de');
    label(title,mid,118,20,'#fff6dc','center','sans-serif');
    if(mode==='over'){
      rect(mid-115,205,230,28,'#143742dc');
      label('最佳得分 '+best+'  ·  金币 '+coins,mid,225,15,'#fff','center','sans-serif');
    }
  } else if(remaining>0){
    rect(width/2-100,85,200,30,'#143742de');
    label(notice,width/2,106,16,'#fff1ac','center','sans-serif');
  }
}
function frame(now){
  let dt=Math.min(.08,(now-last)/1000);
  last=now;
  while(dt>0&&mode==='running'){
    const part=Math.min(dt,1/120);
    step(part);dt-=part;
  }
  draw();
  if(mode==='running')raf=requestAnimationFrame(frame);
}
function change(nextMode){
  cancelAnimationFrame(raf);
  mode=nextMode; held=false; buffer=0;pointer=null;
  play.hidden=mode==='running';
  play.textContent=mode==='paused'?'继续游戏':'再跑一次';
  pause.disabled=mode!=='running';
  if(mode==='running'){
    canvas.focus({preventScroll:true});
    last=performance.now();raf=requestAnimationFrame(frame);
  } else {
    $('.sr-only').textContent=mode==='over'?'游戏结束，得分 '+total():'已暂停';
    draw();
  }
}
function start(){
  if(mode==='over')reset();
  const bounds=canvas.getBoundingClientRect();
  if(bounds.top<0||bounds.bottom>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'});
  change('running');
}
function stop(){if(mode==='running')change('paused');}
function jump(){
  if(mode!=='running'){start();return;}
  held=true;buffer=.13;
}
function dive(){
  if(!fox.landed){held=false;buffer=0;fox.v=-830;}
}
play.onclick=start;
pause.onclick=stop;
sound.onclick=()=>{
  if(!audio && window.AudioContext) audio=new AudioContext();
  audio?.resume();muted=!muted;
  sound.setAttribute('aria-pressed',String(!muted));tone(520);
  if(mode==='running')canvas.focus({preventScroll:true});
};
$('#trophies').onclick=()=>{
  stop();panel.hidden=false;
  panel.querySelector('strong').textContent='成就  '+unlocked.size+' / '+awards.length;
  panel.querySelector('ul').replaceChildren(...awards.map(([name,goal],id)=>{
    const li=document.createElement('li'), info=document.createElement('span');
    if(unlocked.has(id))li.className='earned';
    li.textContent=(unlocked.has(id)?'★ ':'☆ ')+name;info.textContent=goal;li.append(info);
    return li;
  }));
  panel.querySelector('button').focus({preventScroll:true});
};
function closePanel(){
  panel.hidden=true;
  play.focus({preventScroll:true});
}
panel.querySelector('button').onclick=closePanel;
root.addEventListener('keydown',e=>{
  if(!panel.hidden){if(e.key==='Escape')closePanel();return;}
  if(e.key==='Escape'){stop();return;}
  if(e.target!==canvas||!['Space','ArrowUp','ArrowDown','Enter'].includes(e.code))return;
  e.preventDefault();
  if(!e.repeat){if(e.code==='ArrowDown')dive();else jump();}
});
canvas.onkeyup=()=>{held=false;};
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  e.preventDefault();
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);
  if(mode!=='running'){start();return;}
  pointer={y:e.clientY,air:!fox.landed,time:performance.now()};
  if(!pointer.air)jump();
};
canvas.onpointermove=e=>{
  if(pointer&&e.clientY-pointer.y>21){pointer=null;dive();}
};
canvas.onpointerup=()=>{
  if(pointer?.air)jump();
  pointer=null;held=false;
};
canvas.onpointercancel=()=>{pointer=null;held=false;};
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
new IntersectionObserver(([e])=>{if(e.intersectionRatio<.5)stop();},{threshold:.5}).observe(canvas);
reset();
new ResizeObserver(()=>{
  const density=canvas.clientHeight*devicePixelRatio>320?2:1;
  width=Math.max(476,Math.round(canvas.clientWidth*300/canvas.clientHeight));
  canvas.width=width*density; canvas.height=300*density;
  g.setTransform(canvas.width/width,0,0,canvas.height/300,0,0);
  generate();draw();
}).observe(canvas);
dark.addEventListener('change',draw);
})();
