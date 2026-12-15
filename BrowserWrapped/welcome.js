/* The first visit gets an inline invitation. All dialogs open on request. */
(() => {
  'use strict';
  const tour = document.getElementById('tour');
  const start = document.getElementById('tourStart');
  const box = document.createElement('dialog');
  box.id = 'bwGuide';
  box.setAttribute('aria-labelledby', 'guideTitle');
  box.innerHTML = `
    <div class="dialogHead">
      <h2 id="guideTitle"></h2>
      <button type="button" class="circle" id="guideClose" aria-label="Close"><svg aria-hidden="true"><use href="#cross"/></svg></button>
    </div>
    <div id="guideWalk" hidden>
      <div class="guideArt" aria-hidden="true">
        <svg viewBox="0 0 414 136">
          <g stroke-width="1.4" opacity=".35" transform="rotate(-13 207 68)">
            <ellipse cx="207" cy="68" rx="235" ry="43"/>
            <ellipse cx="207" cy="68" rx="251" ry="49"/>
            <ellipse cx="207" cy="68" rx="266" ry="55"/>
          </g>
          <g stroke-width="2.7" fill="#fffdf6">
            <path d="M69 30Q71 47 86 49Q71 51 69 68Q67 51 52 49Q67 47 69 30Z"/>
            <path d="M332 78Q334 99 351 101Q334 103 332 124Q330 103 313 101Q330 99 332 78Z"/>
            <path d="M351 60v14m-7-7h14M94 75v12m-6-6h12"/>
          </g>
          <g id="guideChart" stroke-width="3">
            <g transform="rotate(-8 202 68)">
              <rect x="137" y="23" width="134" height="96" rx="11" fill="currentColor"/>
              <rect x="133" y="18" width="134" height="96" rx="11" fill="#fffdf6"/>
              <path d="M133 37h134M145 28h1m7 0h1m7 0h1" stroke-width="4"/>
              <rect x="148" y="48" width="100" height="11" rx="5.5" fill="#caff54"/>
              <rect x="148" y="69" width="73" height="11" rx="5.5" fill="#baa2ff"/>
              <rect x="148" y="90" width="51" height="11" rx="5.5" fill="#ff936e"/>
            </g>
            <path d="M234 65l9 56 12-17 15 21 10-8-15-21 21-3Z" fill="currentColor" transform="translate(1 3)"/>
            <path d="M234 65l9 56 12-17 15 21 10-8-15-21 21-3Z" fill="#fffdf6"/>
          </g>
          <g id="guideReel" stroke-width="3">
            <g transform="rotate(10 207 68)">
              <rect x="160" y="20" width="144" height="85" rx="10" fill="currentColor"/>
              <rect x="158" y="15" width="144" height="85" rx="10" fill="#caff54"/>
            </g>
            <g transform="rotate(-8 194 68)">
              <rect x="118" y="30" width="144" height="85" rx="10" fill="currentColor"/>
              <rect x="115" y="25" width="144" height="85" rx="10" fill="#fffdf6"/>
              <circle cx="187" cy="67" r="28" fill="#baa2ff"/>
              <path d="M180 55l19 12-19 12Z" fill="currentColor"/>
              <path d="M125 38h6m-6 15h6m-6 15h6m-6 15h6m-6 15h6M243 38h6m-6 15h6m-6 15h6m-6 15h6m-6 15h6" stroke-width="6"/>
            </g>
          </g>
          <g id="guideDate" stroke-width="3">
            <g transform="rotate(-8 204 69)">
              <rect x="137" y="27" width="120" height="89" rx="10" fill="currentColor"/>
              <rect x="133" y="22" width="120" height="89" rx="10" fill="#fffdf6"/>
              <path d="M133 47V32q0-10 10-10h100q10 0 10 10v15Z" fill="#ff936e"/>
              <path d="M157 14v18m72-18v18" stroke-width="6"/>
              <path d="M151 61h82m-82 15h82m-82 15h41" stroke-width="7" stroke-dasharray="2 14"/>
            </g>
            <g transform="rotate(9 255 89)">
              <rect x="190" y="71" width="113" height="46" rx="23" fill="currentColor"/>
              <rect x="188" y="67" width="113" height="46" rx="23" fill="#baa2ff"/>
              <text x="244" y="98" fill="currentColor" stroke="none" text-anchor="middle">~1,600</text>
            </g>
          </g>
        </svg>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div id="guideStep" class="eyebrow"></div>
        <h3 id="guideHeading"></h3>
        <p id="guideText"></p>
      </div>
      <div class="actions">
        <button type="button" class="link" id="guideBack"></button>
        <button type="button" class="primary" id="guideNext"><span></span><svg aria-hidden="true"><use href="#go"/></svg></button>
      </div>
    </div>
    <div id="guideChanges" hidden>
      <div class="eyebrow">0.5.0 · Test build</div>
      <h3>How will this month end?</h3>
      <p>Open Predict → Monthly forecast for estimated visit totals and ranks based on your current pace. These estimates can change as you browse.</p>
      <h3>Follow a site over time</h3>
      <p>Choose a site in Overview or Rankings to see its rank history and busiest days.</p>
      <h3>A first look at Wrapped</h3>
      <p>New here? Try the quick tour before connecting history. Open How it works → Find a feature for directions any time.</p>
      <h3>Privacy and performance</h3>
      <p>The privacy policy is available in How it works. Performance tests now cover large browsing histories using made-up visits.</p>
      <div class="eyebrow guideEarlier">0.4.0 · Predictions and privacy controls</div>
      <h3>Make a prediction</h3>
      <p>Pick a site and a date. Use ~ for a rounded guess or turn it off for an exact number. Open Wrapped after the deadline to see how close you got.</p>
      <h3>Explore a site</h3>
      <p>Pick a site in your rankings to see its busiest days. Look for monthly rank changes when the previous month is available.</p>
      <h3>Choose what people see</h3>
      <p>Open Customize → Site settings to turn on streamer mode, replace icons or separate subdomains. Try the new Heatmap and export cards for Guess, Rivals, badges and your browsing personality.</p>
      <h3>Take the quick tour</h3>
      <p>Find the tour in How it works, along with a place to draft a bug report. Look for the new lime smiley on your toolbar.</p>
      <h3 class="guideEarlier">0.3 · Guess first</h3>
      <p>Guess your top sites, watch the rankings race and compare rivals over a custom date range.</p>
      <h3 class="guideEarlier">0.2 · Play Wrapped</h3>
      <p>Replay monthly highlights, including top pages and your all-time top five.</p>
    </div>
    <div id="guideReport" hidden>
      <p>Make a draft to share yourself. Nothing gets sent. Leave out site names, links, browsing history and personal details.</p>
      <label for="guideDraft">Bug report</label>
      <textarea id="guideDraft" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="8000" dir="auto"></textarea>
      <div class="actions">
        <button type="button" class="primary" id="guideCopy">Copy</button>
        <button type="button" class="outline" id="guideSave"><svg aria-hidden="true"><use href="#download"/></svg>Save .txt</button>
      </div>
      <p id="guideStatus" role="status" class="note"></p>
    </div>`;
  document.body.appendChild(box);
  const find = id => box.querySelector('#guide' + id);
  const steps = [
    ['See your top five', 'Choose “See my top 5” to count visits from your browser history. Your visits stay on this device. Want to guess before the reveal? Pick “Guess first”. “Try a sample” uses made-up visits.'],
    ['Pick a date and press play', 'Choose a week, month, year or custom range at the top. Play Wrapped shows your highlights, top pages and all-time favorites. Choose a site in Rankings to see its rank history and busiest days.'],
    ['Guess a future total', 'Open Predict → Monthly forecast to check your pace. For your own guess, use ~ to round or turn it off to be exact. Background counting starts only if you save a prediction. Choose Remove on its card to stop it.']
  ];
  const template = ['Browser Wrapped 0.5.0 · Test build', '', 'What happened?', '', '', 'Steps to repeat it', '1. ', '2. ', '', 'What did you expect?', '', '', 'Browser and version (optional)', ''].join('\n');
  const draft = find('Draft');
  const status = find('Status');
  let step = 0;
  let session = 0;

  function drawStep(number) {
    step = number;
    const last = step === steps.length - 1;
    find('Walk').dataset.step = String(step);
    find('Step').textContent = `Step ${step + 1} of ${steps.length}`;
    find('Heading').textContent = steps[step][0];
    find('Text').textContent = steps[step][1];
    find('Back').textContent = step ? 'Back' : 'Skip tour';
    find('Next').querySelector('span').textContent = last ? 'Done' : 'Next';
  }
  function show(mode) {
    session++;
    const labels = {Walk:'Quick tour', Changes:'What’s new', Report:'Report a bug'};
    find('Title').textContent = labels[mode];
    for (const key in labels) find(key).hidden = key !== mode;
    if (mode === 'Walk') drawStep(0);
    if (mode === 'Report') {
      draft.value = template;
      status.textContent = 'Closing this dialog clears your draft.';
      syncButtons();
    }
    box.showModal();
    box.scrollTop = 0;
    if (mode === 'Walk') find('Next').focus({preventScroll:true});
  }
  const changes = document.createElement('button');
  const report = document.createElement('button');
  changes.type = report.type = 'button';
  changes.className = report.className = 'outline';
  changes.id = 'whatsNew';
  report.id = 'bugReport';
  changes.textContent = 'What’s new';
  report.textContent = 'Report a bug';
  tour.after(changes, report);
  const helpActions = tour.parentElement;
  helpActions.classList.add('guideActions');
  const index = document.createElement('details');
  index.id = 'guideIndex';
  index.innerHTML = `
    <summary><svg aria-hidden="true"><use href="#tool-search"/></svg>Find a feature<svg aria-hidden="true"><use href="#chev"/></svg></summary>
    <dl>
      <dt>Overview and Rankings</dt><dd>Choose a date at the top, then select a site for its rank history and busiest days. Heatmap shows a year of daily visits.</dd>
      <dt>Play Wrapped and Export</dt><dd>From Overview, play your highlights or use the arrow beside Play to jump to top pages or all-time favorites. Export saves a shareable card.</dd>
      <dt>Guess and Predict</dt><dd>Guess your top five before the reveal. In Predict, open Monthly forecast for pace and rank estimates or save a guess for a future date.</dd>
      <dt>Race and Rivals</dt><dd>Watch sites trade places in Race. Use Rivals for a head-to-head comparison.</dd>
      <dt>Records and Badges</dt><dd>Find personal bests in Records. Check Badges for achievements and progress.</dd>
      <dt>Customize and Exclusions</dt><dd>Open Customize → Site settings for streamer mode, icons and separate subdomains. Use Exclusions to remove sites from live results.</dd>
      <dt>Save month</dt><dd>Keep a local snapshot of a month, then reopen it from the date picker. To remove a snapshot, open Saved months in How it works.</dd>
    </dl>`;
  helpActions.after(index);
  for (const button of [tour, start, changes, report]) button.setAttribute('aria-haspopup','dialog');
  tour.onclick = start.onclick = () => show('Walk');
  changes.onclick = () => show('Changes');
  report.onclick = () => show('Report');
  if (installed && !loadSetting('bw-welcome-seen', false)) firstVisit();
  function firstVisit() {
    const gate = document.getElementById('gate');
    const label = document.getElementById('gLabel');
    const slot = start.nextElementSibling;
    const welcome = document.createElement('aside');
    welcome.id = 'welcome';
    welcome.setAttribute('aria-labelledby', 'welcomeTitle');
    welcome.innerHTML = `
      <svg viewBox="0 0 78 70" aria-hidden="true">
        <g stroke="#141316" stroke-width="2.3">
          <rect x="17" y="12" width="44" height="49" rx="6" fill="#caff54" transform="rotate(13 39 36)"/>
          <g transform="rotate(-10 31 35)">
            <rect x="9" y="11" width="44" height="49" rx="6" fill="#141316"/>
            <rect x="8" y="8" width="44" height="49" rx="6" fill="#fffdf6"/>
            <path d="M8 18h44m-37-5h.2m5 0h.2m5 0h.2"/>
            <circle cx="30" cy="37" r="12" fill="#baa2ff"/>
            <path d="M27 32v10l8-5Z" fill="#141316"/>
          </g>
          <path d="M64 2Q65 11 73 12Q65 13 64 22Q63 13 55 12Q63 11 64 2Z" fill="#fffdf6"/>
        </g>
      </svg>
      <div>
        <h2 id="welcomeTitle">New here?</h2>
        <p>Take a 3-step tour without granting history access.</p>
      </div>
      <div id="welcomeOptions"><button type="button" class="link" id="welcomeSkip" aria-label="Skip welcome">Skip</button></div>`;
    const skip = welcome.querySelector('#welcomeSkip');
    const greeting = document.createElement('div');
    greeting.className = 'eyebrow';
    greeting.textContent = 'Welcome to Browser Wrapped';
    // gate() updates its label after the initial permission check. Wait for
    // that decision to avoid flashing the invitation for connected profiles.
    const observer = new MutationObserver(() => {
      if (access) return finish(welcome.isConnected);
      if (demo || gate.hidden || document.getElementById('guessFirst').hidden) {
        restore();
      } else if (!welcome.isConnected) {
        label.before(greeting);
        label.hidden = true;
        gate.append(welcome);
        skip.before(start);
      }
    });
    observer.observe(label, {childList:true});
    observer.observe(gate, {attributes:true, attributeFilter:['hidden']});
    function restore() {
      if (!welcome.isConnected) return;
      const focused = welcome.contains(document.activeElement);
      slot.before(start);
      welcome.remove();
      greeting.remove();
      label.hidden = false;
      if (focused) start.focus({preventScroll:true});
    }
    function finish(remember) {
      observer.disconnect();
      restore();
      box.removeEventListener('close', tourClosed);
      window.removeEventListener('storage', synced);
      if (remember) storeSetting('bw-welcome-seen', true);
    }
    function tourClosed() {
      if (!demo && !find('Walk').hidden && welcome.isConnected) finish(true);
    }
    function synced(event) {
      if (event.key === 'bw-welcome-seen' && event.newValue === 'true') finish(false);
    }
    skip.onclick = () => finish(true);
    box.addEventListener('close', tourClosed);
    window.addEventListener('storage', synced);
  }
  find('Close').onclick = () => box.close();
  find('Back').onclick = () => step ? drawStep(step - 1) : box.close();
  find('Next').onclick = () => step === steps.length - 1 ? box.close() : drawStep(step + 1);
  box.onclose = () => {
    if (box.open) return;
    session++;
    draft.value = '';
    status.textContent = '';
  };
  function syncButtons() {
    find('Copy').disabled = find('Save').disabled = !draft.value.trim();
  }
  draft.oninput = () => {
    status.textContent = 'Closing this dialog clears your draft.';
    syncButtons();
  };
  find('Copy').onclick = async () => {
    const attempt = session;
    const text = draft.value;
    try {
      await navigator.clipboard.writeText(text);
      if (attempt === session && draft.value === text) status.textContent = 'Copied to your clipboard. Nothing was sent.';
    } catch {
      if (attempt !== session || !box.open || draft.value !== text) return;
      draft.focus();
      draft.select();
      status.textContent = 'Press Ctrl+C or ⌘C to copy the selected text.';
    }
  };
  find('Save').onclick = () => {
    const file = new Blob([draft.value], {type:'text/plain;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'Browser-Wrapped-bug-report.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    status.textContent = 'Check your downloads for the draft. Nothing was sent.';
  };
})();
