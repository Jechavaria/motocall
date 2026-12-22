#!/bin/sh
# Empaqueta la parte web dentro de la app Android.
set -e; cd "$(dirname "$0")"; V=$(node -p "require('./package.json').version"); S=../android/app/src/main/assets; mkdir -p $S
node_modules/.bin/esbuild src/main.js --bundle --minify --format=iife --define:VERSION="'$V'" --loader:.png=dataurl --target=chrome111 --outfile=$S/app.js
node_modules/.bin/esbuild src/estilo.css --bundle --minify --loader:.woff2=dataurl --target=chrome111 --outfile=$S/estilo.css
cp src/index.html $S/
