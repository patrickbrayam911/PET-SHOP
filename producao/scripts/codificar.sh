#!/bin/bash
# Codifica os vídeos originais (producao/originais) para a página (assets/vid).
# Uso (Git Bash, a partir da raiz do projeto):
#   bash producao/scripts/codificar.sh            -> todos os trechos
#   bash producao/scripts/codificar.sh recreio    -> só um trecho (desktop + mobile)
#
# Desktop: resolução nativa (1280x720), GOP 8, crf 20 — rolagem suave no computador.
# Mobile:  720 de largura (720x1280), GOP 4, crf 23 — mais leve para o celular.
# O trecho "recreio" do desktop pode ter um corte final (CORTE_RECREIO, em segundos);
# deixe vazio para usar o vídeo inteiro.
set -e
cd "$(dirname "$0")/../.."
ORIG=producao/originais
OUT=assets/vid
CORTE_RECREIO=""

enc()  { ffmpeg -v error -y $3 -i "$1" -an -vf "unsharp=5:5:0.8:5:5:0.0" \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 \
  -movflags +faststart "$2"; echo "ok  $2"; }
encm() { ffmpeg -v error -y -i "$1" -an -vf "scale=720:-2,unsharp=5:5:0.6:5:5:0.0" \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 \
  -movflags +faststart "$2"; echo "ok  $2"; }

NOMES="${1:-fachada loja banho vet recreio}"
for n in $NOMES; do
  extra=""
  [ "$n" = "recreio" ] && [ -n "$CORTE_RECREIO" ] && extra="-t $CORTE_RECREIO"
  enc  "$ORIG/desktop/$n.mp4" "$OUT/$n.mp4" "$extra"
  encm "$ORIG/mobile/$n.mp4"  "$OUT/$n-m.mp4"
  # pôsteres = primeiro quadro de cada vídeo (evita "piscar" antes do vídeo carregar)
  ffmpeg -v error -y -i "$ORIG/desktop/$n.mp4" -frames:v 1 -c:v libwebp -quality 82 "assets/$n.webp"
  ffmpeg -v error -y -i "$ORIG/mobile/$n.mp4"  -frames:v 1 -vf scale=720:-2 -c:v libwebp -quality 82 "assets/$n-m.webp"
done
