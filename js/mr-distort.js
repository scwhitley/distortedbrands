// Mr. Distort page: weekly schedule and live status from the public Google Calendar.
// The API key only works on sites allowed in its Google Cloud settings (add distortedbrands.com/*).
(function () {
  var CALENDAR_ID = 'mrdistort1@gmail.com';
  var API_KEY = 'AIzaSyBYIwQDOhLOtyh5pYWbLRVbUdssHW0Pfck';
  var TWITCH = 'https://www.twitch.tv/mrdistort';
  var list = document.getElementById('md-sched');
  var live = document.getElementById('md-live');
  if (!list && !live) return;

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function time(d) {
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET';
  }
  function setLive(text, on) {
    if (!live) return;
    var sp = live.querySelector('span'); sp.textContent = text; sp.classList.remove('skel-text');
    live.classList.toggle('on', !!on);
  }

  var now = new Date();
  var weekStart = new Date(now); weekStart.setHours(0, 0, 0, 0); weekStart.setDate(now.getDate() - now.getDay());
  var weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 7);
  var url = 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(CALENDAR_ID) + '/events' +
    '?key=' + API_KEY + '&singleEvents=true&orderBy=startTime&maxResults=50&timeMin=' + encodeURIComponent(weekStart.toISOString());

  fetch(url)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      var events = (data.items || []).map(function (it) {
        var s = it.start && (it.start.dateTime || it.start.date);
        if (!s) return null;
        var e = it.end && (it.end.dateTime || it.end.date);
        var start = new Date(s);
        return { title: it.summary || 'Stream', start: start, end: e ? new Date(e) : new Date(start.getTime() + 7200000) };
      }).filter(Boolean);

      if (list) {
        var week = events.filter(function (e) { return e.start >= weekStart && e.start < weekEnd; });
        list.innerHTML = week.length ? week.map(function (e) {
          var isLive = now >= e.start && now < e.end;
          var past = e.end <= now;
          return '<div class="md-slot' + (isLive ? ' on' : '') + (past ? ' past' : '') + '">' +
            '<div class="md-day"><b>' + DAYS[e.start.getDay()] + '</b><span class="mono">' + MONTHS[e.start.getMonth()] + ' ' + e.start.getDate() + '</span></div>' +
            '<div class="md-what"><strong>' + esc(e.title) + '</strong><span class="mono">' + (isLive ? 'Live now' : time(e.start)) + '</span></div></div>';
        }).join('') : '<p class="md-muted">No streams scheduled this week. Check back soon.</p>';
      }

      var on = events.filter(function (e) { return now >= e.start && now < e.end; })[0];
      var next = events.filter(function (e) { return e.start > now; })[0];
      if (on) setLive('Live now: ' + on.title, true);
      else if (next) setLive('Next stream ' + DAYS[next.start.getDay()] + ' ' + time(next.start), false);
      else setLive('Offline · Watch on Twitch', false);
    })
    .catch(function () {
      if (list) list.innerHTML = '<p class="md-muted">The schedule couldn\'t load. Check <a href="' + TWITCH + '" target="_blank" rel="noopener">Twitch</a> for the next stream.</p>';
      setLive('Watch on Twitch', false);
    });
})();

// Live stat counts: YouTube from the Data API (same browser key), Twitch from a Netlify function.
(function () {
  function fmt(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return n.toLocaleString('en-US');
  }
  function put(key, n) {
    var el = document.querySelector('[data-live="' + key + '"]');
    if (!el || typeof n !== 'number' || isNaN(n)) return;
    el.textContent = fmt(n);
    var tag = el.parentNode.querySelector('.md-livetag') || el.closest('.md-stat').querySelector('.md-livetag');
    if (tag) tag.hidden = false;
  }
  if (!document.querySelector('[data-live]')) return;

  var YT_KEY = 'AIzaSyBYIwQDOhLOtyh5pYWbLRVbUdssHW0Pfck';
  fetch('https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle=%40Mr_Distort&key=' + YT_KEY)
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      var st = d.items && d.items[0] && d.items[0].statistics;
      if (!st) return;
      if (!st.hiddenSubscriberCount) put('youtube-subs', Number(st.subscriberCount));
      put('youtube-views', Number(st.viewCount));
    })
    .catch(function () {});

  fetch('/.netlify/functions/twitch-followers')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { put('twitch-followers', d.followers); })
    .catch(function () {});
})();
