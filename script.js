/* =========================================
   OSMON BOG'I — piksel shaxmat interfeysi
   Dvigatel: chess.js + chess.wasm (C++),
   yuklanmasa engine-fallback.js ishlaydi.
========================================= */

const boardElement = document.getElementById("chessboard");
const boardFrame = document.querySelector(".board-frame");
const statusElement = document.getElementById("status");
const activePlayerElement = document.getElementById("active-player");
const moveHistoryElement = document.getElementById("move-history");
const moveCountElement = document.getElementById("move-count");
const whiteIndicator = document.getElementById("white-indicator");
const blackIndicator = document.getElementById("black-indicator");
const alertElement = document.getElementById("alert");
const bannerElement = document.getElementById("turn-banner");
const fxLayer = document.getElementById("fx");
const engineNameElement = document.getElementById("engine-name");
const soundToggle = document.getElementById("sound-toggle");
const musicToggle = document.getElementById("music-toggle");
const newGameButton = document.getElementById("new-game");
const gameOverModal = document.getElementById("game-over");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let Module = null;
let selectedSquare = null;
let legalMoves = [];
let lastMove = null;
let moveHistory = [];
let capturedBy = { white: [], black: [] };
let checkKingPos = null;
let gameOver = false;
let soundOn = true;
let alertTimeout = null;

/* ===== PIKSEL SPRAYTLAR =====
   6 belgilik qator — chap yarmi, avtomatik ko'zgu qilinadi.
   o = kontur, f = asosiy, h = yorug', s = soya */

const SPRITES = {
    P: [
        "......", "....oo", "...ohh", "...ohf", "....of", "...ohf", "....of",
        "....oh", "...ohf", "..ohff", "..osss", ".ohfff", ".ossss", ".ooooo"
    ],
    R: [
        "......", ".oo.oo", ".oh.oh", ".ohooh", ".ohfff", "..ohff", "..ohff",
        "..ohff", "..ohff", "..ohff", ".ohfff", ".ossss", "ohffff", "oooooo"
    ],
    N: [
        "............", "......oo....", ".....ohfo...", "....ohhffo..",
        "...ohfoffo..", "..ohfffffso.", ".ohfffffffso", ".offoofffffo",
        "..oo.offffso", "....ohffffso", "...ohfffffso", "..osssssssso",
        ".ohffffffffo", ".oooooooooo."
    ],
    B: [
        ".....o", "....oh", "...ohf", "..ohho", "..ohfo", "..ohff", "...ohf",
        "....oo", "...ohf", "...ohf", "..osss", ".ohfff", ".ossss", ".ooooo"
    ],
    Q: [
        "o..o.o", "oh.ohf", "ohoohf", ".ohfff", ".ohfff", "..ohff", "..osss",
        "...ohf", "...ohf", "..ohff", "..osss", ".ohfff", ".ossss", ".ooooo"
    ],
    K: [
        ".....o", "....oo", ".....o", "..oooo", ".ohfhf", ".ohfff", "..ohff",
        "..osss", "...ohf", "...ohf", "..ohff", "..osss", ".ohfff", ".ossss", ".ooooo"
    ]
};

const PALETTE = {
    w: { o: "#3a2420", f: "#f3e7c9", h: "#fffaf0", s: "#c9a980" },
    b: { o: "#1e130f", f: "#6b4a3a", h: "#9a7258", s: "#46302a" }
};

const PIECE_NAMES = { K: "Shoh", Q: "Farzin", R: "Ruh", B: "Fil", N: "Ot", P: "Piyoda" };
const PIECE_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const TOTAL_MATERIAL = 39;

const spriteCache = {};

