/* Área do gestor: edita uma cópia do conteúdo no navegador; nada muda no site até tocar em Publicar. */
(function () {
  'use strict';
  var N = window.Nucleo, K = window.Comum, h = K.h, icone = K.icone, raiz = document.getElementById('g'), API = window.CENTRAL_API || '';
  var token = '', conta = null, base = null, obra = null, aba = '';

  /* ---------- servidor ---------- */
  function api(acao, dados) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 45000);
    return fetch(API, { method: 'POST', body: JSON.stringify(Object.assign({ acao: acao }, token ? { token: token } : {}, dados || {})), signal: c.signal })
      .then(function (r) { return r.json(); }, function () { throw new Error('Não foi possível falar com o servidor. Confira a internet e tente de novo.'); })
      .then(function (r) { if (r.erro) { var e = new Error(r.erro); e.r = r; if (r.sair) sair(r.erro); throw e; } return r; }, function (e) { throw e.r || /internet/.test(e.message) ? e : new Error('O servidor respondeu algo inesperado. Tente de novo.'); })
      .finally(function () { clearTimeout(t); });
  }
  /** A senha nunca sai daqui: vai só a chave derivada dela. */
  function derivar(login, senha) {
    var e = new TextEncoder();
    return crypto.subtle.importKey('raw', e.encode(senha), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('central-gurupi|' + login.trim().toLowerCase()), iterations: 210000 }, k, 256); })
      .then(function (b) { return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); });
  }
  function sessao(v) { token = v || ''; try { if (v) sessionStorage.setItem('central.token', v); else sessionStorage.removeItem('central.token'); } catch (e) {} }

  var tRecado; function recado(t) { var r = document.getElementById('recado'); r.textContent = t; clearTimeout(tRecado); tRecado = setTimeout(function () { r.textContent = ''; }, 6000); }

  /* ---------- formulários ---------- */
  var seq = 0;
  function campo(rot, el, dica) { var id = 'd' + (++seq); if (dica) el.setAttribute('aria-describedby', id); return h('label', { class: 'campo2' }, h('span', { text: rot }), el, dica && h('small', { id: id, text: dica })); }
  function entrada(v, at) { var e = h('input', Object.assign({ type: 'text' }, at)); e.value = v || ''; return e; }
  function area(v, at) { var e = h('textarea', at); e.value = v || ''; return e; }
  function escolha(v, ops, at) { var s = h('select', at, ops.map(function (o) { return h('option', { value: o[0], text: o[1] }); })); s.value = v == null ? '' : v; return s; }
  function marcas(rot, ops, sel, dica) { var f = h('fieldset', { class: 'campo2' }, h('legend', { text: rot }), dica && h('small', { text: dica }), ops.map(function (o) { return h('label', { class: 'marca-op' }, h('input', { type: 'checkbox', value: o[0], checked: sel.indexOf(o[0]) >= 0 }), o[1]); })); f.valor = function () { return [].map.call(f.querySelectorAll('input:checked'), function (i) { return i.value; }); }; return f; }
  function botoes(rot, nomes, sel, desenho) { var g = 'r' + (++seq), f = h('fieldset', { class: 'campo2' }, h('legend', { text: rot }), h('div', { class: 'icones' }, nomes.map(function (n) { return h('label', { title: n }, h('input', { type: 'radio', name: g, value: n, checked: n === sel, 'aria-label': n }), desenho(n)); }))); f.valor = function () { var i = f.querySelector('input:checked'); return i ? i.value : ''; }; return f; }
  function formulario(campos, rotulo, enviar, extras) {
    var erro = h('p', { class: 'erro', role: 'alert' }), b = h('button', { class: 'b forte', type: 'submit', text: rotulo });
    return h('form', { class: 'f', novalidate: true, onsubmit: function (ev) {
      ev.preventDefault(); erro.textContent = ''; b.disabled = true; b.textContent = 'Aguarde…';
      Promise.resolve().then(enviar).catch(function (e) { erro.textContent = e.message; erro.scrollIntoView({ block: 'nearest' }); }).then(function () { b.disabled = false; b.textContent = rotulo; });
    } }, campos, h('div', { class: 'acoes' }, h('div', { style: 'flex:1 1 100%' }, erro), b, extras));
  }
  function janela(titulo, corpo, grande) {
    var d = h('dialog', { class: grande ? 'grande' : '', 'aria-label': titulo }, h('div', { class: 'corpo' }, h('h2', { text: titulo }), corpo));
    d.addEventListener('close', function () { d.remove(); }); document.body.append(d); d.showModal(); return d;
  }
  function cancelar() { return h('button', { class: 'b', type: 'button', text: 'Cancelar', onclick: function (ev) { ev.target.closest('dialog').close(); } }); }
  function perguntar(titulo, texto, sim, f, perigo) { var d = janela(titulo, [h('p', { text: texto }), h('div', { class: 'acoes' }, h('button', { class: 'b ' + (perigo ? 'perigo' : 'forte'), type: 'button', text: sim, onclick: function () { d.close(); f(); } }), cancelar())]); }
  function exigir(erros) { if (erros.length) throw new Error(erros.join(' ')); }
  /** "ifto.edu.br" vira https://ifto.edu.br; e-mail vira mailto:. */
  function arrumarLink(v) { v = v.trim(); if (!v || N.linkSeguro(v)) return v; if (/^[^\s@/]+@[^\s@/]+\.\w+$/.test(v)) return 'mailto:' + v; if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(v)) return 'https://' + v; return v; }
  function campoLink(v, rot) { var e = entrada(v, { list: 'paginas', inputmode: 'url', autocomplete: 'off' }); return { el: campo(rot || 'Link', e, 'Cole o endereço ou escolha uma página da Central.'), valor: function () { return arrumarLink(e.value); } }; }
  function apelido(t, col) { var b = N.normalizar(t).replace(/ /g, '-').slice(0, 40).replace(/-+$/, '') || 'item', id = b, i = 2; while (N.LISTAS.some(function (c) { return N.porId(obra[c], id) || N.porId(base[c], id); })) id = b + '-' + i++; return id; }
  var PUBLICOS = [['todos', 'Todos'], ['estudante', 'Só estudantes'], ['servidor', 'Só servidores']];

  /* ---------- entrada ---------- */
  function telaEntrar(msg) {
    var login = entrada('', { autocomplete: 'username', autocapitalize: 'none' }), senha = entrada('', { type: 'password', autocomplete: 'current-password' });
    raiz.replaceChildren(h('div', { class: 'entrar' }, h('h1', { text: 'Gestor da Central' }), h('p', { text: msg || 'Entre para mudar avisos, serviços e textos do site.' }),
      formulario([campo('Login', login), campo('Senha', senha)], 'Entrar', function () { return derivar(login.value, senha.value).then(function (k) { return api('entrar', { login: login.value, chave: k }); }).then(function (r) { sessao(r.token); return abrir(); }); }, h('a', { class: 'b', style: 'text-decoration:none;color:inherit', href: './', text: 'Voltar à Central' }))));
    login.focus();
  }
  function senhaBoa(a, b) { if (a.length < 10) throw new Error('A senha precisa ter pelo menos 10 caracteres.'); if (b != null && a !== b) throw new Error('As duas senhas estão diferentes.'); }
  function telaPrimeira() {
    var cod = entrada('', { autocomplete: 'off' }), nome = entrada('', { autocomplete: 'name' }), login = entrada('', { autocomplete: 'username', autocapitalize: 'none' }), s1 = entrada('', { type: 'password', autocomplete: 'new-password' }), s2 = entrada('', { type: 'password', autocomplete: 'new-password' });
    raiz.replaceChildren(h('div', { class: 'entrar' }, h('h1', { text: 'Primeiro acesso' }), h('p', { text: 'Crie o gestor geral, que edita tudo e dá acesso aos setores.' }),
      formulario([campo('Código', cod, 'Está na aba "Leia-me" da planilha da Central.'), campo('Seu nome', nome), campo('Login', login, 'Curto e sem espaços, como gerencia.'), campo('Senha', s1, 'Pelo menos 10 caracteres.'), campo('Repita a senha', s2)], 'Criar e entrar', function () {
        senhaBoa(s1.value, s2.value); return derivar(login.value, s1.value).then(function (k) { return api('primeiroAcesso', { codigo: cod.value, nome: nome.value, login: login.value, chave: k, conteudo: window.CONTEUDO }); }).then(function (r) { sessao(r.token); return abrir(); });
      })));
  }
  function sair(msg) { document.querySelectorAll('dialog,.previa').forEach(function (d) { d.remove(); }); sessao(''); conta = null; telaEntrar(msg); }

  /* ---------- rascunho neste navegador ---------- */
  function chaveRasc() { return 'rascunho.' + conta.login; }
  function salvarRascunho() { var d = N.diferencas(base, obra); K.guardar(chaveRasc(), d.length ? JSON.stringify(d) : ''); return d; }
  function abrir() {
    return api('carregar').then(function (r) {
      conta = r.conta; base = r.conteudo; obra = N.clone(base);
      try { var d = JSON.parse(K.ler(chaveRasc()) || '[]'); if (d.length) { var a = N.aplicar(base, d); obra = a.conteudo; recado(a.conflitos.length ? 'Seu rascunho voltou, menos o que outra pessoa já mudou: ' + a.conflitos.map(N.nomeDe).join(', ') + '.' : 'Seu rascunho não publicado voltou.'); } } catch (e) {}
      aba = ''; painel();
    });
  }
  addEventListener('beforeunload', function (ev) { if (document.querySelector('dialog form')) ev.preventDefault(); });

  /* ---------- painel ---------- */
  function posso(col, id, x) { return N.pode(conta, base, { col: col, id: id, depois: x === undefined ? atual(col, id) : x }); }
  function atual(col, id) { return col === 'contatos' ? obra.contatos[id] : N.porId(obra[col], id); }
  function lista(col) { return (obra[col] || []).filter(function (x) { return N.porId(base[col], x.id) ? posso(col, x.id) : true; }); }
  var ABAS = {
    avisos: ['Avisos', telaAvisos], servicos: ['Serviços', telaServicos, function () { return conta.geral || conta.setores.length; }], paginas: ['Páginas', telaPaginas, function () { return conta.geral || conta.paginas.length; }],
    sites: ['Sites do campus', telaSites, geral], atalhos: ['Atalhos', telaAtalhos, geral], contatos: ['Contatos', telaContatos, function () { return conta.geral || conta.paginas.length; }], capa: ['Foto da capa', telaCapa, geral],
    acessos: ['Acessos', telaAcessos, geral], historico: ['Histórico', telaHistorico, geral], senha: ['Minha senha', telaSenha]
  };
  function geral() { return conta.geral; }
  function painel() {
    var d = salvarRascunho(), n = d.length; aba = aba || 'avisos';
    raiz.replaceChildren(
      h('header', { class: 'barra' }, h('h1', null, 'Gestor da Central', h('small', { text: n ? n + (n > 1 ? ' mudanças ainda não publicadas' : ' mudança ainda não publicada') : 'Tudo publicado. Você entrou como ' + conta.nome + '.' })),
        n ? h('button', { class: 'b', type: 'button', text: 'Descartar', onclick: function () { perguntar('Descartar as mudanças?', 'O que você mudou e não publicou será perdido. O site continua como está.', 'Descartar', function () { obra = N.clone(base); painel(); }, true); } }) : null,
        h('button', { class: 'b', type: 'button', text: 'Ver prévia', onclick: previa }), h('button', { class: 'b forte', type: 'button', id: 'publicar', disabled: !n, text: 'Publicar', onclick: publicar }), h('button', { class: 'b', type: 'button', text: 'Sair', onclick: function () { sair(); } })),
      h('div', { class: 'painel' }, h('nav', { class: 'abas', 'aria-label': 'O que editar' }, Object.keys(ABAS).filter(function (k) { return !ABAS[k][2] || ABAS[k][2](); }).map(function (k) { return h('button', { type: 'button', 'aria-current': k === aba ? 'page' : null, text: ABAS[k][0], onclick: function () { aba = k; painel(); scrollTo(0, 0); } }); })),
        h('section', { class: 'area' }, h('h2', { text: ABAS[aba][0] }), ABAS[aba][1]())),
      h('datalist', { id: 'paginas' }, obra.paginas.map(function (p) { return h('option', { value: '#/pagina/' + p.id, text: p.titulo }); })));
  }
  function dica(t) { return h('p', { class: 'dica', text: t }); }
  function publicar() {
    var d = N.diferencas(base, obra), avisos = conta.geral ? N.conferir(obra) : [], b = h('button', { class: 'b forte', type: 'button', text: 'Publicar agora' }), erro = h('p', { class: 'erro', role: 'alert' });
    var j = janela('Publicar no site', [h('p', { text: 'Vai mudar:' }), h('ul', null, d.map(function (m) { return h('li', { text: (m.ordem ? 'Nova ' : m.antes && !m.depois && N.LISTAS.indexOf(m.col) >= 0 ? 'Excluir ' : !m.antes ? 'Incluir ' : 'Mudar ') + N.nomeDe(m) }); })),
      avisos.length ? h('div', { class: 'alerta' }, 'Vale conferir:', h('ul', null, avisos.map(function (t) { return h('li', { text: t }); }))) : null, erro, h('div', { class: 'acoes' }, b, cancelar())]);
    b.onclick = function () {
      b.disabled = true; b.textContent = 'Publicando…'; erro.textContent = '';
      api('publicar', { mudancas: d }).then(function (r) { base = r.conteudo; obra = N.clone(base); j.close(); painel(); recado('Publicado. O site já mostra a versão nova.'); })
        .catch(function (e) { erro.textContent = e.message; b.disabled = false; b.textContent = 'Publicar agora'; if (e.r && e.r.conflito) b.replaceWith(h('button', { class: 'b forte', type: 'button', text: 'Buscar a versão nova', onclick: function () { j.close(); abrir().catch(function (x) { recado(x.message); }); } })); });
    };
  }
  function previa() {
    var q = h('iframe', { title: 'Prévia da Central', src: 'index.html?previa=1' });
    function manda(ev) { if (ev.origin === location.origin && ev.source === q.contentWindow && ev.data === 'central-previa-pronta') q.contentWindow.postMessage({ previa: N.versaoPublica(obra) }, location.origin); }
    addEventListener('message', manda);
    var p = h('div', { class: 'previa', role: 'dialog', 'aria-label': 'Prévia' }, h('div', { class: 'tb' }, h('span', { text: 'Prévia: só você está vendo' }), h('button', { class: 'b', type: 'button', text: 'Celular ou computador', onclick: function () { p.classList.toggle('cel'); } }), h('button', { class: 'b forte', type: 'button', text: 'Fechar', onclick: function () { removeEventListener('message', manda); p.remove(); } })), q);
    document.body.append(p); p.querySelector('.forte').focus();
  }

  /* ---------- listas ---------- */
  function linha(col, x, desc, editar, op) {
    op = op || {}; var vis = op.irmaos || [], i = vis.indexOf(x);
    function mover(d) { var l = obra[col], a = l.indexOf(x), b = l.indexOf(vis[i + d]); l.splice(a, 1); l.splice(b, 0, x); painel(); }
    function bt(ic, t, f, off) { return h('button', { class: 'b so', type: 'button', 'aria-label': t + ': ' + (x.titulo || x.nome), title: t, disabled: off, onclick: f }, icone(ic)); }
    return h('li', { class: x.oculto ? 'fora' : '' }, h('div', { class: 'd' }, h('b', null, x.titulo || x.nome, x.oculto ? h('span', { class: 'etq', text: 'Oculto' }) : null, op.etq ? h('span', { class: 'etq', text: op.etq }) : null), h('small', { text: desc })),
      conta.geral && op.irmaos ? [bt('cima', 'Subir', function () { mover(-1); }, i <= 0), bt('baixo', 'Descer', function () { mover(1); }, i === vis.length - 1)] : null,
      bt('lapis', 'Editar', function () { editar(x); }), bt(x.oculto ? 'semolho' : 'olho', x.oculto ? 'Mostrar no site' : 'Ocultar do site', function () { if (x.oculto) delete x.oculto; else x.oculto = true; painel(); }),
      op.semExcluir ? null : bt('lixo', 'Excluir', function () { perguntar('Excluir "' + (x.titulo || x.nome) + '"?', 'Sai do site quando você publicar. Para guardar e usar depois, prefira ocultar.', 'Excluir', function () { obra[col] = obra[col].filter(function (y) { return y !== x; }); painel(); }, true); }));
  }
  function por(col, novo, velho) { exigir(N.validar(col, novo, obra)); if (velho) obra[col][obra[col].indexOf(velho)] = novo; else obra[col].push(novo); }
  function semVazios(o) { Object.keys(o).forEach(function (k) { if (o[k] === '' || o[k] == null || o[k] === false) delete o[k]; }); return o; }
  function novoBotao(t, f) { return h('p', null, h('button', { class: 'b forte', type: 'button', text: t, onclick: f })); }

  function data(t) { return t ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) + (t.length > 10 ? ' às ' + t.slice(11) : '') : ''; }
  function telaAvisos() {
    var l = lista('avisos');
    return [dica('Avisos com prazo entram e saem do site sozinhos, nas datas que você marcar.'), novoBotao('Novo aviso', function () { editarAviso(); }),
      l.length ? h('ul', { class: 'itens' }, l.map(function (x) { var s = N.situacao(x, Date.now()), cedo = x.mostrarDesde && N.momento(x.mostrarDesde) > Date.now(); return linha('avisos', x, (K.comunicado(x) ? 'Comunicado, ' : 'Inscrição ou prazo, ') + (x.inicio ? 'de ' + data(x.inicio) + ' ' : '') + (x.fim ? 'até ' + data(x.fim) : 'sem data de fim'), editarAviso, { etq: s.estado === 'encerrado' ? 'Encerrado' : cedo ? 'Aparece em ' + data(x.mostrarDesde) : '' }); })) : h('p', { class: 'vazio', text: 'Nenhum aviso seu ainda.' })];
  }
  function editarAviso(x) {
    var o = x || {}, tit = entrada(o.titulo, { maxlength: 90 }), txt = area(o.texto, { maxlength: 400 }), ini = entrada((o.inicio || '').slice(0, 10), { type: 'date' }), fim = entrada((o.fim || '').slice(0, 10), { type: 'date' }), hora = entrada((o.fim || '').slice(11), { type: 'time' }), des = entrada((o.mostrarDesde || '').slice(0, 10), { type: 'date' }), lk = campoLink(o.link), ac = entrada(o.acao, { maxlength: 40, placeholder: 'Fazer a inscrição' }), pu = escolha(o.publico || 'todos', PUBLICOS),
      cor = botoes('Cor', ['automática'].concat(K.CORES_AVISO), o.cor || 'automática', function (n) { return n === 'automática' ? h('span', { class: 'cor auto', text: 'Automática' }) : h('span', { class: 'cor', style: 'background:' + K.fundoAviso(n) }); });
    var COM = 'Comunicado', INS = 'Inscrição ou prazo', tipo = botoes('Tipo', [COM, INS], K.comunicado(o) ? COM : INS, function (n) { return h('span', { class: 'cor auto', text: n }); }), dicaTipo = h('small', { class: 'dica-tipo' });
    var cIni = campo('Começa em', ini), cDes = campo('Mostrar a partir de', des, 'Vazio: aparece logo.'), cFim = campo('Termina em', fim, 'Vazio: fica até você tirar.');
    function ajustar() { var so = tipo.valor() === COM; cIni.hidden = so; dicaTipo.textContent = so ? 'Mostra só o título e o texto. Sai do site sozinho depois da data de fim, sem mostrar o prazo.' : 'Mostra "Aberto até" ou "Abre em" e o relógio com o tempo que falta.'; }
    tipo.append(dicaTipo); tipo.addEventListener('change', ajustar); ajustar();
    var d = janela(x ? 'Editar aviso' : 'Novo aviso', formulario([tipo, campo('Título', tit), campo('Texto', txt, 'Uma ou duas frases.'), h('div', { class: 'duas' }, cIni, cDes), h('div', { class: 'duas' }, cFim, campo('Hora do fim', hora, 'Vazio: vale o dia inteiro.')), lk.el, h('div', { class: 'duas' }, campo('Texto do botão', ac), campo('Quem vê', pu)), cor], 'Guardar', function () {
      if (hora.value && !fim.value) throw new Error('Escolha também o dia em que termina.');
      por('avisos', semVazios(Object.assign({}, o, { id: o.id || apelido(tit.value), titulo: tit.value.trim(), texto: txt.value.trim(), tipo: tipo.valor() === COM ? 'comunicado' : 'inscricao', inicio: tipo.valor() === COM ? '' : ini.value === (o.inicio || '').slice(0, 10) ? o.inicio : ini.value, fim: fim.value + (hora.value ? 'T' + hora.value : ''), mostrarDesde: des.value, link: lk.valor(), acao: ac.value.trim(), cor: cor.valor() === 'automática' ? '' : cor.valor(), publico: pu.value === 'todos' ? '' : pu.value })), x); d.close(); painel();
    }, cancelar()));
  }

  function camposServico(o) {
    var c = { nome: entrada(o.nome, { maxlength: 80 }), curto: entrada(o.curto, { maxlength: 14 }), desc: entrada(o.desc, { maxlength: 160 }), pal: area(o.palavras, { maxlength: 600 }), pu: escolha(o.publico || 'todos', PUBLICOS), lk: campoLink(o.link), ic: botoes('Figura', K.FIGURAS, o.icone || 'documento', function (n) { return h('span', null, K.figura(n)); }) };
    c.valor = function () { return semVazios(Object.assign({}, o, { id: o.id || apelido(c.nome.value), nome: c.nome.value.trim(), curto: c.curto.value.trim(), desc: c.desc.value.trim(), palavras: c.pal.value.trim(), publico: c.pu.value === 'todos' ? '' : c.pu.value, link: c.lk.valor(), icone: c.ic.valor() })); };
    return c;
  }
  function telaServicos() {
    var meus = obra.setores.filter(function (s) { return conta.geral || conta.setores.indexOf(s.id) >= 0; });
    return [dica('São os cartões do site. Cada assunto é um filtro.'), novoBotao('Novo serviço', function () { editarServico(); }), meus.map(function (s) {
      var l = lista('servicos').filter(function (x) { return x.setor === s.id; });
      return [h('h3', { class: 'grupo', text: s.nome }), l.length ? h('ul', { class: 'itens' }, l.map(function (x) { return linha('servicos', x, x.desc || x.link, editarServico, { irmaos: l }); })) : h('p', { class: 'vazio', text: 'Nada aqui ainda.' })];
    })];
  }
  function editarServico(x) {
    var o = x || {}, c = camposServico(o), st = escolha(o.setor, obra.setores.filter(function (s) { return conta.geral || conta.setores.indexOf(s.id) >= 0; }).map(function (s) { return [s.id, s.nome]; })); if (!st.value) st.selectedIndex = 0;
    var d = janela(x ? 'Editar serviço' : 'Novo serviço', formulario([campo('Nome', c.nome), campo('Descrição', c.desc, 'Uma linha, abaixo do nome.'), c.lk.el, h('div', { class: 'duas' }, campo('Assunto', st), campo('Quem vê', c.pu)), campo('Palavras da busca', c.pal, 'Outros jeitos de procurar, separados por espaço. Ex.: atestado doença falta.'), campo('Nome curto', c.curto, 'Até 14 letras, para telas pequenas.'), c.ic], 'Guardar', function () { por('servicos', Object.assign(c.valor(), { setor: st.value }), x); d.close(); painel(); }, cancelar()));
  }
  function telaSites() {
    var l = obra.sites; return [dica('São os cartões do filtro "Feitos no campus".'), novoBotao('Novo site', function () { editarSite(); }), h('ul', { class: 'itens' }, l.map(function (x) { return linha('sites', x, x.desc, editarSite, { irmaos: l }); }))];
  }
  function editarSite(x) {
    var o = x || {}, c = camposServico(o);
    var d = janela(x ? 'Editar site' : 'Novo site', formulario([campo('Nome', c.nome), campo('Descrição', c.desc), c.lk.el, h('div', { class: 'duas' }, campo('Quem vê', c.pu), campo('Nome curto', c.curto, 'Até 14 letras, para telas pequenas.')), campo('Palavras da busca', c.pal), c.ic], 'Guardar', function () { por('sites', c.valor(), x); d.close(); painel(); }, cancelar()));
  }

  /* ---------- páginas de texto ---------- */
  function telaPaginas() {
    return [dica('Textos que abrem dentro da Central.'), conta.geral ? novoBotao('Nova página', function () { editarPagina(); }) : null, h('ul', { class: 'itens' }, lista('paginas').map(function (x) { return linha('paginas', x, x.resumo || '', editarPagina, { semExcluir: !conta.geral }); }))];
  }
  function editor(html) {
    var e = h('div', { class: 'texto editor', contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Texto da página' }); e.append(K.limpar(html || '<p><br></p>'));
    function cmd(c, v) { e.focus(); document.execCommand(c, false, v); }
    function linkar(botao) {
      var s = getSelection(), r = s.rangeCount && e.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null, a = r && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).closest('a');
      if (!r || (r.collapsed && !a)) { recado('Selecione primeiro as palavras que vão virar link.'); return; }
      if (a) { r = document.createRange(); r.selectNodeContents(a); }
      var lk = campoLink(a ? a.getAttribute('href') : ''), d = janela(botao ? 'Botão com link' : 'Link', formulario([lk.el], 'Usar', function () {
        var u = N.linkSeguro(lk.valor()); if (!u) throw new Error('Esse link não é válido.'); d.close(); e.focus(); s.removeAllRanges(); s.addRange(r);
        if (a) a.setAttribute('href', u); else { document.execCommand('createLink', false, u); var n = getSelection().anchorNode; a = n && (n.nodeType === 1 ? n.querySelector('a') || n : n.parentNode).closest('a'); if (!a) a = [].filter.call(e.querySelectorAll('a'), function (z) { return getSelection().containsNode(z, true); })[0]; }
        if (a) a.className = botao ? 'botao' : '';
      }, cancelar()));
    }
    e.addEventListener('paste', function (ev) { ev.preventDefault(); var t = ev.clipboardData.getData('text/html'), x = h('div'); if (t) { x.append(K.limpar(t)); document.execCommand('insertHTML', false, x.innerHTML); } else document.execCommand('insertText', false, ev.clipboardData.getData('text/plain')); });
    e.addEventListener('click', function (ev) { if (ev.target.closest('a')) ev.preventDefault(); });
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (x) {}
    var ferr = [['Título', function () { cmd('formatBlock', 'H2'); }], ['Subtítulo', function () { cmd('formatBlock', 'H3'); }], ['Texto', function () { cmd('formatBlock', 'P'); }], ['Negrito', function () { cmd('bold'); }], ['Lista', function () { cmd('insertUnorderedList'); }], ['Passos 1, 2, 3', function () { cmd('insertOrderedList'); }], ['Link', function () { linkar(false); }], ['Botão', function () { linkar(true); }], ['Tirar link', function () { cmd('unlink'); }], ['Desfazer', function () { cmd('undo'); }]];
    return { el: h('div', { class: 'campo2' }, h('span', { style: 'font-weight:500', text: 'Texto' }), h('div', { class: 'ferr', role: 'toolbar', 'aria-label': 'Formatar o texto' }, ferr.map(function (f) { return h('button', { class: 'b', type: 'button', text: f[0], onmousedown: function (ev) { ev.preventDefault(); }, onclick: f[1] }); })), e),
      valor: function () { var x = h('div'); x.append(K.limpar(e.innerHTML)); x.querySelectorAll('a').forEach(function (a) { a.removeAttribute('target'); a.removeAttribute('rel'); }); return x.innerHTML; } };
  }
  function editarPagina(x) {
    var o = x || {}, t = entrada(o.titulo, { maxlength: 90 }), r = area(o.resumo, { maxlength: 240 }), p = area(o.palavras, { maxlength: 600 }), ed = editor(o.html), inicial = ed.valor(), ct = escolha(o.contato, [['', 'Nenhum']].concat(Object.keys(obra.contatos).map(function (k) { return [k, obra.contatos[k].nome]; }))), ic = botoes('Figura', K.FIGURAS, o.icone || 'documento', function (n) { return h('span', null, K.figura(n)); });
    var d = janela(x ? 'Editar página' : 'Nova página', formulario([campo('Título', t), campo('Resumo', r, 'Uma frase, logo abaixo do título.'), ed.el, conta.geral ? campo('Contato ao lado do texto', ct) : null, campo('Palavras da busca', p), ic], 'Guardar', function () {
      var v = ed.valor(); por('paginas', semVazios(Object.assign({}, o, { id: o.id || apelido(t.value), titulo: t.value.trim(), resumo: r.value.trim(), palavras: p.value.trim(), html: v === inicial ? o.html : v, contato: conta.geral ? ct.value : o.contato, icone: ic.valor() })), x); d.close(); painel();
      if (!x) recado('Página guardada. Para ela aparecer na lista, crie um serviço que leve até ela.');
    }, cancelar()), true);
  }

  /* ---------- atalhos, contatos, capa ---------- */
  function telaAtalhos() {
    var ops = obra.servicos.concat(obra.sites).filter(function (s) { return !s.oculto; }).map(function (s) { return [s.id, s.nome]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'pt-BR'); });
    var q = {}, f = ['estudante', 'servidor'].map(function (p) { q[p] = obra.atalhos[p].map(function (id) { return escolha(id, ops); }); return h('div', { class: 'campo2' }, h('h3', { class: 'grupo', text: p === 'estudante' ? 'Sou estudante' : 'Sou servidor' }), q[p].map(function (s, i) { return campo('Cartão ' + (i + 1), s); })); });
    return [dica('São os 12 cartões de "Mais usados", os primeiros que a pessoa vê.'), formulario([h('div', { class: 'duas' }, f)], 'Guardar atalhos', function () { var v = {}; Object.keys(q).forEach(function (p) { v[p] = q[p].map(function (s) { return s.value; }); }); exigir(N.validarUnico('atalhos', v)); obra.atalhos = v; painel(); })];
  }
  function telaContatos() {
    var ks = Object.keys(obra.contatos).filter(function (k) { return N.porId([{ id: k }], k) && (!base.contatos[k] || posso('contatos', k)); });
    function editar(k) {
      var o = k ? obra.contatos[k] : {}, n = entrada(o.nome, { maxlength: 40 }), c = entrada(o.completo, { maxlength: 120 }), e = entrada(o.email, { type: 'email' }), t = entrada(o.telefone, { type: 'tel' }), w = entrada(o.whatsapp, { inputmode: 'numeric' });
      var d = janela(k ? 'Editar contato' : 'Novo contato', formulario([campo('Sigla', n), campo('Nome completo', c), campo('E-mail', e), campo('Telefone', t), campo('WhatsApp', w, 'Só números, com 55 e o DDD. Vazio: não aparece.')], 'Guardar', function () { var v = semVazios({ nome: n.value.trim(), completo: c.value.trim(), email: e.value.trim(), telefone: t.value.trim(), whatsapp: w.value.replace(/\D/g, '') }); exigir(N.validar('contatos', v, obra)); var id = k; if (!id) { id = N.normalizar(v.nome).replace(/ /g, '-').slice(0, 40); if (!id || id in obra.contatos) throw new Error('Já existe um contato com essa sigla.'); } obra.contatos[id] = v; d.close(); painel(); }, cancelar()));
    }
    var r = [dica('Aparecem ao lado das páginas. O da CORES também fica no rodapé.'), h('ul', { class: 'itens' }, ks.map(function (k) { var c = obra.contatos[k]; return h('li', null, h('div', { class: 'd' }, h('b', { text: c.nome }), h('small', { text: [c.email, c.telefone].filter(Boolean).join(', ') })), h('button', { class: 'b so', type: 'button', 'aria-label': 'Editar: ' + c.nome, onclick: function () { editar(k); } }, icone('lapis'))); }))];
    if (!conta.geral) return r;
    var en = entrada(obra.endereco), mp = entrada(obra.mapa), rd = area(obra.redes.map(function (x) { return x[0] + ' ' + x[1]; }).join('\n'));
    return r.concat(novoBotao('Novo contato', function () { editar(); }), h('h3', { class: 'grupo', text: 'Rodapé' }), formulario([campo('Endereço', en), campo('Link do mapa', mp), campo('Redes sociais', rd, 'Uma por linha: nome, espaço e link.')], 'Guardar rodapé', function () {
      var v = { endereco: en.value.trim(), mapa: mp.value.trim(), redes: rd.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var m = l.match(/^(.*?)\s+(\S+)$/); return m ? [m[1], arrumarLink(m[2])] : [l, '']; }) };
      Object.keys(v).forEach(function (k) { exigir(N.validarUnico(k, v[k])); }); Object.assign(obra, v); painel();
    }));
  }
  /** Reduz a foto aqui no navegador: 1600 px e qualidade menor até caber. */
  function reduzir(arq) {
    return createImageBitmap(arq).then(function (b) {
      for (var lado = 1600; lado >= 700; lado -= 300) for (var q = .8; q >= .5; q -= .15) {
        var e = Math.min(1, lado / Math.max(b.width, b.height)), c = h('canvas'); c.width = Math.round(b.width * e); c.height = Math.round(b.height * e); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
        var u = c.toDataURL('image/jpeg', q); if (u.length < 380000) return u;
      }
      throw new Error('A foto é grande demais.');
    }, function () { throw new Error('Esse arquivo não abriu como foto. Use JPG ou PNG.'); });
  }
  function telaCapa() {
    var f = obra.capa && obra.capa.foto, img = h('img', { class: 'capa-foto', alt: 'Foto atual da capa', hidden: true }), arq = h('input', { type: 'file', accept: 'image/*', onchange: function () { if (arq.files[0]) reduzir(arq.files[0]).then(function (u) { obra.capa = { foto: u }; painel(); recado('Foto pronta. Veja a prévia antes de publicar.'); }).catch(function (e) { recado(e.message); }); } });
    function mostra(u) { if (N.fotoSegura(u)) { img.src = u; img.hidden = false; } }
    if (N.fotoSegura(f)) mostra(f); else if (f) fetch(API + '?acao=imagem&id=' + f).then(function (r) { return r.json(); }).then(function (r) { mostra(r.foto); }).catch(function () {});
    return [dica('Aparece atrás da busca, com um tom verde por cima. Use foto deitada do campus, de preferência sem rostos em destaque.'), img, campo(f ? 'Trocar a foto' : 'Escolher a foto', arq), f ? h('p', null, h('button', { class: 'b', type: 'button', text: 'Tirar a foto', onclick: function () { obra.capa = base.capa && !base.capa.foto ? N.clone(base.capa) : base.capa ? {} : undefined; if (!obra.capa) delete obra.capa; painel(); } })) : null];
  }

  /* ---------- acessos, histórico e senha ---------- */
  function carregarEm(acao, f) { var a = h('div', null, h('p', { text: 'Carregando…' })); api(acao).then(function (r) { a.replaceChildren(); f(a, r); }).catch(function (e) { a.replaceChildren(h('p', { class: 'erro', text: e.message })); }); return a; }
  function telaAcessos() {
    return [dica('Cada setor entra com o próprio login e muda só o que você marcar, além dos avisos que criar.'), carregarEm('acessos', function a(el, r) {
      function editar(c) {
        var o = c || { setores: [], paginas: [] }, n = entrada(o.nome, { maxlength: 80 }), l = entrada(o.login, { autocapitalize: 'none', disabled: !!c, autocomplete: 'off' }), s = entrada('', { type: 'text', autocomplete: 'off' }), st = marcas('Assuntos dos serviços', base.setores.map(function (x) { return [x.id, x.nome]; }), o.setores), pg = marcas('Páginas', base.paginas.map(function (x) { return [x.id, x.titulo]; }), o.paginas);
        var d = janela(c ? 'Editar acesso' : 'Novo acesso', formulario([campo('Nome', n, 'Ex.: Biblioteca'), campo('Login', l), campo(c ? 'Nova senha' : 'Senha', s, c ? 'Vazio: continua a mesma.' : 'Pelo menos 10 caracteres. Entregue à pessoa e peça para trocar.'), h('div', { class: 'duas' }, st, pg)], 'Salvar acesso', function () {
          if (!c || s.value) senhaBoa(s.value); return (s.value ? derivar(l.value, s.value) : Promise.resolve('')).then(function (k) { return api('acessoSalvar', { novo: !c, conta: { login: l.value, nome: n.value, setores: st.valor(), paginas: pg.valor() }, chave: k }); }).then(function (z) { d.close(); el.replaceChildren(); a(el, z); recado('Acesso salvo.'); });
        }, cancelar()));
      }
      el.append(novoBotao('Novo acesso', function () { editar(); }), h('ul', { class: 'itens' }, r.contas.map(function (c) { return h('li', null, h('div', { class: 'd' }, h('b', { text: c.nome }), h('small', { text: c.login + ': ' + (c.geral ? 'edita tudo' : c.setores.map(function (s) { return (N.porId(base.setores, s) || {}).nome; }).concat(c.paginas.map(function (s) { return 'página ' + (N.porId(base.paginas, s) || {}).titulo; })).join(', ') || 'só avisos próprios') })),
        c.geral ? null : [h('button', { class: 'b so', type: 'button', 'aria-label': 'Editar: ' + c.nome, onclick: function () { editar(c); } }, icone('lapis')), h('button', { class: 'b so', type: 'button', 'aria-label': 'Excluir: ' + c.nome, onclick: function () { perguntar('Excluir o acesso "' + c.nome + '"?', 'A pessoa não entra mais. O que ela publicou continua no site.', 'Excluir', function () { api('acessoExcluir', { login: c.login }).then(function (z) { el.replaceChildren(); a(el, z); }).catch(function (e) { recado(e.message); }); }, true); } }, icone('lixo'))]); })));
    })];
  }
  function telaHistorico() {
    return [dica('As 20 últimas publicações. Voltar cria uma publicação nova com o conteúdo antigo.'), carregarEm('historico', function (el, r) {
      el.append(h('ul', { class: 'itens' }, r.versoes.map(function (v) { return h('li', null, h('div', { class: 'd' }, h('b', { text: v.quando + ', ' + v.por }), h('small', { text: v.resumo })), v.versao === r.atual ? h('span', { class: 'etq', text: 'No ar' }) : h('button', { class: 'b', type: 'button', text: 'Voltar para esta', onclick: function () {
        perguntar('Voltar para ' + v.quando + '?', 'O site passa a mostrar aquela versão agora.' + (N.diferencas(base, obra).length ? ' Suas mudanças não publicadas serão descartadas.' : ''), 'Voltar', function () { api('voltar', { versao: v.versao }).then(function (x) { base = x.conteudo; obra = N.clone(base); painel(); recado('Pronto. O site voltou para aquela versão.'); }).catch(function (e) { recado(e.message); }); }); } })); })));
    })];
  }
  function telaSenha() {
    var a = entrada('', { type: 'password', autocomplete: 'current-password' }), b = entrada('', { type: 'password', autocomplete: 'new-password' }), c = entrada('', { type: 'password', autocomplete: 'new-password' });
    return formulario([campo('Senha atual', a), campo('Senha nova', b, 'Pelo menos 10 caracteres.'), campo('Repita a senha nova', c)], 'Trocar senha', function () { senhaBoa(b.value, c.value); return Promise.all([derivar(conta.login, a.value), derivar(conta.login, b.value)]).then(function (k) { return api('trocarSenha', { atual: k[0], chave: k[1] }); }).then(function (r) { sessao(r.token); a.value = b.value = c.value = ''; recado('Senha trocada.'); }); });
  }

  /* ---------- começo ---------- */
  if (!API) { raiz.replaceChildren(h('div', { class: 'entrar' }, h('h1', { text: 'Gestor da Central' }), h('p', { text: 'Falta ligar o servidor: o endereço do Apps Script ainda não está em config.js.' }), h('a', { href: './', text: 'Voltar à Central' }))); return; }
  raiz.replaceChildren(h('div', { class: 'entrar' }, h('p', { text: 'Carregando…' })));
  try { token = sessionStorage.getItem('central.token') || ''; } catch (e) {}
  function falhou(e) { if (conta || raiz.querySelector('form')) return; raiz.replaceChildren(h('div', { class: 'entrar' }, h('h1', { text: 'Gestor da Central' }), h('p', { class: 'erro', text: e.message }), h('button', { class: 'b forte', type: 'button', text: 'Tentar de novo', onclick: function () { location.reload(); } }))); }
  if (token) abrir().catch(falhou); else api('estado').then(function (r) { if (r.iniciada) telaEntrar(); else telaPrimeira(); }).catch(falhou);
})();
