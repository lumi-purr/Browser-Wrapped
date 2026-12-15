// One preview per export. Only the displayed pixels leave this tab, as a local PNG.
(() => {
  'use strict';
  const ink='#151418', paper='#fffaf0';
  const titles={guess:'Guess score',rivals:'Rivals',personality:'Browsing personality',badges:'Badges'};
  const plural=(n,s)=>fmt(n)+' '+s+(n===1?'':'s');
  const defaultSites=['Site A','Site B'];
  const TAU=2*Math.PI;

  function paint(canvas,type,data,options){
    const c=canvas.getContext('2d');
    const [mint,lilac,peach,blue,pink]=WrappedPrefs.colors;
    const labels=[];
    c.lineJoin=c.lineCap='round';
    function move(x,y,rotation,draw,scale=1){
      c.save();c.translate(x,y);c.rotate(rotation);c.scale(scale,scale);draw();c.restore();
    }
    function shape(path,fill,weight=0,color=ink){
      if(fill){c.fillStyle=fill;c.fill(path)}
      if(weight){c.strokeStyle=color;c.lineWidth=weight;c.stroke(path)}
    }
    function rect(x,y,w,h,r,fill,weight=0){
      const p=new Path2D();p.roundRect(x,y,w,h,r);shape(p,fill,weight);
    }
    function oval(x,y,rx,ry,fill,weight=0,color){
      const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,TAU);shape(p,fill,weight,color);
    }
    function text(value,x,y,px,color=ink,width=960,face='Space',align='center'){
      const s=String(value);
      let size=px;
      const font=()=>{
        c.font=(face==='Mono'?'400 ':'700 ')+size+'px '+face;
        c.letterSpacing=(face==='Space'?-.047*size:0)+'px';
      };
      font();
      if(c.measureText(s).width>width){
        size=Math.max(Math.min(px,29),Math.floor(size*width/c.measureText(s).width));
        font();
      }
      let label=s;
      if(c.measureText(s).width>width){
        const chars=Array.from(s);
        do {chars.pop();label=chars.join('')+'…'} while(chars.length&&c.measureText(label).width>width);
      }
      c.textAlign=align;c.fillStyle=color;c.fillText(label,x,y);
    }
    function star(x,y,r,color=paper,angle=.1){
      move(x,y,angle,()=>shape(new Path2D('M0-1Q.12-.12 .88 0Q.12 .12 0 1Q-.12 .12-.88 0Q-.12-.12 0-1Z'),color,4/r),r);
    }
    function burst(x,y,r,n,fill){
      const p=new Path2D();
      for(let i=0;i<2*n;i++){
        const a=i*Math.PI/n, k=i%2?.83*r:r;
        p.lineTo(x+k*Math.cos(a),y+k*Math.sin(a));
      }
      p.closePath();
      shape(p,fill,r*.026);
    }
    function orbits(x,y,w,h){
      move(x,y,-.28,()=>{
        for(let i=0;i<9;i++)oval(0,0,w-i*24,h-i*12,null,3);
      });
    }
    function frame(bg){
      rect(0,0,1080,1350,0,bg);
      for(let j=0;j<3;j++)move(72,77+j*15,0,()=>{
        shape(new Path2D('M0 0C19 0 26-18 48-12'),null,9);
      });
      text('Browser Wrapped',140,100,40,ink,392,'Space','left');
      text(demo?'SAMPLE DATA':titles[type].toUpperCase(),1012,97,27,ink,457,'Mono','right');
      rect(68,139,944,3,1,ink);
      rect(68,1209,944,3,1,ink);
      const date=data.period||'Badge collection';
      text(date,68,1295,35,ink,options.name?515:690,'Space','left');
      if(options.name)text(options.name,1012,1295,35,ink,392,'Space','right');
      else {
        const code=[2,1,3,1,2,5,3,1,1,3,1,2,1,5,4,3,2,1,3,1,2,4,3,2,1,3,1,6,1,2];
        let x=1012;
        for(const w of code){x-=w*2;rect(x,1254,w*2,48,0,ink);x-=4}
      }
      labels.push(titles[type],demo?'Sample data':'',date,options.name);
    }
    function guess(){
      const {exact,total,misplaced}=data;
      frame(lilac);
      text('Guess my top '+total,540,307,129);
      orbits(540,675,659,196);
      for(const [x,y,angle,tone] of [[372,701,-.34,paper],[540,661,-.08,peach],[701,689,.27,mint]]){
        move(x,y,angle,()=>{
          rect(-173,-230,354,481,32,ink);
          rect(-177,-245,354,481,32,tone,7);
          star(-128,-196,20,ink,0);star(128,187,20,ink,0);
          if(tone===mint){
            text(exact,0,65,263,ink,284);
            text('out of '+total,0,142,42,ink,250,'Mono');
          } else if(tone===paper) {
            shape(new Path2D('M-98 -8l42 46 96-115'),null,25);
          }
        });
      }
      star(130,437,64);star(202,397,24,ink);
      star(939,863,68,pink);star(908,941,21,ink);
      const report=[['Exact',exact,mint],['Wrong spot',misplaced,peach],['Missed',total-exact-misplaced,blue]];
      rect(68,1010,944,148,34,ink);
      report.forEach(([label,value,tone],i)=>{
        const x=222+318*i;
        text(fmt(value),x,1083,71,tone);
        text(label,x,1129,30,paper,267,'DM');
      });
      labels.push(exact+' out of '+total+' correct',misplaced+' in the wrong spot',total-exact-misplaced+' missed');
    }
    function rivals(){
      const {a,b,winsA,winsB,visitsA,visitsB,ties}=data;
      // Never use a raw domain as a fallback in the image, its accessible name or its filename.
      const sites=options.sites?[a,b].map(s=>globalThis.displaySite(s)):defaultSites;
      frame(blue);
      text('Head to head',540,297,129);
      const groups=[[winsA,visitsA,mint],[winsB,visitsB,lilac]];
      groups.forEach(([wins,visits,tone],i)=>{
        move(540,487+i*352,i?.035:-.035,()=>{
          rect(-462,-138,934,305,48,ink);
          rect(-467,-152,934,305,48,tone,7);
          const desc=plural(visits,'visit'),score=plural(wins,'day')+' won';
          text(sites[i],-410,i?10:-17,71,ink,538,'Space','left');
          text(desc,-406,i?81:54,39,ink,540,'Mono','left');
          text(fmt(wins),287,35,153,ink,280);
          text(wins===1?'day won':'days won',287,87,32,ink,267,'DM');
          labels.push(sites[i],score,desc);
        });
      });
      move(540,662,-.14,()=>{
        burst(0,8,108,14,ink);burst(0,0,108,14,paper);
        text('VS',0,26,86);
      });
      const count=winsA+winsB+ties;
      const result=plural(ties,'tie')+' across '+plural(count,'active day');
      text(result,540,1130,47);
      labels.push(result);
    }
    function personality(){
      const {title,detail}=data;
      frame(lilac);
      text('MY BROWSING PERSONALITY',540,237,32,ink,871,'Mono');
      orbits(540,590,673,198);
      move(540,581,-.19,()=>{
        const p=new Path2D();
        const petals=12;
        // Circular scallops and an offset silhouette keep the sticker crisp at any size.
        for(let i=0;i<petals;i++){
          const angle=i*TAU/petals;
          const r=220*Math.tan(Math.PI/petals);
          p.arc(220*Math.cos(angle),220*Math.sin(angle),r,angle-Math.PI/2,angle+Math.PI/2);
        }
        p.closePath();
        move(0,15,0,()=>shape(p,ink,9));
        shape(p,mint,9);
        oval(-56,-52,19,52,ink);oval(56,-52,19,52,ink);
        shape(new Path2D('M-128 14C-103 165 103 165 128 14M-148 24L-110 7M109 7L148 24'),null,17);
        oval(-154,-15,19,11,pink);oval(154,-15,19,11,pink);
      });
      star(132,435,74);star(206,380,26,ink);star(914,752,84,peach);star(847,851,27,ink);
      text(title,540,1010,137);
      labels.push(title);
      if(options.details){
        let line='';
        const lines=[];
        c.font='700 38px DM';c.letterSpacing='0px';
        for(const word of detail.split(/\s+/)){
          const next=line?line+' '+word:word;
          if(line&&c.measureText(next).width>878){lines.push(line);line=word}
          else line=next;
        }
        lines.push(line);
        lines.forEach((s,i)=>text(s,540,1112+(i-(lines.length-1)/2)*46,38,ink,885,'DM'));
        labels.push(detail);
      }else{
        star(474,1105,27,paper);star(540,1105,42,mint);star(606,1105,27,paper);
      }
    }
    function badges(){
      const {items,total}=data;
      const one=options.badge===''?null:items[Number(options.badge)];
      function medal(b,x,y,r,angle){
        move(x,y,angle,()=>{
          burst(0,3,58,12,ink);burst(0,0,58,12,b.color);
          move(-50,-50,0,()=>shape(new Path2D(b.path),null,6.5));
        },r/58);
      }
      frame(mint);
      if(one){
        text('BADGE UNLOCKED',540,240,32,ink,900,'Mono');
        orbits(540,598,652,212);
        medal(one,540,595,298,-.15);
        star(127,467,72);star(206,413,22,ink);star(917,794,71);
        text(one.title,540,1028,126,ink,928);
        rect(337,1076,406,85,44,ink);
        text(one.rarity.toUpperCase(),540,1131,36,paper,343,'Mono');
        labels.push(one.title,one.rarity);
        return;
      }
      text('My badges',65,310,129,ink,677,'Space','left');
      move(902,266,.08,()=>{
        rect(-110,-55,220,110,56,ink);
        text(items.length+' / '+total,0,20,62,mint,196);
      });
      labels.push(items.length+' of '+total+' badges');
      const top=373,step=Math.min(213,796/items.length);
      const pad=(796-step*items.length)/2;
      if(pad>96){
        orbits(540,766,669,227);
        star(188,479,51);star(941,1069,58,paper);
      }
      items.forEach((b,i)=>{
        const y=top+pad+(i+.5)*step;
        const h=step-10;
        rect(68,y-h/2,944,h,h*.36,ink);
        medal(b,140,y,Math.min(h*.42,59),i%2?.14:-.14);
        text(b.title,226,y+15,48,paper,516,'Space','left');
        text(b.rarity.toUpperCase(),968,y+10,29,b.color,195,'Mono','right');
        labels.push(b.title,b.rarity);
      });
    }
    ({guess,rivals,personality,badges})[type]();
    canvas.setAttribute('aria-label',labels.filter(Boolean).join('. '));
  }

  function preview(type,data){
    if($('extraCardBox')?.open)return;
    const box=make('dialog'),head=make('div','dialogHead');
    box.id='extraCardBox';box.setAttribute('aria-labelledby','extraCardTitle');
    const heading=make('h2','','Export '+titles[type].toLowerCase());
    heading.id='extraCardTitle';
    const close=action('×',()=>box.close(),'circle');
    close.setAttribute('aria-label','Close preview');
    head.append(heading,close);
    const body=make('div','extraCardBody'),pane=make('div','extraPreview');
    const canvas=make('canvas');
    canvas.id='extraCard';canvas.width=1080;canvas.height=1350;canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Preparing preview');
    pane.append(canvas);
    const controls=make('div','options');
    const name=String(WrappedPrefs.name||'').trim();
    controls.append(make('h3','',!name&&type==='guess'?'Score card':'Card settings'),make('div','extraSize','PNG  /  1080 × 1350 px'));
    const values={name:'',sites:false,details:false,badge:''};
    const refresh=()=>paint(canvas,type,data,values);
    function toggle(label,key,enabledValue=true){
      const input=make('input'),row=make('label');
      input.type='checkbox';input.onchange=()=>{
        values[key]=input.checked?enabledValue:false;
        refresh();
      };
      row.append(input,document.createTextNode(label));
      controls.append(row);
    }
    if(type==='badges'){
      const label=make('label','extraChoose','Show on card');
      const pick=make('select');
      pick.append(new Option('All earned badges',''));
      data.items.forEach((b,i)=>pick.append(new Option(b.title,String(i))));
      pick.onchange=()=>{values.badge=pick.value;refresh()};
      label.append(pick);controls.append(label);
    }
    if(type==='rivals')toggle('Include rival labels','sites');
    if(type==='personality')toggle('Include visit details','details');
    if(name)toggle('Include display name','name',name);
    const notes={
      badges:'Show off your badge titles, art and rarity. Site names and browsing details stay private.',
      guess:'The card shows your score. Your guesses and the answer key stay private.',
      rivals:'Rivals appear as Site A and Site B until you include their labels. Check the preview before sharing.',
      personality:'Your personality can stand on its own. Include visit details to show how you got it.'
    };
    const note=make('p','micro',notes[type]+' The PNG saves on this device.');
    const save=action('Download PNG',()=>{
      const a=make('a');
      a.download='Browser-Wrapped-'+type+(demo?'-sample':'')+'.png';
      try{
        a.href=canvas.toDataURL('image/png');
        document.body.append(a);a.click();box.close();
      }catch{note.textContent='Download failed. Check your browser download settings.'}
      finally{a.remove()}
    },'primary');
    save.id='downloadExtraCard';
    save.disabled=true;
    controls.append(note,save);
    body.append(pane,controls);
    box.append(head,body);document.body.append(box);
    box.onkeydown=e=>e.stopPropagation();
    box.onclick=e=>{
      if(e.target!==box)return;
      const r=box.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
    };
    box.onclose=()=>{
      canvas.width=0;canvas.removeAttribute('aria-label');box.remove();
    };
    box.showModal();
    Promise.all([document.fonts.load('700 32px Space'),document.fonts.load('700 32px DM'),document.fonts.load('400 32px Mono')])
      .then(()=>{if(box.open){refresh();save.disabled=false}})
      .catch(()=>{note.textContent='Could not prepare this preview. Close it and try again.'});
  }
  globalThis.ExtraCards=Object.freeze({
    guess:data=>preview('guess',data),
    rivals:data=>preview('rivals',data),
    badges:data=>preview('badges',data),
    personality:data=>preview('personality',data)
  });
})();