function spriteSVG(type, white) {
    const key = type + (white ? "w" : "b");
    if (spriteCache[key]) return spriteCache[key];

    const rows = SPRITES[type].map((row) =>
        row.length === 6
            ? row + row.split("").reverse().join("").replace(/h/g, "s")
            : row
    );
    const pal = PALETTE[white ? "w" : "b"];
    const yOffset = 15 - rows.length;
    let rects = "";

    rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
            if (pal[ch]) {
                rects += `<rect x="${x}" y="${y + yOffset}" width="1.03" height="1.03" style="fill:var(--${white ? "w" : "b"}${ch}, ${pal[ch]})"/>`;
            }
        });
    });

    spriteCache[key] = `<svg viewBox="0 0 12 15" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
    return spriteCache[key];
}

const isWhitePiece = (p) => p && p !== "." && p === p.toUpperCase();
const toRC = (pos) => [8 - Number(pos[1]), pos.charCodeAt(0) - 97];
const hash = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

/* ===== DVIGATEL ===== */

async function loadEngine() {
    try {
        if (typeof window.createChessModule !== "function") {
            throw new Error("chess.js yuklanmadi");
        }
        const engine = await window.createChessModule();
        engineNameElement.textContent = "C++ / WEBASSEMBLY";
        return engine;
    } catch (error) {
        console.warn("WASM dvigatel topilmadi, JS dvigatelga o'tildi:", error);
        engineNameElement.textContent = "JS ZAXIRA DVIGATEL";
        return window.createJSChessEngine();
    }
}

async function startChess() {
    spawnPetals();
    spawnStars();
    spawnFireflies();
    setTimeOfDay(initialTimeOfDay(), { animate: false });
    setStatus("Dvigatel uyg'onmoqda...");

    try {
        Module = await loadEngine();
        renderBoard({ intro: true });
        updateHUD();
        setStatus("Bog' tayyor! Oqlar boshlaydi.");
        setTimeout(() => showBanner("O'yin boshlandi!"), reduceMotion ? 0 : 1300);
    } catch (error) {
        console.error(error);
        setStatus("Dvigatelga ulanib bo'lmadi.");
    }
}

/* ===== TAXTANI CHIZISH ===== */

function renderBoard({ intro = false } = {}) {
    const whiteTurn = Module.getTurn();
    const fragment = document.createDocumentFragment();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const index = row * 8 + col;
            const position = String.fromCharCode(97 + col) + (8 - row);
            const piece = Module.getPiece(row, col);
            const hasPiece = piece && piece !== ".";
            const light = (row + col) % 2 === 0;

            const square = document.createElement("button");
            square.type = "button";
            square.className = `square ${light ? "light" : "dark"}`;
            square.dataset.pos = position;
            square.style.setProperty("--i", String(row + col));
            square.style.setProperty("--p1", `${Math.round(hash(index) * 70 + 10)}% ${Math.round(hash(index + 64) * 60 + 10)}%`);
            square.style.setProperty("--p2", `${Math.round(hash(index + 128) * 70 + 10)}% ${Math.round(hash(index + 192) * 60 + 20)}%`);
            square.style.setProperty("--p3", `${Math.round(hash(index + 256) * 70 + 10)}% ${Math.round(hash(index + 320) * 30 + 65)}%`);
            if (intro && !reduceMotion) square.classList.add("intro");

            let label = position.toUpperCase();

            if (hasPiece) {
                const white = isWhitePiece(piece);
                const pieceElement = document.createElement("span");
                pieceElement.className = `piece ${white ? "white-piece" : "black-piece"}`;
                pieceElement.innerHTML = spriteSVG(piece.toUpperCase(), white);
                square.appendChild(pieceElement);
                if (white === whiteTurn && !gameOver) square.classList.add("mine");
                label += `, ${white ? "oq" : "qora"} ${PIECE_NAMES[piece.toUpperCase()].toLowerCase()}`;
            } else if (hash(index + 999) > 0.84) {
                const flower = document.createElement("span");
                flower.className = "flower";
                flower.style.setProperty("--fx", `${Math.round(hash(index + 7) * 60 + 12)}%`);
                flower.style.setProperty("--fy", `${Math.round(hash(index + 11) * 50 + 10)}%`);
                flower.style.setProperty("--fd", `${(hash(index + 3) * -3).toFixed(2)}s`);
                square.appendChild(flower);
            }

            if (selectedSquare === position) {
                square.classList.add("selected");
                square.setAttribute("aria-pressed", "true");
            }

            if (legalMoves.includes(position)) {
                square.classList.add("legal-move");
                if (hasPiece) square.classList.add("capture-target");
                label += ", yurish mumkin";
            }

            if (lastMove && (lastMove.from === position || lastMove.to === position)) {
                square.classList.add("last-move");
            }

            if (checkKingPos === position) square.classList.add("in-check");

            square.setAttribute("aria-label", label);
            square.addEventListener("click", () => handleSquareClick(position));
            fragment.appendChild(square);
        }
    }

    boardElement.replaceChildren(fragment);
}

/* ===== BOSISHLAR ===== */

function handleSquareClick(position) {
    if (!Module || gameOver) return;

    const [row, col] = toRC(position);
    const clickedPiece = Module.getPiece(row, col);
    const whiteTurn = Module.getTurn();

    if (!selectedSquare) {
        if (!isCurrentPlayerPiece(clickedPiece, whiteTurn)) {
            if (clickedPiece && clickedPiece !== ".") {
                showAlert("Bu sizning donangiz emas!", "Navbat raqibda");
            }
            return;
        }
        selectPiece(position);
        return;
    }

    if (selectedSquare === position) {
        clearSelection();
        renderBoard();
        return;
    }

    if (isCurrentPlayerPiece(clickedPiece, whiteTurn)) {
        selectPiece(position);
        return;
    }

    performMove(selectedSquare, position);
}

function isCurrentPlayerPiece(piece, whiteTurn) {
    if (!piece || piece === ".") return false;
    return isWhitePiece(piece) === whiteTurn;
}

function selectPiece(position) {
    selectedSquare = position;
    const result = Module.getLegalMoves(position);
    legalMoves = result ? result.split(",").filter(Boolean) : [];
    renderBoard();
    sound("select");

    const [r, c] = toRC(position);
    const name = PIECE_NAMES[Module.getPiece(r, c).toUpperCase()];
    setStatus(
        legalMoves.length
            ? `${name} tanlandi: ${legalMoves.length} ta yo'l bor.`
            : `${name} hozircha qimirlay olmaydi.`
    );
}

