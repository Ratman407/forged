export function distance(a,b){
 const rad=Math.PI/180, dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;
 const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;
 return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function summarize(segments){
 let km=0,points=0,min=Infinity,max=-Infinity,previousTime=-Infinity;
 for(const seg of segments){
  let prev=null;
  for(const p of seg){
   if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)throw Error('Invalid coordinates in GPX.');
   if(prev)km+=distance(prev,p);
   prev=p;points++;
   if(Number.isFinite(p.time)){if(p.time<previousTime)throw Error('Track timestamps are out of order. Export one workout at a time.');previousTime=p.time;min=Math.min(min,p.time);max=Math.max(max,p.time);}
  }
 }
 if(points<2||km<.01||km>150)throw Error('Expected one workout between 0.01 and 150 km.');
 return {km:Math.round(km*1000)/1000,points,start:Number.isFinite(min)?min:null,end:Number.isFinite(max)?max:null,seconds:Number.isFinite(min)&&max>min?Math.round((max-min)/1000):null};
}
function routeSketch(segments){
 const points=segments.flat();const origin=points[0].lon;
 const x=p=>((p.lon-origin+540)%360-180)*Math.cos(points[0].lat*Math.PI/180), y=p=>p.lat;
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const p of points){minX=Math.min(minX,x(p));maxX=Math.max(maxX,x(p));minY=Math.min(minY,y(p));maxY=Math.max(maxY,y(p));}
 const scale=Math.min(280/Math.max(1e-9,maxX-minX),144/Math.max(1e-9,maxY-minY));
 const stride=Math.max(1,Math.ceil(points.length/350));
 return segments.filter(s=>s.length>1).slice(0,100).map(s=>s.filter((_,i)=>i===0||i===s.length-1||i%stride===0).map(p=>[Math.round(160+(x(p)-(minX+maxX)/2)*scale),Math.round(90-(y(p)-(minY+maxY)/2)*scale)]));
}
export async function parseGPX(text){
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Unsupported XML declarations.');
 const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.documentElement.localName!=='gpx'||doc.getElementsByTagNameNS('*','parsererror').length)throw Error('Choose a valid GPX track file.');
 const all=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
 const tracks=all(doc,'trk');
 if(tracks.length!==1)throw Error('Export exactly one recorded workout per GPX file.');
 const segs=all(tracks[0],'trkseg').map(seg=>all(seg,'trkpt').map(p=>{
  const la=p.getAttribute('lat'),lo=p.getAttribute('lon'),time=all(p,'time')[0]?.textContent;
  if(la===null||lo===null||!la.trim()||!lo.trim())throw Error('Missing track coordinates.');
  const ts=time?Date.parse(time):null;
  if(time&&!Number.isFinite(ts))throw Error('Invalid track timestamp.');
  return {lat:Number(la),lon:Number(lo),time:ts};
 })).filter(s=>s.length);
 const summary=summarize(segs);
 if(summary.start===null||summary.seconds===null)throw Error('The GPX needs recorded timestamps. Export the completed activity, not a planned route.');
 const canonical=JSON.stringify(segs.map(seg=>seg.map(p=>[p.lat,p.lon,p.time])));
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
 const fingerprint=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 const date=new Date(summary.start),pad=n=>String(n).padStart(2,'0');
 return {...summary,date:date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()),fingerprint,sketch:routeSketch(segs)};
}
