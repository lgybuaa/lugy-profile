(() => {
'use strict';
const root = document.querySelector('#runner');
const canvas = root.querySelector('canvas');
const ctx = canvas.getContext('2d');
const toggle = root.querySelector('button');
const points = root.querySelector('#points');
const record = root.querySelector('#record');
const theme = matchMedia('(prefers-color-scheme: dark)');
const floor = 202, player = 68;
let width, mode = 'ready', distance, y, vy, bonus, items, sparks, lastTime, buffered;
let frameId, best = 0;
try { best = Number(localStorage.getItem('fox-run-best')) || 0; } catch {}
record.textContent = best;

function add(x, type) {
  const height = {pipe:42, bug:24, spikes:22}[type];
  items.push({x,type,height});
  for (const offset of [-44,0,44]) {
    items.push({x:x+offset,type:'star',height:offset ? 74 : 92});
  }
}
function reset() {
  distance = y = vy = bonus = buffered = 0;
  points.textContent = 0;
  items = [];
  sparks = [];
  add(302,'pipe');
  add(566,'bug');
  add(842,'spikes');
}
function setMode(next) {
  cancelAnimationFrame(frameId);
  mode = next;
  toggle.textContent = {running:'暂停',paused:'继续游戏',over:'再跑一次'}[mode];
  canvas.setAttribute('aria-label', next === 'running' ? '跳跃，按 P 暂停' : toggle.textContent);
  root.querySelector('.run-status').textContent = next === 'over' ? '游戏结束，得分 ' + points.textContent :
    next === 'running' ? '正在跑酷' : '已暂停';
  if (next === 'running') {
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
  } else draw();
}
function action() {
  if (mode === 'running') { buffered = .12; return; }
  if (mode === 'over') reset();
  canvas.focus({preventScroll:true});
  setMode('running');
}
function pause() {
  if (mode === 'running') setMode('paused');
}
toggle.onclick = () => mode === 'running' ? pause() : action();
canvas.onclick = action;
canvas.onkeydown = e => {
  if (!['Space','ArrowUp','Enter','KeyP','Escape'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') pause();
  else if (e.code === 'KeyP') mode === 'paused' ? action() : pause();
  else action();
};
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio < .5) pause();
}, {threshold:[.5]}).observe(canvas);

function burst(x,h) {
  for (let i=0;i<7;i++) sparks.push({x,h,dx:Math.cos(i*3)*65,dy:40+i*15,t:.35});
}
function step(dt) {
  const speed = Math.min(280,185 + distance/120);
  distance += speed*dt;
  if (!y && buffered>0) { vy=525; buffered=0; }
  buffered -= dt;
  const previous = y;
  vy -= 1420*dt;
  y = Math.max(0,y+vy*dt);
  if (!y) vy=0;
  for (const s of sparks) {
    s.x += (s.dx-speed*.3)*dt;
    s.h += s.dy*dt;
    s.dy -= 500*dt;
    s.t -= dt;
  }
  sparks = sparks.filter(s=>s.t>0);
  for (const item of items) {
    item.x -= speed*dt;
    const dx = Math.abs(item.x-player);
    if (item.type === 'star') {
      if (dx<20 && Math.abs(y+15-item.height)<26) {
        bonus+=5; item.gone=true; burst(item.x,item.height);
      }
    } else if (dx<26 && y<item.height-2) {
      if (item.type === 'bug' && vy<0 && previous>=item.height-5) {
        item.gone=true; vy=355; bonus+=20; burst(item.x,item.height);
      } else {
        if (+points.textContent>best) {
          best=+points.textContent;
          record.textContent=best;
          try { localStorage.setItem('fox-run-best',best); } catch {}
        }
        setMode('over');
        return;
      }
    }
  }
  items=items.filter(i=>!i.gone && i.x>-50);
  const tail=items.at(-1).x;
  if (tail<width+140) add(tail+speed*(1.05+Math.random()*.38),['pipe','bug','spikes'][Math.floor(Math.random()*3)]);
  const score=Math.floor(distance/20)+bonus;
  if (+points.textContent!==score) points.textContent=score;
}
function frame(now) {
  if (mode!=='running') return;
  let elapsed=Math.min(.08,(now-lastTime)/1000);
  lastTime=now;
  while (elapsed>0 && mode==='running') {
    const dt=Math.min(elapsed,1/120);
    step(dt);
    elapsed-=dt;
  }
  if (mode==='running') { draw(); frameId = requestAnimationFrame(frame); }
}

function rect(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function scene() {
  const night=theme.matches;
  const sky=ctx.createLinearGradient(0,0,0,155);
  sky.addColorStop(0,night?'#182840':'#86c9cd');
  sky.addColorStop(.66,night?'#465779':'#ffe5bd');
  sky.addColorStop(1,night?'#ad7986':'#ffb48d');
  rect(0,0,width,240,sky);
  const sun=width*.72;
  for(let i=-24;i<=24;i+=2){
    const r=Math.round(Math.sqrt(576-i*i));
    rect(sun-r,69+i,2*r,2,night?'#fff3d3':'#fffbd7');
  }
  for(let i=0;i<width+350;i+=225){
    const x=i-distance*.08%225, h=25+((i/225+Math.floor(distance*.08/225))%3)*10;
    const c=night?'#ffffff25':'#fffcdfb0';
    rect(x,h,76,4,c); rect(x+12,h-5,46,5,c); rect(x+20,h-10,21,5,c);
  }
  for(let k=0;k<2;k++){
    for(let i=0;i<width;i+=3) {
      const t=i+distance*(.11+k*.13)+k*75;
      const h=112+k*22+Math.sin(t/58)*17+Math.sin(t/27)*10+Math.cos(t/9)*3;
      rect(i,h,3,160-h+1,(night?['#54536c','#303e59']:['#95b4ad','#639994'])[k]);
    }
  }
  rect(0,154,width,48,night?'#34516a':'#8fc9c1');
  for(let i=0;i<13;i++) rect(sun+Math.sin(i*23)*18-18,155+i*3,15+i*2,2,'#fff4c399');
  for(let i=0;i<width+190;i+=145) {
    const x=i-distance*.46%145;
    for(const [offset,h] of [[0,43],[23,65],[46,32]]){
      for(let j=0;j<h;j+=4){
        const r=2+Math.floor(j/4)-(Math.floor(j/16)*2);
        rect(x+offset-r,201-h+j,r*2,5,night?'#172f40':'#316862');
      }
    }
  }
  rect(0,floor,width,38,'#254444');
  rect(0,floor,width,5,'#a7d985');
  rect(0,floor+5,width,6,'#55976b');
  for(let x=-distance%32;x<width;x+=32){
    rect(x,207,7,3,'#a7d985'); rect(x+10,215,16,4,'#385957'); rect(x,228,8,4,'#385957');
  }
}

const fox=[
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
const colors={o:'#ed6a2d',k:'#302c37',w:'#fff4db',t:'#007b80'};
function draw(){
  scene();
  const tick=Math.floor(distance/16)%2;
  for(const item of items){
    const x=item.x, top=floor-item.height;
    if(item.type==='pipe'){
      rect(x-16,top,32,42,'#173f40');
      rect(x-13,top+4,26,38,'#278a78');
      rect(x-9,top+3,5,39,'#72d3a4');
      rect(x-20,top,40,14,'#173f40');
      rect(x-17,top+3,34,8,'#3ca689');
      rect(x-11,top+3,7,8,'#9ee8b4');
    } else if(item.type==='spikes'){
      for(const offset of [-14,0,14]){
        for(let j=0;j<7;j++){
          rect(x+offset-j-1,top+j*3,j*2+2,4,'#653e49');
          if(j>1) rect(x+offset-j+1,top+j*3,j,3,'#ff9670');
        }
      }
    } else if(item.type==='bug'){
      rect(x-12+tick*3,top+18,7,6,'#29273d'); rect(x+6-tick*3,top+18,7,6,'#29273d');
      rect(x-12,top,24,20,'#633e70'); rect(x-16,top+6,32,14,'#633e70');
      for(const eye of [-10,2]){
        rect(x+eye,top+7,7,7,'#fff');rect(x+eye,top+9,3,5,'#252735');
      }
    } else {
      ctx.beginPath();
      for(let i=0;i<10;i++){
        const r=i%2?4.5:9;
        ctx.lineTo(x+Math.sin(i*Math.PI/5)*r,top-Math.cos(i*Math.PI/5)*r);
      }
      ctx.closePath();ctx.strokeStyle='#bd7630';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='#ffdf58';ctx.fill();
    }
  }
  for(const s of sparks) rect(s.x,floor-s.h,4,4,'#fff297');
  const foot=floor-y;
  fox.forEach((row,j)=>[...row].forEach((pixel,i)=>{
    if(pixel!=='.')rect(player-29+i*3,foot-39+j*3,3,3,colors[pixel]);
  }));
  const stride=y?5:tick?3:-1;
  rect(player-15-stride,foot-6,8,6,colors.k);
  rect(player-3+stride,foot-6,8,6,colors.k);
  if(mode!=='running'){
    const label={ready:'点击开始',paused:'已暂停 · 点击继续',over:'得分 '+points.textContent+' · 再跑一次'}[mode];
    ctx.font='bold 16px sans-serif';
    ctx.textAlign='center';
    const w=ctx.measureText(label).width+38;
    rect((width-w)/2,93,w,42,'#173738eb');
    ctx.fillStyle='#fff';
    ctx.fillText(label,width/2,120);
  }
}
reset();
new ResizeObserver(()=>{
  const scale=canvas.clientHeight/240;
  width=Math.max(360,Math.round(canvas.clientWidth/scale));
  const density=Math.min(2,devicePixelRatio);
  canvas.width=Math.round(canvas.clientWidth*density);
  canvas.height=Math.round(canvas.clientHeight*density);
  ctx.setTransform(canvas.width/width,0,0,canvas.height/240,0,0);
  draw();
}).observe(canvas);
theme.addEventListener('change',draw);
})();
