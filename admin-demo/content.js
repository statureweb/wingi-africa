import {groups,fields,defaults} from './schema.js';
export const initial = {texts:defaults,news:[]};
export const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clone = x => JSON.parse(JSON.stringify(x));
export function validate(input) {
  if (!input || typeof input!=='object' || !input.texts || !Array.isArray(input.news) || input.news.length>25) throw Error('Contenu incorrect ou trop d’actualités.');
  const texts={};
  for (const f of fields) {
    const v=input.texts[f.id];
    if(typeof v!=='string'||!v.trim()||[...v.trim()].length>f.max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/u.test(v)) throw Error('Vérifiez : '+f.label+' (maximum '+f.max+' caractères).');
    texts[f.id]=v.trim();
  }
  const ids=new Set();
  const news=input.news.map(n=>{
    if(!n||typeof n.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(n.id)||ids.has(n.id))throw Error('Identifiant d’actualité invalide.');
    ids.add(n.id);
    const get=(key,max)=>{ const v=n[key]; if(typeof v!=='string'||!v.trim()||[...v.trim()].length>max) throw Error('Vérifiez le contenu de l’actualité : '+key); return v.trim();};
    const title=get('title',90), body=get('body',1200), date=get('date',10);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date) throw Error('Date d’actualité invalide.');
    return {id:n.id,title,body,date};
  });
  return {texts,news};
}
const dateLabel = date => new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
export function renderPage(html,content){
  return html.replace(/\{\{WINGI:([a-z0-9_]+)\}\}|\{\{WINGI_NEWS\}\}/g,(_,id)=> {
    if(id)return esc(content.texts[id]??defaults[id]??'');
    if(!content.news.length)return '';
    const cards=content.news.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(n=>'<article class="cms-news-card"><time datetime="'+esc(n.date)+'">'+esc(dateLabel(n.date))+'</time><h3>'+esc(n.title)+'</h3><p>'+esc(n.body)+'</p></article>').join('');
    return '<section class="shell cms-news" id="actualites" aria-labelledby="actualites-titre"><p class="eyebrow"><span aria-hidden="true"></span> Actualités</p><h2 id="actualites-titre">Les nouvelles de WINGI</h2><div class="cms-news-grid">'+cards+'</div></section>';
  });
}
