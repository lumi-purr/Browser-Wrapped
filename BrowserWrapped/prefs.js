'use strict';
function loadSetting(key,fallback){
  if(demo||!installed)return fallback;
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function storeSetting(key,value){
  if(demo||!installed)return true;
  try{
    if(value==null||Array.isArray(value)&&!value.length)localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
    return true;
  }catch{return false}
}
const themes={
  classic:['#caff54','#baa2ff','#ff987a','#7cdbe8','#ff9dce'],
  lagoon:['#75f1d5','#90beff','#f7e78a','#f8a9c6','#a0dbff'],
  peach:['#ffad84','#ffbcdf','#f2ee8a','#b5b8ff','#afefde'],
  mono:['#fcfcfb','#cacace','#a7a7ae','#909097','#787881']
};
const defaults={name:'',background:'',theme:'classic',card:'classic',transition:'slide',intensity:'playful',guess:false};
const prefs=globalThis.WrappedPrefs={...defaults,colors:palette};
function activatePreferences(p){
  Object.assign(prefs,p);
  if(!Object.hasOwn(themes,prefs.theme))prefs.theme='classic';
  palette.splice(0,5,...themes[prefs.theme]);
  prefs.colors=palette;
  const el=document.documentElement;
  el.style.setProperty('--mint',palette[0]);el.style.setProperty('--lilac',palette[1]);
  el.dataset.theme=prefs.theme;
  $('hero').src=themeArt(prefs.theme);
}
function bootPreferences(){
  const p=loadSetting('bw-looks',{}),ignore=loadSetting('bw-excluded',[]);
  const safe={...defaults};
  if(typeof p.name==='string')safe.name=p.name.trim().slice(0,28);
  if(typeof p.background==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.background))safe.background=p.background;
  for(const prop of ['theme','card','intensity','transition','guess'])if(typeof p[prop]===typeof defaults[prop])safe[prop]=p[prop];
  activatePreferences(safe);
  excluded=Array.isArray(ignore)?ignore.filter(s=>typeof s==='string'):[];
  view=prefs.guess?'guess':'overview';
  Privacy.init();Predictions.reset();
  globalThis.Awards?.reset();
}
function themeArt(t){
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent($('sticker').innerHTML.replaceAll('#d0ff4d',themes[t][0]));
}
(()=>{
  const dialog=$('settings');
  let image='',theme='classic',ticket=0;
  const name=$('nickname');
  function preview(){
    const colors=themes[theme];
    $('look').style.backgroundColor=colors[1];
    $('lookImg').src=themeArt(theme);
    $('photoLayer').style.backgroundImage=image?'url("'+image+'")':'none';
    $('resetPic').hidden=!image;
    $('lookCaption').querySelector('span').textContent=name.value.trim()||'Browser Wrapped';
    $('lookCaption').querySelector('strong').textContent=(current?periodShort(current):'Your month')+' Wrapped';
    for(const b of $('swatches').children)b.setAttribute('aria-pressed',String(theme===b.dataset.theme));
  }
  for(const [key,colors] of Object.entries(themes)){
    const b=make('button','swatch');b.type='button';b.dataset.theme=key;
    const dots=make('span');
    for(const tone of colors.slice(0,3)){
      const d=make('i');d.style.background=tone;dots.append(d);
    }
    b.append(dots,document.createTextNode(key[0].toUpperCase()+key.slice(1)));
    b.onclick=()=>{theme=key;preview()};
    $('swatches').append(b);
  }
  function fill(p){
    ++ticket;
    $('prefStatus').textContent='';$('applyPrefs').disabled=false;
    theme=p.theme;image=p.background;
    name.value=p.name;$('cardKind').value=p.card;
    $('intensity').value=p.intensity;
    $('transition').value=p.transition;
    $('noSpoilers').checked=p.guess;
    $('photo').value='';
    preview();
  }
  name.oninput=preview;
  $('tune').onclick=()=>{fill(prefs);dialog.showModal()};
  $('resetPrefs').onclick=()=>fill(defaults);
  $('resetPic').onclick=()=>{++ticket;image='';$('photo').value='';$('applyPrefs').disabled=false;$('prefStatus').textContent='';preview()};
  $('uploadPic').onclick=()=>$('photo').click();
  $('photo').onchange=async()=>{
    const f=$('photo').files[0];
    if(!f)return;
    const job=++ticket;
    $('applyPrefs').disabled=true;
    $('prefStatus').textContent='Preparing image…';
    let photo;
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>25*1024*1024)throw Error();
      photo=await createImageBitmap(f);
      if(job!==ticket)return;
      const scale=Math.min(1,1600/photo.width,1600/photo.height);
      const canvas=make('canvas');
      canvas.width=Math.max(1,Math.round(photo.width*scale));canvas.height=Math.max(1,Math.round(photo.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#34343b';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingQuality='high';ctx.drawImage(photo,0,0,canvas.width,canvas.height);
      image=canvas.toDataURL('image/jpeg',.77);
      $('prefStatus').textContent='';
      preview();
    }catch{
      if(job===ticket)$('prefStatus').textContent='Use a valid JPG, PNG or WebP file up to 25 MB.';
    }finally{
      photo?.close();
      if(job===ticket)$('applyPrefs').disabled=false;
    }
  };
  $('personalize').onsubmit=e=>{
    e.preventDefault();
    const updated={theme,name:name.value.trim(),background:image,card:$('cardKind').value,
      intensity:$('intensity').value,transition:$('transition').value,guess:$('noSpoilers').checked};
    if(!storeSetting('bw-looks',updated)){$('prefStatus').textContent='Could not save. Try a smaller image or remove the background.';return}
    activatePreferences(updated);dialog.close();
    if(current)paintRecap();
    toast(demo?'Applied to this sample':'Saved on this device');
  };
  dialog.addEventListener('close',()=>{++ticket;image='';$('photo').value='';$('photoLayer').style.backgroundImage='none'});
})();