function clearSelection() {
    selectedSquare = null;
    legalMoves = [];
}

function pieceRect(position) {
    const el = boardElement.querySelector(`[data-pos="${position}"] .piece`);
    return el ? el.getBoundingClientRect() : null;
}

function performMove(from, to) {
    const [fr, fc] = toRC(from);
    const [tr, tc] = toRC(to);
    const whiteTurn = Module.getTurn();
    const moving = Module.getPiece(fr, fc);
    const target = Module.getPiece(tr, tc);
    const movingType = moving.toUpperCase();

    let captured = target !== "." ? target : null;
    let capturePos = to;
    if (!captured && movingType === "P" && fc !== tc) {
        capturePos = to[0] + from[1];
        const epPiece = Module.getPiece(fr, tc);
        captured = epPiece && epPiece !== "." ? epPiece : null;
    }

    const castleRook =
        movingType === "K" && Math.abs(tc - fc) === 2
            ? { from: (tc === 6 ? "h" : "a") + from[1], to: (tc === 6 ? "f" : "d") + from[1] }
            : null;

    const fromRect = pieceRect(from);
    const captureRect = captured ? pieceRect(capturePos) : null;
    const rookRect = castleRook ? pieceRect(castleRook.from) : null;

    const success = Module.makeMove(from, to);

    if (!success) {
        clearSelection();
        renderBoard();
        showAlert("Bu yo'l mumkin emas!", "Boshqa katakni tanlang");
        return;
    }

    lastMove = { from, to };
    moveHistory.push({ from, to, piece: moving, captured, white: whiteTurn });
    if (captured) capturedBy[whiteTurn ? "white" : "black"].push(captured);

    clearSelection();
    updateGameState();
    renderBoard();

    if (captured && captureRect) flyOut(captured, captureRect);
    animateArrival(to, fromRect, true);
    if (castleRook && rookRect) animateArrival(castleRook.to, rookRect, false);

    updateHUD();
    sound(captured ? "capture" : "move");

    const name = PIECE_NAMES[movingType];
    if (castleRook) setStatus("Qal'a qurildi! Shoh panada.");
    else if (captured) setStatus(`${name} ${PIECE_NAMES[captured.toUpperCase()].toLowerCase()}ni urib oldi!`);
    else setStatus(`${name}: ${from.toUpperCase()} → ${to.toUpperCase()}`);

    announceState();
}

/* ===== O'YIN HOLATI ===== */

function currentState() {
    return typeof Module.getGameState === "function" ? Module.getGameState() : "normal";
}

function findKing(white) {
    const k = white ? "K" : "k";
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (Module.getPiece(r, c) === k) return String.fromCharCode(97 + c) + (8 - r);
        }
    }
    return null;
}

function updateGameState() {
    const state = currentState();
    checkKingPos = state === "check" || state === "checkmate" ? findKing(Module.getTurn()) : null;
    gameOver = state === "checkmate" || state === "stalemate";
}

