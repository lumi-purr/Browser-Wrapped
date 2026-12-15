// All exports are locally drawn bitmaps. Masking removes the site, its icon,
// activity and count before painting, while preserving the rank.
(() => {
  'use strict';
  const canvas=$('card'), ctx=canvas.getContext('2d');
  const modal=$('exportBox'), button=$('downloadCard');
  const ink='#141316', white='#fffdfa', muted='#adaab6', cream='#fffaed';
  const layouts={
    classic:{title:'Classic',height:1350},
    poster:{title:'Poster',height:1080},
    story:{title:'Story',height:1920}
  };
  const types=make('div','cardTypes');
  types.id='cardLayout';
  types.setAttribute('role','group');
  types.setAttribute('aria-label','Card layout');
  for(const [id,layout] of Object.entries(layouts)){
    const pick=make('button');
    pick.dataset.layout=id;
    pick.type='button';
    pick.title=layout.title+' · 1080 × '+layout.height;
    pick.append(make('span','cardRatio'),document.createTextNode(layout.title));
    pick.onclick=()=>{style=id;paint()};
    types.append(pick);
  }
  const size=make('div','exportSize');
  size.setAttribute('aria-live','polite');
  modal.querySelector('.options').prepend(types,size);
  const nameSetting=make('label','cardNameSetting');
  const nameCheck=make('input');
  nameCheck.id='cardName';nameCheck.type='checkbox';
  nameSetting.append(nameCheck,document.createTextNode('Include display name'));
  $('include').closest('label').after(nameSetting);
  const privacy=modal.querySelector('.options p');
  privacy.textContent='Unchecked sites stay hidden. Review your card before sharing.';
  const preview=make('div','cardPreview');
  canvas.before(preview);preview.append(canvas);
  let model, icons, cover, generation=0, style='classic';
  let accents, display, date, totals, name, rows;
  const two=i=>String(i).padStart(2,'0');
  const visits=n=>fmt(n)+(n===1?' visit':' visits');
  const withScale=(x,y,scale,draw)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);draw();ctx.restore();
  };
  function rect(x,y,w,h,color,radius=0,outline=0) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,radius);
    if(color){ctx.fillStyle=color;ctx.fill()}
    if(outline){ctx.lineWidth=outline;ctx.strokeStyle=ink;ctx.stroke()}
  }
  function circle(x,y,r,color,stroke=0,lineColor=ink){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if(color){ctx.fillStyle=color;ctx.fill()}
    if(stroke){ctx.strokeStyle=lineColor;ctx.lineWidth=stroke;ctx.stroke()}
  }
  function text(value,x,y,size,color,width=1000,font='Space',align='left',tracking=-1,minSize=size) {
    ctx.save();ctx.fillStyle=color;ctx.textAlign=align;
    ctx.letterSpacing=tracking+'px';
    const source=String(value);
    const assign=s=>{ctx.font=(font==='Mono'?'400 ':'700 ')+s+'px '+font};
    assign(size);
    const measured=ctx.measureText(source).width;
    if(measured>width && minSize<size) assign(Math.max(minSize,Math.floor(size*width/measured)));
    let label=source;
    if(ctx.measureText(source).width>width){
      const chars=Array.from(source);
      let low=0,high=chars.length;
      while(low<high){
        const n=Math.ceil((low+high)/2);
        if(ctx.measureText(chars.slice(0,n).join('')+'…').width>width)high=n-1;
        else low=n;
      }
      label=chars.slice(0,low).join('')+'…';
    }
    ctx.fillText(label,x,y);ctx.restore();
  }
  function spark(x,y,r,fill=white,border=4){
    withScale(x,y,r/24,()=>{
      ctx.beginPath();ctx.moveTo(0,-26);ctx.quadraticCurveTo(3,-3,22,0);
      ctx.quadraticCurveTo(3,3,0,26);ctx.quadraticCurveTo(-3,3,-22,0);
      ctx.quadraticCurveTo(-3,-3,0,-26);ctx.closePath();
      ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=border*24/r;ctx.strokeStyle=ink;ctx.lineJoin='round';ctx.stroke();
    });
  }
  function brand(x,y,color=ink,scale=1){
    withScale(x,y,scale,()=>{
      ctx.lineWidth=9;ctx.lineCap='round';ctx.strokeStyle=color;
      for(let j=0;j<3;j++){
        const top=6+j*15;
        ctx.beginPath();ctx.moveTo(0,top);ctx.bezierCurveTo(19,top,26,top-17,48,top-12);ctx.stroke();
      }
      text('Browser Wrapped',71,28,37,color,364);
    });
  }
  function avatar(row,x,y,side){
    if(row.visible)ctx.drawImage(icons[row.index],x,y,side,side);
    else {
      rect(x,y,side,side,'#37363c',side*.28);
      text('?',x+side/2,y+.72*side,side*.58,muted,side,'Space','center');
    }
  }
  function stamp(x,y,color=white){
    if(demo)text('SAMPLE DATA',x,y+9,24,color,224,'Mono','right',1);
    else for(let j=0;j<36;j++)rect(x-202+j*5.6,y-23,1+(j*j%11)/3,46,color);
  }
  function classic(){
    rect(0,0,1080,1350,ink);rect(0,0,1080,401,accents[1]);
    ctx.save();ctx.beginPath();ctx.moveTo(540,401);ctx.quadraticCurveTo(735,244,470,0);
    ctx.lineTo(1080,0);ctx.lineTo(1080,401);ctx.closePath();ctx.clip();
    ctx.drawImage(cover,510,0,604,400);ctx.restore();
    brand(68,69);
    text('My top '+rows.length,60,name?215:242,112,ink,478,'Space','left',-7,90);
    text(date,68,name?283:319,48,ink,458,'DM','left',-1,24);
    if(name)text(name,68,346,35,ink,436,'Mono','left',0,24);
    const pitch=Math.min(187,730/rows.length);
    const start=485+(730-pitch*rows.length)/2;
    const max=Math.max(1,...rows.map(row=>row.count||0));
    for(const row of rows){
      const y=start+row.index*pitch;
      const accent=row.visible?accents[row.index]:muted;
      text(two(row.index+1),66,y+15,35,accent,76,'Mono','left',0);
      avatar(row,148,y-41,82);
      text(row.label,264,y+(row.count?2:16),45,row.visible?white:muted,row.count?490:740,'DM','left',-1.2,30);
      if(row.count){
        text(visits(row.count),1012,y+1,31,white,238,'DM','right',-.5,24);
        rect(264,y+23,748,13,'#343338',7);
        rect(264,y+23,Math.max(8,748*row.count/max),13,accent,7);
      }
    }
    rect(66,1203,946,2,'#414146');
    text(totals||'My most visited sites',66,1290,36,accents[0],694,'Space','left',-1,26);
    stamp(1012,1276,accents[1]);
  }
  // A square print with a ticket-stub number, type rules and a spiked sticker.
  function poster(){
    rect(0,0,1080,1080,cream);
    const trim=accents[0];
    rect(0,0,1080,98,ink);
    brand(53,38,trim,.83);
    text(date,1024,62,33,white,570,'Mono','right',0,25);
    text('Top sites',43,276,190,ink,754,'Space','left',-12,148);
    withScale(897,221,1,()=>{
      ctx.rotate(-.25);
      ctx.beginPath();
      for(let i=0;i<32;i++){
        const r=i%2?87:116;
        const a=i*Math.PI/16;
        ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
      ctx.closePath();ctx.fillStyle=accents[1];ctx.fill();
      ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.lineJoin='round';ctx.stroke();
      text(two(rows.length),0,30,87,ink,135,'Space','center',-5);
    });
    const start=344,h=583,pitch=h/rows.length;
    for(const row of rows){
      const y=start+pitch*row.index;
      const middle=y+pitch*.5;
      rect(51,y,977,4,ink);
      const k=rows.length<4?1.24:1;
      const side=65*k;
      rect(52,y+3,111,pitch-3,row.visible?accents[row.index]:'#dad8d2');
      rect(163,y,4,pitch,ink);
      text(two(row.index+1),106,middle+17,48,ink,96,'Space','center',-1);
      avatar(row,195,middle-side/2,side);
      text(row.label,195+side+25,middle+17,51,ink,row.count?470:710,'Space','left',-1.7,33);
      if(row.count)text(visits(row.count),1023,middle+13,31,ink,234,'Mono','right',-1,23);
    }
    rect(51,start+h,977,4,ink);
    if(name)text(name,55,990,36,ink,681,'Space','left',-1,27);
    if(totals||!name)text(totals||'My most visited sites',55,name?1036:1019,name?26:34,ink,705,'Mono','left',-1,22);
    stamp(1027,1006,ink);
  }
  // Tall story post, with a record illustration and breathing room at both ends.
  function story(){
    const main=accents[0], second=accents[1];
    rect(0,0,1080,1920,second);
    ctx.save();
    for(let i=0;i<15;i++){
      ctx.strokeStyle=ink;ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(561,467,945-i*15,179-i*9,-.235,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    brand(76,127);
    text(date,1004,153,33,ink,508,'DM','right',-.5,26);
    circle(540,456,273,ink);
    for(let r=252;r>161;r-=8)circle(540,456,r,null,1.2,'#65646f');
    circle(540,456,154,main);
    circle(540,456,142,null,2);
    text('MY TOP',540,417,40,ink,252,'Mono','center',2);
    text(String(rows.length),540,550,160,ink,180,'Space','center',-6);
    spark(216,374,63);
    spark(149,296,25,main);
    spark(861,547,84,main);
    spark(920,629,27);
    const start=789,h=831;
    const pitch=Math.min(h/rows.length,230);
    for(const row of rows){
      const y=start+(h-pitch*rows.length)/2+pitch*row.index;
      const x=row.index%2?89:67;
      const radius=68,center=y+radius;
      rect(x+4,y+8,920,136,ink,radius);
      rect(x,y,920,136,row.index===0?main:cream,radius,5);
      text(two(row.index+1),x+40,center+15,38,ink,70,'Mono','left',-1);
      avatar(row,x+113,center-39,78);
      text(row.label,x+220,center+16,48,ink,row.count?423:650,'Space','left',-1.7,31);
      if(row.count)text(visits(row.count),x+873,center+12,31,ink,209,'DM','right',-.6,23);
    }
    rect(0,1647,1080,273,ink);
    if(name)text(name,78,1740,43,white,680,'Space','left',-1,29);
    text(totals||'My most visited sites',78,name?1799:1761,name?34:40,main,670,'Space','left',-1,26);
    stamp(1002,1753,white);
  }
  function paint(){
    if(!model || !cover || !icons.length)return;
    const selected=layouts[style];
    canvas.height=selected.height;
    modal.dataset.layout=style;
    for(const b of types.children)b.setAttribute('aria-pressed',String(style===b.dataset.layout));
    size.textContent='PNG   /   1080 × '+selected.height+' px';
    name=nameCheck.checked?display:'';
    const numbers=$('include').checked;
    const controls=$('visibleSites').querySelectorAll('input');
    rows=model.top.slice(0,5).map(({site,count},index)=>{
      const visible=controls[index].checked;
      return {index,visible,label:visible?site:'Hidden site',count:visible&&numbers?count:null};
    });
    totals=numbers&&rows.every(r=>r.visible)?visits(model.total)+' across '+fmt(model.unique)+(model.unique===1?' site':' sites'):'';
    if(style==='classic')classic();
    else if(style==='poster')poster();
    else story();
    canvas.setAttribute('aria-label',[selected.title+' card',date,name,...rows.map(r=>two(r.index+1)+' '+r.label+(r.count?' '+visits(r.count):'')),totals,demo?'Sample data':''].filter(Boolean).join('. '));
  }
  function clear(){
    generation++;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    canvas.setAttribute('aria-label','Card preview');
    icons=[];model=null;cover=null;
    display=name=totals=date='';rows=[];
    $('visibleSites').replaceChildren();
  }
  $('export').onclick=async()=>{
    clear();
    const token=generation;
    const recap=current;
    if(!recap?.top?.length)return;
    const prefs=globalThis.WrappedPrefs||{};
    style=Object.hasOwn(layouts,prefs.card)?prefs.card:'classic';
    display=String(prefs.name||'').trim();
    nameSetting.hidden=!display;
    nameCheck.checked=Boolean(display);
    accents=prefs.colors||palette;
    date=typeof periodTitle==='function'?periodTitle(recap):monthName(recap.key);
    $('include').checked=true;
    const art=new Image();
    const svg=$('sticker').innerHTML.replaceAll('#d0ff4d',accents[0]);
    art.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    const stamps=recap.top.slice(0,5).map(({site})=>{
      const row=make('label'),input=make('input');
      input.type='checkbox';input.checked=true;input.onchange=paint;
      row.append(input,document.createTextNode(site));$('visibleSites').append(row);
      const icon=new Image();
      icon.src=siteIcon(site);
      return icon;
    });
    try{
      await Promise.all([document.fonts.ready,document.fonts.load('700 32px Space'),
        document.fonts.load('700 32px DM'),document.fonts.load('400 32px Mono'),
        art.decode(),...stamps.map(i=>i.decode())]);
      if(token!==generation)return;
      if(current!==recap){clear();return}
      model=recap;cover=art;icons=stamps;
      paint();
      modal.showModal();
      modal.scrollTop=0;
    }catch{
      if(token===generation){clear();toast('Unable to create card. Reopen the recap and try again.')}
    }
  };
  nameCheck.onchange=$('include').onchange=paint;
  button.onclick=()=>{
    if(!model)return;
    const period=date.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'');
    const filename='Browser-Wrapped-'+(period||model.key)+'-'+style+(demo?'-sample':'')+'.png';
    try {
      const link=make('a');
      link.download=filename;
      link.href=canvas.toDataURL('image/png');
      document.body.append(link);link.click();link.remove();
      modal.close();
    } catch {
      modal.close();toast('Download failed. Check your download settings.');
    }
  };
  modal.addEventListener('close',clear);
})();
