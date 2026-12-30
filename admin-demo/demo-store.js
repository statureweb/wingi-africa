import {groups} from './schema.js';
import {initial,validate,clone} from './content.js';
const KEY='wingi-stature-editor-demo-v1';
const init=()=>({id:0,action:'initial',actor:'STATURE',created_at:null,payload:clone(initial)});
function load(){
  const raw=localStorage.getItem(KEY);
  if(!raw)return {current:init(),published:init(),history:[]};
  try{return JSON.parse(raw);}catch{return {current:init(),published:init(),history:[]};}
}
export function demoState(){return load();}
export async function demoAPI(path,body){
  let s=load();
  if(path==='state')return {...s,groups,mode:'demo',account:'Démonstration'};
  if(path!=='save'||!['save','publish','restore'].includes(body?.action))throw Error('Action inconnue.');
  if(body.base!==s.current.id)throw Error('Le contenu a changé dans un autre onglet. Rechargez avant de réessayer.');
  let payload;
  if(body.action==='restore'){
    if(body.version===0)payload=clone(initial);else{
      const v=s.history.find(v=>v.id===body.version&&v.action!=='save');if(!v)throw Error('Version introuvable.');payload=validate(v.payload);
    }
  }else payload=validate(body.content);
  const rev={id:s.current.id+1,action:body.action,payload,actor:'Démonstration',created_at:new Date().toISOString()};
  s={current:rev,published:body.action==='save'?s.published:rev,history:[rev,...s.history].slice(0,20)};
  try{localStorage.setItem(KEY,JSON.stringify(s));}catch{throw Error('Le stockage local est indisponible ou saturé. Aucun changement n’a été validé.');}
  return {...s,groups,mode:'demo',account:'Démonstration'};
}