function announceState() {
    const state = currentState();
    const whiteTurn = Module.getTurn();

    if (state === "check") {
        showBanner("SHOH!");
        sound("check");
        setStatus(`${whiteTurn ? "Oq" : "Qora"} shoh xavf ostida!`);
    } else if (state === "checkmate") {
        sound("win");
        setTimeout(() => openGameOver(
            "Shoh-mot!",
            `${whiteTurn ? "Qoralar" : "Oqlar"} g'alaba qozondi! Bog' bayram qilmoqda.`,
            !whiteTurn
        ), 650);
    } else if (state === "stalemate") {
        sound("check");
        setTimeout(() => openGameOver("Pat — durang!", "Hech kim yurolmaydi. Do'stlik g'alaba qildi.", null), 650);
    }
}

function openGameOver(title, text, winnerWhite) {
    gameOverModal.querySelector("h2").textContent = title;
    gameOverModal.querySelector("p").textContent = text;
    gameOverModal.querySelector(".trophy").innerHTML = spriteSVG("K", winnerWhite !== false);
    gameOverModal.hidden = false;
    gameOverModal.querySelector("button").focus();
    confetti();
}

function resetGame() {
    if (typeof Module.reset !== "function") {
        window.location.reload();
        return;
    }
    Module.reset();
    selectedSquare = null;
    legalMoves = [];
    lastMove = null;
    moveHistory = [];
    capturedBy = { white: [], black: [] };
    checkKingPos = null;
    gameOver = false;
    gameOverModal.hidden = true;
    renderBoard({ intro: true });
    updateHUD();
    setStatus("Yangi o'yin! Oqlar boshlaydi.");
    sound("select");
}

/* ===== HUD ===== */

function setStatus(text) {
    statusElement.textContent = text;
    statusElement.classList.remove("typing");
    void statusElement.offsetWidth;
    statusElement.classList.add("typing");
}

function materialLost(list) {
    return list.reduce((sum, p) => sum + PIECE_VALUES[p.toUpperCase()], 0);
}

function updateHUD() {
    const whiteTurn = Module.getTurn();

    const previous = activePlayerElement.textContent;
    const next = whiteTurn ? "OQLAR" : "QORALAR";
    activePlayerElement.textContent = next;
    if (previous !== next) {
        activePlayerElement.classList.remove("swap");
        void activePlayerElement.offsetWidth;
        activePlayerElement.classList.add("swap");
    }

    whiteIndicator.textContent = gameOver ? "TUGADI" : whiteTurn ? "NAVBAT!" : "KUTMOQDA";
    blackIndicator.textContent = gameOver ? "TUGADI" : whiteTurn ? "KUTMOQDA" : "NAVBAT!";

    const whiteCard = document.getElementById("white-player");
    const blackCard = document.getElementById("black-player");
    whiteCard.classList.toggle("active-player", whiteTurn && !gameOver);
    blackCard.classList.toggle("active-player", !whiteTurn && !gameOver);

    const whiteStrength = Math.max(0, TOTAL_MATERIAL - materialLost(capturedBy.black));
    const blackStrength = Math.max(0, TOTAL_MATERIAL - materialLost(capturedBy.white));
    document.getElementById("white-strength").style.width = `${(whiteStrength / TOTAL_MATERIAL) * 100}%`;
    document.getElementById("black-strength").style.width = `${(blackStrength / TOTAL_MATERIAL) * 100}%`;
    document.getElementById("white-strength-bar").setAttribute("aria-valuenow", String(whiteStrength));
    document.getElementById("black-strength-bar").setAttribute("aria-valuenow", String(blackStrength));

    renderTray("white-captured", capturedBy.white);
    renderTray("black-captured", capturedBy.black);

    moveCountElement.textContent = String(moveHistory.length).padStart(2, "0");

    if (moveHistory.length === 0) {
        moveHistoryElement.innerHTML = '<p class="empty-history">Birinchi yurishni kutmoqdamiz...</p>';
        return;
    }

    const lastIndex = moveHistory.length - 1;
    const existing = moveHistoryElement.querySelectorAll(".history-item").length;
    if (existing === 0) moveHistoryElement.innerHTML = "";

    for (let i = existing; i <= lastIndex; i++) {
        const move = moveHistory[i];
        const item = document.createElement("div");
        item.className = "history-item";

        const number = document.createElement("span");
        number.className = "history-number";
        number.textContent = String(i + 1).padStart(2, "0");

        const icon = document.createElement("span");
        icon.innerHTML = spriteSVG(move.piece.toUpperCase(), move.white);

        const notation = document.createElement("strong");
        notation.textContent = `${move.from} → ${move.to}`;
        if (move.captured) {
            const mark = document.createElement("span");
            mark.className = "capture-mark";
            mark.textContent = " ×";
            notation.appendChild(mark);
        }

        item.append(number, icon, notation);
        moveHistoryElement.appendChild(item);
    }

    moveHistoryElement.scrollTop = moveHistoryElement.scrollHeight;
}

