#!/usr/bin/env bash
# C++ dvigatelni WebAssembly'ga yig'ish.
# Natija: ../chess.js (wasm ichiga joylangan, alohida chess.wasm kerak emas)
set -e
cd "$(dirname "$0")"

em++ -std=c++17 -O2 \
    doska.cpp toshlar.cpp harakatlanish.cpp boglovchi.cpp \
    -lembind \
    -sMODULARIZE=1 \
    -sEXPORT_NAME=createChessModule \
    -sSINGLE_FILE=1 \
    -sENVIRONMENT=web \
    -sALLOW_MEMORY_GROWTH=1 \
    -o ../chess.js

echo "Tayyor: chess.js"

# Konsol versiyasi uchun:
#   g++ -std=c++17 doska.cpp toshlar.cpp harakatlanish.cpp interface.cpp -o shaxmat
