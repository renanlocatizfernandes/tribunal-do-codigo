import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerarPagina, prepararSentenca } from '../skills/tribunal/scripts/sentenca.mjs';

const exemplo = JSON.parse(readFileSync(new URL('../exemplos/sentenca.json', import.meta.url)));

test('o exemplo vira página', () => assert.match(gerarPagina(exemplo), /<canvas id="sentenca"/));
test('condenação sem prova é recusada', () => assert.throws(() => prepararSentenca({ ...exemplo, provas: [] }), /Sem prova/));
test('veredito inventado é recusado', () => assert.throws(() => prepararSentenca({ ...exemplo, veredito: 'FUZILADO' }), /inválido/));
test('texto longo é cortado sem quebrar emoji', () => {
  const s = prepararSentenca({ ...exemplo, crime: '😀'.repeat(200) });
  assert.equal([...s.crime].length, 70);
});
test('texto do projeto não vira código na página', () => {
  const html = gerarPagina({ ...exemplo, projeto: '</script><img src=x>"', crime: '</script><script>alert(1)</script>' });
  assert.equal(html.match(/<script>/g).length, 1);
  assert.ok(!html.includes('<img'));
});
test('gera o arquivo mesmo chamado por um atalho de pasta', (t) => {
  const pasta = mkdtempSync(join(tmpdir(), 'tribunal-'));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  symlinkSync(fileURLToPath(new URL('..', import.meta.url)), join(pasta, 'atalho'), 'junction');
  const raiz = join(pasta, 'atalho'), saida = join(pasta, 's.html');
  execFileSync(process.execPath, [join(raiz, 'skills/tribunal/scripts/sentenca.mjs'), join(raiz, 'exemplos/sentenca.json'), saida]);
  assert.ok(existsSync(saida));
});
