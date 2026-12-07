#!/bin/bash
# Corre todas las pruebas automáticas contra una copia local del juego o contra el sitio en vivo.
# Uso:  bash correr_pruebas.sh                       (local, en http://127.0.0.1:4191/)
#       bash correr_pruebas.sh https://criaturas-tcg.vercel.app/
# Requisitos: pip install playwright --break-system-packages && python3 -m playwright install chromium
# Antes (local): copiar la carpeta Juego3D a /home/claude/criaturas/juego y servirla:
#   cd /home/claude/criaturas/juego && nohup python3 -m http.server 4191 >/tmp/srv.log 2>&1 &
URL=${1:-http://127.0.0.1:4191/}
mkdir -p /tmp/shots
cd "$(dirname "$0")"
for t in t_bloqueG t_bloqueF t_apertura t_caja t_escaneo t_letrero t_mesacod t_nav45 t_navidad t_ola4 t_reinicio t_bloqueA t_bloqueB t_bloqueC t_bloqueD t_gafete t_ola1 t_ola2 t_r2fix t_f2 t_f2b t_f3 t_f4 t_f5 t_cobro t_codigo; do
  timeout 550 python3 $t.py "$URL" > /tmp/reg_$t.log 2>&1
  echo "$t: ✅ $(grep -c '✅' /tmp/reg_$t.log)  ❌ $(grep -c '❌' /tmp/reg_$t.log)  $(grep -c Traceback /tmp/reg_$t.log) errores de script"
done
# Nota: t_f3 (mesas) y alguna otra a veces fallan por tiempos si la máquina va lenta; si falla, córrela sola otra vez.
