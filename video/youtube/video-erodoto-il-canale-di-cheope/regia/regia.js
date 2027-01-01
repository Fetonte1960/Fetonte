'use strict';
const frame=document.getElementById('model'),still=document.getElementById('still'),notice=document.getElementById('notice'),status=document.getElementById('status'),next=document.getElementById('next'),back=document.getElementById('back'),modelBtn=document.getElementById('modelBtn'),sub=document.getElementById('sub'),zero=document.getElementById('zero'),pano=document.getElementById('pano');
// La regia mantiene una sola istanza del viewer originale nello stesso dominio.
// La modalità 3D è manuale: barra spaziatrice e zoom non cambiano la scena.
const images=[{src:'erodoto-124.svg',alt:'Erodoto, Storie II 124,4: vani sotterranei e canale dal Nilo',title:'Erodoto · il canale dal Nilo'},{src:'../../video-atlantide-nel-sahara-collasso-lago-tritonide/locandina.jpg',alt:'Locandina originale del video Atlantide nel Sahara, il collasso del lago Tritonide',title:'Riferimento · Atlantide nel Sahara, il collasso del lago Tritonide'},{src:'cava-wadi-cunicolo.jpg',alt:'Mappa illustrativa di Giza: cava, Wadi centrale, camera sotterranea e cunicolo cieco in sezione, raccordo rettilineo ipotetico',title:'Cava e Wadi centrale · il cunicolo cieco'},{src:'sezione-erodoto-nilo.svg',alt:'Sezione tecnica: cava, wadi, quota ipotetica del Nilo, camera sotterranea e tratto mancante',title:'Il canale di Cheope · sezione di studio'}];
let scene=-1,ready=false,interval=null;sub.disabled=true;zero.disabled=true;pano.disabled=true;
function prepareModel(){
 try {
  const d=frame.contentDocument,s=d?.getElementById('status');
  if(s?.dataset.ready!=='true')return false;
  const overview=d.getElementById('overview'),main=d.querySelector('main');
  if(!overview||!main)return false;
  // Solo in questo iframe, gli strumenti originali restano disponibili alle chiamate DOM ma non visibili.
  if(!d.getElementById('erodotoCompact')){const st=d.createElement('style');st.id='erodotoCompact';st.textContent='main.presentation.overview{grid-template-rows:minmax(0,1fr)!important}#overviewBar,main>header,main>footer{display:none!important}';d.head.append(st);}
  if(!main.classList.contains('overview'))overview.click();
  ready=main.classList.contains('overview');
  if(ready){frame.classList.remove('pending');sub.disabled=false;zero.disabled=false;pano.disabled=false;notice.hidden=true;frame.contentWindow.addEventListener('keydown',handleKey,true);return true;}
 }catch(e){notice.textContent='Apri il modello dal sito Fetonte.it; integrazione non disponibile.';console.error(e);}
 return false;
}
function awaitModel(){
 ready=false;frame.classList.add('pending');sub.disabled=true;zero.disabled=true;pano.disabled=true;
 if(interval)clearInterval(interval);
 if(prepareModel())return;
 interval=setInterval(()=>{if(prepareModel()){clearInterval(interval);interval=null;}else{
  const s=frame.contentDocument?.getElementById('status');
  if(s?.textContent?.startsWith('Errore:')){notice.textContent=s.textContent;clearInterval(interval);interval=null;}
 }},150);
}
frame.addEventListener('load',awaitModel);
function setScene(i){
 scene=Math.max(-1,Math.min(i,images.length-1));
 const isModel=scene===-1;
 frame.classList.toggle('inactive',!isModel);
 frame.setAttribute('aria-hidden',String(!isModel));
 frame.tabIndex=isModel?0:-1;
 still.classList.toggle('active',!isModel);
 document.querySelector('main').classList.toggle('stills',!isModel);
 document.getElementById('bar').hidden=!isModel;
 // Non ricaricare il viewer quando si cambia scena: conserva la vista manuale.
 if(isModel){
  if(ready&&!frame.contentDocument.querySelector('main').classList.contains('overview'))prepareModel();
  notice.hidden=ready;next.textContent='Proseguimento ›';status.textContent='Vista 3D libera';status.hidden=true;sub.hidden=false;zero.hidden=false;back.hidden=true;modelBtn.hidden=true;
 }else{
  notice.hidden=true;sub.hidden=true;zero.hidden=true;status.hidden=false;still.src=images[scene].src;still.alt=images[scene].alt;
  next.textContent=scene===images.length-1?'Fine sequenza ›':'Immagine successiva ›';
  next.disabled=scene===images.length-1;status.textContent=(scene+1)+' / '+images.length+' · '+images[scene].title;
  back.hidden=false;modelBtn.hidden=false;still.tabIndex=0;still.focus({preventScroll:true});
 }
 if(isModel)next.disabled=false;
}
function handleKey(e){if(e.repeat)return;if(scene<0){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setTimeout(()=>{if(ready)prepareModel();},0);}return;} // nel modello solo il pulsante esplicito avanza
 if(e.code==='Space'||e.key==='ArrowRight'){e.preventDefault();e.stopImmediatePropagation();if(scene<images.length-1)setScene(scene+1);}
 else if(e.key==='ArrowLeft'||e.key==='Backspace'){e.preventDefault();e.stopImmediatePropagation();setScene(scene-1);}
 else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();setScene(-1);}
}
pano.onclick=()=>{setScene(-1);if(!ready)return;prepareModel();frame.contentDocument.querySelector('#overviewBar [data-overview="home"]')?.click();};
sub.onclick=()=>{if(!ready)return;prepareModel();frame.contentDocument.querySelector('#overviewBar [data-overview="subterranean"]')?.click();};
zero.onclick=()=>{if(!ready)return;prepareModel();frame.contentDocument.querySelector('#overviewBar [data-overview="zero"]')?.click();frame.contentDocument.querySelector('canvas')?.focus({preventScroll:true});};
next.onclick=()=>{if(scene<images.length-1)setScene(scene+1);};back.onclick=()=>setScene(scene-1);modelBtn.onclick=()=>setScene(-1);
window.addEventListener('keydown',handleKey,true);
setScene(-1);
awaitModel();