function renderTray(id, pieces) {
    const tray = document.getElementById(id);
    const current = tray.children.length;
    if (pieces.length < current) tray.innerHTML = "";
    for (let i = tray.children.length; i < pieces.length; i++) {
        const p = pieces[i];
        tray.insertAdjacentHTML("beforeend", spriteSVG(p.toUpperCase(), isWhitePiece(p)));
    }
}

/* ===== ANIMATSIYALAR ===== */

function animateArrival(position, fromRect, primary) {
    const square = boardElement.querySelector(`[data-pos="${position}"]`);
    const piece = square?.querySelector(".piece");
    if (!piece || !fromRect || reduceMotion) return;

    const toRect = piece.getBoundingClientRect();
    const dx = fromRect.left - toRect.left;
    const dy = fromRect.top - toRect.top;
    const distance = Math.hypot(dx, dy);
    const lift = Math.min(90, 30 + distance * 0.25);

    square.classList.add("arriving");
    const animation = piece.animate(
        [
            { transform: `translate(${dx}px, ${dy}px) scale(1)` },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(1.18) rotate(${dx > 0 ? -8 : 8}deg)`, offset: 0.5 },
            { transform: "translate(0, 0) scale(1.25, 0.75)", offset: 0.82 },
            { transform: "translate(0, -6%) scale(0.95, 1.08)", offset: 0.92 },
            { transform: "translate(0, 0) scale(1)" }
        ],
        { duration: primary ? 480 : 420, easing: "cubic-bezier(.45,.05,.4,1)" }
    );

    setTimeout(() => {
        const r = square.getBoundingClientRect();
        dust(r.left + r.width / 2, r.bottom - r.height * 0.15);
    }, (primary ? 480 : 420) * 0.8);

    animation.onfinish = () => square.classList.remove("arriving");
}

function flyOut(piece, rect) {
    if (reduceMotion) return;

    const flyer = document.createElement("div");
    flyer.className = "flyer";
    flyer.innerHTML = spriteSVG(piece.toUpperCase(), isWhitePiece(piece));
    Object.assign(flyer.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`
    });
    fxLayer.appendChild(flyer);

    const direction = Math.random() > 0.5 ? 1 : -1;
    flyer.animate(
        [
            { transform: "translate(0,0) rotate(0) scale(1)", opacity: 1 },
            { transform: `translate(${direction * 60}px, -120px) rotate(${direction * 200}deg) scale(1.2)`, opacity: 1, offset: 0.45 },
            { transform: `translate(${direction * 140}px, 260px) rotate(${direction * 540}deg) scale(0.6)`, opacity: 0 }
        ],
        { duration: 900, easing: "cubic-bezier(.3,.6,.6,1)" }
    ).onfinish = () => flyer.remove();

    stars(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function particle(x, y, color, size, keyframes, duration) {
    const p = document.createElement("div");
    p.className = "particle";
    Object.assign(p.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${size}px`,
        height: `${size}px`,
        background: color
    });
    fxLayer.appendChild(p);
    p.animate(keyframes, { duration, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => p.remove();
}

function dust(x, y) {
    if (reduceMotion) return;
    for (let i = 0; i < 8; i++) {
        const angle = Math.PI + (Math.PI * i) / 7;
        const d = 18 + Math.random() * 18;
        particle(x, y, i % 2 ? "#f3e7c9" : "#d9c59a", 6, [
            { transform: "translate(-50%,-50%) scale(1)", opacity: 0.9 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * d}px), calc(-50% + ${Math.sin(angle) * d * 0.5}px)) scale(0.3)`, opacity: 0 }
        ], 450);
    }
}

