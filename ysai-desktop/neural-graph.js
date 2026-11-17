'use strict';
// A real-data graph renderer inspired by knowledge-vault maps and restrained
// Jarvis HUD motion. Pure Canvas, no CDNs, no hidden background processes.
// It shows links only for actual workspace -> resource relationships.
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const instances = [];
  const COLOR = { center: '#d8eefe', brain: '#48c5ff', agent: '#ffd08a', source: '#82b0ff' };
  function fit(canvas) {
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
    const width = Math.max(220, canvas.clientWidth);
    const height = Math.max(200, canvas.clientHeight);
    if (canvas.width !== Math.round(width*dpr) || canvas.height !== Math.round(height*dpr)) {
      canvas.width = Math.round(width*dpr);
      canvas.height = Math.round(height*dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {ctx,width,height};
  }
  function graphNodes(data) {
    const out = [{id:'yui',kind:'center',label:'YUI'}];
    const groups = [
      ['brain',data?.brains || []],
      ['agent',data?.agents || []],
      ['source',data?.knowledge || []]
    ];
    for (const [kind,items] of groups) {
      for (const item of items.slice(0, kind === 'source' ? 18 : 14)) {
        out.push({id:kind+':'+item.id,kind,label:String(item.name || item.title || kind).slice(0,19),parent:item.brain_id ? 'brain:'+item.brain_id : 'yui'});
      }
    }
    return out;
  }
  function make(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return null;
    let nodes = graphNodes({}), links = [], last = 0, raf = 0, angle = 0, lastHit = [];
    let running = false;
    const click = e => {
      const box = canvas.getBoundingClientRect();
      const px = e.clientX-box.left, py=e.clientY-box.top;
      const hit = [...lastHit].reverse().find(n => Math.hypot(n.x-px,n.y-py) < n.radius+10);
      if (hit) {
        window.dispatchEvent(new CustomEvent('ysai:graph-select',{detail:{id:hit.node.id,label:hit.node.label,kind:hit.node.kind}}));
      }
    };
    canvas.addEventListener('click',click);
    function frame(now) {
      if (!running) return;
      raf = window.requestAnimationFrame(frame);
      if (now-last < 33 && !reduceMotion.matches) return;
      if (document.hidden || canvas.offsetParent === null) return;
      const elapsed = Math.min((now-last)/1000 || .033,.1);last=now;
      if (!reduceMotion.matches) angle+=elapsed*.12;
      const {ctx,width:w,height:h}=fit(canvas);
      ctx.clearRect(0,0,w,h);
      const cx=w/2,cy=h/2;
      const radius = Math.min(w*.37,h*.36);
      const n = Math.max(1,nodes.length-1);
      const coords=nodes.map((node,i)=>{
        if(i===0)return {node,x:cx,y:cy,radius:39};
        const th=(i-1)/n*Math.PI*2-Math.PI/2+angle;
        const band=1+(i%3)*.09;
        return {node,x:cx+Math.cos(th)*radius*band,y:cy+Math.sin(th)*radius*.78*band,radius:node.kind==='brain'?24:node.kind==='agent'?19:14};
      });
      for (let j=0;j<3;j++){
        ctx.save();ctx.translate(cx,cy);ctx.rotate(angle*(j%2? -1:1)*(.8+j*.3));
        ctx.strokeStyle=j===1?'#ffb84c37':'#1aa6ff27';ctx.lineWidth=.8;
        ctx.setLineDash(j===2?[6,9]:[]);
        ctx.beginPath();ctx.ellipse(0,0,radius*(.55+j*.24),radius*(.39+j*.19),-.15,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      const byId = new Map(coords.map(c=>[c.node.id,c]));
      for (const target of coords.slice(1)) {
        const parent=byId.get(target.node.parent)||coords[0];
        const g=ctx.createLinearGradient(parent.x,parent.y,target.x,target.y);
        g.addColorStop(0,'#14b7ff8a');g.addColorStop(1,target.node.kind==='agent'?'#ffac5577':'#217dc777');
        ctx.strokeStyle=g;ctx.lineWidth=1.3;
        ctx.beginPath();ctx.moveTo(parent.x,parent.y);ctx.lineTo(target.x,target.y);ctx.stroke();
      }
      // Gold edges are stored backlinks, not inferred correlations.
      for (const link of links.slice(0,100)) {
        const from=byId.get('source:'+link.from_id);
        const to=byId.get('source:'+link.to_id);
        if(!from||!to)continue;
        ctx.save();ctx.strokeStyle='#ffc16baf';ctx.lineWidth=2;
        ctx.setLineDash([3,3]);
        ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
        ctx.restore();
      }
      lastHit=coords;
      for(const item of coords) {
        const {node,x,y,radius:r}=item;
        const color=COLOR[node.kind]||COLOR.source;
        ctx.save();ctx.shadowColor=color;ctx.shadowBlur=node.kind==='center'?35:15;
        const gradient=ctx.createRadialGradient(x-r*.3,y-r*.3,2,x,y,r);
        gradient.addColorStop(0,node.kind==='center'?'#246ab7':'#123953');gradient.addColorStop(1,'#07152a');
        ctx.fillStyle=gradient;ctx.strokeStyle=color;ctx.lineWidth=node.kind==='center'?2:1.3;
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.shadowBlur=0;ctx.font=(node.kind==='center'?'bold 15':'11')+'px Segoe UI, sans-serif';
        ctx.fillStyle='#dcecff';ctx.textAlign='center';ctx.textBaseline='middle';
        if(node.kind==='center')ctx.fillText('YUI',x,y);
        else {
          ctx.font='11px Segoe UI, sans-serif';
          ctx.fillText(node.kind==='brain'?'◈':node.kind==='agent'?'◇':'▥',x,y);
          ctx.textBaseline='top';ctx.fillStyle='#afc7e5';ctx.fillText(node.label,x,y+r+8);
        }
        ctx.restore();
      }
      if(nodes.length===1){
        ctx.fillStyle='#85a8c7';ctx.textAlign='center';ctx.font='12px Segoe UI';
        ctx.fillText('Create or load workspace resources to expand the neural graph',cx,h-20);
      }
    }
    function start(){if(running)return;running=true;raf=requestAnimationFrame(frame);}
    function stop(){running=false;cancelAnimationFrame(raf);}
    start();
    return {setData(data){nodes=graphNodes(data);links=data?.links||[];last=0;},stop,start};
  }
  window.YSAIGraph={init(){if(instances.length)return;for(const id of ['brainCanvas','deepBrainCanvas']){const instance=make(id);if(instance)instances.push(instance);}},setData(data){for(const instance of instances)instance.setData(data);}};
})();
