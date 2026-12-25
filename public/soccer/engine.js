/** Pure timeline helpers shared by the Canvas player and validation. */
export function position(keys,time){
 for(let i=1;i<keys.length;i++){
  if(time<=keys[i][0]){const a=keys[i-1],b=keys[i],u=Math.max(0,(time-a[0])/(b[0]-a[0]));return[a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]}
 }
 return keys.at(-1).slice(1);
}
/** The ball has its own baked track: it slows as it rolls and is touched ahead by a dribbler. */
export function ballPosition(tactic,time){return position(tactic.ball,time)}
/** Next playback time. The first frame can be stamped just before the click, so elapsed may be negative. */
export function advance(time,elapsed,speed,duration){return Math.min(duration,time+Math.max(0,Math.min(elapsed,.1))*speed)}
export function drawPitch(canvas,tactic,time,{lanes=true,thumbnail=false,width=canvas.clientWidth}={}){
 if(width<=0)return;
const w=width,h=thumbnail?105:Math.max(250,w*.52),pad=19,fw=w-2*pad,fh=h-32;
const dpr=Math.min(globalThis.devicePixelRatio||1,2);
canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.height=h+'px';
const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);
const team='#2275ef',opp='#f44850';
const X=x=>pad+x/100*fw,Y=y=>16+y/64*fh;
function path(points,stroke,width=1,dash=[]){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(X(p[0]),Y(p[1])):ctx.moveTo(X(p[0]),Y(p[1])));ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
ctx.fillStyle='#144e37';ctx.fillRect(0,0,w,h);
for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#1b6143':'#185a3e';ctx.fillRect(X(i*12.5),Y(0),fw/8,fh)}
ctx.strokeStyle='#d0e9d8';ctx.lineWidth=1.4;ctx.globalAlpha=.65;
ctx.strokeRect(X(0),Y(0),fw,fh);path([[50,0],[50,64]],'#d0e9d8',1.4);
ctx.beginPath();ctx.ellipse(X(50),Y(32),fw*.1,fh*10/64,0,0,Math.PI*2);ctx.stroke();
for(const x of [0,84])ctx.strokeRect(X(x),Y(15),fw*.16,fh*34/64);
for(const x of [-2,100])ctx.strokeRect(X(x),Y(25),fw*.02,fh*14/64);
ctx.globalAlpha=1;
ctx.fillStyle='#d0e9d8';ctx.beginPath();ctx.arc(X(50),Y(32),2,0,Math.PI*2);ctx.fill();
// Goal nets.
ctx.globalAlpha=.35;
for(const x of [-2,100]){for(let y=25;y<=39;y+=2)path([[x,y],[x+2,y]],'#d0e9d8',.6)}ctx.globalAlpha=1;
if(lanes&&!thumbnail){
 for(const trail of tactic.trails||[])if(time>=trail.start&&time<trail.end)path(trail.points,'#8fd7ff',1.5,[5,5]);
 for(const marking of tactic.markings??(tactic.marking?[tactic.marking]:[]))
 if(time>=marking.start&&time<marking.end)path([position(tactic.tracks[marking.defender].keys,time),position(tactic.tracks[marking.attacker].keys,time)],'#ffb282',2,[3,4]);
 const scan=tactic.scan;
 if(scan&&time>=scan.start&&time<scan.end){ctx.globalAlpha=.5;path([position(tactic.tracks[scan.from].keys,time),position(tactic.tracks[scan.to].keys,time)],'#fff4b0',1,[2,5]);ctx.globalAlpha=1}
}
for(const p of tactic.passes)if(!thumbnail&&time>=p.s&&time<=p.e+.2)path([p.a,p.b],'#ffdc42',2.5);
const radius=thumbnail?3.5:w<480?9:12;
ctx.font=`600 ${w<480?10:11}px system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
// Opponents first, so our labels stay readable when players are close.
for(const tr of [...tactic.tracks].sort((a,b)=>b.team-a.team)){const p=position(tr.keys,time),x=X(p[0]),y=Y(p[1]);
ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
ctx.fillStyle=tr.name==='GK'?(tr.team?'#ff861d':'#f5c600'):(tr.team?opp:team);ctx.fill();ctx.strokeStyle='#f5fff8';ctx.lineWidth=1.6;ctx.stroke();
ctx.fillStyle=tr.name==='GK'&&!tr.team?'#142b22':'#fff';if(!thumbnail)ctx.fillText(tr.name,x,y+.3);
}
// Draw a soccer ball with polygon panels instead of relying on an emoji font.
if(thumbnail)return;
const b=ballPosition(tactic,time),bx=X(b[0]),by=Y(b[1]),r=w<480?6:7;
ctx.save();ctx.translate(bx,by);ctx.rotate((b[0]+b[1])*.8);
ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#17202a';ctx.lineWidth=1;ctx.stroke();ctx.clip();
function pent(cx,cy,rad){ctx.beginPath();for(let i=0;i<5;i++){let a=-Math.PI/2+i*Math.PI*2/5;let x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle='#17202a';ctx.fill()}
pent(0,0,2.8);for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5;ctx.beginPath();ctx.moveTo(Math.cos(a)*2.8,Math.sin(a)*2.8);ctx.lineTo(Math.cos(a)*7,Math.sin(a)*7);ctx.stroke();pent(Math.cos(a)*7,Math.sin(a)*7,2.5)}ctx.restore();
}
