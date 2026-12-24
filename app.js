/* Telas da Central. As regras (busca, prazos, links) ficam em nucleo.js e o conteúdo em conteudo.js. */
(function () {
  'use strict';
  var N = window.Nucleo, C = window.CONTEUDO, main = document.getElementById('conteudo');
  var ICONES = {
    boletim: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3', relogio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2', calendario: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
    sala: 'M3 5h18v11H3zM8 20h8M12 16v4M9 12a3 3 0 0 1 6 0M12 9V8', tela: 'M3 5h18v12H3zM8 21h8M7 9h6M7 12h9', pedido: 'M8 4H5v17h14V4h-3M8 3h8v4H8zM9 13l2 2 4-4',
    atestado: 'M5 3h14v18H5zM12 8v7M8.5 11.5h7', documento: 'M6 3h9l4 4v14H6zM14 3v5h5', diploma: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6', pasta: 'M3 6h6l2 3h10v10H3z',
    pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.500.8 3.500 2.800 3.500 5.500',
    maos: 'M12 9c-1.500-3-6-2.500-6 1 0 3 6 6 6 6s6-3 6-6c0-3.500-4.500-4-6-1zM3 20h18', incluir: 'M12 6a1.800 1.800 0 1 0 0-3.600A1.800 1.800 0 0 0 12 6zM5 9l7 1 7-1M12 10v5M12 15l-3.500 6M12 15l3.500 6',
    escudo: 'M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6zM9 12l2 2 4-4', coracao: 'M12 20S4 15 4 9.500C4 5 10 4 12 8c2-4 8-3 8 1.500C20 15 12 20 12 20z',
    livro: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14', carta: 'M3 6h18v13H3zM3 7l9 7 9-7',
    telefone: 'M6 3h4l1.500 5-2.500 2a12 12 0 0 0 5 5l2-2.500 5 1.500v4c0 2-2 3-4 3C10 20 4 14 3 7c0-2 1-4 3-4z', balanca: 'M12 4v16M7 20h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z',
    blocos: 'M4 4h7v7H4zM13 13h7v7h-7zM4 13h7v7H4zM16.500 4v7M13 7.500h7', sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    camera: 'M4 7h4l1.500-3h5L16 7h4v13H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', trocar: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', lupa: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L21 21',
    fechar: 'M6 6l12 12M18 6L6 18', voltar: 'M14 6l-6 6 6 6', lua: 'M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z'
  };

  function h(tag, at) {
    var e = document.createElement(tag);
    for (var k in at || {}) {
      if (at[k] == null || at[k] === false) continue;
      if (k === 'text') e.textContent = at[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), at[k]); else e.setAttribute(k, at[k] === true ? '' : at[k]);
    }
    [].slice.call(arguments, 2).forEach(function p(f) { if (Array.isArray(f)) f.forEach(p); else if (f != null) e.append(f); });
    return e;
  }
  function icone(nome) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONES[nome] || ICONES.documento); s.append(p); return s;
  }
  function link(url, at) {
    url = N.linkSeguro(url); at = at || {};
    if (url) at.href = url;
    if (/^https?:/i.test(url)) { at.target = '_blank'; at.rel = 'noopener'; }
    return h.apply(null, ['a', at].concat([].slice.call(arguments, 2)));
  }
  function guardar(k, v) { try { localStorage.setItem('central.' + k, v); } catch (e) {} }
  function ler(k) { try { return localStorage.getItem('central.' + k); } catch (e) { return null; } }

  var publico = ler('publico') === 'servidor' ? 'servidor' : 'estudante';
  function serve(x) { return N.serve(x, publico); }
  function linha(s) { return h('li', null, link(s.link, { class: 'linha' }, icone(s.icone), h('span', null, h('b', { text: s.nome }), h('small', { text: s.desc })))); }

  /* ---------- busca ---------- */
  function busca() {
    var campo = h('input', { type: 'search', id: 'busca', placeholder: 'Ex.: atestado, histórico, bolsa', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Buscar um serviço', 'aria-controls': 'achados' });
    var lista = h('div', { class: 'achados', id: 'achados', hidden: true }), aviso = h('span', { role: 'status', class: 'pular' });
    var limpar = h('button', { class: 'limpar', type: 'button', 'aria-label': 'Limpar a busca', hidden: true, onclick: function () { campo.value = ''; ver(); campo.focus(); } }, icone('fechar'));
    function ver() {
      var t = campo.value.trim(), r = N.buscar(C, t, publico).slice(0, 8);
      limpar.hidden = !campo.value; lista.hidden = !t; lista.replaceChildren(); aviso.textContent = '';
      if (!t) return;
      if (r.length) lista.append(h('ul', { class: 'lista' }, r.map(linha)));
      else lista.append(h('p', null, 'Nada com esse nome. Tente outra palavra ou ', link('mailto:' + C.contatos.cores.email, { text: 'escreva para a CORES' }), '.'));
      aviso.textContent = r.length ? r.length + (r.length > 1 ? ' resultados' : ' resultado') : 'Nenhum resultado';
    }
    campo.addEventListener('input', ver);
    campo.addEventListener('focus', function () { if (campo.value.trim()) lista.hidden = false; });
    var caixa = h('div', { class: 'busca', role: 'search' }, h('div', { class: 'campo' }, icone('lupa'), campo, limpar), lista, aviso);
    caixa.addEventListener('keydown', function (ev) {
      var ls = [].slice.call(lista.querySelectorAll('a')), i = ls.indexOf(document.activeElement);
      if (ev.key === 'Escape') { lista.hidden = true; campo.focus(); lista.hidden = true; }
      else if (ev.key === 'Enter' && ev.target === campo && ls[0]) ls[0].click();
      else if (ev.key === 'ArrowDown' && ls.length) { ev.preventDefault(); lista.hidden = false; (ls[i + 1] || ls[0]).focus(); }
      else if (ev.key === 'ArrowUp' && i >= 0) { ev.preventDefault(); (i ? ls[i - 1] : campo).focus(); }
    });
    caixa.procurar = function (t) { campo.value = t; ver(); campo.focus(); };
    return caixa;
  }
  document.addEventListener('click', function (ev) { var l = document.getElementById('achados'); if (l && !ev.target.closest('.busca, .exemplos')) l.hidden = true; });

  /* ---------- início ---------- */
  function mosaico(anima) {
    var todos = N.itens(C), n = N.avisosVisiveis(C.avisos, Date.now(), publico).length;
    var bola = h('li', { style: '--n:0' }, h('a', { class: 'bola', href: '#agora', onclick: function (ev) { ev.preventDefault(); document.getElementById('agora').scrollIntoView(); document.getElementById('agora').focus({ preventScroll: true }); } },
      n ? [h('strong', { text: n }), n > 1 ? 'prazos no campus' : 'prazo no campus'] : 'Avisos do campus'));
    return h('ul', { class: 'mosaico' + (anima ? ' entra' : ''), 'aria-label': 'Mais usados' }, bola, C.atalhos[publico].map(function (id, i) {
      var s = todos.find(function (x) { return x.id === id; });
      return s && h('li', { style: '--n:' + (i + 1) }, link(s.link, { class: 'quadro', title: s.nome }, icone(s.icone), h('span', { text: s.curto || s.nome })));
    }));
  }
  function dia(txt) { return new Date(N.momento(txt)).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Araguaina' }); }
  function prazo(a) {
    var s = N.situacao(a, Date.now());
    if (s.estado === 'antes') return h('div', { class: 'prazo antes' }, 'Abre em', h('strong', { text: dia(a.inicio) }), a.fim ? 'vai até ' + dia(a.fim) : null);
    if (s.dias == null) return h('div', { class: 'prazo antes' }, h('strong', { text: 'Aberto' }));
    return h('div', { class: 'prazo' + (s.dias <= 2 ? ' fim' : '') }, 'Aberto até', h('strong', { text: dia(a.fim) }), s.dias === 0 ? 'termina hoje' : s.dias === 1 ? 'termina amanhã' : 'faltam ' + s.dias + ' dias');
  }
  function avisos() {
    var l = N.avisosVisiveis(C.avisos, Date.now(), publico);
    return h('section', { class: 'faixa' }, h('h2', { id: 'agora', tabindex: '-1', text: 'Prazos do campus' }),
      l.length ? h('ul', { class: 'avisos' }, l.map(function (a) { return h('li', null, prazo(a), h('div', null, h('h3', { text: a.titulo }), a.texto && h('p', { text: a.texto })), N.linkSeguro(a.link) ? link(a.link, { class: 'botao', text: a.acao || 'Abrir' }) : null); }))
        : h('p', { class: 'vazio', text: 'Nenhuma inscrição aberta agora. Quando abrir, aparece aqui.' }));
  }
  function setores() {
    var l = C.setores.filter(serve), largo = matchMedia('(min-width: 641px)').matches;
    return h('section', { class: 'faixa' }, h('h2', { text: 'Todos os serviços' }), h('div', { class: 'setores' }, l.map(function (s, i) {
      var itens = C.servicos.filter(function (x) { return x.setor === s.id && serve(x); });
      return itens.length ? h('details', { class: 'setor', open: largo || i === 0 }, h('summary', { onclick: function (ev) { if (matchMedia('(min-width: 641px)').matches) ev.preventDefault(); } }, h('h3', { text: s.nome }), h('p', { text: s.resumo })), h('ul', { class: 'lista' }, itens.map(linha))) : null;
    })));
  }
  function sites() {
    var l = C.sites.filter(serve); if (!l.length) return null;
    return h('section', { class: 'faixa feitos' }, h('h2', { text: 'Feitos aqui no campus' }), h('p', { text: 'Sites criados no Campus Gurupi para facilitar a vida de quem estuda e trabalha aqui.' }),
      h('ul', { class: 'sites' }, l.map(function (s) { return h('li', null, link(s.link, { class: 'site ' + (/^(folha|ipe|mata|cereja)$/.test(s.cor) ? s.cor : '') }, icone(s.icone), h('b', { text: s.nome }), h('span', { text: s.desc }))); })));
  }
  function inicio(anima) {
    var b = busca(), lugar = h('div', null, mosaico(anima));
    function escolher(p) {
      return h('button', { type: 'button', 'data-p': p, 'aria-pressed': String(p === publico), text: p === 'estudante' ? 'Sou estudante' : 'Sou servidor', onclick: function () {
        if (p === publico) return;
        publico = p; guardar('publico', p);
        troca.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.p === p)); });
        lugar.replaceChildren(mosaico(true)); resto();
      } });
    }
    var troca = h('div', { class: 'publico', role: 'group', 'aria-label': 'Mostrar primeiro o que serve para' }, escolher('estudante'), escolher('servidor'));
    var capa = h('section', { class: 'capa' }, h('div', null, h('h1', { tabindex: '-1', text: 'O que você precisa resolver hoje?' }),
      h('p', { class: 'apoio', text: 'Notas, horários, documentos, auxílios e inscrições do Campus Gurupi.' }), b,
      h('p', { class: 'exemplos' }, 'Experimente: ', ['histórico', 'atestado', 'auxílio'].map(function (t) { return h('button', { type: 'button', text: t, onclick: function () { b.procurar(t); } }); })), troca), lugar);
    function resto() { while (capa.nextSibling) capa.nextSibling.remove(); [avisos(), setores(), sites()].forEach(function (x) { if (x) main.append(x); }); }
    main.replaceChildren(capa); resto();
    document.title = 'Central do Estudante | IFTO Campus Gurupi';
  }

  /* ---------- páginas de texto ---------- */
  var PODE = /^(H2|H3|P|UL|OL|LI|STRONG|B|EM|I|BR|A|BLOCKQUOTE)$/;
  /** Copia só as marcações permitidas: o texto vem do gestor e não pode trazer código. */
  function limpar(html) {
    var doc = new DOMParser().parseFromString(String(html || ''), 'text/html'), f = document.createDocumentFragment();
    (function copia(de, para) {
      de.childNodes.forEach(function (n) {
        if (n.nodeType === 3) return para.append(n.nodeValue);
        if (n.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE|SVG|MATH)$/i.test(n.tagName)) return;
        if (!PODE.test(n.tagName)) return copia(n, para);
        var e = n.tagName === 'A' ? link(n.getAttribute('href')) : document.createElement(n.tagName);
        if (n.classList.contains('botao') || n.classList.contains('romano')) e.className = n.classList.contains('botao') ? 'botao' : 'romano';
        para.append(e); copia(n, e);
      });
    })(doc.body, f);
    return f;
  }
  function contato(c) {
    return h('aside', { class: 'lado' }, h('h2', { text: 'Fale com a ' + c.nome }), h('p', { text: c.completo }),
      c.whatsapp && link('https://wa.me/' + c.whatsapp, { text: 'Chamar no WhatsApp' }), c.email && link('mailto:' + c.email, { text: c.email }), c.telefone && link('tel:+55' + c.telefone.replace(/\D/g, ''), { text: c.telefone }));
  }
  function pagina(id) {
    var p = C.paginas.find(function (x) { return x.id === id && !x.oculto; }), volta = h('a', { class: 'volta', href: '#/' }, icone('voltar'), 'Voltar ao início');
    if (!p) p = { titulo: 'Página não encontrada', resumo: 'O endereço mudou ou a página saiu do ar. Volte ao início e use a busca.' };
    var t = h('div', { class: 'texto' }); t.append(limpar(p.html));
    main.replaceChildren(h('article', { class: 'pagina' }, volta, h('div', null, h('h1', { tabindex: '-1', text: p.titulo }), h('p', { class: 'resumo', text: p.resumo }), t), C.contatos[p.contato] ? contato(C.contatos[p.contato]) : null));
    document.title = p.titulo + ' | Central do Estudante';
  }

  function rodape() {
    var c = C.contatos.cores;
    document.getElementById('rodape').replaceChildren(h('div', null,
      h('section', null, h('h2', { text: 'Onde estamos' }), h('p', { text: C.endereco }), link(C.mapa, { text: 'Abrir no mapa' })),
      h('section', null, h('h2', { text: c.nome + ', a secretaria do campus' }), h('div', null, link('mailto:' + c.email, { text: c.email })), h('div', null, link('tel:+55' + c.telefone.replace(/\D/g, ''), { text: c.telefone }))),
      h('section', null, h('h2', { text: 'Acompanhe o campus' }), C.redes.map(function (r) { return h('div', null, link(r[1], { text: r[0] })); }))));
  }

  var primeira = true;
  function rota() {
    var m = location.hash.match(/^#\/pagina\/([\w-]+)$/), alvo = location.hash === '#conteudo';
    if (alvo) return;
    if (m || /^#\/./.test(location.hash)) pagina(m ? m[1] : ''); else inicio(primeira);
    if (!primeira) { scrollTo({ top: 0, behavior: 'instant' }); main.querySelector('h1').focus({ preventScroll: true }); }
    primeira = false;
  }

  var tema = document.getElementById('tema'), raiz = document.documentElement;
  function escuro() { return raiz.dataset.tema ? raiz.dataset.tema === 'escuro' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function pintaTema() { tema.replaceChildren(icone(escuro() ? 'sol' : 'lua')); }
  tema.addEventListener('click', function () { raiz.dataset.tema = escuro() ? 'claro' : 'escuro'; guardar('tema', raiz.dataset.tema); pintaTema(); });

  matchMedia('(min-width: 641px)').addEventListener('change', function (m) { if (m.matches) document.querySelectorAll('.setor').forEach(function (d) { d.open = true; }); });
  addEventListener('hashchange', rota);
  pintaTema(); rodape(); rota();
  window.Central = { limpar: limpar };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
