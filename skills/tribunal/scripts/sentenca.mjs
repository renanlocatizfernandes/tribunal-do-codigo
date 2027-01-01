#!/usr/bin/env node
// Transforma a sentença (JSON) em uma página com a imagem pronta para baixar.
// Sem dependências e sem internet.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const VEREDITOS = ['ABSOLVIDO', 'ABSOLVIDO COM PUXÃO DE ORELHA', 'CONDENADO'];
const LIMITES = { projeto: 40, crime: 70, atenuante: 90, pena: 110, frase: 110 };

const cortar = (texto, max) => {
  const letras = [...String(texto ?? '').replace(/\s+/g, ' ').trim()];
  return letras.length <= max ? letras.join('') : letras.slice(0, max - 1).join('').trimEnd() + '…';
};

export function prepararSentenca(bruta) {
  if (!bruta || typeof bruta !== 'object' || Array.isArray(bruta)) throw new Error('A sentença precisa ser um objeto JSON.');
  const veredito = String(bruta.veredito ?? '').trim().toUpperCase();
  if (!VEREDITOS.includes(veredito)) throw new Error(`Veredito inválido. Use um destes: ${VEREDITOS.join(', ')}.`);
  const limpa = { veredito };
  for (const [campo, max] of Object.entries(LIMITES)) limpa[campo] = cortar(bruta[campo], max);
  limpa.projeto ||= 'Réu anônimo';
  if (!limpa.pena) throw new Error('Falta a pena.');
  limpa.provas = (Array.isArray(bruta.provas) ? bruta.provas : []).slice(0, 3).map((p) => cortar(p, 80)).filter(Boolean);
  if (veredito === 'CONDENADO' && !limpa.provas.length) throw new Error('Sem prova não há condenação: inclua pelo menos uma prova.');
  return limpa;
}

