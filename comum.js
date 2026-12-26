/* Peças usadas pela Central e pela área do gestor: criar elementos, ícones, links e texto limpo. */
(function () {
  'use strict';
  var N = window.Nucleo;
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
    fechar: 'M6 6l12 12M18 6L6 18', voltar: 'M14 6l-6 6 6 6', cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6', lapis: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', olho: 'M2 12c4-8 16-8 20 0-4 8-16 8-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', semolho: 'M2 12c4-8 16-8 20 0-4 8-16 8-20 0zM4 4l16 16', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    casa: 'M3 11l9-8 9 8M6 9v11h12V9M10 20v-6h4v6', grade: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', conversa: 'M4 4h16v12H10l-5 4v-4H4zM8 9h8M8 12h5', local: 'M12 21c-5-5-7-8-7-11a7 7 0 0 1 14 0c0 3-2 6-7 11zM12 8a2.200 2.200 0 1 0 0 4.400A2.200 2.200 0 0 0 12 8z',
    lua: 'M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z'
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
  /* Figura de cada cartão. O conteúdo guarda só o nome (campo "icone"). */
  var FIGURAS = { boletim: '📊', relogio: '⏰', calendario: '📅', sala: '🧑‍🏫', tela: '💻', pedido: '📝', atestado: '🩺', documento: '📄', historico: '📜', diploma: '🎓', envelope: '📎', trancar: '🔐', balao: '💬', pasta: '🗂️', matricula: '🎒',
    pessoas: '👥', maos: '🤝', dinheiro: '💰', indigena: '🪶', incluir: '♿', quebracabeca: '🧩', escudo: '🛡️', lilas: '💜', coracao: '💚', livro: '📚', carta: '✉️', telefone: '📞', cracha: '🪪', balanca: '⚖️', cursos: '🧭', alvo: '🎯', predio: '🏫',
    blocos: '🎨', sol: '🌅', camera: '📷', trocar: '🔄', caneta: '✍️', ciencia: '🔬', robo: '🤖', planta: '🌱', bola: '⚽', musica: '🎵', trofeu: '🏆', megafone: '📣', onibus: '🚌', comida: '🍽️', mapa: '📍', ideia: '💡', estrela: '⭐' };
  function figura(n) { return h('span', { class: 'fig', 'aria-hidden': 'true', text: FIGURAS[n] || FIGURAS.documento }); }
  var PALETA = ['#2c66c4', '#b0306a', '#8a6414', '#0d7a5f', '#6b46a3', '#b94d14', '#1f7384', '#4a5fb0', '#5b7516', '#b03382', '#23803a', '#a23b3b'];
  /** Cor do cartão pela posição no conteúdo: vizinhos nunca repetem e a cor acompanha o item na página dele. */
  function cor(i) { return '--c:' + PALETA[(i < 0 ? 10 : i) % PALETA.length]; }

  function guardar(k, v) { try { localStorage.setItem('central.' + k, v); } catch (e) {} }
  function ler(k) { try { return localStorage.getItem('central.' + k); } catch (e) { return null; } }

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
  /* Cores dos avisos (letra branca por cima). Sem escolha do gestor, cada aviso pega a primeira que ninguém usa. */
  var CORES_AVISO = { laranja: ['#a03f0d', '#bf5215'], azul: ['#214f9d', '#2f6ac8'], roxo: ['#53349b', '#7450c4'], verde: ['#17602d', '#227c3b'], rosa: ['#8f1d4b', '#bb3067'], turquesa: ['#07565d', '#0d767d'], dourado: ['#6b4e00', '#866300'] };
  function coresAvisos(l) {
    var nomes = Object.keys(CORES_AVISO), tem = function (n) { return nomes.indexOf(n) >= 0; }, usadas = l.map(function (a) { return a.cor; }).filter(tem), r = {};
    l.forEach(function (a, i) { var n = a.cor; if (!tem(n)) { n = nomes.filter(function (x) { return usadas.indexOf(x) < 0; })[0] || nomes[i % nomes.length]; usadas.push(n); } r[a.id] = n; });
    return r;
  }
  function fundoAviso(n) { return 'linear-gradient(135deg, ' + CORES_AVISO[n].join(', ') + ')'; }
  /** Comunicado mostra só o texto (a data de fim serve para sair do site); inscrição mostra prazo e relógio. */
  function comunicado(a) { return a.tipo ? a.tipo === 'comunicado' : !(a.fim && a.link); }
  window.Comum = { comunicado: comunicado, coresAvisos: coresAvisos, fundoAviso: fundoAviso, CORES_AVISO: Object.keys(CORES_AVISO), h: h, icone: icone, link: link, guardar: guardar, ler: ler, limpar: limpar, FIGURAS: Object.keys(FIGURAS), figura: figura, cor: cor };
})();
