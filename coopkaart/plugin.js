/* Co-opkaart plugin. Plak op je website:
   <div data-coopkaart data-thema="wonen" data-wijk="Zuidoost" data-hoogte="520"></div>
   <script src="https://JOUW-ADRES/plugin.js" async></script>
   thema: wonen | energie | voedsel | hergebruik | ontmoeten (leeg = alles)
   wijk: Centrum | Noord | West | Nieuw-West | Zuid | Oost | Zuidoost | Weesp (leeg = heel Amsterdam) */
(function () {
  var s = document.currentScript || document.querySelector('script[src*="plugin.js"]');
  var basis = s.src.replace(/plugin\.js.*$/, '');
  document.querySelectorAll('[data-coopkaart]').forEach(function (el) {
    if (el.dataset.klaar) return; el.dataset.klaar = '1';
    var p = new URLSearchParams();
    if (el.dataset.thema) p.set('thema', el.dataset.thema);
    if (el.dataset.wijk) p.set('wijk', el.dataset.wijk);
    if (el.dataset.lijst) p.set('lijst', el.dataset.lijst);
    var f = document.createElement('iframe');
    f.src = basis + 'embed.html?' + p.toString();
    f.title = 'Co-opkaart: gemeenschapsinitiatieven in Amsterdam';
    f.loading = 'lazy';
    f.style.cssText = 'width:100%;border:0;border-radius:10px;height:' + (parseInt(el.dataset.hoogte, 10) || 520) + 'px';
    el.appendChild(f);
  });
})();
