/* Fake fixture data for the Inbox template. Nothing here is real. */
window.INBOX_DATA = (function () {
  var now = Date.now(), h = 36e5, d = 864e5;
  var people = {
    ana: ['Ana Thomas', 'ana@northwind.example'], leo: ['Leo Grey', 'leo@northwind.example'],
    mia: ['Mia Kato', 'mia@lumen.example'], sam: ['Sam Okafor', 'sam@lumen.example'],
    ivy: ['Ivy Chen', 'ivy@harbor.example'], raj: ['Raj Patel', 'raj@harbor.example'],
    zoe: ['Zoe Martin', 'zoe@fieldnotes.example'], tom: ['Tom Ruiz', 'tom@fieldnotes.example'],
    eli: ['Eli Novak', 'eli@quarry.example'], noa: ['Noa Levi', 'noa@quarry.example']
  };
  var subjects = [
    ['Q4 planning numbers', 'ana', ['leo', 'mia'], 'Hi team,\n\nThe **Q4 numbers** are in. Highlights:\n\n- Revenue up 12% quarter over quarter\n- Churn flat at 2.1%\n- Two new enterprise logos\n\nFull breakdown in the [dashboard](#). Let me know before Friday if anything looks off.'],
    ['Offsite venue shortlist', 'leo', ['ana'], 'Three options made the cut. My vote is the lake house, it has the best rooms for breakouts.\n\n> Ship less, finish more.\n\nBudget sheet attached.'],
    ['Design review notes', 'mia', ['sam', 'ivy'], 'Notes from today:\n\n1. Inbox density feels right on desktop\n2. Mobile needs a back affordance\n3. Use `Toast` for undo, never a dialog\n\nNext review Tuesday.'],
    ['Invoice #4821', 'raj', [], 'Please find invoice **#4821** for October services. Payment terms are net 30.'],
    ['Weekend hike?', 'zoe', ['tom'], 'Forecast looks clear. Trailhead at 8, coffee after. Who is in?'],
    ['Contract redlines', 'eli', ['noa'], 'Redlines on sections 4 and 7. The indemnity clause is the only blocker.'],
    ['Launch checklist', 'sam', ['mia', 'ana', 'leo', 'ivy'], 'Checklist for launch day:\n\n- Feature flags on at 9:00\n- Status page ready\n- Support macros updated'],
    ['Lunch Thursday', 'ivy', [], 'Thai place on 3rd? 12:30 works for me.'],
    ['Re: API rate limits', 'tom', ['eli'], 'We hit the limit twice yesterday. Proposal: batch the sync and back off on `429`.'],
    ['Board deck draft', 'noa', ['ana'], 'First pass of the deck is up. Slides 6 to 9 still need numbers.']
  ];
  var threads = [];
  for (var i = 0; i < 60; i++) {
    var s = subjects[i % subjects.length], from = people[s[1]];
    var t = now - (i < 3 ? i * 1.3 * h + 20 * 6e4 : i * 0.9 * d);
    var msgs = [], n = 1 + (i % 3);
    for (var k = 0; k < n; k++) {
      var who = k === 0 ? s[1] : (s[2][k - 1] || s[1]);
      msgs.push({ from: people[who][0], email: people[who][1], at: new Date(t - (n - 1 - k) * 2 * h).toISOString(),
        body: k === n - 1 ? s[3] : 'Earlier in this thread: ' + s[0].toLowerCase() + '. Replying inline below.' });
    }
    threads.push({
      id: 't' + i, subject: s[0] + (i >= subjects.length ? ' (' + (Math.floor(i / subjects.length) + 1) + ')' : ''),
      from: from[0], email: from[1], participants: [s[1]].concat(s[2]).map(function (p) { return people[p][0]; }),
      at: new Date(t).toISOString(), unread: i % 4 === 0 || i < 2, starred: i % 7 === 0,
      folder: i % 11 === 5 ? 'sent' : i % 13 === 7 ? 'drafts' : 'inbox',
      snippet: s[3].replace(/[*#>`\[\]\(\)-]/g, '').replace(/\s+/g, ' ').slice(0, 90), messages: msgs
    });
  }
  return { me: 'Riley Park', people: people, threads: threads };
})();
