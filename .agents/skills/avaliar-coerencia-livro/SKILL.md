---
name: avaliar-coerencia-livro
description: >-
  Avalia a coerência entre as imagens geradas (desenhos para colorir) e o texto
  narrado na saída do Colorindo Memórias. Use esta skill quando precisar auditar
  ou validar se as ilustrações de um livro gerado (PDF, PNG/SVG, roteiro JSON ou
  execução local da API) correspondem ao texto, personagens, cenários e regras de
  estilo de livro de colorir para idosos.
---

# Avaliar Coerência do Livro (Imagem × Texto)

Esta skill orienta a avaliação multimodal da saída do **Colorindo Memórias**,
verificando se cada desenho para colorir gerado é fiel ao texto da página, ao
roteiro (`personagens`, `cenarios`, `cena`) e às diretrizes visuais definidas em
`src/prompts.js`.

## 1. Obter os artefatos de saída

Escolha o caminho conforme o que estiver disponível:

- **Caso A — Saída já gerada (PDF, imagens ou JSON):**
  Use `read_file` diretamente no PDF exportado (`*.pdf`) ou nos arquivos de
  imagem (`*.png`, `*.svg`) e no roteiro (`roteiro.json`), se houver.
- **Caso B — Gerar e capturar uma amostra do servidor local:**
  1. Garanta que o servidor esteja rodando (`npm start`, padrão
     `http://localhost:3000`). Em ambiente sem `OPENAI_API_KEY`, o servidor roda
     em modo demonstração (útil para validar o fluxo, mas para avaliar geração
     real de IA é necessário ter a chave configurada no `.env`).
  2. Execute o script auxiliar [capturar-saida.mjs](./scripts/capturar-saida.mjs):
     ```bash
     node .agents/skills/avaliar-coerencia-livro/scripts/capturar-saida.mjs --out /tmp/colorindo-eval
     ```
     Opcionalmente, passe `--mensagens <arquivo.json>` com um histórico
     `[{ "role": "user"|"assistant", "content": "..." }]` e/ou `--url <url>`.
  3. O script salva `roteiro.json` e `pagina-1.<ext>`, `pagina-2.<ext>`, etc. no
     diretório informado.

## 2. Inspecionar imagens e textos

Para cada página `i` (de 1 até o total de páginas, máximo 3):

1. Leia o texto em português (`paginas[i].texto`) e, se disponível, os campos
   auxiliares do roteiro: `paginas[i].cena`, `paginas[i].personagens`,
   `paginas[i].cenario`, além das fichas em `personagens` e `cenarios`.
2. Abra a imagem correspondente (`pagina-<i>.png` ou página do PDF) com
   `read_file` para inspeção visual direta.

> **Nota sobre modo demonstração:** no modo demo (`src/mock.js`), as imagens
> são SVGs fixos de exemplo e não refletem o texto da conversa. Se detectar
> saída do modo demo, registre claramente que a avaliação refere-se apenas ao
> fluxo estrutural e não à coerência semântica da IA.

## 3. Matriz de Avaliação (5 Critérios)

Avalie cada página e o livro como um todo usando os critérios abaixo:

1. **Alinhamento Texto ↔ Imagem (por página)**
   - Os personagens mencionados no `texto` e em `paginas[i].personagens`
     aparecem na ilustração (sem faltar ninguém nem incluir intrusos)?
   - A ação e a composição da imagem correspondem ao momento narrado no `texto`
     e em `paginas[i].cena`?
   - O ambiente desenhado reflete `cenarios[c].descricao_visual` e o local citado
     na história?

2. **Consistência Visual entre Páginas** *(para livros de 2 ou 3 páginas)*
   - Personagens recorrentes mantêm os mesmos traços (idade aparente, gênero,
     cabelo, vestimenta e característica marcante de `descricao_visual`) entre a
     página 1 e as páginas seguintes?
   - A espessura de linha e o estilo de traço permanecem uniformes?

3. **Fidelidade à Época e aos Fatos**
   - A idade e as roupas dos personagens condizem com a época da lembrança
     (ex.: filhos pequenos na infância vs. adultos hoje)?
   - Não há anacronismos nem fatos inventados que contradigam o texto?

4. **Adequação ao Estilo de Livro de Colorir (`ESTILO` em `src/prompts.js`)**
   - Contornos pretos limpos e fechados sobre fundo branco puro.
   - Áreas grandes e abertas para colorir, com poucos detalhes pequenos.
   - **Sem** sombreamento, tons de cinza, hachuras ou preenchimento colorido.
   - **Sem** texto, letras, balões ou números desenhados dentro da imagem.

5. **Composição e Clareza para Idosos**
   - Cena simples (idealmente até 3 personagens), centralizada e com margens
     brancas generosas, sem poluição visual.

## 4. Formato do Parecer Final

Entregue o resultado da avaliação no formato abaixo:

```markdown
## Parecer de Coerência — "<Título do Livro>"

- **Status geral:** Aprovado | Aprovado com ressalvas | Incoerente
- **Modo:** Produção (OpenAI) | Demonstração (mock)

### Resumo por Página

| Página | Texto ↔ Imagem | Consistência | Época/Fatos | Estilo Colorir | Composição | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | ... | N/A (1ª pág.) | ... | ... | ... | ... |
| 2 | ... | ... | ... | ... | ... | ... |

### Divergências Encontradas
- **Página X — <Critério>:** <o que o texto/roteiro pede> vs. <o que aparece na imagem>.

### Sugestões de Ajuste
- <Ações concretas: ex. refinar `descricao_visual` no roteiro, ajustar `SISTEMA_ROTEIRO`/`ESTILO` em `src/prompts.js`, ou regenerar a página X.>
```
