/* Pixel Landing Lab — all art is drawn here from rectangles, without external assets.
 * Replay and keyboard controls use identical physics in sim.mjs. Rendering never
 * changes a world; the replay clock can safely run backwards while scrubbing. */
import {W,H,GROUND,RUNWAY,FPS,MAX_TICKS,SOFT_LIMIT,stream,createWorld,replay,step} from './sim.mjs';

const $=id=>document.getElementById(id);
const floor=Math.floor,round=Math.round,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const query=new URLSearchParams(location.search);
const ink='#232044', foam='#fff5d8',mint='#92ffce', peach='#ff9a75';
const gw=W/2,gh=H/2,ground=GROUND/2;
const runway=RUNWAY.x/2,end=RUNWAY.end/2;
const p=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
function line(c,x,y,u,v,color,r=1){
  const n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));
  for(let i=0;i<=n;i++)p(c,x+(u-x)*i/n,y+(v-y)*i/n,r,r,color);
}
function disk(c,x,y,r,color){
  for(let i=-floor(r);i<=floor(r);i++){
    const d=round(Math.sqrt(Math.max(0,r*r-i*i)));p(c,x-d,y+i,2*d+1,1,color);
  }
}
function sprite(c,data,palette,x,y,z=1){
  data.forEach((row,j)=>{for(let i=0;i<row.length;i++){
    const color=palette[row[i]]; if(color)p(c,x+i*z,y+j*z,z,z,color);
  }});
}
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function star(c,x,y,r,col){p(c,x-r,y,r*2+1,1,col);p(c,x,y-r,1,r*2+1,col);p(c,x,y,1,1,foam)}
function landscape(){
  const bg=surface(gw,gh),c=bg.getContext('2d'),rnd=stream(93075);
  // A Thai hill town at sunset, in 2px colour steps.
  const sky=[[0,[57,48,112]],[47,[133,96,166]],[83,[218,123,162]],[123,[255,171,123]],[158,[255,215,135]]];
  for(let i=1;i<sky.length;i++){
    const [start,a]=sky[i-1],[finish,b]=sky[i];
    for(let y=start;y<finish;y+=3){
      const v=a.map((n,j)=>round(n+(b[j]-n)*(y-start)/(finish-start)));
      p(c,0,y,gw,3,'rgb('+v.join(',')+')');
    }
  }
  for(let i=0;i<77;i++)p(c,rnd()*gw,rnd()*83,1+(i%9===0),1,'#ffd6cf99');
  for(const [x,y] of [[29,26],[123,42],[259,21],[408,51],[167,13],[461,21]])star(c,x,y,2,'#ffe2c9');
  disk(c,336,119,48,'#ffd27522');disk(c,336,119,40,'#ffdf8b33');
  disk(c,336,119,32,'#ffe993');disk(c,336,117,30,'#fff1ac');
  for(const [j,y] of [115,124,131,136,141,147].entries())p(c,303,y,67,1+floor(j/2),'#ffaf81');
  function cloud(x,y,k,top,base){
    for(const [u,v,w,h] of [[0,8,83,2],[8,6,65,4],[12,4,20,4],[20,2,13,5],[33,5,23,2],[36,1,15,5],[40,0,8,2],[46,3,18,3],[56,4,13,3],[78,10,15,1],[-9,11,21,1]]){
      p(c,x+u*k,y+v*k,w*k,Math.max(1,h*k),base);
      if(v<=8)p(c,x+u*k,y+v*k,w*k,1,top);
    }
  }
  for(const a of [[10,66,.72],[145,47,.54],[378,75,1.32],[245,91,.65],[-16,105,1.46],[90,115,.66],[300,112,.48]])cloud(...a,'#ffd5ab','#f29cab');
  function ridge(coords,base,color,lit){
    let k=0;
    for(let x=0;x<gw;x+=2){
      while(coords[k+1][0]<x)k++;
      const [a,b]=coords[k],[u,v]=coords[k+1];
      const y=round(b+(v-b)*(x-a)/(u-a)+rnd()*2);
      p(c,x,y,2,base-y+1,color);
      if(v>b)p(c,x,y,2,3,lit);
    }
  }
  ridge([[0,128],[30,131],[54,123],[98,147],[149,124],[175,139],[196,130],[248,153],[279,141],[312,149],[329,146],[361,153],[418,129],[435,135],[465,115],[480,119]],182,'#c47592','#ef9298');
  ridge([[0,146],[39,153],[90,138],[135,153],[170,151],[182,146],[214,159],[244,151],[284,155],[321,165],[359,163],[393,145],[420,152],[470,128],[480,131]],184,'#865e94','#a66791');
  // Skyline: warm windows, layered roofs and a distant riverside chedi.
  for(let x=0;x<gw;){
    const w=4+floor(rnd()*13),y=round(177-rnd()*18);
    const col=rnd()>.6?'#604e86':'#6d538c';
    p(c,x,y,w,184-y,col);p(c,x+1,y-2,w-3,2,col);
    for(let yy=y+2;yy<180;yy+=4)for(let i=x+2;i<x+w-1;i+=4)if(rnd()>.78)p(c,i,yy,2,2,'#ffc593');
    x+=w;
  }
  function chedi(x,y,s){
    const a='#64457c';
    for(let j=0;j<5;j++)p(c,x-(14-2*j)*s,y-j*3*s,(28-4*j)*s,3*s,a);
    for(let j=0;j<6;j++)p(c,x-(6-j)*s,y-(13+j*2)*s,(12-2*j)*s,2*s,a);
    p(c,x-s,y-35*s,2*s,12*s,a);
    for(let j=0;j<4;j++)p(c,x-2*s,y-(25+j*2)*s,4*s,1,a);
    p(c,x,y-37*s,1,3,foam);
  }
  chedi(173,174,1.25);chedi(149,175,.84);chedi(194,174,.64);
  p(c,0,178,gw,26,'#9778ad');
  for(let j=0;j<190;j++){
    const x=rnd()*gw;
    p(c,x,178+rnd()*21,3+rnd()*16,1,Math.abs(x-331)<28?'#ffd790':'#b191ba');
  }
  for(let j=0;j<14;j++)p(c,311+rnd()*27,178+j,8+rnd()*32,1,'#ffbf8c');
  for(let x=0;x<gw;x+=5)disk(c,x,199-rnd()*3,4+rnd()*5,'#42416f');
  p(c,0,199,gw,gh-199,'#454668');
  // Runway tower, terminal and beacon at the far end of the field.
  p(c,16,188,91,17,'#423960');p(c,12,185,99,4,'#292942');p(c,15,185,93,1,peach);
  for(let i=0;i<13;i++)p(c,19+i*7,190,5,4,i%3?'#fdac84':'#b48a9e');
  p(c,66,147,3,45,ink);p(c,63,151,8,1,ink);p(c,67,137,1,14,ink);
  p(c,58,163,19,40,'#2d2d53');p(c,70,164,6,38,'#554265');
  for(let j=0;j<4;j++)p(c,64,169+j*7,4,3,j===0?'#ffa687':'#725b7f');
  p(c,52,153,30,10,ink);p(c,50,151,34,3,ink);p(c,53,163,28,2,'#1f2040');
  for(let j=0;j<5;j++)p(c,54+j*5.5,155,4,6,j===4?'#ffd38d':'#e98685');
  p(c,51,151,32,1,'#feaa84');
  function palm(x,y,s){
    for(let j=0;j<30;j++)p(c,x+4*Math.sin(j*.06),y-j*s,Math.ceil(s*2.5),2,ink);
    for(const side of [-1,1])for(let off=-1;off<=1;off++){
      for(let j=1;j<14;j++){
        const yy=y-30*s+(j*j*.094-(off*.66+1.15)*j)*s;
        p(c,x+4+j*s*side,yy,Math.ceil(1.5*s),Math.ceil((14-j)*.28*s),ink);
      }
    }
  }
  palm(14,210,1.21);palm(108,206,.8);palm(464,208,1.1);palm(451,205,.75);
  p(c,0,204,gw,16,'#63677b');p(c,0,206,gw,2,'#8c797e');
  for(let j=0;j<130;j++)p(c,rnd()*gw,208+rnd()*11,1+rnd()*4,1,rnd()>.4?'#71647b':'#575676');
  // Bright threshold markers match the exact horizontal acceptance interval.
  p(c,0,ground,gw,50,'#323657');p(c,0,ground,gw,2,'#b27e86');
  p(c,runway,ground,end-runway,27,'#55576a');
  p(c,runway,ground,end-runway,2,mint);p(c,runway,ground+25,end-runway,2,mint);
  for(let j=0;j<5;j++){
    p(c,runway+4,ground+4+j*4,10,2,foam);
    p(c,end-14,ground+4+j*4,10,2,foam);
  }
  for(let x=runway+22;x<end-20;x+=18)p(c,x,ground+12,10,2,'#f5dabe');
  for(let x=6;x<gw;x+=20)if(x<runway-12||x>end)p(c,x,ground+12,10,1,'#827186');
  for(let x=0;x<gw;x+=4)disk(c,x,262,3+rnd()*6,'#222640');
  p(c,0,262,gw,8,'#222640');
  for(let j=0;j<180;j++)p(c,rnd()*gw,256+rnd()*15,2,2,rnd()>.12?'#333052':'#da9369');
  return bg;
}
const backdrop=landscape();
const planePixels=[
 '.................######..........',
 '................#wwaac#..........',
 '...###.........#wacccc###........',
 '..#www#.......#wwaccccdw##.......',
 '..#rrrw########wwwwwwwwwww##.....',
 '..#rrrwwwwwwwwwwwwwwwwwwwww##....',
 '###wwwrrrrrrrrrrrrrrrrrrrwwrr#...',
 '#wwwwwwwwwwwwwwwwwwwwwwwwwwrr##..',
 '.###dddddddwwwwwwwwwwwwddddrr#...',
 '....#######wwwwwwwdddddddd###....',
 '..........#wrrrrww#######........',
 '.........#wwwwwd##..#............',
 '........#rwwwd##....#............',
 '.......#rrwd##.....###...........',
 '.......#####......##o##..........',
 '...................###...........'
];
function airplane(c,s,color,t){
  c.save();c.translate(round(s.x/2),round(s.y/2));c.rotate(s.tilt);
  const scale=Math.min(1.52,Math.max(1,s.y/38));c.scale(scale,scale);
  const pal={'#':ink,w:foam,a:'#b5fcf6',c:'#5386b1',d:'#d79d91',r:color,o:'#c79487'};
  const hs=1+round(5*Math.abs(Math.cos(t*1.2)));
  p(c,10,-9-hs,2,2*hs+1,ink);p(c,10,-9-hs,2,2,peach);p(c,10,-8+hs,2,1,peach);
  sprite(c,planePixels,pal,-20,-16);
  c.restore();
}
function scenery(c,t,wind){
  c.drawImage(backdrop,0,0);
  const blink= Math.sin(t*.19)>-.45;
  disk(c,67,137,3,blink?'#fd846055':'#f7c7ab22');p(c,66,136,2,2,blink?'#ffd786':peach);
  // Strip lights flash inwards. A lightweight fabric sock follows the seed's drift.
  for(let i=0;i<=9;i++){
    const x=runway+i*(end-runway)/9;
    const col=(Math.min(i,9-i)+floor(t/5))%4===0?foam:'#77d5ba';
    p(c,x-1,ground-3,3,3,ink);p(c,x-1,ground-4,3,2,col);p(c,x-1,ground+25,3,2,col);
  }
  const sx=runway-12,sy=193,dir=wind>=0?1:-1;
  p(c,sx,sy-2,2,ground-sy+2,ink);p(c,sx,sy-2,2,2,foam);
  for(let i=0;i<20;i++){
    const sag=(1-Math.min(1,Math.abs(wind)*3))*i*.43;
    p(c,sx+dir*i,sy+sag+Math.sin(i*.38+t*.17)*i*.07,1,6-floor(i/5),floor(i/4)%2?foam:peach)
  }
}
function burst(c,s,t){
  const x=clamp(round(s.x/2),25,gw-25),y=ground-7;
  const k=clamp((t+1)/34,0,1);
  const rnd=stream(s.seed);
  // A squash-and-pop burst and coffee-coloured smoke, all keyed to the tick.
  for(let j=0;j<7;j++){
    const phase=(t*.02+j/7)%1;
    const xx=x+Math.sin(j*2.1+phase*2)*8+phase*6;
    disk(c,xx,y-phase*34,1+phase*3,'#65506d');
  }
  p(c,x-15,y+4,29,3,ink);p(c,x-11,y+1,18,3,'#473652');
  p(c,x-9,y-1,6,3,peach);p(c,x+8,y-3,4,7,ink);
  if(k>=1)return;
  const swell=Math.sin(Math.pow(k,.68)*Math.PI);
  for(let j=0;j<12;j++){
    const dir=Math.PI+(j/11)*Math.PI;
    const r=(20+rnd()*31)*Math.sqrt(k);
    const xx=x+Math.cos(dir)*r,yy=y+Math.sin(dir)*r-7;
    if(k<.65)line(c,xx,yy,x+Math.cos(dir)*(r+7),y+Math.sin(dir)*(r+7)-7,'#ffcd7b',2);
    if(k<.85)star(c,xx,yy,2,j%2?peach:foam);
  }
  for(let j=0;j<10;j++){
    const a=(j/9)*Math.PI; const x1=x+Math.cos(a)*(6+24*k),y1=y-3-Math.sin(a)*(8+18*k)-16*k;
    const r=(9+4*rnd())*swell;
    disk(c,x1,y1,r+1,ink);disk(c,x1,y1,r,j%2?'#ba7792':'#895978');
    disk(c,x1-1,y1-3,r*.66,'#fac092');
  }
  if(k<.64){
    // Scalloped outer cloud; staggered three-step sparks give the puff a comic silhouette.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/7,u=Math.cos(a),v=Math.sin(a);
      const r=(13+4*(i%2))*swell;
      const bx=x+r*u,by=y-7-r*v;
      disk(c,bx,by,11*swell,ink);disk(c,bx,by,9*swell,'#f36957');
      disk(c,bx-1,by-2,7*swell,'#ffb14a');
    }
    disk(c,x,y-9,16*swell,'#ffb94e');
    for(let i=0;i<7;i++){
      const a=(i+.5)*Math.PI/7;
      disk(c,x+9*swell*Math.cos(a),y-8-9*swell*Math.sin(a),6*swell,foam);
      const r=27*swell+6,ex=x+Math.cos(a)*r,ey=y-8-Math.sin(a)*r;
      line(c,ex,ey,ex+Math.cos(a)*(i%2?7:12),ey-Math.sin(a)*(i%2?7:12),ink,4);
      line(c,ex,ey,ex+Math.cos(a)*(i%2?7:12),ey-Math.sin(a)*(i%2?7:12),'#ffc958',2);
      if(i%2)star(c,ex+11,ey-8,3,foam);
    }
    disk(c,x,y-9,10*swell,foam);
  }
}
function success(c,s,t){
  const seed=stream(s.seed);
  for(let i=0;i<31;i++){
    const u=t/44, a=seed()*Math.PI, span=20+seed()*43;
    if(u>=1)break;
    const x=s.x/2+Math.cos(a)*span*u*2,y=ground-8-Math.sin(a)*span*4*u*(1-u);
    if(i%5===0)star(c,x,y,3,mint);else p(c,x,y,2+u,3-u,[mint,foam,'#f7a675'][i%3]);
  }
}
function banner(c,s,t){
  const ok=s.status==='landed',miss=s.status==='missed';
  const text=ok?'LANDED!':miss?'MISSED':t<22?'POOF!':'CRASH!';
  const x=gw/2,y=51-round(Math.sin(Math.min(t/9,1)*Math.PI)*4);
  const color=ok?mint:miss?'#ffda94':peach;
  c.font='900 23px monospace';c.textAlign='center';c.textBaseline='middle';
  const w=Math.ceil(c.measureText(text).width/2)+18;
  p(c,x-w-3,y-13,w*2+6,30,ink);p(c,x-w+1,y-17,w*2-2,38,ink);
  p(c,x-w,y-11,w*2,24,color);p(c,x-w+3,y-14,w*2-6,30,color);
  p(c,x-w+3,y+13,w*2-6,3,ok?'#5fc4ac':'#e77067');
  c.fillStyle=ink;c.fillText(text,x,y);
  for(const k of [-1,1]){star(c,x+(w+11)*k,y,4,foam);star(c,x+(w+19)*k,y-9,2,color)}
}
function renderScene(c,frames,t,color){
  const i=Math.min(t,frames.length-1),s=frames[i],since=t-i;
  scenery(c,t,s.wind);
  for(let j=0;j<i-3;j+=4){
    const f=frames[j],x=f.x/2,y=f.y/2-8;
    p(c,x-1,y-1,3,3,'#3a35689c');p(c,x,y,2,2,j%12===0?foam:color);
  }
  if(s.status==='crashed')burst(c,s,since);
  else if(s.status!=='missed'){
    if(s.y>230)p(c,s.x/2-21,ground+3,36,2,'#211b3a90');
    airplane(c,s,color,t);
    if(s.status==='landed')success(c,s,since);
  }
  if(s.status!=='flying')banner(c,s,since);
  return s;
}
const padA=surface(gw,gh).getContext('2d'),padB=surface(gw,gh).getContext('2d');
function drawPanel(id,stage,states,t,color,post){
  const c=$(id).getContext('2d');c.imageSmoothingEnabled=false;
  const s=renderScene(stage,states,t,color);
  c.drawImage(stage.canvas,0,0,W,H);
  const onStrip=s.x>=RUNWAY.x&&s.x<=RUNWAY.end;
  const text={landed:'ลงจอดสำเร็จ',crashed:onStrip?'ลงแรงเกินไป':'ตกนอกรันเวย์',missed:'บินเลยรันเวย์',flying:'กำลังบิน'}[s.status];
  const output=$('status'+post);
  if(output.textContent!==text){output.className=s.status;output.textContent=text}
  $('gauge'+post).textContent='สูง '+round(GROUND-s.y)+' px   ·   '+(s.vy<0?'↑ ':'↓ ')+Math.abs(s.vy).toFixed(3)+' px/tick';
}

