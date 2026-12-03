#!/usr/bin/env bash
# Crea un proyecto nuevo a partir de esta plantilla.
#
#   scripts/nuevo-proyecto.sh <nombre> [directorio-padre]
#
# <nombre>: de 1 a 50 caracteres entre minúsculas, dígitos y guiones; empieza
# con letra y no termina en guion (ej.: mi-dapp).
# [directorio-padre]: dónde crear la carpeta <nombre> (por defecto, el padre de
# la plantilla). Nunca pisa una carpeta existente: si el destino existe, sale
# con error sin tocar nada. Copia a un directorio temporal y recién al final lo
# mueve al destino, así un fallo a mitad de camino no deja archivos a medias.

set -euo pipefail

uso() {
  echo "Uso: $0 <nombre> [directorio-padre]" >&2
  echo "  <nombre>: 1 a 50 caracteres entre minúsculas, dígitos y guiones; empieza con letra y no termina en guion (ej.: mi-dapp)" >&2
  exit 2
}

[[ $# -ge 1 && $# -le 2 ]] || uso
nombre=$1
if [[ ! $nombre =~ ^[a-z]([a-z0-9-]{0,48}[a-z0-9])?$ ]]; then
  echo "Error: nombre inválido: '$nombre'" >&2
  uso
fi

plantilla=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
padre=${2:-$(dirname "$plantilla")}
if [[ ! -d $padre ]]; then
  echo "Error: el directorio padre no existe: $padre" >&2
  exit 1
fi
padre=$(cd "$padre" && pwd)
destino="$padre/$nombre"
# Reserva atómica del destino: mkdir falla si ya existe (incluso si otra
# ejecución lo crea al mismo tiempo). Al final, el temporal reemplaza a esta
# carpeta vacía con un rename; si alguien escribió adentro, el rename falla.
if ! mkdir "$destino" 2>/dev/null; then
  echo "Error: ya existe $destino; elegí otro nombre o borrala vos." >&2
  exit 1
fi
tmp=""
trap '[[ -n $tmp ]] && rm -rf "$tmp"; rmdir "$destino" 2>/dev/null || true' EXIT
tmp=$(mktemp -d "$padre/.$nombre.XXXXXX")

# Copia sin artefactos locales ni el propio generador.
rsync -a \
  --exclude .git/ --exclude node_modules/ --exclude dist/ --exclude build/ \
  --exclude scripts/ --exclude '*.local' --exclude .env --exclude '.env.*' \
  "$plantilla/" "$tmp/"

# Renombrar: todos los archivos de texto que nombran la plantilla. Incluye los
# dos plutus.json (solo cambia el título del preámbulo; el hash del script no
# depende del nombre) para que el CI no los vea desactualizados.
archivos=(
  onchain/aiken.toml onchain/package.json onchain/package-lock.json
  onchain/plutus.json app/src/plutus.json
  app/package.json app/package-lock.json app/index.html app/src/App.tsx
)
for f in "${archivos[@]}"; do
  sed -i "s/cardano-starter/$nombre/g" "$tmp/$f"
done

# README y registro de fricción propios del proyecto nuevo.
sed "s/__NOMBRE__/$nombre/g" "$plantilla/scripts/README.proyecto.md" > "$tmp/README.md"
sed "s/__NOMBRE__/$nombre/g" "$plantilla/scripts/FRICCION.proyecto.md" > "$tmp/FRICCION.md"

# Verificación positiva: cada archivo tiene el valor esperado (sirve también
# para nombres que contienen "cardano-starter").
error=0
esperar() { # <archivo> <texto exacto que debe tener alguna línea>
  if ! grep -qFx -- "$2" "$tmp/$1"; then
    echo "Error: $1 no tiene la línea esperada: $2" >&2
    error=1
  fi
}
esperar onchain/aiken.toml "name = \"walteru/$nombre\""
esperar onchain/aiken.toml "project = \"$nombre\""
esperar onchain/aiken.toml "description = \"Contratos Aiken de $nombre\""
esperar app/index.html "    <title>$nombre</title>"
esperar app/src/App.tsx "        <h1>$nombre</h1>"
for f in onchain/package.json onchain/package-lock.json; do
  esperar "$f" "  \"name\": \"$nombre-onchain\","
done
for f in app/package.json app/package-lock.json; do
  esperar "$f" "  \"name\": \"$nombre-app\","
done
for f in onchain/plutus.json app/src/plutus.json; do
  esperar "$f" "    \"title\": \"walteru/$nombre\","
done
[[ $error -eq 0 ]] || exit 1

git -C "$tmp" init -q -b main

mv -T "$tmp" "$destino"
trap - EXIT

cat <<EOF
Proyecto creado en $destino

Siguientes pasos (Node 22):
  cd "$destino/onchain" && npm i && npm run check
  cd "$destino/app" && npm i && npm test && npm run dev
EOF
