import {demoState} from './demo-store.js';
import {templates} from './templates.js';
import {renderPage,esc} from './content.js';
const params=new URLSearchParams(location.search),draft=params.get('mode')==='draft',variant=params.get('variant')==='youtube',video=params.get('page')==='video'&&variant;
const s=demoState(),rev=draft?s.current:s.published;
document.getElementById('label').textContent=(draft?'Brouillon':'Publication de démonstration')+' · '+(variant?'Version YouTube':'Version principale');
const scope=variant?'../avec-youtube/':'../';
const base=new URL(scope,location.href).href;
const news=new URL('cms-news.css',location.href).href;
try {
  let html=renderPage(templates[video?'masterclasses':variant?'youtube':'main'],rev.payload);
  html=html.replace('<head>','<head><base href="'+esc(base)+'">').replace('href="cms-news.css"','href="'+esc(news)+'"');
  if(variant&&!video) html=html.replaceAll('href="masterclasses.html"','href="'+esc(new URL('preview.html?mode='+(draft?'draft':'published')+'&variant=youtube&page=video',location.href).href)+'"');
  if(video) html=html.replaceAll('href="./"','href="'+esc(new URL('preview.html?mode='+(draft?'draft':'published')+'&variant=youtube',location.href).href)+'"');
  document.getElementById('page').srcdoc=html;
  document.getElementById('status').textContent=rev.id===0?'Contenu initial':'Version de démonstration '+rev.id;
} catch(e) {document.getElementById('status').textContent=e.message;}
