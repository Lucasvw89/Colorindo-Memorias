#!/usr/bin/env node
// ============================================================
//  Captura roteiro + ilustrações do servidor Colorindo Memórias
//  para avaliação de coerência (sem dependências externas).
// ============================================================
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const CONVERSA_EXEMPLO = [
  { role: 'user', content: 'Foi o aniversário de 6 anos da minha filha Clara em 1985, no quintal da nossa casa.' },
  { role: 'user', content: 'Eu tinha uns 32 anos, cabelo preso em coque e usava um vestido florido. Clara tinha cachinhos loiros e usava um vestidinho com laço.' },
  { role: 'user', content: 'Meu marido José, de bigode e camisa xadrez, acendeu as velinhas do bolo em cima de uma mesa de madeira debaixo da mangueira.' },
  { role: 'user', content: 'Depois Clara assoprou as velinhas e todos batemos palmas muito felizes.' },
];

function parseArgs(argv) {
  const opts = {
    url: 'http://localhost:3000',
    out: '/tmp/colorindo-memorias-eval',
    mensagens: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) opts.url = argv[++i].replace(/\/$/, '');
    else if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (arg === '--mensagens' && argv[i + 1]) opts.mensagens = argv[++i];
  }
  return opts;
}

async function postJSON(url, body) {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.detalhe || data.erro || `HTTP ${resp.status} em ${url}`);
  }
  return data;
}

function decodeDataUrl(dataUrl) {
  const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error('Formato de imagem inválido (esperado data URL base64).');
  const mime = match[1];
  const ext = mime.includes('svg') ? 'svg' : 'png';
  return { ext, buffer: Buffer.from(match[2], 'base64') };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await mkdir(opts.out, { recursive: true });

  const cfgResp = await fetch(`${opts.url}/api/config`);
  if (!cfgResp.ok) throw new Error(`Servidor indisponível em ${opts.url}`);
  const cfg = await cfgResp.json();

  let mensagens = CONVERSA_EXEMPLO;
  if (opts.mensagens) {
    const raw = await readFile(opts.mensagens, 'utf8');
    mensagens = JSON.parse(raw);
  }

  const roteiro = await postJSON(`${opts.url}/api/roteiro`, { mensagens });
  const roteiroPath = path.join(opts.out, 'roteiro.json');
  await writeFile(roteiroPath, JSON.stringify(roteiro, null, 2), 'utf8');

  const arquivosImagens = [];
  let imagemAnterior = null;

  for (let i = 0; i < roteiro.paginas.length; i++) {
    const { imagem } = await postJSON(`${opts.url}/api/ilustracao`, {
      roteiro,
      indice: i,
      imagemAnterior,
    });
    const { ext, buffer } = decodeDataUrl(imagem);
    const imgPath = path.join(opts.out, `pagina-${i + 1}.${ext}`);
    await writeFile(imgPath, buffer);
    arquivosImagens.push(imgPath);
    imagemAnterior = imagem;
  }

  console.log(JSON.stringify({
    modoDemo: Boolean(cfg.modoDemo),
    titulo: roteiro.titulo,
    paginas: roteiro.paginas.length,
    roteiro: roteiroPath,
    imagens: arquivosImagens,
  }, null, 2));
}

main().catch((err) => {
  console.error('[capturar-saida] Erro:', err.message);
  process.exit(1);
});
