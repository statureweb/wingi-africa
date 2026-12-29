'use strict';
(() => {
 const player = document.querySelector('#wingi-player');
 const button = document.querySelector('#wingi-play');
 const note = document.querySelector('#wingi-video-status');
 if (!player || !button || !note) return;
 // Verified official WINGI channel: UCXwXBir9Hq51tAEb0Hh8UYg.
 // The uploads playlist is managed by YouTube; index 0 starts at its first item.
 const playlist = 'UUXwXBir9Hq51tAEb0Hh8UYg';
 button.addEventListener('click', () => {
   const frame = document.createElement('iframe');
   const url = new URL('https://www.youtube-nocookie.com/embed/videoseries');
   url.search = new URLSearchParams({listType:'playlist',list:playlist,index:'0',hl:'fr',rel:'0'});
   frame.src = url.href;
   frame.title = 'Dernières vidéos de la chaîne officielle WINGI Africa';
   frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
   frame.referrerPolicy = 'strict-origin-when-cross-origin';
   frame.allowFullscreen = true;
   player.replaceChildren(frame);
   note.textContent = 'Le lecteur officiel est chargé. Si aucune vidéo publique n’est encore disponible, retrouve la chaîne via le lien ci-dessous.';
   frame.focus();
 });
})();
