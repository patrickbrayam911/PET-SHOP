#!/bin/bash
# usage: gen.sh DIR name startImg aspect   (prompt in DIR/leg_name.txt)
D="$1"; n="$2"; start="$3"; ar="$4"; cd "$D"
higgsfield generate create kling_4_0_flash --mode image-to-video --prompt "$(cat leg_$n.txt)" --start-image "$start" \
  --resolution 720p --aspect_ratio "$ar" --duration 8 --wait --wait-timeout 25m --json > leg_$n.json 2> leg_$n.err
url=$(python -c "import json,sys;d=json.load(open(sys.argv[1]));d=d[0] if isinstance(d,list) else d;print(d.get('result_url') or '')" leg_$n.json 2>/dev/null)
st=$(python -c "import json,sys;d=json.load(open(sys.argv[1]));d=d[0] if isinstance(d,list) else d;print(d.get('status',''))" leg_$n.json 2>/dev/null)
if [ -n "$url" ] && curl -fsSL "$url" -o leg_$n.mp4; then
  ffmpeg -v error -y -sseof -0.1 -i leg_$n.mp4 -frames:v 1 -q:v 2 last_$n.jpg
  ffmpeg -v error -y -ss 0 -i leg_$n.mp4 -frames:v 1 -q:v 2 first_$n.jpg
  mkdir -p pv; for t in 0.5 1.5 2.5 3.5 4.5 5.5 6.5 7.6; do ffmpeg -v error -y -ss $t -i leg_$n.mp4 -frames:v 1 -vf scale=360:-2 pv/${n}_$t.jpg; done
  echo "leg $n ok $(ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 leg_$n.mp4)"
else echo "leg $n FAIL status=$st"; cat leg_$n.err; fi
higgsfield workspace list | tail -1
