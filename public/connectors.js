const clearance = 16;
const bendCost = 24;
const directions = [
  [0,-1], [1,0], [0,1], [-1,0]
];

function ports({x,y,width,height}) {
  const anchors = connectorAnchors({x,y,width,height});
  return anchors.map(([x,y],index)=>{
    const [dx,dy] = directions[index];
    return { point:[x,y], elbow:[x+dx*clearance,y+dy*clearance] };
  });
}
function same([ax,ay],[bx,by]) { return ax===bx && ay===by; }
function distance([ax,ay],[bx,by]) { return Math.abs(ax-bx)+Math.abs(ay-by); }

function simplified(points) {
  const result = [];
  for (const point of points) {
    if (result.length && same(result.at(-1),point)) continue;
    if (result.length>=2) {
      const first=result.at(-2), middle=result.at(-1);
      const vertical=first[0]===middle[0]&&middle[0]===point[0];
      const horizontal=first[1]===middle[1]&&middle[1]===point[1];
      if (vertical||horizontal) {
        if (distance(first,point)<distance(first,middle)+distance(middle,point)) return null;
        result.pop();
      }
    }
    result.push(point);
  }
  return result.length>=2 ? result : null;
}

function crosses([ax,ay],[bx,by],box) {
  if (ax===bx) return ax>box.x && ax<box.x+box.width &&
    Math.max(ay,by)>box.y && Math.min(ay,by)<box.y+box.height;
  return ay>box.y && ay<box.y+box.height &&
    Math.max(ax,bx)>box.x && Math.min(ax,bx)<box.x+box.width;
}

export function connectorRoute(source,target,otherCards=[]) {
  const left=Math.min(source.x,target.x)-clearance;
  const right=Math.max(source.x+source.width,target.x+target.width)+clearance;
  const top=Math.min(source.y,target.y)-clearance;
  const bottom=Math.max(source.y+source.height,target.y+target.height)+clearance;
  const contains=(box,card)=>box.x<=card.x&&box.y<=card.y&&box.x+box.width>=card.x+card.width&&box.y+box.height>=card.y+card.height;
  const obstacles=otherCards.filter(box=>box.x<right&&box.x+box.width>left&&box.y<bottom&&box.y+box.height>top&&
    !contains(box,source)&&!contains(box,target));
  const crossesCard=(a,b)=>crosses(a,b,source)||crosses(a,b,target)||obstacles.some(box=>crosses(a,b,box));
  const bypassX=obstacles.flatMap(box=>[box.x-clearance,box.x+box.width+clearance]);
  const bypassY=obstacles.flatMap(box=>[box.y-clearance,box.y+box.height+clearance]);
  let best=null, bestCost=Infinity;

  for (const start of ports(source)) for (const end of ports(target)) {
    const [sx,sy]=start.elbow, [tx,ty]=end.elbow;
    const straightLength=distance(start.point,end.point);
    const aligned=start.point[0]===end.point[0]||start.point[1]===end.point[1];
    if (aligned && straightLength>0 && straightLength<bestCost &&
      (start.elbow[0]-start.point[0])*(end.point[0]-start.point[0])+(start.elbow[1]-start.point[1])*(end.point[1]-start.point[1])>0 &&
      (end.elbow[0]-end.point[0])*(start.point[0]-end.point[0])+(end.elbow[1]-end.point[1])*(start.point[1]-end.point[1])>0 &&
      !crossesCard(start.point,end.point)) {
      bestCost=straightLength;
      best=[start.point,end.point];
    }
    const paths=[[[tx,sy]],[[sx,ty]]];
    for (const x of [sx,tx,(sx+tx)/2,left,right,...bypassX]) paths.push([[x,sy],[x,ty]]);
    for (const y of [sy,ty,(sy+ty)/2,top,bottom,...bypassY]) paths.push([[sx,y],[tx,y]]);
    for (const x of [left,right]) for (const y of [top,bottom]) {
      paths.push([[x,sy],[x,y],[tx,y]],[[sx,y],[x,y],[x,ty]]);
    }

    for (const corners of paths) {
      const points=simplified([start.point,start.elbow,...corners,end.elbow,end.point]);
      if (!points) continue;
      let cost=(points.length-2)*bendCost;
      for(let index=1;index<points.length;index++){
        const a=points[index-1],b=points[index];
        cost+=distance(a,b);
        // Keep the route outside both cards whenever their geometry permits it.
        if (crossesCard(a,b)) cost+=1e6;
      }
      if(cost<bestCost){bestCost=cost;best=points;}
    }
  }

  return best;
}

export function connectorAnchors({x,y,width,height}) {
  return [[x+width/2,y,'oben'],[x+width,y+height/2,'rechts'],[x+width/2,y+height,'unten'],[x,y+height/2,'links']];
}

export const connectorPath = points => points.map(([x,y],index)=>(index?'L':'M')+x+' '+y).join(' ');

export function connectorPreview(box,point) {
  const anchors=connectorAnchors(box);
  const end=[point.x,point.y];
  const [x,y,side]=anchors.reduce((best,anchor)=>distance(anchor,end)<distance(best,end)?anchor:best);
  return side==='links'||side==='rechts'? `M${x} ${y} H${end[0]} V${end[1]}` : `M${x} ${y} V${end[1]} H${end[0]}`;
}