const load=async name=>{
  const res=await fetch('./'+name+'.json');
  if(!res.ok)throw new Error('Missing '+name+'.json');
  return res.json();
};
function chart(model,selected){
  const el=$('chart'),ctx=el.getContext('2d');
  const items=model.generations,w=el.width/items.length,h=el.height;
  ctx.clearRect(0,0,el.width,h);
  for(const y of [0,h/2,h-2])p(ctx,0,y,el.width,2,'#454560');
  items.forEach((g,i)=>{
    const height=round(g.landed/g.total*(h-5));
    const active=i===selected;
    p(ctx,w*i,h-height,w*.78,height,active?'#ffd18a':i<selected?'#6cc6bb':'#565775');
    p(ctx,w*i,h-height,w*.78,Math.min(4,height),active?foam:'#a3ead2');
  });
  const g=items[selected];
  const label='รุ่น '+g.generation+' · จอดได้ '+g.landed+'/'+g.total+' ด่านฝึก';
  el.setAttribute('aria-label',label);$('chartLabel').textContent=label;
}
function showScore(id,result){
  const el=$(id),span=document.createElement('span');
  span.textContent=' / '+result.total;
  el.replaceChildren(String(result.landed),span);
}
async function boot(){
  const [model,results,stress]=await Promise.all([load('model'),load('results'),load('stress').catch(()=>null)]);
  const gens=model.generations,last=gens.length-1;
  let gen=last;
  const asked=Number(query.get('seed'));
  let seed=query.has('seed')&&Number.isInteger(asked)&&asked>=0&&asked<=0xffffffff?asked:results.demoSeed;
  const choices=Array.from(new Set([...results.holdout.seeds,...(stress?.failed??[]).map(f=>f.seed),seed]));
  choices.forEach(n=>$('seed').add(new Option(String(n),String(n))));
  gens.forEach((g,i)=>$('gen').add(new Option(String(g.generation),String(i))));
  $('gen').value=String(gen);
  $('labelA').textContent='อันดับ 1 จากรุ่นสุ่ม '+model.population+' ลำ';
  $('generations').textContent=' · '+model.population+' ลำต่อรุ่น';
  $('firstGen').textContent='G'+gens[0].generation;
  $('lastGen').textContent='G'+gens[last].generation;
  showScore('initialScore',results.holdout.initial);showScore('trainedScore',results.holdout.trained);
  if(stress){
    $('stress').textContent='ทดสอบหลังฝึกอีก '+stress.trained.total.toLocaleString('en')+' ด่าน ลงสำเร็จ '+stress.trained.landed+' ด่าน · ลองดูด่านที่พลาด ';
    stress.failed.forEach(f=>{
      const b=document.createElement('button');b.textContent=f.seed;
      b.onclick=()=>{mode(false);gen=last;$('gen').value=String(gen);seed=f.seed;init(true);$('panelA').scrollIntoView({block:'start'})};
      $('stress').append(b);
    });
  }else $('stress').hidden=true;

  let manual=false,held=false,playing=false,frame=0,endTick=0,offset=0,lastTime=null;
  let a=[],b=[],speed=1;
  const setHeld=value=>{held=value;$('lift').classList.toggle('held',value)};
  function play(value){
    playing=value;lastTime=null;offset=0;
    const ended=frame===endTick;
    $('play').setAttribute('aria-label',value?'พัก':ended?'เล่นใหม่':'เล่น');
    $('play').textContent='';$('play').dataset.state=value?'pause':ended?'replay':'start';
  }
  function draw(){
    drawPanel('before',padA,a,frame,manual?'#ffa941':'#ff655b','A');
    if(!manual)drawPanel('after',padB,b,frame,'#2bbfaf','B');
    $('timeline').value=String(frame);
    $('clock').textContent=(frame/FPS).toFixed(1)+' s';
    $('app').dataset.frame=String(frame);
  }
  function init(autoplay=false,start=0){
    setHeld(false);$('seed').value=String(seed);
    a=manual?[createWorld(seed)]:replay(seed,model.initial);
    b=manual?[]:replay(seed,gen===last?model.trained:gens[gen].weights);
    endTick=manual?MAX_TICKS+36:Math.max(a.length,b.length)-1+43;
    frame=manual?0:clamp(floor(start)||0,0,endTick);
    $('timeline').max=String(endTick);
    $('nameB').textContent=gen===last?'หลังฝึก':gen===0?'รุ่นแรก':'ระหว่างฝึก';
    $('wind').textContent='ลม '+(a[0].wind<0?'← ':'→ ')+Math.abs(a[0].wind).toFixed(2)+' px/tick';
    $('rule').textContent=(manual?'':'ด่านเดียวกัน · ')+'แตะรันเวย์สีมิ้นต์ ขาลงไม่เกิน '+SOFT_LIMIT+' px/tick';
    chart(model,gen);play(autoplay&&frame<endTick);draw();
  }
  function mode(isManual){
    manual=isManual;
    $('app').classList.toggle('manual',manual);
    $('compare').setAttribute('aria-pressed',String(!manual));
    $('manual').setAttribute('aria-pressed',String(manual));
    $('panelB').hidden=manual;$('instructions').hidden=!manual;
    $('nameA').textContent=manual?'คุณเป็นคนบิน':'ก่อนฝึก';
    $('before').setAttribute('aria-label',manual?'กดค้างบนภาพเพื่อเพิ่มแรงยก':'เครื่องบินก่อนฝึก');
    $('labelA').textContent=manual?'กดค้างเพื่อเริ่ม':'อันดับ 1 จากรุ่นสุ่ม '+model.population+' ลำ';
    if(manual){speed=1;$('speed').textContent='1×'}
  }
  function control(){
    if(frame===endTick)init(true);
    else play(!playing);
  }
  function advance(){
    if(manual&&a.at(-1).status==='flying'){
      const next=step(a.at(-1),held?1:-.28);a.push(next);
      $('labelA').textContent=next.status!=='flying'?'จบรอบ':held?'เพิ่มแรงยก':'ลดแรงยก';
      if(next.status!=='flying')endTick=next.tick+42;
    }
    if(++frame>=endTick){frame=endTick;play(false);setHeld(false)}
  }
  function tick(now){
    if(playing){
      if(lastTime!=null)offset+=Math.min(100,now-lastTime)*FPS*speed/1000;
      lastTime=now;
      if(offset>=1){while(offset>=1&&playing){offset--;advance()}draw()}
    }
    requestAnimationFrame(tick);
  }
  $('manual').onclick=()=>{mode(true);init(false)};
  $('compare').onclick=()=>{mode(false);init(true)};
  $('play').onclick=control;
  $('reset').onclick=()=>init(!manual);
  $('timeline').oninput=()=>{frame=Number($('timeline').value);play(false);draw()};
  $('seed').onchange=()=>{seed=Number($('seed').value);init(!manual)};
  $('next').onclick=()=>{seed=choices[(choices.indexOf(seed)+1)%choices.length];init(!manual)};
  $('gen').onchange=()=>{gen=Number($('gen').value);init(true)};
  $('speed').onclick=()=>{speed=speed===1?2:speed===2 ? .5 : 1;$('speed').textContent=speed+'×'};
  function lift(){
    if(!manual)return;
    if(a.at(-1).status!=='flying')init(true);
    setHeld(true);if(!playing)play(true);
  }
  for(const id of ['lift','before']){
    const el=$(id);
    el.addEventListener('pointerdown',e=>{if(manual){e.preventDefault();el.setPointerCapture(e.pointerId);lift()}});
    el.addEventListener('lostpointercapture',()=>setHeld(false));
    el.addEventListener('pointerup',()=>setHeld(false));
    el.addEventListener('pointercancel',()=>setHeld(false));
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
    if(manual&&['Space','ArrowUp'].includes(e.code)){
      if(e.target.tagName==='BUTTON'&&e.target.id!=='lift'&&e.key===' '&&e.target.matches(':focus-visible')&&e.target.id!=='manual')return;
      e.preventDefault();if(!e.repeat)lift();
    }else if(!manual&&e.code==='Space'&&e.target.tagName!=='BUTTON'){
      e.preventDefault();if(!e.repeat)control()
    }
  });
  window.addEventListener('keyup',e=>{if(['Space','ArrowUp'].includes(e.code))setHeld(false)});
  window.addEventListener('blur',()=>setHeld(false));
  document.addEventListener('visibilitychange',()=>{lastTime=null;if(document.hidden&&manual)play(false)});
  $('loading').hidden=true;$('app').hidden=false;
  mode(false);
  const auto=!query.has('frame')&&query.get('paused')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  init(auto,Number(query.get('frame')));
  requestAnimationFrame(tick);
}
boot().catch(e=>{
  $('loading').hidden=false;$('app').hidden=true;
  $('loading').textContent='โหลดข้อมูลการฝึกไม่สำเร็จ เปิดโฟลเดอร์โครงการแล้วรัน node serve.mjs จากนั้นไปที่ http://127.0.0.1:4173';
  console.error(e);
});
