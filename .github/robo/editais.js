/* Robô dos editais: lê a página de editais do campus e grava editais.json. Roda sozinho no GitHub (ver editais.yml).
   Uso: node editais.js saida.json [resumos.json]. Nada é inventado: tudo sai da página e do PDF do edital. */
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const BASE = 'https://portal.ifto.edu.br/gurupi/campus-gurupi/seletivos', LISTA = BASE + '/em-aberto', espera = ms => new Promise(r => setTimeout(r, ms));
const LIMITE = Date.now() + 1000 * (+process.env.SEGUNDOS || 900);

/* O portal do IFTO às vezes não responde: espera curta e várias tentativas. */
async function baixar(url, bin) {
  for (let t = 0; t < (bin ? 2 : 6) && Date.now() < LIMITE; t++) {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(bin ? 25000 : 10000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; leitor-de-editais)' } }); if (r.status === 404) return null; if (r.ok) return bin ? Buffer.from(await r.arrayBuffer()) : await r.text(); } catch (e) {}
    await espera(1500 + t * 1500);
  }
  throw new Error('sem resposta: ' + url);
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
const limpo = h => h.replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, e) => ENT[e] || (/^#\d+$/.test(e) ? String.fromCodePoint(+e.slice(1)) : m)).replace(/\s+/g, ' ').trim();
const dia = (d, h) => { const m = /(\d\d)\/(\d\d)\/(\d{4})/.exec(d || ''); return m && +m[3] > 2000 ? `${m[3]}-${m[2]}-${m[1]}` + (h ? 'T' + h.replace('h', ':') : '') : ''; };
const doPortal = u => /^https:\/\/(portal|www)\.ifto\.edu\.br\/gurupi\//.test(u);

/** Itens de uma pasta do portal: nome, endereço, descrição e data. */
function itens(html) {
  return html.split(/<div class="tileItem/).slice(1).map(b => {
    const a = /class="tileHeadline"[\s\S]*?<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(b); if (!a) return null;
    const d = /<span class="description">([\s\S]*?)<\/span>/.exec(b) || /<p class="tileBody">([\s\S]*?)<\/p>/.exec(b), pe = limpo((b.split('documentByLine')[1] || '')), q = /(\d\d\/\d\d\/\d{4})\s*(\d\dh\d\d)?/.exec(pe) || [];
    return { nome: limpo(a[2]), link: a[1], desc: d ? limpo(d[1]) : '', data: dia(q[1], q[2]) };
  }).filter(x => x && doPortal(x.link));
}
/** "Edital n.º 48/2026 - REGULAMENTO PARA..." vira número e título legível. */
function titulo(t) {
  const m = /edital\s*n\S*\s*(\d+\/\d{4})\S*\s*[-–:]?\s*/i.exec(t), numero = m ? m[1] : ''; let r = (m ? t.replace(m[0], '') : t).trim();
  r = r.replace(/\s*,\s*/g, ', ').replace(/,?\s*(do|no) Instituto Federal de Educação, Ciência e Tecnologia do Tocantins/gi, '').replace(/\s*\(IFTO\)/g, '').replace(/,?\s*(do|no|pelo)?\s*Campus Gurupi,?( do IFTO)?/gi, '').replace(/\s{2,}/g, ' ').replace(/[\s,.-]+$/, '');
  const letras = r.replace(/[^A-Za-zÀ-ú]/g, ''), altas = letras.replace(/[^A-ZÀ-Ú]/g, '');
  if (altas.length > letras.length * .6) r = r.toLowerCase().replace(/\b(ifto|tcc|pnae|enem|sisu)\b/g, x => x.toUpperCase());
  return { numero, titulo: r.charAt(0).toUpperCase() + r.slice(1) };
}
function textoPdf(b) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ed-')), 'e.pdf'); fs.writeFileSync(f, b);
  try { return execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', f, '-'], { maxBuffer: 2e7, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return ''; }
}
const D = '(\\d{1,2}[/.]\\d{1,2}(?:[/.]\\d{2,4})?|\\d{1,2}º? de [a-zç]+(?: de \\d{4})?|\\d{1,2})';
/** Período de inscrição, copiado como está no edital; na dúvida, devolve vazio. */
function periodo(t) {
  t = t.replace(/\s+/g, ' ');
  const antes = ['(?:período (?:de|para|das) (?:realização das |as )?(?:inscriç|submiss|requerimento)[^.;]{0,90}?|inscriç(?:ões|ão)[^.;]{0,90}?|submiss(?:ões|ão) (?:de|das|dos)[^.;]{0,60}?)', 'no período (?:de|entre)\\s+'];
  for (const a of antes) {
    const m = new RegExp(a + '(?<![\\d/.])' + D + '\\s*(?:a|até|à)\\s*(?:o dia )?' + D, 'i').exec(t);
    if (m && /[/.]|de /.test(m[2])) return m[1].replace(/\./g, '/') + ' a ' + m[2].replace(/\./g, '/');
  }
  return '';
}
/** Frase do edital que diz do que ele trata. */
function objeto(t) {
  t = t.replace(/-\n\s*/g, '').replace(/\s+/g, ' ');
  const m = /(?:torna(?:r)? públic[oa]s?|tem (?:por|como) (?:objetivo|finalidade|objeto)|objetiva)[:,]?\s+(.{40,420}?)[.;](?:\s|$)/i.exec(t);
  if (!m) return ''; let r = m[1].replace(/^(que|o presente edital,? (?:que|para)|a?o?s?)\s+/i, '').trim(); if (r.length > 230) r = r.slice(0, 230).replace(/\s+\S*$/, '') + '…';
  return r.charAt(0).toUpperCase() + r.slice(1);
}

