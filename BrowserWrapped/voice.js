// Local lines for the site countdown. No URLs, titles or search terms enter the copy.
(() => {
  'use strict';

  const lines = new Map([
    ['google.com', [
      'Did you ever find what you were looking for?',
      'Somewhere out there, page two is still waiting.',
      'The front door of the internet gets a lot of traffic.'
    ]],
    ['roblox.com', [
      'How many tabs does it take to pick one hat?',
      'The avatar editor deserves its own loading screen.',
      'Somewhere, a blocky little guy is dressed to impress.'
    ]],
    ['chatgpt.com', [
      'A short answer, for once.',
      'Of course the chatbot ended up in a numbered list.',
      'This could have been a twelve-point list. You got lucky.'
    ]],
    ['youtube.com', [
      'The next video starts in five, four, three…',
      'This spot on the chart is unskippable.',
      'One little red play button. So many side quests.'
    ]],
    ['spotify.com', [
      'A Wrapped inside a Wrapped. How very meta.',
      'If your browsing had a soundtrack, here are the credits.',
      'Somewhere in here is the perfect song for the credits.'
    ]],
    ['pinterest.com', [
      'A mood board for the mood boards.',
      'Put a pin in this one.',
      'The internet got a corkboard and things escalated.'
    ]],
    ['github.com', [
      'The results are in. Ready to merge?',
      'One small click for you, one more green square in spirit.',
      'The changelog for this recap is getting interesting.'
    ]],
    ['twitch.tv', [
      'Chat, is this real?',
      'Can we get a clip of this?',
      'The purple corner of the internet goes live.'
    ]],
    ['discord.com', [
      'This slide could have been a group chat.',
      'Somewhere, a microphone is still muted.',
      'A little server icon gets a very big slide.'
    ]],
    ['reddit.com', [
      'There is probably a subreddit for this exact chart.',
      'The comments section has entered the chat.'
    ]],
    ['wikipedia.org', [
      'Every blue link is the start of a side quest.',
      'A rabbit hole with footnotes.'
    ]],
    ['instagram.com', [
      'This ranking looks good in portrait mode.',
      'One more slide for the carousel.'
    ]],
    ['tiktok.com', [
      'A short video would have finished by now.',
      'A whole slide with no scrolling required.'
    ]],
    ['netflix.com', [
      'An opening credit you can actually skip.',
      'A cameo in the recap.'
    ]],
    ['figma.com', [
      'The pixels have voted.',
      'This spot looks perfectly aligned.'
    ]],
    ['canva.com', [
      'A template for making the charts.',
      'An excellent excuse to try another font.'
    ]],
    ['pixlr.com', [
      'This ranking has layers.',
      'The pixels made it through the final edit.'
    ]],
    ['tumblr.com', [
      'The reblog button gets a moment in the spotlight.',
      'This slide would look great with a custom theme.'
    ]],
    ['minecraft.net', [
      'A perfect place to build a podium.',
      'A little square on a very round planet.'
    ]]
  ]);

  // Keep roasts focused on the product and its quirks, regardless of rank.
  const kind = new Map([
    ['google.com',['A starting point for so many questions.', 'Every search starts somewhere.']],
    ['roblox.com',['A little space for creativity and play.', 'A world of games and tiny outfit choices.']],
    ['chatgpt.com',['A little room for a big question.', 'Ideas can start with a few words.']],
    ['youtube.com',['Save a seat for the little red play button.', 'A big screen moment for a video favorite.']],
    ['spotify.com',['A place on the chart for the music.', 'Every recap deserves a soundtrack.']],
    ['pinterest.com',['A whole wall of little ideas.', 'A little inspiration, one pin at a time.']],
    ['github.com',['A spot for works in progress.', 'The tiniest edit can make a project click.']],
    ['twitch.tv',['A live appearance in the recap.', 'The chat gets a little screen time.']],
    ['discord.com',['Room on the list for a group chat.', 'A friendly wave to the server list.']],
    ['reddit.com',['There’s a community for almost anything.', 'A spot for the conversations behind the headlines.']],
    ['wikipedia.org',['For the joy of finding out.', 'A big library of little details.']],
    ['instagram.com',['A little photo break.', 'A spot in your highlight reel.']],
    ['tiktok.com',['A little screen full of big ideas.', 'Short clips, big entrance.']],
    ['netflix.com',['A pause for the opening credits.', 'There’s a seat on the sofa for this one.']],
    ['figma.com',['A place for ideas to take shape.', 'Three cheers for the design canvas.']],
    ['canva.com',['A bright spot for the design studio.', 'A fresh canvas makes the list.']],
    ['pixlr.com',['A moment for the finishing touches.', 'Picture perfect.']],
    ['tumblr.com',['A scrapbook of small discoveries.', 'A place for the beautifully specific.']],
    ['minecraft.net',['Big worlds start with a single block.', 'A little adventure made the list.']]
  ]);
  const roast = new Map([
    ['google.com',['And the top search result is still an ad.', 'Did you mean absolutely anything else?']],
    ['roblox.com',['Item unavailable. The price went up anyway.', 'Three hats and somehow they all clip.']],
    ['chatgpt.com',['Great question! Here are 47 unnecessary bullet points.', 'A ten-word answer, padded to the length of a novel.']],
    ['youtube.com',['Two unskippable ads just to see this slide.', 'Even the skip button needs a skip button.']],
    ['spotify.com',['Shuffle has rediscovered the same six songs.', 'Another playlist called Mix. Groundbreaking.']],
    ['pinterest.com',['One original image. Four thousand identical pins.', 'The link to the tutorial leads to another pin.']],
    ['github.com',['It worked on my machine. Case closed.', 'Your branch is 736 commits behind.']],
    ['twitch.tv',['The ad break is now streaming live.', 'The stream will return after these nine messages.']],
    ['discord.com',['One ping. Thirty unread channels. Zero context.', 'The microphone was working until the call started.']],
    ['reddit.com',['Post removed. Please read rule 48, paragraph 7.', 'Someone answered this in 2012. They deleted it.']],
    ['wikipedia.org',['This slide needs a citation.', 'The footnotes have footnotes.']],
    ['instagram.com',['Everything but the people you follow.', 'A photo app with a suspicious number of videos.']],
    ['tiktok.com',['Part two is nowhere to be found.', 'The original sound, now on every single video.']],
    ['netflix.com',['Cancelled after one season. The cliffhanger stays.', 'The trailer starts before the title loads.']],
    ['figma.com',['Frame 984 is looking very organized.', 'Final version. Final final. Actually final 12.']],
    ['canva.com',['That one element costs extra, obviously.', 'The perfect font. Premium, of course.']],
    ['pixlr.com',['The blur tool has gone too far.', 'Every layer is named Layer 1 copy.']],
    ['tumblr.com',['The theme works best in a browser from 2009.', 'That blog changed its URL again.']],
    ['minecraft.net',['The launcher would like to update the launcher.', 'Another update. The mods are in shambles.']]
  ]);

  const number = n => n.toLocaleString('en-US');
  const visits = n => number(n) + (n === 1 ? ' visit' : ' visits');
  const days = n => number(n) + (n === 1 ? ' day' : ' days');
  const sites = n => number(n) + (n === 1 ? ' site' : ' sites');

  function quip(site, count, rank, recap = {}, intensity=globalThis.WrappedPrefs?.intensity) {
    const rows = recap.top || [];
    const ahead = rows[rank-2]?.count;
    const behind = rows[rank]?.count;
    const options = (intensity==='friendly'?kind:intensity==='ruthless'?roast:lines).get(site);
    // Rotate lines between months but keep a given reveal stable on replay.
    if (options) {
      const month = Number(recap.key?.slice(-2)) || 0;
      return options[(month + rank + count) % options.length];
    }
    if(intensity==='friendly') {
      return [
        'A well-earned place at the top of the chart.',
        'A little silver for the runner-up.',
        'Rounding out your top three.',
        'A familiar face in fourth place.',
        'A spot in the final five.'
      ][rank-1] || 'A spot on your list.';
    }
    if(intensity==='ruthless') {
      return [
        'This site needs its own parking space in the tab bar.',
        'A stunning victory over third place.',
        'Bronze. Just fancy copper, really.',
        'The podium only came with three steps.',
        'Still waiting for that participation trophy.'
      ][rank-1] || 'The judges have gone home.';
    }
    if (ahead === count || behind === count) return 'A tie on visits. The alphabet got the deciding vote.';
    if (ahead > count && ahead - count <= Math.max(2, ahead * 0.1)) {
      return 'Photo finish. Just ' + visits(ahead - count) + ' behind #' + (rank - 1) + '.';
    }
    if (rank === 1 && behind && count >= behind * 2) return 'At least twice the visits of the runner-up.';
    if (count === 1) return 'One visit was enough to make the cut.';
    if (rank === 1 && rows.length === 1) return 'A solo act.';
    if (rank === 5) return 'The final name on the guest list.';
    if (rank === 4) return 'Just outside the medal ceremony.';
    if (rank === 3) return 'A little bronze for the bookmarks bar.';
    if (rank === 2) return 'Silver looks good on this one.';
    return 'A round of applause for the top spot.';
  }

  function personality(recap) {
    const { total, unique, top, story } = recap;
    const active = story?.activeDays ?? recap.days?.filter(n => n > 0).length ?? 0;
    const best = top[0]?.count || 0;
    const second = top[1]?.count || 0;
    const peak = story?.hour;
    // Use the recorded figures directly. A visit says nothing about time spent.
    if (total < 10) return {
      title: 'Day tripper',
      detail: 'A quick snapshot so far. ' + visits(total) + ' across ' + sites(unique) + '.'
    };
    if (best > total / 2) return {
      title: 'The regular',
      detail: 'One site got more than half your visits. That’s ' + number(best) + ' out of ' + number(total) + '.'
    };
    if (second && best + second >= total / 3 && best - second <= best * 0.05) return {
      title: 'Double act',
      detail: best === second
        ? 'Your two leading sites tied with ' + visits(best) + ' each.'
        : 'Your two leading sites finished just ' + visits(best - second) + ' apart.'
    };
    if (peak && peak.count >= 5 && peak.count >= total / 8 && peak.hour < 10) {
      const hour = (peak.hour || 12) + ' AM';
      return {
        title: peak.hour < 5 ? 'Night owl' : 'Early bird',
        detail: 'The hour starting at ' + hour + ' was your busiest, with ' + visits(peak.count) + ' in total.'
      };
    }
    if (unique >= 100 || unique >= total / 2) return {
      title: 'Web explorer',
      detail: 'You covered ' + sites(unique) + ' in ' + visits(total) + '. Quite the tour.'
    };
    if (active >= 21) return {
      title: 'Steady rhythm',
      detail: 'Your browser recorded ' + visits(total) + ' across ' + days(active) + '.'
    };
    const leaders = top.reduce((sum, entry) => sum + entry.count, 0);
    if (leaders >= total * 0.75) return {
      title: 'The curator',
      detail: 'Your top ' + top.length + ' got ' + number(leaders) + ' of your ' + visits(total) + '.'
    };
    return {
      title: 'The wanderer',
      detail: visits(total - leaders) + ' went to sites outside your top ' + top.length + '.'
    };
  }

  globalThis.RecapVoice = Object.freeze({quip, personality});
})();
