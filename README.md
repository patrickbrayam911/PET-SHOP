# Patas & Afeto — landing page com câmera contínua na rolagem

![Rolagem da página: da fachada até a creche ao pôr do sol, numa única caminhada de câmera sem cortes](docs/screenshots/scroll.gif)

Landing page de pet shop para uma marca **fictícia**, feita como projeto de portfólio.
O conceito: **rolar a página é entrar na loja**. A câmera começa na calçada, passa pelo golden retriever
na porta e atravessa a loja, o banho & tosa e a clínica veterinária, até sair na creche ao pôr do sol.
É uma única caminhada, sem cortes entre os ambientes.

**Ver online:** https://patrickbrayam911.github.io/PET-SHOP/

| Loja | Banho & tosa |
|---|---|
| ![Loja com prateleiras de ração e o gato](docs/screenshots/loja.jpg) | ![Banho & tosa com o poodle na mesa](docs/screenshots/banho-e-tosa.jpg) |
| **Clínica veterinária** | **Creche & hotel (CTA final)** |
| ![Consultório com a porta para o quintal](docs/screenshots/veterinario.jpg) | ![Quintal ao pôr do sol com os botões de agendamento](docs/screenshots/creche.jpg) |

![Versão mobile: vídeos verticais 9:16 próprios, não um recorte do desktop](docs/screenshots/mobile.jpg)

## Destaques

- **Câmera contínua, sem cortes:** cada trecho de vídeo foi gerado a partir do **último quadro do trecho anterior**,
  então as passagens entre os ambientes são idênticas quadro a quadro. São 5 trechos de 8 s gerados por IA
  (Kling 4.0 Flash) a partir de uma única imagem da fachada.
- **A rolagem controla o tempo:** os vídeos são carregados como `Blob` (sempre navegáveis, sem depender de
  HTTP range) e o `currentTime` acompanha a rolagem com suavização por `requestAnimationFrame`. Rolar para cima
  rebobina a câmera.
- **Mobile de verdade:** uma segunda sequência foi gerada em **9:16**, composta para a tela do celular, em vez
  de recortar o vídeo horizontal. Os arquivos são mais leves (720 px, GOP 4) para a rolagem não travar no celular.
- **Continuidade sob controle:** os prompts proíbem objetos que surgem, somem ou se transformam, e os ambientes
  novos só entram em cena quando a câmera vira. Cada trecho foi revisado quadro a quadro antes de gerar o
  seguinte. Os defeitos encontrados e as correções estão em [`docs/PRODUCAO.md`](docs/PRODUCAO.md).
- **Identidade própria:** logo em SVG feito à mão (uma pata cuja almofada é um coração), tipografia
  Instrument Serif + Manrope e paleta creme, terracota e sálvia, a mesma usada nos prompts das imagens.

## Números

| | |
|---|---|
| Cenas | 5 (fachada → loja → banho & tosa → veterinário → creche) |
| Vídeos | 10 trechos de 8 s: 5 desktop (1280×720) + 5 mobile (720×1280) |
| Peso do site | ~35 MB (vídeos H.264 + pôsteres WebP); nenhuma biblioteca externa |
| Créditos de IA | 216 créditos Higgsfield, incluindo uma primeira versão descartada |
| JavaScript | 1 arquivo, sem build e sem dependências |

## Stack

- HTML + CSS + JavaScript puro, com o motor de rolagem da skill [`scroll-world`](https://github.com/oso95/scroll-world)
- [Higgsfield CLI](https://higgsfield.ai): GPT Image 2 (cenas), Seedream 5.0 Lite (fachada vertical) e
  Kling 4.0 Flash (vídeos image-to-video)
- ffmpeg para extrair quadros, codificar (GOP curto para rolagem suave) e montar o GIF
- Node 26 controlando o Chrome headless pelo DevTools Protocol para as capturas, sem dependências

## Rodando localmente

```bash
python -m http.server 8765 --bind 127.0.0.1   # http://127.0.0.1:8765
node producao/scripts/capturar.mjs telas       # com o servidor rodando: refaz as capturas do README
node producao/scripts/capturar.mjs gif         # quadros do GIF (montagem com ffmpeg em docs/PRODUCAO.md)
bash producao/scripts/codificar.sh             # recodifica os vídeos a partir dos originais
```

## Estrutura

```
index.html            # a página: textos, cores, fontes e lista de cenas
scrub-engine.js       # motor de rolagem (vídeo controlado pelo scroll)
assets/
├─ vid/               # vídeos desktop (*.mp4) e mobile (*-m.mp4)
├─ logo/              # logo SVG (também é o favicon)
└─ *.webp             # pôsteres: primeiro quadro de cada vídeo
producao/
├─ prompts/           # prompts de cada trecho (desktop e mobile) e das imagens
├─ scripts/           # gerar trecho no Higgsfield, codificar vídeos, capturar telas
├─ imagens-base/      # imagens iniciais da fachada (16:9 e 9:16)
└─ logo-alternativas/ # as outras opções de logo
docs/                 # documentação de produção e capturas do README
```

Documentação completa: [`docs/PRODUCAO.md`](docs/PRODUCAO.md), com o passo a passo para refazer um trecho,
os problemas encontrados, os créditos gastos e as pendências.

## Créditos

Projeto de portfólio por **Patrick Borges**. Patas & Afeto é uma marca fictícia: os botões de agendamento e
de WhatsApp não levam a lugar nenhum de propósito. Imagens e vídeos gerados com IA.
