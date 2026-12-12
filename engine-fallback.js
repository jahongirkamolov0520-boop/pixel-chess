/*
 * Zaxira JS shaxmat dvigateli.
 * chess.js + chess.wasm yuklanmasa ishlaydi va WASM moduli bilan bir xil
 * API beradi: getPiece, getTurn, getLegalMoves, makeMove.
 * Qo'shimcha: getGameState, reset.
 */
(function () {
    const START = [
        "rnbqkbnr", "pppppppp", "........", "........",
        "........", "........", "PPPPPPPP", "RNBQKBNR"
    ];
    const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
    const KING = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

    function createJSChessEngine() {
        let board, whiteTurn, castle, ep;

        function reset() {
            board = START.map((row) => row.split(""));
            whiteTurn = true;
            castle = { K: true, Q: true, k: true, q: true };
            ep = null;
        }

        const isWhite = (p) => p !== "." && p === p.toUpperCase();
        const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

        function attacked(r, c, byWhite) {
            const pawnRow = r + (byWhite ? 1 : -1);
            for (const dc of [-1, 1]) {
                if (inside(pawnRow, c + dc) && board[pawnRow][c + dc] === (byWhite ? "P" : "p")) return true;
            }
            for (const [dr, dc] of KNIGHT) {
                const nr = r + dr, nc = c + dc;
                if (inside(nr, nc) && board[nr][nc] === (byWhite ? "N" : "n")) return true;
            }
            for (const [dr, dc] of KING) {
                const nr = r + dr, nc = c + dc;
                if (inside(nr, nc) && board[nr][nc] === (byWhite ? "K" : "k")) return true;
            }
            const lines = [[ROOK_DIRS, "RQ"], [BISHOP_DIRS, "BQ"]];
            for (const [dirs, types] of lines) {
                for (const [dr, dc] of dirs) {
                    let nr = r + dr, nc = c + dc;
                    while (inside(nr, nc)) {
                        const p = board[nr][nc];
                        if (p !== ".") {
                            if (isWhite(p) === byWhite && types.includes(p.toUpperCase())) return true;
                            break;
                        }
                        nr += dr; nc += dc;
                    }
                }
            }
            return false;
        }

        function pseudoMoves(r, c) {
            const p = board[r][c];
            if (p === ".") return [];
            const white = isWhite(p);
            const type = p.toUpperCase();
            const moves = [];

            const add = (nr, nc) => {
                if (!inside(nr, nc)) return false;
                const q = board[nr][nc];
                if (q === ".") { moves.push([nr, nc]); return true; }
                if (isWhite(q) !== white) moves.push([nr, nc]);
                return false;
            };
            const slide = (dirs) => {
                for (const [dr, dc] of dirs) {
                    let nr = r + dr, nc = c + dc;
                    while (add(nr, nc)) { nr += dr; nc += dc; }
                }
            };

            if (type === "P") {
                const dir = white ? -1 : 1;
                const startRow = white ? 6 : 1;
                if (inside(r + dir, c) && board[r + dir][c] === ".") {
                    moves.push([r + dir, c]);
                    if (r === startRow && board[r + 2 * dir][c] === ".") moves.push([r + 2 * dir, c]);
                }
                for (const dc of [-1, 1]) {
                    const nr = r + dir, nc = c + dc;
                    if (!inside(nr, nc)) continue;
                    const q = board[nr][nc];
                    if (q !== "." && isWhite(q) !== white) moves.push([nr, nc]);
                    else if (ep && ep[0] === nr && ep[1] === nc) moves.push([nr, nc]);
                }
            } else if (type === "N") {
                for (const [dr, dc] of KNIGHT) add(r + dr, c + dc);
            } else if (type === "K") {
                for (const [dr, dc] of KING) add(r + dr, c + dc);
                const home = white ? 7 : 0;
                const rook = white ? "R" : "r";
                if (r === home && c === 4 && !attacked(home, 4, !white)) {
                    if (castle[white ? "K" : "k"] && board[home][5] === "." && board[home][6] === "." &&
                        board[home][7] === rook && !attacked(home, 5, !white) && !attacked(home, 6, !white)) {
                        moves.push([home, 6]);
                    }
                    if (castle[white ? "Q" : "q"] && board[home][1] === "." && board[home][2] === "." &&
                        board[home][3] === "." && board[home][0] === rook &&
                        !attacked(home, 3, !white) && !attacked(home, 2, !white)) {
                        moves.push([home, 2]);
                    }
                }
            } else if (type === "R") {
                slide(ROOK_DIRS);
            } else if (type === "B") {
                slide(BISHOP_DIRS);
            } else if (type === "Q") {
                slide(ROOK_DIRS);
                slide(BISHOP_DIRS);
            }
            return moves;
        }

        function execute(r, c, nr, nc) {
            const p = board[r][c];
            const white = isWhite(p);
            const type = p.toUpperCase();

            if (type === "P" && ep && nr === ep[0] && nc === ep[1] && board[nr][nc] === ".") {
                board[r][nc] = ".";
            }
            board[nr][nc] = p;
            board[r][c] = ".";

            if (type === "P" && (nr === 0 || nr === 7)) board[nr][nc] = white ? "Q" : "q";
            if (type === "K" && Math.abs(nc - c) === 2) {
                if (nc === 6) { board[r][5] = board[r][7]; board[r][7] = "."; }
                else { board[r][3] = board[r][0]; board[r][0] = "."; }
            }

            ep = type === "P" && Math.abs(nr - r) === 2 ? [(r + nr) / 2, c] : null;

            if (type === "K") {
                if (white) { castle.K = false; castle.Q = false; }
                else { castle.k = false; castle.q = false; }
            }
            const touch = (rr, cc) => {
                if (rr === 7 && cc === 0) castle.Q = false;
                if (rr === 7 && cc === 7) castle.K = false;
                if (rr === 0 && cc === 0) castle.q = false;
                if (rr === 0 && cc === 7) castle.k = false;
            };
            touch(r, c);
            touch(nr, nc);
        }

        const snapshot = () => ({ board: board.map((row) => row.slice()), castle: { ...castle }, ep });
        const restore = (s) => { board = s.board; castle = s.castle; ep = s.ep; };

        function kingSquare(white) {
            const k = white ? "K" : "k";
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (board[r][c] === k) return [r, c];
            return null;
        }

        function legalMoves(r, c) {
            const p = board[r][c];
            if (p === ".") return [];
            const white = isWhite(p);
            return pseudoMoves(r, c).filter(([nr, nc]) => {
                const saved = snapshot();
                execute(r, c, nr, nc);
                const king = kingSquare(white);
                const safe = king && !attacked(king[0], king[1], !white);
                restore(saved);
                return safe;
            });
        }

        function hasAnyLegalMove(white) {
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const p = board[r][c];
                    if (p !== "." && isWhite(p) === white && legalMoves(r, c).length) return true;
                }
            }
            return false;
        }

        const toRC = (pos) => [8 - Number(pos[1]), pos.charCodeAt(0) - 97];
        const toPos = (r, c) => String.fromCharCode(97 + c) + (8 - r);

        reset();

        return {
            getPiece: (row, col) => board[row][col],
            getTurn: () => whiteTurn,
            getLegalMoves(pos) {
                const [r, c] = toRC(pos);
                const p = board[r][c];
                if (p === "." || isWhite(p) !== whiteTurn) return "";
                return legalMoves(r, c).map(([nr, nc]) => toPos(nr, nc)).join(",");
            },
            makeMove(from, to) {
                const [r, c] = toRC(from);
                const [nr, nc] = toRC(to);
                const p = board[r][c];
                if (p === "." || isWhite(p) !== whiteTurn) return false;
                if (!legalMoves(r, c).some(([a, b]) => a === nr && b === nc)) return false;
                execute(r, c, nr, nc);
                whiteTurn = !whiteTurn;
                return true;
            },
            getGameState() {
                const king = kingSquare(whiteTurn);
                const inCheck = king && attacked(king[0], king[1], !whiteTurn);
                const canMove = hasAnyLegalMove(whiteTurn);
                if (!canMove) return inCheck ? "checkmate" : "stalemate";
                return inCheck ? "check" : "normal";
            },
            reset
        };
    }

    window.createJSChessEngine = createJSChessEngine;
})();
