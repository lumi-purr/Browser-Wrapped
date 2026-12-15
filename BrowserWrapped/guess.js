// An in-memory prediction game. Only the result screen renders the answer key.
(() => {
  'use strict';
  let mounted = null;

  function destroy() {
    mounted?.remove();
    mounted = null;
  }

  function stamp(done) {
    const art = make('div','gg-art');
    art.setAttribute('aria-hidden','true');
    const rays = Array.from({length:11}, (_,i)=>'<ellipse cx="200" cy="137" rx="'+(260-i*14)+'" ry="'+(76-i*6)+'" transform="rotate(-14 200 137)"/>').join('');
    const symbol = done
      ? '<path d="M-34 2l22 24 46-55" stroke="var(--dark)" stroke-width="19" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'
      : '<path d="M-26-28c1-34 54-35 54-3 0 25-28 21-28 43" stroke="var(--dark)" stroke-width="21" stroke-linecap="round" fill="none"/><circle cy="44" r="12" fill="var(--dark)" stroke="none"/>';
    const star = '<path d="M0-21Q3-3 20 0Q3 3 0 21Q-3 3-20 0Q-3-3 0-21Z"/>';
    function card(x,y,tilt,color,face='') {
      return '<g transform="translate('+x+' '+y+') rotate('+tilt+')"><rect x="-62" y="-78" width="128" height="170" rx="13" fill="var(--dark)"/><rect x="-64" y="-86" width="128" height="170" rx="13" fill="'+color+'"/><g transform="translate(-48 -68) scale(.4)" fill="var(--dark)">'+star+'</g><g transform="translate(48 66) scale(.4)" fill="var(--dark)">'+star+'</g>'+face+'</g>';
    }
    art.innerHTML = '<svg viewBox="0 0 400 273" xmlns="http://www.w3.org/2000/svg" stroke="var(--dark)" stroke-width="2.6" fill="none">'+rays+
      '<g stroke-width="3.6">'+card(153,149,-25,'#fffaf3')+card(205,129,-8,'var(--lilac)')+card(250,135,13,'var(--mint)',symbol)+'</g>'+
      '<g fill="#fffaf3" transform="translate(63 66) rotate(-13) scale(1.2)">'+star+'</g><g fill="var(--dark)" transform="translate(91 37) scale(.44)">'+star+'</g><g fill="#fffaf3" transform="translate(352 204) rotate(8) scale(1.3)">'+star+'</g><g fill="var(--dark)" transform="translate(327 232) scale(.45)">'+star+'</g></svg>';
    return art;
  }

  function cover(period, headline, description, done) {
    const el = make('div','gg-cover');
    const copy = make('div','gg-copy');
    copy.append(make('span','gg-period',period),make('h2','gg-title',headline),make('p','',description));
    el.append(stamp(done),copy);
    return el;
  }

  function icon(site) {
    const pic=make('img','gg-icon');
    pic.alt='';
    pic.src=siteIcon(site);
    return pic;
  }

  function button(text, cls, fn) {
    const btn=make('button',cls,text);
    btn.type='button';
    btn.onclick=fn;
    return btn;
  }

  function render(host, recap, periodLabel) {
    destroy();
    const root = mounted = make('section','gg-game');
    root.setAttribute('aria-label','Guess your Wrapped');
    host.replaceChildren(root);
    const total=Math.min(5,recap?.top?.length || 0);
    if(!total) {
      root.append(make('p','','Pick a period with visits to start guessing.'));
      return;
    }
    const answer=recap.top.slice(0,total);
    const known=(recap.detail?.ranks || []).map(row=>row.site).sort();
    const catalog=new Set(known);
    const short=new Map();
    for(const site of known) {
      const label=site.split('.')[0];
      short.set(label, short.has(label) ? null : site);
    }
    // Accept full links and subdomains. Match a short name only if unambiguous.
    // Do not guess a .com suffix for an unknown or ambiguous site.
    function normalize(raw) {
      const input=raw.trim().toLowerCase();
      if(!input)return '';
      if(catalog.has(input))return input;
      if(short.get(input))return short.get(input);
      if(/^[a-z]+:(?!\d)/i.test(input) && !/^https?:\/\//i.test(input))return '';
      try {
        const url=new URL(/^https?:\/\//.test(input)?input:'https://'+input.replace(/^\/\//,''));
        if(url.username||url.password)return '';
        const domain=(globalThis.WrappedPrefs?.hostMode?globalThis.siteHostForURL:globalThis.siteForURL)?.(url.href) ?? url.hostname.replace(/^www\./,'').replace(/\.$/,'');
        if(!domain || domain.length>253 || domain.includes('..'))return '';
        if(!catalog.has(domain) && !domain.includes('.') && !domain.startsWith('[') && domain!=='localhost')return '';
        return domain;
      } catch {return ''}
    }

    function start(retry=false) {
      const panel=make('div','gg-panel');
      const heading=make('div','gg-head');
      const count=make('span','gg-count');
      heading.append(make('h2','','Your picks'),count);
      const fields=make('ol','gg-fields');
      const notice=make('p','gg-notice');
      notice.setAttribute('role','status');
      const controls=make('div','gg-controls');
      const reset=button('Clear picks','link',()=>start(true));
      const reveal=button('Check my picks','primary',submit);
      controls.append(reset,reveal);
      const rows=[];
      const values=()=>rows.map(r=>normalize(r.field.value));
      const help=total===1?'Enter one domain to check your guess.':'One point for each site in the correct spot.';
      function update() {
        const matched=values();
        count.textContent=new Set(matched.filter(Boolean)).size+' / '+total;
        reset.disabled=!rows.some(row=>row.field.value);
        notice.textContent=help;
        notice.classList.remove('gg-alert');
        rows.forEach(({field,preview},i)=>{
          field.removeAttribute('aria-invalid');
          const value=matched[i];
          if(value!==preview.dataset.site) {
            preview.replaceChildren(value ? icon(value) : make('span','','?'));
            preview.dataset.site=value;
          }
        });
      }
      function reorder(i,j) {
        if(!rows[j])return;
        const a=rows[i].field,b=rows[j].field;
        [a.value,b.value]=[b.value,a.value];
        update();
        b.focus();
        notice.textContent='Swapped picks '+(i+1)+' and '+(j+1)+'.';
      }
      function createField(i) {
        const row=make('li','gg-row'), cell=make('div','gg-cell');
        const field=make('input','gg-input'), preview=make('span','gg-preview');
        const number=String(i+1).padStart(2,'0');
        preview.setAttribute('aria-hidden','true');
        const prompt='Your '+['first','second','third','fourth','fifth'][i]+' pick';
        field.type='text';
        field.autocomplete='off';
        field.spellcheck=false;
        field.setAttribute('autocapitalize','off');
        field.setAttribute('autocorrect','off');
        field.setAttribute('aria-label',prompt);
        field.placeholder=i===0?'Your most visited site':'Site name or domain';
        field.maxLength=2048;
        const popup=make('div','gg-popup');
        popup.id='gg-hints-'+i;
        popup.hidden=true;
        popup.setAttribute('role','listbox');
        popup.setAttribute('aria-label','Matching sites in alphabetical order');
        field.setAttribute('role','combobox');
        field.setAttribute('aria-autocomplete','list');
        field.setAttribute('aria-controls',popup.id);
        field.setAttribute('aria-expanded','false');
        let active=-1;
        function close() {
          popup.hidden=true;
          popup.replaceChildren();
          field.setAttribute('aria-expanded','false');
          field.removeAttribute('aria-activedescendant');
          active=-1;
        }
        function advance() {
          close();
          (rows[i+1]?.field || reveal).focus();
        }
        function choose(site) {
          field.value=site;
          update();
          advance();
        }
        function suggest() {
          close();
          const term=field.value.trim().toLowerCase().replace(/^(?:https?:)?\/\//,'').replace(/^www\./,'');
          if(!term || !known.length || /[\s\/#?@]/.test(term))return;
          const picked=new Set(values().filter((_,j)=>i!==j));
          for (const site of known) {
            if(!site.includes(term) || picked.has(site) || site===term) continue;
            const choice=make('div','gg-choice');
            choice.append(icon(site),make('span','',site));
            choice.id=popup.id+'-'+popup.children.length;
            choice.setAttribute('role','option');
            choice.setAttribute('aria-selected','false');
            choice.onpointerdown=e=>e.preventDefault();
            choice.onclick=()=>choose(site);
            popup.append(choice);
            if(popup.children.length===4)break;
          }
          if(!popup.childElementCount)return;
          const box=field.getBoundingClientRect();
          popup.classList.toggle('gg-above',innerHeight-box.bottom<210&&box.top>215);
          field.setAttribute('aria-expanded','true');
          popup.hidden=false;
        }
        field.oninput=e=>{
          // Sanitize pasted addresses in one pass. When typing a URL manually,
          // wait for blur so its next path character cannot change the host.
          if((e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop'||e.data?.length>1) && /[\/#?]/.test(field.value)) {
            const sanitized=normalize(field.value);
            if(sanitized)field.value=sanitized;
          }
          update();
          suggest();
        };
        field.onblur=()=>{
          close();
          field.value=normalize(field.value)||field.value.trim();
          update();
        };
        field.onkeydown=e=>{
          if(e.isComposing)return;
          if(e.key==='Enter') {
            e.preventDefault();
            if(active>=0)choose(popup.children[active].textContent);
            else advance();
          }else if(e.key==='Escape'&&!popup.hidden){
            e.preventDefault();e.stopPropagation();close();
          }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
            e.preventDefault();
            const by=e.key==='ArrowUp'?-1:1;
            if(e.altKey){close();reorder(i,i+by);return}
            if(popup.hidden)suggest();
            const n=popup.childElementCount;
            if(!n)return;
            active=active<0?(by<0?n-1:0):(active+n+by)%n;
            Array.from(popup.children).forEach((el,j)=>el.setAttribute('aria-selected',String(j===active)));
            field.setAttribute('aria-activedescendant',popup.children[active].id);
          }
        };
        cell.append(preview,field,popup);
        row.append(make('span','gg-num',number),cell);
        if(total>1) {
          const moves=make('div','gg-moves');
          for(const by of [-1,1]){
            const btn=button('','gg-move',()=>reorder(i,i+by));
            const word=by<0?'up':'down';
            btn.title='Move pick '+(i+1)+' '+word;
            btn.setAttribute('aria-label',btn.title);
            btn.disabled=i+by<0||i+by>=total;
            btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>';
            moves.append(btn);
          }
          row.append(moves);
        }
        fields.append(row);
        rows.push({field,preview});
      }
      function submit() {
        const picks=values();
        const error=picks.findIndex((s,i)=>!s||picks.indexOf(s)!==i);
        if(error>=0) {
          const field=rows[error].field;
          field.focus();
          field.setAttribute('aria-invalid','true');
          notice.classList.add('gg-alert');
          notice.textContent=picks[error]?'You already picked that site. Choose a different one.':
            field.value?'Use a full domain, like example.org.':'Fill in pick '+(error+1)+' to finish.';
          return;
        }
        score(picks);
      }
      for(let i=0;i<total;i++)createField(i);
      update();
      panel.append(heading,fields,notice,controls);
      root.replaceChildren(cover(periodLabel,total===1?'Guess your #1':'Guess your top '+total,total===1?'Which site took first place?':'Rank your most visited sites, starting with number one.',false),panel);
      if(retry)rows[0].field.focus();
    }

    function score(picks) {
      const actual=answer.map(a=>a.site);
      const exact=picks.filter((s,i)=>actual[i]===s).length;
      const misplaced=picks.filter((s,i)=>actual[i]!==s&&actual.includes(s)).length;
      const headline=exact+' / '+total;
      const caption=exact===total?'Perfect score. Every site in the right place.':
        misplaced?exact+' exact. '+misplaced+' more in the wrong spot.':
        exact===0?'No matches this time. Try another round.':exact+' in the right spot. The rest missed the list.';
      const panel=make('div','gg-panel');
      const columns=make('div','gg-columns');
      columns.append(make('span','','Your picks'),make('span','','Actual order'));
      const rows=make('ol','gg-results');
      picks.forEach((site,i)=>{
        const j=actual.indexOf(site);
        const mode=j===i?'exact':j===-1?'miss':'close';
        const result=j===i?'Correct':j===-1?'Missed':'Actual #'+(j+1);
        const row=make('li','gg-result gg-'+mode);
        row.style.setProperty('--gg-delay',i*70+'ms');
        const guess=make('div','gg-text');
        const pick=make('strong','',site);pick.title=site;
        guess.append(pick,make('span','gg-outcome',result));
        const right=make('div','gg-answer');
        const name=make('strong','',actual[i]);name.title=actual[i];
        const truth=make('div','gg-text');
        const visits=answer[i].count;
        truth.append(name,make('span','',fmt(visits)+(visits===1?' visit':' visits')));
        right.append(icon(actual[i]),truth);
        row.append(make('span','gg-num',String(i+1).padStart(2,'0')),guess,right);
        rows.append(row);
      });
      const controls=make('div','gg-controls');
      controls.append(button('Try again','outline',()=>start(true)),
        button('Export score','outline',()=>ExtraCards.guess({exact,total,misplaced,period:periodLabel})),
        button('Play Wrapped','primary',()=>globalThis.playFromExtras()));
      panel.append(columns,rows,controls);
      const poster=cover(periodLabel,headline,caption,true);
      const title=poster.querySelector('h2');
      title.tabIndex=-1;
      title.setAttribute('aria-label','Score '+exact+' out of '+total+'. '+caption);
      root.replaceChildren(poster,panel);
      title.focus({preventScroll:true});
      root.scrollIntoView({block:'nearest'});
    }
    start();
  }
  globalThis.Guess=Object.freeze({render,destroy});
})();
