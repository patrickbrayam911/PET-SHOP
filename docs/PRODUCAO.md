# Patas & Afeto — documentação de produção

**Projeto de portfólio:** landing page de um pet shop fictício, **Patas & Afeto**. Ao rolar a página, a câmera faz uma **caminhada contínua, sem cortes**, por cinco ambientes: fachada → loja → banho & tosa → clínica veterinária → creche/quintal, onde ficam os botões de agendamento.

Os vídeos foram gerados por IA no **Higgsfield** e a página só "arrasta" o vídeo conforme a rolagem: a câmera se move de verdade e a rolagem controla o tempo do vídeo. O projeto foi construído com a skill [`scroll-world`](https://github.com/oso95/scroll-world).

---

## 1. Como abrir

A página precisa de um servidor local (abrir o `index.html` direto com dois cliques não carrega os vídeos):

```bash
# na pasta do projeto
python -m http.server 8765 --bind 127.0.0.1
```

Depois acesse **http://127.0.0.1:8765**. Para ver a versão de celular, abra no celular (na mesma rede, com `--bind 0.0.0.0`) ou use o modo dispositivo do navegador (F12 → ícone de celular).

## 2. Estrutura de pastas

```
PET-SHOP/
├── index.html              ← a página: textos, links, cores e lista de cenas
├── scrub-engine.js         ← motor da rolagem (não precisa mexer)
├── assets/                 ← o que a página carrega (~35 MB)
│   ├── logo/logo.svg       ← logo (selo pata-coração), também usado como favicon
│   ├── fachada.webp …      ← pôsteres desktop (1º quadro de cada vídeo)
│   ├── fachada-m.webp …    ← pôsteres mobile
│   └── vid/
│       ├── fachada.mp4 …   ← vídeos desktop 1280×720
│       └── fachada-m.mp4 … ← vídeos mobile 720×1280 (vertical)
└── producao/               ← tudo o que foi usado para gerar (não vai para o site)
    ├── originais/          ← vídeos brutos do Higgsfield (desktop/ e mobile/) — ~75 MB, fora do Git
    ├── imagens-base/       ← imagens iniciais da fachada (16:9 e 9:16)
    ├── prompts/            ← prompts de cada trecho e das imagens
    └── scripts/
        ├── gerar-trecho.sh ← gera um trecho de vídeo no Higgsfield
        └── codificar.sh    ← converte os originais para assets/vid
```

Para publicar o site, suba apenas `index.html`, `scrub-engine.js` e `assets/`. A pasta `producao/` é só para refazer ou ajustar vídeos.

## 3. Editar textos, links e cores

Tudo fica em [index.html](../index.html), dentro de `mountScrollWorld(...)`:

| O quê | Onde |
|---|---|
| Nome da marca | `brand: { name: 'Patas & Afeto' }` |
| Botão do topo | `cta: { label: 'Agendar', href: '#agendar' }` |
| Texto de cada cena | `eyebrow` (rótulo), `title`, `body`, `tags` |
| Botões finais | `cta.primary` / `cta.secondary` da última cena |
| Ritmo da rolagem | `scroll` (mais alto = fica mais tempo na cena) e `linger` (0 a 0,6: a câmera "pausa" no meio da cena) |
| Cores e fontes | bloco `:root` no `<style>`: `--sw-bg`, `--sw-ink`, `--sw-accent`, fontes Instrument Serif (títulos) + Manrope (textos e menu) |

**Paleta da marca:** creme `#F6EFE4` · terracota `#C8734A` · sálvia `#8FA98B` · carvalho `#A9774E` · grafite `#2E2A26`.

**Logo:** [assets/logo/logo.svg](../assets/logo/logo.svg) é um selo redondo terracota com uma **pata cuja almofada principal é um coração** ("Patas & Afeto"). É um SVG feito à mão (sem IA, sem créditos), nítido em qualquer tamanho, e também é usado como ícone da aba do navegador. No topo da página, o "&" do nome aparece em itálico terracota (Instrument Serif Italic). Ele é aplicado no `<style>` (`.sw-brand__mark`) e por um pequeno script no fim do `index.html`. As outras opções desenhadas (pata solta e arco da loja) ficam em `producao/logo-alternativas/` e podem ser comparadas em `producao/logo-opcoes.html`.

## 4. Como os vídeos foram feitos

**Ficha técnica**

| Item | Valor |
|---|---|
| Estilo de câmera | Caminhada contínua (arquitetura "A" da skill) — sem conectores |
| Modelo de vídeo | **Kling 4.0 Flash** (`kling_4_0_flash`), image-to-video, 720p, 8s por trecho |
| Imagem inicial desktop | GPT Image 2 (`gpt_image_2`), 2k, 16:9 |
| Imagem inicial mobile | Seedream 5.0 Lite (`seedream_v5_lite`), 9:16, usando a fachada desktop como referência |
| Trechos | 5 desktop (16:9) + 5 mobile (9:16), cadeias independentes |

**A regra da corrente:** cada trecho começa exatamente no **último quadro do trecho anterior**. Isso torna as passagens entre cenas invisíveis, mas tem uma consequência: **refazer o trecho N obriga a refazer todos os trechos depois dele** (a não ser que seja o último).

**Os prompts** ficam em `producao/prompts/desktop/` e `producao/prompts/mobile/`. Cada um tem três partes:
1. o movimento da câmera e o que aparece na cena;
2. a [cláusula de continuidade](../producao/prompts/clausula-continuidade.txt) (nada aparece, some ou muda de forma; ambientes novos só entram quando a câmera vira);
3. a [cláusula de estilo](../producao/prompts/clausula-estilo.txt) (fotorrealista, luz quente, paleta, câmera estável).

Os prompts do mobile são os mesmos do desktop, começando com "Vertical portrait shot."

## 5. Como refazer um trecho

Requisitos: Higgsfield CLI logado (`higgsfield auth login`), workspace selecionado, `ffmpeg` e Git Bash.

```bash
# 1) pasta de trabalho com o prompt do trecho
mkdir -p trabalho && cp producao/prompts/desktop/leg_recreio.txt trabalho/

# 2) último quadro do trecho ANTERIOR = imagem inicial deste
ffmpeg -sseof -0.1 -i producao/originais/desktop/vet.mp4 -frames:v 1 -q:v 2 trabalho/inicio.jpg

# 3) gerar (12 créditos; ~5–10 min)
bash producao/scripts/gerar-trecho.sh "$PWD/trabalho" recreio "$PWD/trabalho/inicio.jpg" 16:9

# 4) conferir os quadros em trabalho/pv/ ANTES de usar; se estiver bom:
cp trabalho/leg_recreio.mp4 producao/originais/desktop/recreio.mp4
bash producao/scripts/codificar.sh recreio
```

Para o trecho 1 (fachada), a imagem inicial fica em `producao/imagens-base/`. Para o mobile, use as pastas `mobile/` e `9:16`. O `codificar.sh` tem a variável `CORTE_RECREIO` para cortar o final do último trecho, caso o modelo invente uma transição nos últimos décimos de segundo.

**Antes de gerar:** `higgsfield generate cost kling_4_0_flash --mode image-to-video --resolution 720p --aspect_ratio 16:9 --duration 8 --start-image <img> --prompt x` mostra o custo sem gastar nada. O plano Starter permite **no máximo 4 gerações simultâneas**.

## 6. Problemas encontrados e como foram resolvidos

| Problema | Causa | Solução |
|---|---|---|
| Objetos "derretendo", cachorro sumindo, porta surgindo do nada | Modelo barato (Seedance 2.0 Mini) perde a consistência | Troca para **Kling 4.0 Flash** |
| Porta aparecendo no meio da parede (loja) | O prompt pedia para ir até "um arco" que não existia no quadro | Ambientes novos só são **revelados quando a câmera vira** ou passa por um canto |
| Câmera voltando ao ponto de partida (banho & tosa) | Instrução "aproximar e depois recuar" | Prompts dizem "the camera only ever moves forward and never pulls back" |
| Cachorros se fundindo/duplicando (quintal desktop) | Dois cães parecidos brincando encostados | Cães **separados, um de cada lado, parados**, "never touching, never overlapping" |
| Fusão com outra imagem no fim do trecho | O modelo inseriu uma transição | Prompt com "no dissolves, no transitions" (e, se preciso, corte com `CORTE_RECREIO`) |
| Falha "no response received" ao enviar a imagem | PNG de 6,5 MB | Enviar JPG 1920×1080 (~600 KB) |
| 5ª imagem falhou no lote | Limite de 4 gerações simultâneas no plano Starter | Gerar no máximo 4 por vez |

**Regra de ouro para animais:** cada animal deve estar visível desde o primeiro quadro em que aparece (ou entrar pela borda do quadro), ficar no mesmo lugar e sair do quadro naturalmente. Animais encostados uns nos outros ou atrás de obstáculos tendem a se fundir.

## 7. Créditos Higgsfield

| Etapa | Créditos |
|---|---|
| 5 imagens de cena (GPT Image 2) | 35 |
| Versão 1: 6 trechos Seedance Mini (5 + 1 refeito) — **descartada** | 48 |
| Fachada vertical (Seedream 5.0 Lite) | 1 |
| Versão 2: 11 trechos Kling 4.0 Flash (10 + quintal desktop refeito) | 132 |
| **Total** | **216** (202 do plano + 50 de bônus do Discord; restam 36) |

As ofertas do site (gerações grátis, modelos "ilimitados") **não valem pelo CLI**. Só funcionam gerando direto em higgsfield.ai.

## 8. Status e pendências

- ✅ Desktop: 5 trechos aprovados, sem erros no console, vídeos percorríveis pela rolagem.
- ✅ Mobile (9:16 nativo): 5 trechos aprovados, servidos automaticamente em telas ≤ 860px.
- ✅ Logo próprio (selo pata-coração) + favicon.
- ✅ Visual mais limpo: trilha vertical de pontos removida; menu do topo só em texto (cena ativa sublinhada em terracota) sobre um véu creme suave; tipografia Instrument Serif + Manrope; contador "01 / 05" e rótulo acima dos títulos ocultos (repetiam o menu); aviso "role para entrar" removido.
- ℹ️ Por ser peça de portfólio, os botões **"Agendar" / "Agendar visita"** e **"Falar no WhatsApp"** ficam sem destino real de propósito (`#agendar` e `#`).
- ⬜ Testar num iPhone real (Safari é o navegador mais sensível a vídeo).
- ⬜ Publicar (Netlify, Vercel ou outra hospedagem estática — subir `index.html`, `scrub-engine.js` e `assets/`).
- ⬜ As imagens das cenas 2–5 (`producao/prompts/imagem_*.txt`) serviram só de referência de estilo; os pôsteres atuais são o primeiro quadro de cada vídeo.
- ⬜ No desktop, o beagle da clínica aparece do lado esquerdo e fica escondido atrás do véu creme do texto. Dá para afinar o véu nessa cena ou reposicionar o texto.

## 9. GIF e capturas do README

As imagens de `docs/screenshots/` são geradas pelo script [`capturar.mjs`](../producao/scripts/capturar.mjs). Ele abre o Chrome em modo invisível (headless) pelo DevTools Protocol e não precisa instalar nada, porque o Node 22+ já traz `WebSocket` e `fetch`. Com o servidor local rodando:

```bash
node producao/scripts/capturar.mjs telas                 # cenas desktop (1440×810) e mobile (390×844)
BANHO=0.54 VET=0.70 node producao/scripts/capturar.mjs telas   # (posições usadas nas capturas atuais)
node producao/scripts/capturar.mjs gif                   # 49 quadros da rolagem em trabalho/gif/
DE=0.5 ATE=0.8 PASSO=0.02 node producao/scripts/capturar.mjs sonda   # procura o melhor ponto de uma cena

# monta o GIF (8 fps, 640 px, ~5 MB)
ffmpeg -framerate 8 -i trabalho/gif/%03d.jpg -vf "tpad=start_mode=clone:start_duration=1.2:stop_mode=clone:stop_duration=2,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" docs/screenshots/scroll.gif

# junta as 3 capturas mobile numa imagem só
cd docs/screenshots && ffmpeg -i mobile-fachada.jpg -i mobile-banho-e-tosa.jpg -i mobile-creche.jpg -filter_complex "[0]pad=iw+24:ih:12:0:color=0xF6EFE4[a];[1]pad=iw+24:ih:12:0:color=0xF6EFE4[b];[2]pad=iw+24:ih:12:0:color=0xF6EFE4[c];[a][b][c]hstack=3" -q:v 3 mobile.jpg
```
