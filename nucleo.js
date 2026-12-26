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

  /** Em que pé está o edital, pelo último documento publicado. estado: 'aberto' | 'andamento' | 'fim'. */
  function situacaoEdital(e, agora) {
    var docs = (e.docs || []).slice().sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); }), u = docs.filter(function (d) { return !/^\s*(anexo|edital)\b/i.test(d.nome); })[0] || null;
    var fim = e.fora || e.fim || docs.some(function (d) { return /resultado (final|definitivo)|homologação do resultado/i.test(d.nome); }), ate = momento(e.ate, true), de = momento(e.de);
    // parado há mais de 60 dias conta como encerrado; "continua" (data, em resumos.json) segura o edital que tem outra etapa pela frente
    var ultimaData = docs[0] && docs[0].data || e.publicado, parado = momento(ultimaData), segue = momento(e.continua, true);
    if (parado != null && agora - parado > 60 * DIA) fim = true;
    if (segue != null && agora <= segue && !e.fora) fim = false;
    if (ate != null && agora <= ate) return de != null && agora < de ? { estado: 'andamento', nome: 'Abre em breve', ultimo: u } : { estado: 'aberto', nome: 'Aberto', ultimo: u };
    if (fim) return { estado: 'fim', nome: e.fora || e.fim ? 'Encerrado' : 'Com resultado', ultimo: u };
    return { estado: 'andamento', nome: docs.length ? 'Em andamento' : 'Confira no portal', ultimo: u };
  }
  function ordenarEditais(l, agora) {
    var peso = { aberto: 0, andamento: 1, fim: 2 };
    function novidade(e) { var u = situacaoEdital(e, agora).ultimo; return String(u && u.data || e.publicado || ''); }
    return (l || []).slice().sort(function (a, b) { return peso[situacaoEdital(a, agora).estado] - peso[situacaoEdital(b, agora).estado] || novidade(b).localeCompare(novidade(a)); });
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
      if (l.length !== 12) p.push('Os atalhos de ' + q + ' precisam ser 12 (há ' + l.length + ').');
      l.forEach(function (id) { if (!itens(c).some(function (s) { return s.id === id && !s.oculto; })) p.push('Atalho de ' + q + ' inexistente ou oculto: ' + id + '.'); });
    });
    (c.avisos || []).forEach(function (a) { if (a.inicio && a.fim && momento(a.inicio) > momento(a.fim, true)) p.push('O aviso "' + a.titulo + '" termina antes de começar.'); });
    return p;
  }

  /* ---------- edição: diferenças, permissões e validação (site do gestor e servidor usam as mesmas) ---------- */
  var LISTAS = ['avisos', 'servicos', 'sites', 'paginas'], UNICOS = ['atalhos', 'capa', 'endereco', 'mapa', 'redes'];
  function canonico(v) {
    if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined && v[k] !== '' && v[k] !== false && v[k] !== null; }).map(function (k) { return JSON.stringify(k) + ':' + canonico(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function igual(a, b) { return canonico(a) === canonico(b); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function porId(l, id) { for (var i = 0; i < (l || []).length; i++) if (l[i].id === id) return l[i]; return null; }
  function dono(o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k) ? o[k] : null; }

  /** O que mudou de `a` para `b`: [{col, id, antes, depois}] e, se a ordem mudou, [{col, ordem:[ids]}]. */
  function diferencas(a, b) {
    var r = [];
    LISTAS.forEach(function (col) {
      var x = a[col] || [], y = b[col] || [];
      y.forEach(function (i) { var antes = porId(x, i.id); if (!antes || !igual(antes, i)) r.push({ col: col, id: i.id, antes: clone(antes), depois: clone(i) }); });
      x.forEach(function (i) { if (!porId(y, i.id)) r.push({ col: col, id: i.id, antes: clone(i), depois: null }); });
      var ox = x.map(function (i) { return i.id; }).filter(function (id) { return porId(y, id); }), oy = y.map(function (i) { return i.id; });
      var novos = oy.filter(function (id) { return !porId(x, id); });
      if (ox.concat(novos).join() !== oy.join()) r.push({ col: col, ordem: oy });
    });
    Object.keys(b.contatos || {}).forEach(function (k) { var antes = dono(a.contatos, k); if (!igual(antes, b.contatos[k])) r.push({ col: 'contatos', id: k, antes: clone(antes), depois: clone(b.contatos[k]) }); });
    UNICOS.forEach(function (k) { if (!igual(a[k], b[k])) r.push({ col: k, antes: a[k] === undefined ? null : clone(a[k]), depois: b[k] === undefined ? null : clone(b[k]) }); });
    return r;
  }

  function atual(c, m) { return LISTAS.indexOf(m.col) >= 0 ? porId(c[m.col], m.id) : m.col === 'contatos' ? dono(c.contatos, m.id) : c[m.col] === undefined ? null : c[m.col]; }

  /** Aplica as mudanças numa cópia. Se outra pessoa mexeu no mesmo item antes, ele entra em `conflitos` e fica como está. */
  function aplicar(conteudo, mudancas) {
    var c = clone(conteudo), conflitos = [];
    mudancas.forEach(function (m) {
      if (m.ordem) {
        var pos = {}; m.ordem.forEach(function (id, i) { pos['$' + id] = i; });
        c[m.col] = (c[m.col] || []).map(function (x, i) { return [('$' + x.id) in pos ? pos['$' + x.id] : 1e6 + i, x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (p) { return p[1]; });
        return;
      }
      var agora = atual(c, m);
      if (igual(agora, m.depois)) return;
      if (!igual(agora, m.antes)) { conflitos.push(m); return; }
      if (LISTAS.indexOf(m.col) >= 0) {
        c[m.col] = c[m.col] || [];
        if (!agora) c[m.col].push(clone(m.depois));
        else if (!m.depois) c[m.col] = c[m.col].filter(function (x) { return x.id !== m.id; });
        else c[m.col] = c[m.col].map(function (x) { return x.id === m.id ? clone(m.depois) : x; });
      } else if (m.col === 'contatos') c.contatos[m.id] = clone(m.depois);
      else c[m.col] = clone(m.depois);
    });
    return { conteudo: c, conflitos: conflitos };
  }

  /** conta: {login, geral, setores:[...], paginas:[...]}. Quem não é geral mexe só nos próprios serviços, páginas, contatos e avisos. */
  function pode(conta, c, m) {
    if (conta.geral) return true;
    if (m.ordem) return false;
    var x = atual(c, m), y = m.depois, setores = conta.setores || [], paginas = conta.paginas || [];
    if (m.col === 'avisos') return !x || x.dono === conta.login;
    if (m.col === 'servicos') return (!x || setores.indexOf(x.setor) >= 0) && (!y || setores.indexOf(y.setor) >= 0);
    if (m.col === 'paginas') return !!x && !!y && paginas.indexOf(m.id) >= 0 && (x.contato || '') === (y.contato || '');
    if (m.col === 'contatos') return !!x && !!y && paginas.some(function (id) { var p = porId(c.paginas, id); return p && p.contato === m.id; });
    return false;
  }

  /** Erros que impedem publicar um item, em linguagem de gente. */
  function validar(col, x, c) {
    var e = [];
    function texto(k, nome, max, obrigatorio) {
      var v = x[k];
      if (v != null && typeof v !== 'string') e.push(nome + ' inválido.');
      else if (obrigatorio && !String(v || '').trim()) e.push('Preencha: ' + nome + '.');
      else if (String(v || '').length > max) e.push(nome + ' passou de ' + max + ' caracteres.');
    }
    if (!x || typeof x !== 'object') return ['Item inválido.'];
    if (LISTAS.indexOf(col) >= 0) {
      if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(x.id || '')) e.push('Código do item inválido.');
      if (x.publico && ['todos', 'estudante', 'servidor'].indexOf(x.publico) < 0) e.push('Público inválido.');
    }
    if (col === 'avisos') {
      texto('titulo', 'Título', 90, true); texto('texto', 'Texto', 400); texto('acao', 'Texto do botão', 40); texto('link', 'Link', 1000);
      if (x.link && !linkSeguro(x.link)) e.push('O link do aviso não é válido.');
      [['inicio', 'Data de início'], ['fim', 'Data de fim'], ['mostrarDesde', 'Mostrar a partir de']].forEach(function (k) { if (x[k[0]] && (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(x[k[0]]) || momento(x[k[0]]) == null)) e.push(k[1] + ' inválida.'); });
      if (x.inicio && x.fim && momento(x.inicio) > momento(x.fim, true)) e.push('O aviso termina antes de começar.');
    }
    if (col === 'servicos' || col === 'sites') {
      texto('nome', 'Nome', 80, true); texto('curto', 'Nome curto', 14); texto('desc', 'Descrição', 160); texto('palavras', 'Palavras da busca', 600); texto('link', 'Link', 1000, true);
      if (x.link && !linkSeguro(x.link)) e.push('O link não é válido.');
      if (col === 'servicos' && c && !porId(c.setores, x.setor)) e.push('Escolha o assunto.');
    }
    if (col === 'paginas') {
      texto('titulo', 'Título', 90, true); texto('resumo', 'Resumo', 240); texto('palavras', 'Palavras da busca', 600); texto('html', 'Texto', 60000);
      if (/<\s*(script|style|iframe|object|embed|svg|form|link|meta)\b|<[^>]*\son\w+\s*=|javascript:/i.test(x.html || '')) e.push('O texto tem código que não é permitido.');
    }
    if (col === 'contatos') {
      texto('nome', 'Sigla', 40, true); texto('completo', 'Nome completo', 120); texto('email', 'E-mail', 120); texto('telefone', 'Telefone', 30); texto('whatsapp', 'WhatsApp', 20);
      if (x.email && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]+$/i.test(x.email)) e.push('E-mail inválido.');
      if (x.whatsapp && !/^\d{10,14}$/.test(x.whatsapp)) e.push('WhatsApp: só números, com 55 e o DDD.');
    }
    return e;
  }
  function validarUnico(col, v) {
    if (col === 'atalhos') return v && ['estudante', 'servidor'].every(function (q) { return Array.isArray(v[q]) && v[q].length === 12 && v[q].every(function (id, i) { return typeof id === 'string' && v[q].indexOf(id) === i; }); }) ? [] : ['Escolha 12 atalhos diferentes para cada público.'];
    if (col === 'capa') return !v || !v.foto || (typeof v.foto === 'string' && (/^[a-f0-9]{16}$/.test(v.foto) || (fotoSegura(v.foto) && v.foto.length < 420000))) ? [] : ['A foto não é válida ou é grande demais.'];
    if (col === 'endereco') return typeof v === 'string' && v.trim() && v.length < 200 ? [] : ['Preencha o endereço.'];
    if (col === 'mapa') return linkSeguro(v) ? [] : ['O link do mapa não é válido.'];
    if (col === 'redes') return Array.isArray(v) && v.length < 10 && v.every(function (r) { return Array.isArray(r) && typeof r[0] === 'string' && r[0].trim() && r[0].length < 40 && linkSeguro(r[1]); }) ? [] : ['Confira os nomes e links das redes sociais.'];
    return ['Item desconhecido.'];
  }
  function fotoSegura(v) { return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/.test(String(v || '')); }

  /** O que o visitante recebe: sem itens ocultos e sem o nome de quem criou o aviso. */
  function versaoPublica(c) {
    var r = clone(c);
    LISTAS.forEach(function (col) { r[col] = (r[col] || []).filter(function (x) { return !x.oculto; }).map(function (x) { delete x.dono; return x; }); });
    return r;
  }
  function nomeDe(m) {
    var x = m.depois || m.antes || {};
    return m.ordem ? 'ordem de ' + { avisos: 'avisos', servicos: 'serviços', sites: 'sites', paginas: 'páginas' }[m.col] : m.id ? '"' + (x.titulo || x.nome || m.id) + '"' : { atalhos: 'atalhos', capa: 'foto da capa', endereco: 'endereço', mapa: 'mapa', redes: 'redes sociais' }[m.col];
  }

  var N = { LISTAS: LISTAS, UNICOS: UNICOS, igual: igual, clone: clone, porId: porId, diferencas: diferencas, aplicar: aplicar, pode: pode, validar: validar, validarUnico: validarUnico, fotoSegura: fotoSegura, versaoPublica: versaoPublica, nomeDe: nomeDe,
    normalizar: normalizar, momento: momento, situacao: situacao, avisosVisiveis: avisosVisiveis, linkSeguro: linkSeguro, situacaoEdital: situacaoEdital, ordenarEditais: ordenarEditais, buscar: buscar, conferir: conferir, itens: itens, serve: serve };
  if (typeof module !== 'undefined' && module.exports) module.exports = N; else raiz.Nucleo = N;
})(this);
