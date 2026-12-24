/* Regras da Central, sem tela: busca, prazos e links. Usado pelo site e pelos testes (Node). */
(function (raiz) {
  'use strict';
  var DIA = 86400000, FUSO = '-03:00';   // Gurupi não tem horário de verão

  function normalizar(t) {
    return String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function radical(p) { return p.length > 4 ? p.replace(/s$/, '') : p; }

  /** 'AAAA-MM-DD' ou 'AAAA-MM-DDTHH:MM' no horário de Gurupi. Sem hora, o fim vale o dia inteiro. */
  function momento(txt, fimDoDia) {
    if (!txt) return null;
    var s = String(txt), d = new Date((s.length === 10 ? s + (fimDoDia ? 'T23:59:59' : 'T00:00:00') : s + ':00') + FUSO);
    return isNaN(d) ? null : d.getTime();
  }
  function diaLocal(ms) { return Math.floor((ms - 3 * 3600000) / DIA); }

  /** estado: 'antes' | 'aberto' | 'encerrado'; dias = dias de calendário até abrir ou até fechar. */
  function situacao(a, agora) {
    var i = momento(a.inicio), f = momento(a.fim, true);
    if (f != null && agora > f) return { estado: 'encerrado', dias: 0 };
    if (i != null && agora < i) return { estado: 'antes', dias: diaLocal(i) - diaLocal(agora) };
    return { estado: 'aberto', dias: f == null ? null : diaLocal(f) - diaLocal(agora) };
  }
  function serve(item, publico) { return !item.oculto && (!item.publico || item.publico === 'todos' || !publico || item.publico === publico); }

  function avisosVisiveis(avisos, agora, publico) {
    return (avisos || []).filter(function (a) {
      var desde = momento(a.mostrarDesde);
      return serve(a, publico) && situacao(a, agora).estado !== 'encerrado' && (desde == null || agora >= desde);
    }).sort(function (a, b) {
      var x = situacao(a, agora), y = situacao(b, agora);
      if (x.estado !== y.estado) return x.estado === 'aberto' ? -1 : 1;
      return (x.dias == null ? 1e6 : x.dias) - (y.dias == null ? 1e6 : y.dias);
    });
  }

  function linkSeguro(u) {
    u = String(u == null ? '' : u).trim();
    if (/^#\/[\w\-\/]*$/.test(u)) return u;
    if (/^(https?:\/\/|mailto:|tel:)[^\s"<>]+$/i.test(u)) return u;
    return '';
  }

  function umErro(a, b) {      // diferença de no máximo uma letra (troca, falta, sobra ou inversão)
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    var x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y ||
      (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }

  function itens(c) {
    var paginas = (c.paginas || []).map(function (p) {
      return { id: p.id, tipo: 'pagina', nome: p.titulo, desc: p.resumo, link: '#/pagina/' + p.id, palavras: p.palavras, icone: p.icone, publico: p.publico, oculto: p.oculto };
    });
    var servicos = (c.servicos || []), usados = {};
    servicos.forEach(function (s) { if (!s.oculto) usados[s.link] = 1; });
    return servicos.concat(c.sites || [], paginas.filter(function (p) { return !usados[p.link]; }));
  }

  function buscar(c, texto, publico) {
    var termos = normalizar(texto).split(' ').filter(function (p) { return p && !/^(de|da|do|das|dos|e|o|a|os|as|em|no|na|para|meu|minha|como|quero)$/.test(p); }).map(radical);
    if (!termos.length) return [];
    function rodada(tolerante) {
      var r = [];
      itens(c).forEach(function (s, ordem) {
        if (s.oculto || !linkSeguro(s.link)) return;
        var campos = [[s.nome, 10], [s.palavras, 6], [s.desc, 2]].map(function (x) { return [normalizar(x[0]).split(' ').map(radical), x[1]]; });
        var total = 0;
        var todos = termos.every(function (t) {
          var melhor = 0;
          campos.forEach(function (k) {
            k[0].forEach(function (p) {
              var v = p === t ? k[1] * 2 : p.indexOf(t) === 0 ? k[1] : tolerante && t.length > 3 && umErro(t, p) ? k[1] / 2 : 0;
              if (v > melhor) melhor = v;
            });
          });
          total += melhor; return melhor > 0;
        });
        if (todos) r.push({ item: s, pontos: total + (serve(s, publico) ? 3 : 0) - ordem / 1000 });
      });
      return r;
    }
    var achados = rodada(false); if (!achados.length) achados = rodada(true);
    return achados.sort(function (a, b) { return b.pontos - a.pontos; }).map(function (x) { return x.item; });
  }

  /** Problemas de conteúdo que o gestor precisa ver. */
  function conferir(c) {
    var p = [], links = {}, ids = {};
    (c.paginas || []).forEach(function (x) { ids['#/pagina/' + x.id] = !x.oculto; });
    itens(c).filter(function (s) { return !s.oculto && s.tipo !== 'pagina'; }).forEach(function (s) {
      if (!linkSeguro(s.link)) p.push('"' + s.nome + '" está sem link válido.');
      else if (/^#\/pagina\//.test(s.link) && !ids[s.link]) p.push('"' + s.nome + '" leva a uma página que não existe ou está oculta.');
      else if (links[s.link]) p.push('"' + s.nome + '" e "' + links[s.link] + '" usam o mesmo link.');
      links[s.link] = s.nome;
    });
    ['estudante', 'servidor'].forEach(function (q) {
      var l = (c.atalhos || {})[q] || [];
      if (l.length !== 9) p.push('Os atalhos de ' + q + ' precisam ser 9 (há ' + l.length + ').');
      l.forEach(function (id) { if (!itens(c).some(function (s) { return s.id === id && !s.oculto; })) p.push('Atalho de ' + q + ' inexistente ou oculto: ' + id + '.'); });
    });
    (c.avisos || []).forEach(function (a) { if (a.inicio && a.fim && momento(a.inicio) > momento(a.fim, true)) p.push('O aviso "' + a.titulo + '" termina antes de começar.'); });
    return p;
  }

  var N = { normalizar: normalizar, momento: momento, situacao: situacao, avisosVisiveis: avisosVisiveis, linkSeguro: linkSeguro, buscar: buscar, conferir: conferir, itens: itens, serve: serve };
  if (typeof module !== 'undefined' && module.exports) module.exports = N; else raiz.Nucleo = N;
})(this);
