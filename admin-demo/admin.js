'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let model,content,selected='hero',busy=false;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const dirty=()=>model&&!same(content,model.current.payload);
const draftPending=()=>model&&!same(model.current.payload,model.published.payload);
const fmt=s=>s?new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(s)):'Version initiale';
function notify(msg,error=false){$('notice').textContent=msg;$('notice').classList.toggle('error',error);}
import {demoAPI} from './demo-store.js';
const api=demoAPI;
function setModel(m){model=m;content=structuredClone(m.current.payload);$('mode').textContent='Démo interactive · STATURE';$('logout').hidden=true;$('published').textContent='Publication : '+fmt(m.published.created_at);render();}
function makeButton(label,cls,fn){const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
function nav(){const entries=[...model.groups,{id:'news',title:'Actualités'},{id:'history',title:'Historique'}];$('side').replaceChildren(...entries.map(g=>{const b=makeButton(g.title,selected===g.id?'active':'',()=>{selected=g.id;render()});if(selected===g.id)b.setAttribute('aria-current','page');return b;}));}
function field(label,value,max,update,area=false,type='text'){
  const box=el('div','field');const id='input-'+crypto.randomUUID();const lab=el('label','',label);lab.htmlFor=id;const input=el(area?'textarea':'input');input.id=id;if(!area)input.type=type;input.value=value;input.required=true;if(type!=='date')input.maxLength=max;const count=el('small','',type==='date'?'':([...value].length+'/'+max+' caractères'));input.addEventListener('input',()=>{update(input.value);if(type!=='date') count.textContent=[...input.value].length+'/'+max+' caractères';refresh();});box.append(lab,input,count);return box;
}
function titles(type,title,desc,count=''){$('sectionType').textContent=type;$('sectionTitle').textContent=title;$('sectionDescription').textContent=desc;$('fieldCount').textContent=count;$('fieldCount').hidden=!count;}
function render(){
  nav();const area=$('editor');area.replaceChildren();const g=model.groups.find(g=>g.id===selected);
  if(g){titles('TEXTES DU SITE',g.title,g.description,g.fields.length+' champs');for(const f of g.fields)area.append(field(f.label,content.texts[f.id],f.max,v=>content.texts[f.id]=v,f.max>100));}
  if(selected==='news'){
    titles('NOUVEAUX CONTENUS','Actualités','Ajoutez des annonces ou des nouvelles. La section reste masquée tant qu’aucune actualité n’est publiée.',content.news.length+'/25');
    if(!content.news.length)area.append(el('div','empty','Aucune actualité. Créez la première lorsque vous aurez du contenu à annoncer.'));
    for(const [i,n] of content.news.entries()){
      const card=el('article','news-card');const head=el('div','news-head');head.append(el('h3','',n.title||'Actualité '+(i+1)),makeButton('Supprimer','danger',async()=>{if(await confirmAction('Supprimer cette actualité ?','La suppression ne sera visible sur le site qu’après publication.','Supprimer')){content.news.splice(i,1);render();}}));
      card.append(head,field('Titre',n.title,90,v=>n.title=v),field('Date',n.date,10,v=>n.date=v,false,'date'),field('Texte',n.body,1200,v=>n.body=v,true));area.append(card);
    }
    const add=makeButton('Ajouter une actualité','outline',()=>{content.news.push({id:crypto.randomUUID(),title:'',date:new Date().toISOString().slice(0,10),body:''});render();area.lastElementChild?.previousElementSibling?.querySelector('input')?.focus()});add.disabled=content.news.length>=25;area.append(add);
  }
  if(selected==='history'){
    titles('HISTORIQUE','Versions précédentes','Chaque sauvegarde et publication crée une version. Vous pouvez rétablir une ancienne publication.');
    const rows=[...model.history,{id:0,action:'initial',actor:'STATURE',created_at:null}];
    for(const v of rows){
      const row=el('div','history-row');const desc=el('p','');desc.append(el('strong','',({save:'Brouillon',publish:'Publication',restore:'Restauration',initial:'Version de départ'}[v.action]||v.action)+' · '+(v.id===0?'Initiale':'V'+v.id)),el('small','',fmt(v.created_at)+' · '+v.actor));row.append(desc);
      if(v.action!=='save'&&v.id!==model.published.id)row.append(makeButton('Restaurer','outline',async()=>{if(await confirmAction('Rétablir cette publication ?', 'Cette action remplace la publication et le brouillon actuels. Une nouvelle version est conservée dans l’historique.','Restaurer'))await commit('restore',v.id);}));
      else if(v.id===model.published.id)row.append(el('span','pill','Démo publiée'));area.append(row);
    }
  }
  refresh();
}
function refresh(){
  const d=dirty(),p=draftPending();$('status').textContent=d?'Saisie non enregistrée':p?'Brouillon enregistré':'À jour';
  $('saveState').textContent=d?'Modifications non enregistrées':p?'Brouillon en attente':'Aucun changement';
  $('saveTime').textContent=d?'Enregistrez pour conserver vos changements.':p?'Brouillon de démonstration non publié.':'Les modifications restent dans ce navigateur.';
  $('save').disabled=busy||!d;$('publish').disabled=busy||(!d&&!p);$('discard').disabled=busy||!d;$('previewMain').disabled=busy;$('previewYT').disabled=busy;
}
function confirmAction(title,body,label){const dialog=$('confirm');$('confirmTitle').textContent=title;$('confirmText').textContent=body;$('confirmBtn').textContent=label;dialog.returnValue='cancel';dialog.showModal();return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='yes'),{once:true}));}
async function commit(action,version){
  if(busy)return false;busy=true;refresh();notify('Enregistrement en cours…');
  try{const m=await api('save',{action,base:model.current.id,content,version});setModel(m);notify(action==='save'?'Brouillon enregistré dans ce navigateur. Aucun changement du site réel.':action==='restore'?'Version restaurée dans la démonstration.':'Publication de démonstration enregistrée. Consultez les deux aperçus.');return true;}
  catch(e){notify(e.message,true);return false;}
  finally{busy=false;refresh();}
}
async function preview(path){if(dirty()){notify('Enregistrez d’abord le brouillon, puis ouvrez l’aperçu.',true);return;}window.open('preview.html?mode=draft'+(path?'&variant=youtube':''),'_blank','noopener');}
$('save').addEventListener('click',()=>commit('save'));
$('publish').addEventListener('click',async()=>{if(await confirmAction('Publier les modifications ?','Cette publication est simulée dans votre navigateur. Les sites GitHub et WINGI restent inchangés.','Publier'))await commit('publish');});
$('discard').addEventListener('click',async()=>{if(await confirmAction('Annuler cette saisie ?','Le dernier brouillon enregistré reste disponible.','Annuler la saisie')){content=structuredClone(model.current.payload);render();notify('Saisie annulée.');}});
$('previewMain').addEventListener('click',()=>preview(''));
$('previewYT').addEventListener('click',()=>preview('avec-youtube/'));
$('showHistory').addEventListener('click',()=>{selected='history';render();});
$('logout').addEventListener('click',async()=>{try{await fetch('/admin/logout',{method:'POST',headers:{'Content-Type':'application/json','X-WINGI-Editor':'1'},body:'{}'});location.reload();}catch{notify('Déconnexion non confirmée. Réessayez.',true);}});
window.addEventListener('storage',e=>{if(e.key==='wingi-stature-editor-demo-v1'&&!dirty())api('state').then(setModel);});
window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
api('state').then(m=>{setModel(m);notify('Mode démonstration : essayez les textes et actualités. Les modifications sont sauvegardées dans ce navigateur uniquement ; le site réel ne change pas.');}).catch(e=>notify(e.message,true));
