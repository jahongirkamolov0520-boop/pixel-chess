#include "shaxmat.h"
#ifdef __EMSCRIPTEN__
#include <emscripten/bind.h>
#endif
#include <string>

// JavaScript doskadagi donani shu funksiya orqali oladi.
std::string getPiece(int qator, int ustun) {
    if (qator < 0 || qator >= 8 ||
        ustun < 0 || ustun >= 8) {
        return "";
    }

    char dona = doska[qator][ustun];

    if (dona == ' ')
        return ".";

    return std::string(1, dona);
}

// JavaScript yurishni C++ dvigateliga yuboradi.
bool makeMove(std::string from, std::string to) {
    Pozitsiya boshlanish;
    Pozitsiya tugash;

    if (!aniqPozitsiya(from, boshlanish) ||
        !aniqPozitsiya(to, tugash)) {
        return false;
    }

    Yurish yurish{boshlanish, tugash};

    if (!YurishniBajar(yurish, yuruvchiTosh))
        return false;

    // Yurish muvaffaqiyatli bo'lsa, navbat almashadi.
    yuruvchiTosh = !yuruvchiTosh;

    return true;
}

// Navbatni JavaScript'ga uzatadi.
// true = oq, false = qora.
bool getTurn() {
    return yuruvchiTosh;
}

std::string getLegalMoves(std::string from) {
    Pozitsiya boshlanish;

    if (!aniqPozitsiya(from, boshlanish))
        return "";

    if (!mavjudPozitsiya(boshlanish))
        return "";

    char dona = doska[boshlanish.qator][boshlanish.ustun];

    if (dona == ' ')
        return "";

    if (Tosh(dona) != yuruvchiTosh)
        return "";

    std::string natija = "";

    for (int q = 0; q < 8; q++) {
        for (int u = 0; u < 8; u++) {

            Yurish yurish{
                boshlanish,
                {q, u}
            };

            if (Harakat(yurish, yuruvchiTosh)) {
                char file = 'a' + u;
                char rank = '8' - q;

                if (!natija.empty())
                    natija += ",";

                natija += file;
                natija += rank;
            }
        }
    }

    return natija;
}

// Navbatdagi tomon uchun o'yin holati:
// "normal", "check", "checkmate" yoki "stalemate".
std::string getGameState() {
    bool shoh = shohHujumOstidami(yuruvchiTosh);
    bool yurishBor = qonuniyYurishBormi(yuruvchiTosh);

    if (!yurishBor)
        return shoh ? "checkmate" : "stalemate";

    return shoh ? "check" : "normal";
}

// Yangi o'yin.
void reset() {
    doskaniTiklash();
}

// Funksiyalarni JavaScript uchun ochamiz.
#ifdef __EMSCRIPTEN__
EMSCRIPTEN_BINDINGS(chess_module) {
    emscripten::function("getPiece", &getPiece);
    emscripten::function("makeMove", &makeMove);
    emscripten::function("getTurn", &getTurn);
    emscripten::function("getLegalMoves", &getLegalMoves);
    emscripten::function("getGameState", &getGameState);
    emscripten::function("reset", &reset);
}
#endif