// Roda dentro do navegador.
function desenhar(s) {
  const tela = document.getElementById('sentenca');
  const c = tela.getContext('2d');
  const cor = { ABSOLVIDO: '#1f6b4a', CONDENADO: '#a3262a' }[s.veredito] ?? '#9a5b00';
  const serif = 'Georgia, "Times New Roman", serif';
  const sans = 'system-ui, "Segoe UI", Roboto, sans-serif';
  const M = 96, L = 1080 - M * 2;
  const quebrar = (texto, fonte) => {
    c.font = fonte;
    const linhas = [''];
    for (let palavra of texto.split(' ')) {
      while (c.measureText(palavra).width > L) {
        let n = palavra.length;
        while (n > 1 && c.measureText(palavra.slice(0, n)).width > L) n--;
        if (linhas.at(-1)) linhas.push('');
        linhas[linhas.length - 1] = palavra.slice(0, n);
        linhas.push('');
        palavra = palavra.slice(n);
      }
      const teste = linhas.at(-1) ? linhas.at(-1) + ' ' + palavra : palavra;
      if (c.measureText(teste).width > L && linhas.at(-1)) linhas.push(palavra);
      else linhas[linhas.length - 1] = teste;
    }
    return linhas;
  };
  // Cada bloco: rótulo, textos, tamanho, peso.
  const blocos = [];
  if (s.crime) blocos.push(['ACUSAÇÃO', [s.crime], 50, 'bold', serif]);
  if (s.provas.length) blocos.push(['PROVAS', s.provas.map((p, i) => `${i + 1}. ${p}`), 33, 'normal', sans]);
  if (s.atenuante) blocos.push(['A FAVOR DO RÉU', [s.atenuante], 33, 'normal', sans]);
  blocos.push(['PENA', [s.pena], 40, 'bold', serif]);
  const montar = (e) => blocos.map(([rotulo, textos, tam, peso, familia]) => {
    const px = Math.round(tam * e), fonte = `${peso} ${px}px ${familia}`;
    const linhas = textos.flatMap((t) => quebrar(t, fonte));
    return { rotulo, linhas, fonte, px, alt: 16 + linhas.length * px * 1.28 };
  });
  const TOPO = 430, FIM = s.frase ? 1130 : 1220;
  let e = 1, lista = montar(e);
  const soma = () => lista.reduce((t, b) => t + b.alt, 0);
  while (soma() + 44 * (lista.length - 1) > FIM - TOPO && e > 0.6) lista = montar((e -= 0.04));
  const vao = Math.min(54, (FIM - TOPO - soma()) / Math.max(1, lista.length - 1));

  c.fillStyle = '#f6f0e2'; c.fillRect(0, 0, 1080, 1350);
  c.strokeStyle = '#2b2118'; c.lineWidth = 6; c.strokeRect(36, 36, 1008, 1278);
  c.lineWidth = 2; c.strokeRect(50, 50, 980, 1250);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#2b2118'; c.textAlign = 'center';
  c.font = `bold 30px ${sans}`; c.fillText('TRIBUNAL DO CÓDIGO', 540, 118);
  c.font = `28px ${serif}`; c.fillText(`Processo contra ${s.projeto}`, 540, 166);
  // Carimbo
  let v = 84; c.font = `bold ${v}px ${serif}`;
  while (c.measureText(s.veredito).width > 800) c.font = `bold ${--v}px ${serif}`;
  const larg = c.measureText(s.veredito).width + 80;
  c.save(); c.translate(540, 282); c.rotate(-0.035);
  c.strokeStyle = cor; c.fillStyle = cor; c.lineWidth = 8;
  c.strokeRect(-larg / 2, -68, larg, 136);
  c.textBaseline = 'middle'; c.fillText(s.veredito, 0, 4); c.restore();

  c.textAlign = 'left';
  let y = TOPO;
  for (const b of lista) {
    c.fillStyle = cor; c.font = `bold 24px ${sans}`; c.fillText(b.rotulo, M, y);
    y += 16;
    c.fillStyle = '#2b2118'; c.font = b.fonte;
    for (const linha of b.linhas) { c.fillText(linha, M, y + b.px * 0.82); y += b.px * 1.28; }
    y += vao;
  }
  if (s.frase) {
    c.textAlign = 'center'; c.fillStyle = '#5b4a3a';
    const fonte = `italic 30px ${serif}`;
    quebrar(`“${s.frase}”`, fonte).slice(0, 3).forEach((linha, i) => { c.font = fonte; c.fillText(linha, 540, 1175 + i * 38); });
  }
  c.textAlign = 'center'; c.fillStyle = '#5b4a3a'; c.font = `22px ${sans}`;
  c.fillText('github.com/renanlocatizfernandes/tribunal-do-codigo', 540, 1282);
  document.getElementById('baixar').onclick = () => tela.toBlob((arquivo) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(arquivo); a.download = 'sentenca.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}

export function gerarPagina(sentenca) {
  const s = prepararSentenca(sentenca);
  const dados = JSON.stringify(s).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  const esc = (t) => t.replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
  const resumo = esc([`Veredito: ${s.veredito}.`, s.crime && `Acusação: ${s.crime}.`, ...s.provas, `Pena: ${s.pena}`].filter(Boolean).join(' '));
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sentença: ${esc(s.projeto)}</title>
<style>
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;gap:20px;padding:24px 16px;box-sizing:border-box;background:#2b2118;color:#f6f0e2;font-family:system-ui,"Segoe UI",Roboto,sans-serif}
canvas{width:min(100%,540px);height:auto;box-shadow:0 12px 40px #0008}
button{font:inherit;font-weight:700;min-height:52px;padding:0 28px;border:0;border-radius:6px;background:#f6f0e2;color:#2b2118;cursor:pointer}
button:focus-visible{outline:3px solid #ffb454;outline-offset:3px}
</style></head><body>
<canvas id="sentenca" width="1080" height="1350" role="img" aria-label="${resumo}"></canvas>
<button id="baixar" type="button">Baixar imagem</button>
<script>(${desenhar.toString()})(${dados})</script>
</body></html>
`;
}

// Compara os caminhos reais: no Mac, /var é um atalho para /private/var.
const direto = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } };
if (direto()) {
  const [entrada, saida = 'sentenca.html'] = process.argv.slice(2);
  if (!entrada) { console.error('Uso: node sentenca.mjs sentenca.json [sentenca.html]'); process.exit(2); }
  try {
    writeFileSync(saida, gerarPagina(JSON.parse(readFileSync(entrada, 'utf8'))));
    console.log(`Sentença pronta: ${saida}`);
  } catch (erro) { console.error(`Não deu para gerar a sentença: ${erro.message}`); process.exit(1); }
}