async function edital(x, velho) {
  const e = Object.assign({ id: x.link.split('/').pop().slice(0, 120), link: x.link, publicado: x.data.slice(0, 10) }, titulo(x.nome));
  const docs = itens(await baixar(x.link)).map(d => ({ nome: d.nome.slice(0, 160), link: d.link.replace(/\/view$/, ''), data: d.data }));
  e.docs = docs.sort((a, b) => b.data.localeCompare(a.data)).slice(0, 30);
  const pdf = docs.filter(d => /^edital\b/i.test(d.nome) && !/retifica|resultado|cronograma/i.test(d.nome)).pop() || docs.filter(d => /edital-?\d*[^/]*\.pdf$/i.test(d.link) && !/resultado|chamada|lista|retific|anexo|homolog|cronograma/i.test(d.link)).pop();
  if (velho && velho.pdf === (pdf ? pdf.link : '') && velho.lido) { e.objeto = velho.objeto; e.periodo = velho.periodo; e.lido = true; }
  else if (pdf) try { const t = textoPdf(await baixar(pdf.link, true)); e.objeto = objeto(t); e.periodo = periodo(t); e.lido = t.length > 200; if (process.env.TEXTOS) fs.writeFileSync(path.join(process.env.TEXTOS, (e.numero || e.id).replace('/', '-') + '.txt'), t); } catch (err) { console.log('PDF não lido:', e.numero, err.message); }
  e.pdf = pdf ? pdf.link : ''; return e;
}

async function principal(saida, arqResumos) {
  const antes = fs.existsSync(saida) ? JSON.parse(fs.readFileSync(saida, 'utf8')) : { editais: [] }, resumos = arqResumos && fs.existsSync(arqResumos) ? JSON.parse(fs.readFileSync(arqResumos, 'utf8')) : {};
  const lista = itens(await baixar(LISTA)); if (!lista.length) throw new Error('a página veio sem editais: nada foi mudado');
  const novos = lista.map(() => null); let falhas = 0;
  const velho = x => antes.editais.find(e => e.link === x.link);
  for (let rodada = 0; rodada < 3 && Date.now() < LIMITE; rodada++) for (let i = 0; i < lista.length; i++) {   // quem falhou volta para o fim da fila
    if (novos[i]) continue;
    try { novos[i] = await edital(lista[i], velho(lista[i])); } catch (err) { console.log('rodada', rodada + 1, 'falhou:', lista[i].nome.slice(0, 20)); }
    await espera(500);
  }
  lista.forEach((x, i) => { if (!novos[i]) { falhas++; novos[i] = velho(x) || Object.assign({ id: x.link.split('/').pop().slice(0, 120), link: x.link, publicado: x.data.slice(0, 10), docs: [], pdf: '' }, titulo(x.nome)); } });
  // o que saiu da lista de abertos fica mais um tempo, como encerrado
  const saiu = antes.editais.filter(e => !novos.some(n => n.link === e.link)).map(e => Object.assign({}, e, { fora: true })).slice(0, 8);
  const editais = novos.map(e => Object.assign({}, e, { fora: undefined })).concat(saiu).map(e => { const r = resumos[e.numero]; e = Object.assign({}, e); delete e.resumo; if (r) Object.assign(e, r); return e; });
  fs.writeFileSync(saida, JSON.stringify({ conferido: new Date().toISOString().slice(0, 16) + 'Z', fonte: BASE, editais }, null, 1));
  console.log(`${lista.length} editais na página, ${falhas} com falha, ${editais.length} gravados`);
}
module.exports = { itens, titulo, periodo, objeto };
if (require.main === module) principal(process.argv[2], process.argv[3]).then(() => process.exit(0), e => { console.log('ERRO', e.message); process.exit(/sem resposta/.test(e.message) ? 0 : 1); });