function stars(x, y) {
    const colors = ["#f28b30", "#f3e7c9", "#ffc07a", "#fffaf0"];
    for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16;
        const d = 40 + Math.random() * 50;
        particle(x, y, colors[i % colors.length], i % 3 ? 6 : 9, [
            { transform: "translate(-50%,-50%) rotate(0) scale(1)", opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * d}px), calc(-50% + ${Math.sin(angle) * d}px)) rotate(180deg) scale(0)`, opacity: 0 }
        ], 650 + Math.random() * 250);
    }
}

function confetti() {
    if (reduceMotion) return;
    const colors = ["#f28b30", "#f3e7c9", "#6aad48", "#b5dd72", "#5aa9ec"];
    for (let i = 0; i < 90; i++) {
        const x = Math.random() * window.innerWidth;
        const drift = (Math.random() - 0.5) * 200;
        particle(x, -20, colors[i % colors.length], 6 + Math.round(Math.random() * 2) * 2, [
            { transform: "translate(0,0) rotate(0)", opacity: 1 },
            { transform: `translate(${drift}px, ${window.innerHeight + 40}px) rotate(${720 * Math.random()}deg)`, opacity: 1 }
        ], 1800 + Math.random() * 1800);
    }
}

function showBanner(text) {
    bannerElement.textContent = text;
    bannerElement.classList.remove("show");
    void bannerElement.offsetWidth;
    bannerElement.classList.add("show");
}

function showAlert(title, subtitle) {
    clearTimeout(alertTimeout);
    alertElement.querySelector("strong").textContent = title;
    alertElement.querySelector("small").textContent = subtitle;

    alertElement.classList.remove("show");
    boardFrame.classList.remove("shake");
    void alertElement.offsetWidth;
    alertElement.classList.add("show");
    boardFrame.classList.add("shake");
    sound("error");

    alertTimeout = setTimeout(() => {
        alertElement.classList.remove("show");
        boardFrame.classList.remove("shake");
    }, 1400);
}

function spawnPetals() {
    const container = document.getElementById("petals");
    if (reduceMotion || !container) return;
    for (let i = 0; i < 22; i++) {
        const petal = document.createElement("span");
        petal.className = `petal${i % 3 === 0 ? " leaf" : ""}`;
        petal.style.left = `${Math.random() * 100}%`;
        petal.style.setProperty("--dur", `${10 + Math.random() * 12}s`);
        petal.style.setProperty("--delay", `${-Math.random() * 20}s`);
        petal.style.setProperty("--sway", `${(Math.random() - 0.3) * 160}px`);
        container.appendChild(petal);
    }
}

/* ===== KUN VAQTI (KUN / KECH / TUN) ===== */

const TIME_META = {
    day: { label: "Kunduz", theme: "#5aa9ec", sweep: "#fff6dc", notes: [523, 659, 784] },
    dusk: { label: "Kechqurun", theme: "#e9906a", sweep: "#ffb27a", notes: [587, 494, 392] },
    night: { label: "Tun", theme: "#1b2350", sweep: "#1b2350", notes: [392, 330, 262, 523] },
};

let shootingStarTimer = null;

function spawnStars() {
    const container = document.getElementById("stars");
    if (!container) return;
    for (let i = 0; i < 46; i++) {
        const star = document.createElement("span");
        star.className = `star${i % 7 === 0 ? " big" : ""}`;
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        if (!reduceMotion) {
            star.style.setProperty("--tw", `${2 + Math.random() * 3}s`);
            star.style.setProperty("--td", `${-Math.random() * 4}s`);
        } else {
            star.style.animation = "none";
        }
        container.appendChild(star);
    }
}

function spawnFireflies() {
    const container = document.getElementById("fireflies");
    if (!container || reduceMotion) return;
    const rand = (range) => `${Math.round((Math.random() - 0.5) * range)}px`;
    for (let i = 0; i < 26; i++) {
        const fly = document.createElement("span");
        fly.className = "firefly";
        fly.style.left = `${Math.random() * 100}%`;
        fly.style.top = `${45 + Math.random() * 55}%`;
        fly.style.setProperty("--fd", `${8 + Math.random() * 10}s`);
        fly.style.setProperty("--fb", `${1.6 + Math.random() * 2.4}s`);
        fly.style.setProperty("--fdel", `${-Math.random() * 10}s`);
        fly.style.setProperty("--fx1", rand(160));
        fly.style.setProperty("--fy1", rand(120));
        fly.style.setProperty("--fx2", rand(160));
        fly.style.setProperty("--fy2", rand(160));
        container.appendChild(fly);
    }
}

function launchShootingStar() {
    const container = document.getElementById("stars");
    if (!container || reduceMotion || document.body.dataset.time !== "night") return;
    const star = document.createElement("span");
    star.className = "shooting-star";
    star.style.left = `${40 + Math.random() * 55}%`;
    star.style.top = `${5 + Math.random() * 40}%`;
    container.appendChild(star);
    star.addEventListener("animationend", () => star.remove());
}

function setTimeOfDay(time, { animate = true } = {}) {
    const meta = TIME_META[time];
    if (!meta) return;
    const previous = document.body.dataset.time;
    document.body.dataset.time = time;
    document.documentElement.style.background = meta.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", meta.theme);

    document.querySelectorAll(".time-btn").forEach((button) => {
        button.setAttribute("aria-checked", String(button.dataset.time === time));
    });

    clearInterval(shootingStarTimer);
    if (time === "night") shootingStarTimer = setInterval(launchShootingStar, 4500);

    if (!animate || previous === time) return;

    musicStep = 0;

    if (!reduceMotion) {
        const activeButton = document.querySelector(`.time-btn[data-time="${time}"]`);
        const rect = activeButton.getBoundingClientRect();
        const sweep = document.createElement("div");
        sweep.className = "time-sweep";
        sweep.style.background = meta.sweep;
        sweep.style.setProperty("--sx", `${rect.left + rect.width / 2}px`);
        sweep.style.setProperty("--sy", `${rect.top + rect.height / 2}px`);
        document.body.appendChild(sweep);
        sweep.addEventListener("animationend", () => sweep.remove());
        if (time === "night") setTimeout(launchShootingStar, 900);
    }

    showBanner(meta.label.toUpperCase());
    if (soundOn) {
        try {
            audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
            if (audioContext.state === "suspended") audioContext.resume();
            meta.notes.forEach((freq, i) => tone(freq, i * 0.1, 0.16, "triangle", 0.08));
        } catch (error) {
            console.warn("Ovoz ishlamadi:", error);
        }
    }
}

function initialTimeOfDay() {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 17) return "day";
    if (hour >= 17 && hour < 20) return "dusk";
    return "night";
}

/* ===== 8-BIT OVOZLAR ===== */

let audioContext = null;

function tone(freq, start, duration, type = "square", volume = 0.06, slideTo) {
    const ctx = audioContext;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + start + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.02);
}

function sound(kind) {
    if (!soundOn) return;
    try {
        audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();

        switch (kind) {
            case "select":
                tone(660, 0, 0.06);
                tone(990, 0.05, 0.07);
                break;
            case "move":
                tone(330, 0, 0.08, "triangle", 0.12);
                tone(494, 0.08, 0.1, "triangle", 0.12);
                tone(160, 0.36, 0.08, "square", 0.05);
                break;
            case "capture":
                tone(880, 0, 0.08);
                tone(1175, 0.07, 0.08);
                tone(1568, 0.14, 0.16);
                tone(220, 0.3, 0.18, "sawtooth", 0.05, 60);
                break;
            case "check":
                tone(784, 0, 0.12);
                tone(587, 0.14, 0.12);
                tone(784, 0.28, 0.18);
                break;
            case "error":
                tone(200, 0, 0.12, "square", 0.07, 110);
                tone(150, 0.13, 0.16, "square", 0.07, 80);
                break;
            case "win":
                [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.14, "square", 0.06));
                break;
        }
    } catch (error) {
        console.warn("Ovoz ishlamadi:", error);
    }
}

/* ===== FON MUSIQASI ===== */

// Har bir kun vaqti uchun 4 taktli chiptune: lead (32 ta sakkizlik), bas va arpedjio akkordlari.
const SONGS = {
    day: {
        bpm: 116, leadType: "square", leadVol: 0.035,
        lead: [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, null,
               77, 81, 84, 81, 79, 83, 86, 83, 84, 79, 76, 79, 72, null, 72, null],
        bass: [48, 53, 55, 48],
        chords: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]]
    },
    dusk: {
        bpm: 92, leadType: "triangle", leadVol: 0.07,
        lead: [69, 72, 76, null, 74, 72, 69, null, 67, 71, 74, null, 72, 71, 67, null,
               65, 69, 72, 77, 76, 72, 69, null, 67, 71, 74, 79, 77, 74, 71, null],
        bass: [53, 52, 50, 55],
        chords: [[65, 69, 72], [64, 67, 71], [62, 65, 69], [67, 71, 74]]
    },
    night: {
        bpm: 70, leadType: "triangle", leadVol: 0.07,
        lead: [69, null, 72, 76, 74, null, 72, null, 67, null, 71, 74, 72, null, 71, null,
               65, null, 69, 72, 71, null, 69, 67, 64, null, 68, 71, 69, null, null, null],
        bass: [45, 43, 41, 40],
        chords: [[69, 72, 76], [67, 71, 74], [65, 69, 72], [64, 68, 71]]
    }
};

let musicOn = true;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;
let nextNoteTime = 0;

const midiToFreq = (n) => 440 * Math.pow(2, (n - 69) / 12);

function musicNote(freq, time, duration, type, volume) {
    const ctx = audioContext;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain).connect(musicGain);
    osc.start(time);
    osc.stop(time + duration + 0.05);
}

function scheduleMusic() {
    const song = SONGS[document.body.dataset.time] || SONGS.day;
    const stepDuration = 60 / song.bpm / 2;

    while (nextNoteTime < audioContext.currentTime + 0.25) {
        const step = musicStep % 32;
        const bar = Math.floor(step / 8);
        const note = song.lead[step];

        if (note !== null) {
            musicNote(midiToFreq(note), nextNoteTime, stepDuration * 1.7, song.leadType, song.leadVol);
        }
        if (step % 8 === 0) {
            musicNote(midiToFreq(song.bass[bar]), nextNoteTime, stepDuration * 7.5, "triangle", 0.1);
        }
        const chord = song.chords[bar];
        const arpNote = chord[step % chord.length] + 12;
        musicNote(midiToFreq(arpNote), nextNoteTime, stepDuration * 0.9, "sine", 0.025);

        nextNoteTime += stepDuration;
        musicStep++;
    }
}

function startMusic() {
    if (!musicOn || musicTimer || document.hidden) return;
    try {
        audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === "suspended") audioContext.resume();
        if (!musicGain) {
            musicGain = audioContext.createGain();
            musicGain.connect(audioContext.destination);
        }
        musicGain.gain.cancelScheduledValues(audioContext.currentTime);
        musicGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
        musicGain.gain.exponentialRampToValueAtTime(0.6, audioContext.currentTime + 1.5);
        nextNoteTime = audioContext.currentTime + 0.08;
        musicTimer = setInterval(scheduleMusic, 60);
        scheduleMusic();
    } catch (error) {
        console.warn("Musiqa ishlamadi:", error);
    }
}

function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
    if (musicGain && audioContext) {
        musicGain.gain.cancelScheduledValues(audioContext.currentTime);
        musicGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.15);
    }
}

// Brauzerlar ovozni faqat foydalanuvchi harakatidan keyin ruxsat beradi.
["pointerdown", "keydown"].forEach((eventName) => {
    document.addEventListener(eventName, startMusic, { passive: true });
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopMusic();
    else startMusic();
});

musicToggle.addEventListener("click", () => {
    musicOn = !musicOn;
    musicToggle.setAttribute("aria-pressed", String(musicOn));
    musicToggle.querySelector("span").textContent = musicOn ? "MUSIQA: BOR" : "MUSIQA: YO'Q";
    if (musicOn) startMusic();
    else stopMusic();
});

/* ===== TUGMALAR ===== */

soundToggle.addEventListener("click", () => {
    soundOn = !soundOn;
    soundToggle.setAttribute("aria-pressed", String(soundOn));
    soundToggle.querySelector("span").textContent = soundOn ? "OVOZ: BOR" : "OVOZ: YO'Q";
    if (soundOn) sound("select");
});

document.querySelectorAll(".time-btn").forEach((button) => {
    button.addEventListener("click", () => setTimeOfDay(button.dataset.time));
});

newGameButton.addEventListener("click", resetGame);
gameOverModal.querySelector("button").addEventListener("click", resetGame);

document.querySelector(".brand-mark").innerHTML = spriteSVG("N", true);
document.querySelector("#white-player .player-avatar").innerHTML = spriteSVG("K", true);
document.querySelector("#black-player .player-avatar").innerHTML = spriteSVG("K", false);

startChess();
