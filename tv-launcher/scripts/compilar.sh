#!/usr/bin/env bash
# Chamado pelos .bat: compilar.sh <sala|box> <JAVA_HOME> <ANDROID_HOME> <pasta raiz>
set -euo pipefail
# ANDROID_HOME com cygpath -m (D:/...): o javac do Windows nao entende /d/... numa lista de jars separada por ";".
ALVO=$1; export JAVA_HOME="$(cygpath -u "$2")" ANDROID_HOME="$(cygpath -m "$3")"; RAIZ="$(cygpath -u "$4")"
export PATH="$JAVA_HOME/bin:$PATH"
if [ "$ALVO" = sala ]; then
  cp "$RAIZ/chaves/freemytv.keystore" "$RAIZ/tv-sala/freemytv.keystore"
  trap 'rm -f "$RAIZ/tv-sala/freemytv.keystore"' EXIT
  "$RAIZ/tv-sala/build.sh"
else
  KEYSTORE="$RAIZ/chaves/freemytv.keystore" "$RAIZ/tv-box-sogra/build.sh"
fi
