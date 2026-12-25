/* AutoLine – vozila iz Sanity administracije */
(function () {
  'use strict';
  var cfg = window.AUTOLINE_SANITY || {};
  var API = '2024-01-01';

  function url(query, params) {
    var q = 'https://' + cfg.projectId + '.apicdn.sanity.io/v' + API + '/data/query/' + (cfg.dataset || 'production') + '?query=' + encodeURIComponent(query);
    Object.keys(params || {}).forEach(function (k) { q += '&$' + k + '=' + encodeURIComponent(JSON.stringify(params[k])); });
    return q;
  }
  var FIELDS = '{_id, _createdAt, "slug": slug.current, marka, model, varijanta, cena, staraCena, oznaka, godiste, kilometraza, gorivo, menjac, karoserija, kubikaza, snaga, pogon, boja, vlasnika, kratakOpis, opis, oprema, "slike": slike[].asset->url}';

  function fetchJSON(u, ms) {
    return new Promise(function (resolve) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; resolve(null); } }, ms || 4000);
      fetch(u).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!done) { done = true; clearTimeout(t); resolve(j && j.result); }
      }).catch(function () { if (!done) { done = true; clearTimeout(t); resolve(null); } });
    });
  }
  function img(u, w) { return u ? u + '?w=' + (w || 900) + '&fit=max&auto=format' : ''; }

  function toCard(v) {
    return {
      id: 'cms-' + v._id,
      name: [v.marka, v.model].filter(Boolean).join(' '),
      motor: v.varijanta || '',
      body: v.karoserija || '',
      year: v.godiste || 0,
      cc: v.kubikaza || 0,
      fuel: v.gorivo || '',
      gear: v.menjac || '',
      price: v.cena || 0,
      km: v.kilometraza || 0,
      foto: img((v.slike || [])[0], 900),
      opis: v.kratakOpis || '',
      oznaka: v.oznaka || 'Novo u ponudi',
      link: 'vozilo.html?v=' + encodeURIComponent(v.slug || v._id)
    };
  }

  window.AUTOLINE_CMS = [];
  window.autolineVozila = function () {
    if (!cfg.projectId) return Promise.resolve([]);
    return fetchJSON(url('*[_type == "vozilo" && prodato != true && defined(slug.current)] | order(_createdAt desc) ' + FIELDS), 3500).then(function (list) {
      window.AUTOLINE_CMS = (list || []).map(toCard).reverse();
      return list || [];
    });
  };
  window.autolineVozilo = function (slug) {
    if (!cfg.projectId) return Promise.resolve(null);
    return fetchJSON(url('*[_type == "vozilo" && (slug.current == $s || _id == $s)][0] ' + FIELDS, {s: slug}), 8000);
  };
  window.autolineImg = img;
})();
