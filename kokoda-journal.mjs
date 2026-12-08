import {entries} from './kokoda-entries.mjs';
const escaped={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=(s)=>s.replace(/[&<>"']/g,c=>escaped[c]);
const link=(label,url)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
export const unlockedEntries=(km,active)=>active?entries.filter(e=>km>=e.unlock_km):[];
function chapter(e){
 const photo=e.photo;
 return '<div class="journal-content"><p class="journal-context">'+esc(e.historical_period)+' · '+esc(e.historical_location)+'</p>'+
 (photo?'<figure><img src="journal/'+esc(photo[0])+'" width="'+photo[1]+'" height="'+photo[2]+'" alt="'+esc(photo[3])+'" loading="lazy"><figcaption>'+esc(photo[3])+' '+link('Australian War Memorial · '+photo[4],photo[5])+' · Public domain</figcaption></figure>':'')+
 e.body.map(p=>'<p>'+esc(p)+'</p>').join('')+
 '<p class="journal-reflection"><strong>Reflect</strong> '+esc(e.reflection)+'</p>'+
 '<h4>Sources and further reading</h4><ul>'+e.sources.map(([name,url])=>'<li>'+link(name,url)+'</li>').join('')+'</ul></div>';
}
export function renderJournal(km,active){
 const unlocked=new Set(unlockedEntries(km,active));
 const next=entries.find(e=>!unlocked.has(e));
 return '<section class="section journal" aria-labelledby="journal-title"><div class="section-title"><h2 id="journal-title">Field journal</h2><span class="kicker">'+unlocked.size+' / '+entries.length+' unlocked</span></div>'+
 '<p class="fine">The history of Kokoda, one chapter at a time. Unlock distances are milestones, not locations on the track.</p>'+
 (next?'<p class="journal-next">'+(active?'Next entry at '+next.unlock_km+' km.':'Start Kokoda to open the first entry.')+'</p>':'')+
 '<ol class="journal-pages">'+entries.map(e=>{
  const label='<span class="journal-km">'+e.unlock_km+' km</span>';
  return '<li>'+(unlocked.has(e)?'<details><summary>'+label+'<span>'+esc(e.title)+'</span></summary>'+chapter(e)+'</details>':'<div class="journal-locked">'+label+'<span>'+esc(e.title)+'</span><small>Locked</small></div>')+'</li>';
 }).join('')+'</ol></section>';
}
