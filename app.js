/* Telas da Central. As regras (busca, prazos, links) ficam em nucleo.js e o conteúdo em conteudo.js. */
(function () {
  'use strict';
  var N = window.Nucleo, C = window.CONTEUDO, main = document.getElementById('conteudo');
  var K = window.Comum, h = K.h, icone = K.icone, link = K.link, guardar = K.guardar, ler = K.ler, limpar = K.limpar, figura = K.figura;
  var API = window.CENTRAL_API || '', PREVIA = /[?&]previa=1/.test(location.search) && parent !== window, doServidor = false;
  if (API && !PREVIA) try { var g = JSON.parse(ler('conteudo')); if (bom(g)) { C = g; doServidor = true; } } catch (e) {}

  var publico = ler('publico') === 'servidor' ? 'servidor' : 'estudante';
  function serve(x) { return N.serve(x, publico); }
  function posicao(s) { return N.itens(C).findIndex(function (x) { return x.id === s.id; }); }
  function linha(s) { return h('li', null, link(s.link, { class: 'linha' }, figura(s.icone), h('span', null, h('b', { text: s.nome }), h('small', { text: s.desc })))); }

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
    return caixa;
  }
  document.addEventListener('click', function (ev) { var l = document.getElementById('achados'); if (l && !ev.target.closest('.busca')) l.hidden = true; });

  /* ---------- prazos com relógio ---------- */
  function data(txt) { return new Date(N.momento(txt)).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Araguaina' }) + (txt.length > 10 ? ' às ' + txt.slice(11) : ''); }
  function relogio(ate) {
    var el = h('div', { class: 'relogio', 'aria-hidden': 'true' }, ['dias', 'horas', 'min', 'seg'].map(function (n) { return h('div', null, h('b'), h('span', { text: n })); }));
    el.dataset.ate = ate; marca(el); return el;
  }
  function marca(el) {
    var s = Math.max(0, Math.floor((el.dataset.ate - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
    el.querySelectorAll('b').forEach(function (b, i) { var t = String(v[i]).padStart(2, '0'); if (b.textContent !== t) b.textContent = t; });
    return s;
  }
  setInterval(function () {
    if (document.hidden) return;
    var acabou = false; document.querySelectorAll('.relogio').forEach(function (r) { if (!marca(r)) acabou = true; });
    if (acabou) { var p = document.getElementById('prazos'); if (p) p.replaceWith(prazos()); }
  }, 1000);
  function prazos() {
    var l = N.avisosVisiveis(C.avisos, Date.now(), publico);
    return h('section', { id: 'prazos', class: 'prazos', 'aria-label': 'Prazos do campus', hidden: !l.length }, l.map(function (a) {
      var s = N.situacao(a, Date.now()), antes = s.estado === 'antes', alvo = antes ? N.momento(a.inicio) : N.momento(a.fim, true);
      return h('article', { class: 'prazo ' + (antes ? 'antes' : 'aberto') }, h('h2', { text: a.titulo }),
        h('p', null, h('strong', { text: antes ? 'Abre em ' + data(a.inicio) + (a.fim ? ' e vai até ' + data(a.fim) : '') : a.fim ? 'Aberto até ' + data(a.fim) : 'Aberto' }), a.texto ? h('span', { class: 'mais', text: ' ' + a.texto }) : ''),
        h('div', { class: 'pe' }, alvo ? relogio(alvo) : null, N.linkSeguro(a.link) ? link(a.link, { class: 'claro', text: a.acao || 'Abrir' }) : null));
    }));
  }

  /* ---------- vitrine: filtros e cartões coloridos ---------- */
  var filtro = 'usados';
  function filtros() {
    var todos = N.itens(C).filter(serve);
    return [['usados', 'Mais usados', C.atalhos[publico].map(function (id) { return N.porId(todos, id); }).filter(Boolean)]]
      .concat(C.setores.filter(serve).map(function (s) { return [s.id, s.nome, C.servicos.filter(function (x) { return x.setor === s.id && serve(x); })]; }),
        [['sites', 'Feitos no campus', C.sites.filter(serve)], ['todos', 'Todos', C.servicos.concat(C.sites).filter(serve)]])
      .filter(function (f) { return f[2].length; });
  }
  function cartao(s, i, l) {
    var st = N.porId(C.setores, s.setor), grupo = st ? st.nome : 'Feitos no campus';
    return h('li', { 'data-grupo': filtro === 'todos' && (!i || l[i - 1].setor !== s.setor) ? grupo : null, style: K.cor(posicao(s)) + ';--n:' + Math.min(i, 12) }, link(s.link, { class: 'cartao' }, h('div', { class: 'tampa' }, figura(s.icone), h('h3', null, h('span', { class: s.curto ? 'longo' : null, text: s.nome }), s.curto ? h('span', { class: 'nome-curto', text: s.curto }) : null)),
      h('div', { class: 'corpo' }, h('p', { text: s.desc }))));
  }
  function vitrine() {
    var fs = filtros(), chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar por assunto' }), grade = h('ul', { class: 'vitrine', id: 'vitrine' });
    if (!fs.some(function (f) { return f[0] === filtro; })) filtro = 'usados';
    function mostra() { var f = fs.find(function (x) { return x[0] === filtro; }) || fs[0]; grade.classList.toggle('apps', f[0] === 'usados'); grade.replaceChildren.apply(grade, f[2].map(cartao)); chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f[0])); }); }
    fs.forEach(function (f) { chips.append(h('button', { type: 'button', class: 'chip', 'data-f': f[0], text: f[1] + (f[0] === 'usados' ? '' : ' (' + f[2].length + ')'), onclick: function () { filtro = f[0]; mostra(); } })); });
    mostra();
    return h('section', { id: 'servicos', 'aria-label': 'Serviços' }, h('h2', { class: 'tit', text: 'Serviços' }), chips, grade);
  }
  function secretaria() {
    var c = C.contatos.cores, g = C.contatos.gerencia;
    function ficha(url, ic, nome, valor) { return link(url, null, icone(ic), h('div', null, h('span', { text: nome }), h('b', { text: valor }))); }
    return h('section', { class: 'sobre', id: 'secretaria' }, h('h2', { text: 'Não achou? Fale com a secretaria' }), h('p', { text: 'A ' + c.nome + ' (' + c.completo + ') cuida de matrícula, documentos e requerimentos.' }),
      h('div', { class: 'fichas' }, c.whatsapp && ficha('https://wa.me/' + c.whatsapp, 'conversa', 'WhatsApp', 'Chamar agora'), c.telefone && ficha('tel:+55' + c.telefone.replace(/\D/g, ''), 'telefone', 'Telefone', c.telefone),
        c.email && ficha('mailto:' + c.email, 'carta', 'E-mail', c.email), g && g.whatsapp && ficha('https://wa.me/' + g.whatsapp, 'conversa', 'Gerência de Ensino', 'WhatsApp'), ficha(C.mapa, 'local', 'Onde fica', 'Abrir no mapa')));
  }
  function inicio() {
    var b = busca();
    function escolher(p) {
      return h('button', { type: 'button', 'data-p': p, 'aria-pressed': String(p === publico), text: p === 'estudante' ? 'Sou estudante' : 'Sou servidor', onclick: function () {
        if (p === publico) return;
        publico = p; filtro = 'usados'; guardar('publico', p);
        troca.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.p === p)); }); resto();
      } });
    }
    var troca = h('div', { class: 'publico', role: 'group', 'aria-label': 'Mostrar primeiro o que serve para' }, escolher('estudante'), escolher('servidor'));
    var capa = h('section', { class: 'capa' }, h('h1', { tabindex: '-1', text: 'O que você precisa hoje?' }), h('p', { text: 'Notas, horários, documentos, auxílios e inscrições.' }), h('div', { class: 'linha-busca' }, b, troca));
    function resto() { while (capa.nextSibling) capa.nextSibling.remove(); main.append(prazos(), vitrine(), secretaria()); }
    main.replaceChildren(capa); resto();
    document.title = 'Central do Estudante | IFTO Campus Gurupi';
  }

  /* ---------- páginas de texto ---------- */
  function contato(c) {
    return h('aside', { class: 'lado' }, h('h2', { text: 'Fale com a ' + c.nome }), h('p', { text: c.completo }),
      c.whatsapp && link('https://wa.me/' + c.whatsapp, { text: 'Chamar no WhatsApp' }), c.email && link('mailto:' + c.email, { text: c.email }), c.telefone && link('tel:+55' + c.telefone.replace(/\D/g, ''), { text: c.telefone }));
  }
  function pagina(id) {
    var p = C.paginas.find(function (x) { return x.id === id && !x.oculto; }), volta = h('a', { class: 'volta', href: '#/' }, icone('voltar'), 'Voltar ao início');
    if (!p) p = { titulo: 'Página não encontrada', resumo: 'O endereço mudou ou a página saiu do ar. Volte ao início e use a busca.' };
    var t = h('div', { class: 'texto' }); t.append(limpar(p.html));
    var dono = N.itens(C).findIndex(function (x) { return x.link === '#/pagina/' + id; });
    document.body.style.setProperty('--c', K.cor(dono).slice(4));
    main.replaceChildren(h('article', { class: 'pagina', style: K.cor(dono) }, volta, h('header', { class: 'tampa' }, figura(p.icone || 'ideia'), h('div', null, h('h1', { tabindex: '-1', text: p.titulo }), h('p', { text: p.resumo }))), p.html ? t : null, C.contatos[p.contato] ? contato(C.contatos[p.contato]) : null));
    document.title = p.titulo + ' | Central do Estudante';
  }

  /* ---------- editais (lidos do portal do IFTO por um robô: site/robo) ---------- */
  var EDITAIS = null, verTodos = false;
  function dia(t) { return t ? t.slice(8, 10) + '/' + t.slice(5, 7) + (t.slice(0, 4) !== String(new Date().getFullYear()) ? '/' + t.slice(0, 4) : '') : ''; }
  function cartaoEdital(e) {
    var s = N.situacaoEdital(e, Date.now()), u = s.ultimo;
    return h('li', { class: 'edital ' + s.estado }, h('p', { class: 'topo-ed' }, h('b', { text: e.numero ? 'Edital ' + e.numero : 'Edital' }), h('span', { class: 'selo', text: s.nome })),
      h('h2', { text: e.curto || e.titulo }), e.resumo || e.objeto ? h('p', { text: e.resumo || e.objeto }) : null,
      h('dl', null, e.quem ? [h('dt', { text: 'Para quem' }), h('dd', { text: e.quem })] : null, e.inscricao || e.periodo ? [h('dt', { text: e.inscricao ? 'Inscrição' : 'Período' }), h('dd', { text: e.inscricao || e.periodo })] : null,
        u ? [h('dt', { text: 'Novidade' }), h('dd', null, link(u.link, { text: u.nome }), u.data ? ' em ' + dia(u.data) : '')] : null),
      h('div', { class: 'acoes' }, link(e.link, { class: 'botao', text: 'Abrir no portal' }),
        e.docs && e.docs.length ? h('details', null, h('summary', { text: 'Documentos (' + e.docs.length + ')' }), h('ul', null, e.docs.map(function (d) { return h('li', null, link(d.link, { text: d.nome }), d.data ? h('small', { text: ' ' + dia(d.data) }) : null); }))) : null));
  }
  function editais() {
    var corpo = h('div', { class: 'editais', 'aria-live': 'polite' }), portal = 'https://portal.ifto.edu.br/gurupi/campus-gurupi/seletivos';
    document.body.style.setProperty('--c', '#1f6f8b');
    main.replaceChildren(h('article', { class: 'pagina larga', style: '--c:#1f6f8b' }, h('a', { class: 'volta', href: '#/' }, icone('voltar'), 'Voltar ao início'),
      h('header', { class: 'tampa' }, figura('megafone'), h('div', null, h('h1', { tabindex: '-1', text: 'Editais do campus' }), h('p', { text: 'O que está valendo, em poucas palavras.' }))), corpo));
    document.title = 'Editais | Central do Estudante';
    function mostra() {
      var l = N.ordenarEditais(EDITAIS.editais, Date.now()), abertos = l.filter(function (e) { return N.situacaoEdital(e, Date.now()).estado !== 'fim'; }), fim = l.filter(function (e) { return abertos.indexOf(e) < 0; });
      corpo.replaceChildren(
        abertos.length ? h('ul', { class: 'lista-ed' }, abertos.map(cartaoEdital)) : h('p', { class: 'vazio', text: 'Nenhum edital em andamento agora.' }),
        fim.length ? h('button', { type: 'button', class: 'chip ver-fim', 'aria-expanded': String(verTodos), text: (verTodos ? 'Esconder' : 'Ver') + ' os encerrados ou com resultado (' + fim.length + ')', onclick: function () { verTodos = !verTodos; mostra(); corpo.querySelector('.ver-fim').focus(); } }) : '',
        verTodos && fim.length ? h('ul', { class: 'lista-ed' }, fim.map(cartaoEdital)) : '',
        h('p', { class: 'nota-ed' }, 'Resumos para facilitar a leitura: vale o que está no edital. Lido do ', link(portal, { text: 'portal do IFTO' }), ' em ' + new Date(EDITAIS.conferido).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Araguaina' }).replace(',', ' às') + '.'));
    }
    if (EDITAIS) { mostra(); return; }
    corpo.append(h('p', { class: 'vazio', text: 'Carregando os editais...' }));
    fetch('editais.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (!Array.isArray(d.editais)) throw 0; EDITAIS = d; if (corpo.isConnected) mostra(); })
      .catch(function () { corpo.replaceChildren(h('p', { class: 'vazio' }, 'Não deu para carregar a lista agora. Veja os editais ', link(portal, { text: 'no portal do IFTO' }), '.')); });
  }

  /* ---------- foto da capa ---------- */
  function foto() {
    var f = C.capa && C.capa.foto, r = document.documentElement;
    function por(v) { if (!N.fotoSegura(v)) return; r.style.setProperty('--foto', 'url("' + v + '")'); r.classList.add('com-foto'); }
    if (!f) { r.classList.remove('com-foto'); return; }
    if (N.fotoSegura(f)) return por(f);
    var g = ler('foto.' + f); if (g) return por(g);
    if (!API) return;
    pedir('acao=imagem&id=' + encodeURIComponent(f)).then(function (x) {
      if (!x.foto) return;
      try { Object.keys(localStorage).forEach(function (k) { if (/^central\.foto\./.test(k)) localStorage.removeItem(k); }); } catch (e) {}
      guardar('foto.' + f, x.foto); por(x.foto);
    }).catch(function () {});
  }

  /* ---------- conteúdo publicado pelo gestor ---------- */
  function pedir(q) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 20000);
    return fetch(API + '?' + q, { signal: c.signal }).then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function bom(c) { return c && c.versao && ['avisos', 'servicos', 'sites', 'paginas', 'setores'].every(function (k) { return Array.isArray(c[k]); }) && c.atalhos && c.contatos && c.contatos.cores && Array.isArray(c.redes); }
  /** Troca o conteúdo sem atrapalhar quem está usando: mantém a rolagem e espera se a pessoa estiver buscando. */
  function trocar(novo) {
    var b = document.getElementById('busca');
    if (b && (b.value || document.activeElement === b)) { setTimeout(trocar, 3000, novo); return; }
    var y = scrollY; C = novo; rodape(); foto(); desenha(); scrollTo({ top: y, behavior: 'instant' });
  }
  function atualizar() {
    pedir('acao=conteudo&v=' + (doServidor ? C.versao : 0)).then(function (r) { if (bom(r.conteudo)) { doServidor = true; guardar('conteudo', JSON.stringify(r.conteudo)); trocar(r.conteudo); } }).catch(function () {});
  }

  function rodape() {
    document.getElementById('rodape').replaceChildren(h('div', null,
      h('section', null, h('h2', { text: 'IFTO Campus Gurupi' }), h('p', { text: C.endereco })),
      h('section', null, h('h2', { text: 'Acompanhe o campus' }), C.redes.map(function (r) { return link(r[1], { text: r[0] }); }), API ? h('a', { href: 'gestor.html', text: 'Área do gestor' }) : null)));
  }

  /* ---------- barra de baixo (só aparece no celular) ---------- */
  function noInicio() { if (document.getElementById('busca')) return; history.pushState(null, '', '#/'); desenha(); }
  function vai(id) { var e = document.getElementById(id); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - 10, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
  function barra() {
    function b(ic, nome, faz) { return h('button', { type: 'button', onclick: function () { noInicio(); faz(); } }, icone(ic), h('span', { text: nome })); }
    document.body.append(h('nav', { class: 'barra-cel', 'aria-label': 'Atalhos' },
      b('casa', 'Início', function () { scrollTo({ top: 0, behavior: 'instant' }); }),
      b('lupa', 'Buscar', function () { document.getElementById('busca').focus({ preventScroll: true }); vai('busca'); }),
      b('grade', 'Serviços', function () { document.querySelector('.chip[data-f=todos]').click(); vai('servicos'); }),
      h('button', { type: 'button', 'data-ir': 'editais', onclick: function () { location.hash = '#/editais'; } }, icone('documento'), h('span', { text: 'Editais' })),
      b('conversa', 'Contato', function () { vai('secretaria'); })));
  }

  var primeira = true;
  function desenha() {
    var m = location.hash.match(/^#\/pagina\/([\w-]+)$/);
    var sub = !!m || /^#\/./.test(location.hash); document.body.classList.toggle('interna', sub);
    document.querySelectorAll('[data-ir=editais]').forEach(function (e) { if (location.hash === '#/editais') e.setAttribute('aria-current', 'page'); else e.removeAttribute('aria-current'); });
    if (location.hash === '#/editais') editais(); else if (sub) pagina(m ? m[1] : ''); else inicio();
  }
  function rota() {
    if (location.hash === '#conteudo') return;
    desenha();
    if (!primeira) { scrollTo({ top: 0, behavior: 'instant' }); main.querySelector('h1').focus({ preventScroll: true }); }
    primeira = false;
  }

  var tema = document.getElementById('tema'), raiz = document.documentElement;
  function escuro() { return raiz.dataset.tema ? raiz.dataset.tema === 'escuro' : matchMedia('(prefers-color-scheme: dark)').matches; }
  function pintaTema() { tema.replaceChildren(icone(escuro() ? 'sol' : 'lua')); }
  tema.addEventListener('click', function () { raiz.dataset.tema = escuro() ? 'claro' : 'escuro'; guardar('tema', raiz.dataset.tema); pintaTema(); });

  addEventListener('hashchange', rota);
  pintaTema(); rodape(); foto(); barra(); rota();
  if (PREVIA) {
    addEventListener('message', function (ev) { if (ev.origin === location.origin && ev.source === parent && ev.data && bom(ev.data.previa)) { C = ev.data.previa; rodape(); foto(); desenha(); } });
    parent.postMessage('central-previa-pronta', location.origin);
  } else if (API) atualizar();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !PREVIA) navigator.serviceWorker.register('sw.js');
})();
