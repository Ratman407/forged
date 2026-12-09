import {entries} from './kokoda-entries.mjs';
import {letters} from './kokoda-letters.mjs?v=1';
const letterByKm=new Map(letters.map(l=>[l.km,l]));
const escaped={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=(s)=>s.replace(/[&<>"']/g,c=>escaped[c]);
const link=(label,url)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
export const unlockedEntries=(km,active)=>active?entries.filter(e=>km>=e.unlock_km):[];
function letter(e){
 const l=letterByKm.get(e.unlock_km);
 if(!l)return '';
 return '<article class="field-letter"><div class="letter-meta"><span>LETTERS FROM THE FRONT</span><span>LETTER '+String(letters.indexOf(l)+1).padStart(2,'0')+'</span></div>'+
 '<p class="letter-date">'+esc(l.date)+'</p><p class="letter-from">'+esc(l.from)+'</p><p>'+esc(l.salutation)+'</p>'+
 l.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'<p class="letter-signature">'+esc(l.signature)+'</p>'+
 '<p class="letter-fiction">Original fictional correspondence inspired by documented history. Not an archival letter or a real soldier’s record.</p></article>';
}
function chapter(e){
 const photo=e.photo;
 return '<div class="journal-content">'+letter(e)+'<h3 class="history-heading">The history behind the letter: '+esc(e.title)+'</h3><p class="journal-context">'+esc(e.historical_period)+' · '+esc(e.historical_location)+'</p>'+
 (photo?'<figure><img src="journal/'+esc(photo[0])+'" width="'+photo[1]+'" height="'+photo[2]+'" alt="'+esc(photo[3])+'" loading="lazy"><figcaption>'+esc(photo[3])+' '+link('Australian War Memorial · '+photo[4],photo[5])+' · Public domain</figcaption></figure>':'')+
 e.body.map(p=>'<p>'+esc(p)+'</p>').join('')+
 '<p class="journal-reflection"><strong>Reflect</strong> '+esc(e.reflection)+'</p>'+
 '<h4>Sources and further reading</h4><ul>'+e.sources.map(([name,url])=>'<li>'+link(name,url)+'</li>').join('')+'</ul></div>';
}
export function renderJournal(km,active){
 const unlocked=new Set(unlockedEntries(km,active));
 const next=entries.find(e=>!unlocked.has(e));
 return '<section class="section journal" aria-labelledby="journal-title"><div class="section-title"><h2 id="journal-title">Letters from the Front</h2><span class="kicker">'+unlocked.size+' / '+entries.length+' unlocked</span></div>'+
 '<p class="fine">Follow a fictional soldier’s correspondence, paired with sourced history and archival photographs. Future letters stay sealed until earned. Unlock distances are milestones, not historical locations.</p>'+
 (next?'<p class="journal-next">'+(active?'Next letter at '+next.unlock_km+' km.':'Start Kokoda to open the first letter.')+'</p>':'')+
 '<ol class="journal-pages">'+entries.map(e=>{
  const label='<span class="journal-km">'+e.unlock_km+' km</span>';
  return '<li>'+(unlocked.has(e)?'<details><summary>'+label+'<span>Letter '+String(entries.indexOf(e)+1).padStart(2,'0')+'</span></summary>'+chapter(e)+'</details>':'<div class="journal-locked">'+label+'<span>Sealed letter '+String(entries.indexOf(e)+1).padStart(2,'0')+'</span><small>Locked</small></div>')+'</li>';
 }).join('')+'</ol></section>';
}
