// Classic Stropper.com - the header, menu and data reads shared by every page.
// The page markup, menu, colours and query rules are Tom Willard's, from his PHP:
// stropper_navigation.php, stropper_index_main.php, stropper_view_details.php, stropper_list3.php.
// Where his pages read MySQL, these read the same records from this app's own database.

var CLASSIC = (function () {
  var APP_ID = '6aef7ea3490a3928d32a4982';
  var local = /^(localhost|127\.)/.test(location.hostname);
  var API = (local ? 'https://app.base44.com' : '') + '/api/apps/' + APP_ID + '/entities/';
  var MEDIA = 'https://media.base44.com/images/public/' + APP_ID + '/';
  var LOGO = MEDIA + '6058fc7ccd71c0fa1d4d3a2efc09267a_stropLOGO_Red_2.png';
  var LEFT = MEDIA + 'baa7879237f47677dd286ed01a202632_iconLtArrow_20x20.gif';
  var RIGHT = MEDIA + 'e21a882465429464ff63cca74fc40ba7_iconRtArrow_20x20.gif';

  // His Links table. Add entries here: [name, address].
  var LINKS = [
    ['ShaveWorld.org', 'https://shaveworld.org'],
    ['Stropper.com (new site)', '/'],
  ];

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  // nl2br(stripslashes(...)) as in his pages
  function nl2br(v) {
    return esc(v).replace(/\r?\n/g, '<br>');
  }

  // stropper_navigation.php: the logo bar, the line under it and the menu buttons.
  function header() {
    return (
      "<table class='center'>" +
      "<tr class='tr3'>" +
      "<td class='td15'><img src='" + LOGO + "' width='400' height='96' alt='Stropper.com'></td>" +
      "<td class='td4'>The World of Razor Sharpeners</td>" +
      '</tr>' +
      '</table>' +
      "<table class='center'>" +
      "<tr class='tr3'>" +
      "<td class='td3'>This site represents the most comprehensive listing of razor sharpeners on the web. It can be researched using the query function found on the home page.</td>" +
      '</tr>' +
      '</table>' +
      '<table class="center">' +
      '<tr class="tr1">' +
      '<td class="td3"><a href="stropper_index_main.html" class="button">&nbsp;&nbsp;&nbsp;Home&nbsp;&nbsp;&nbsp;</a></td>' +
      '<td class="td3"><a href="stropper_view_links.html" class="button">&nbsp;&nbsp;&nbsp;Links&nbsp;&nbsp;&nbsp;</a></td>' +
      '<td class="td3"><a href="stropper_collectors.html" class="button">Collectors</a></td>' +
      '<td class="td3"><a href="stropper_contact_view.html" class="button">&nbsp;&nbsp;Contact&nbsp;&nbsp;</a></td>' +
      '<td class="td3"><a href="stropper_help.html" class="button">&nbsp;&nbsp;&nbsp;&nbsp;Help&nbsp;&nbsp;&nbsp;&nbsp;</a></td>' +
      '<td class="td3"><a href="stropper_list3.html" class="button">&nbsp;&nbsp;&nbsp;&nbsp;List&nbsp;&nbsp;&nbsp;&nbsp;</a></td>' +
      '<td class="td3"><a href="/admin" class="button">&nbsp;&nbsp;Admin&nbsp;&nbsp;</a></td>' +
      '</tr>' +
      '</table>'
    );
  }

  function writeHeader() {
    document.getElementById('classic-header').innerHTML = header();
  }

  // Every sharpener, in pages of 500, kept for the visit so moving between pages is instant.
  var FIELDS = 'id,name,description,manufacturer,type,country,patent,blade,value,rarity,comment,collection,copies,images';
  var CACHE = 'classic_stropper_sharpeners_v1';
  function getJSON(url) {
    return fetch(url, { headers: { 'X-App-Id': APP_ID } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function loadAll() {
    try {
      var cached = sessionStorage.getItem(CACHE);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) {}
    var all = [];
    function page(skip) {
      return getJSON(API + 'Sharpener?sort=name&limit=500&skip=' + skip + '&fields=' + FIELDS).then(function (rows) {
        all = all.concat(rows || []);
        if (rows && rows.length === 500) return page(skip + 500);
        all.sort(function (a, b) {
          return String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' });
        });
        try {
          sessionStorage.setItem(CACHE, JSON.stringify(all));
        } catch (e) {}
        return all;
      });
    }
    return page(0);
  }
  function loadOne(id) {
    return getJSON(API + 'Sharpener/' + encodeURIComponent(id));
  }
  function loadCollectors() {
    return getJSON(API + 'Collector?sort=name&limit=1000&q=' + encodeURIComponent(JSON.stringify({ approved: true })));
  }

  // MySQL LIKE is case-insensitive: 'x%' = starts with, '%x%' = contains.
  function starts(v, s) {
    return !s || String(v == null ? '' : v).toLowerCase().indexOf(String(s).toLowerCase()) === 0;
  }
  function contains(v, s) {
    return !s || String(v == null ? '' : v).toLowerCase().indexOf(String(s).toLowerCase()) !== -1;
  }

  function params() {
    var p = new URLSearchParams(location.search);
    var o = {};
    p.forEach(function (v, k) {
      o[k] = v;
    });
    return o;
  }

  function unavailable(el) {
    el.innerHTML = '<p>Unable to connect to the database server at this time.</p>';
  }

  return {
    esc: esc,
    nl2br: nl2br,
    writeHeader: writeHeader,
    loadAll: loadAll,
    loadOne: loadOne,
    loadCollectors: loadCollectors,
    starts: starts,
    contains: contains,
    params: params,
    unavailable: unavailable,
    LEFT: LEFT,
    RIGHT: RIGHT,
    LINKS: LINKS,
  };
})();
