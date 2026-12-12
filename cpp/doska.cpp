#include "shaxmat.h"
#include <iostream>
#include <cctype>
#include <cstring>

namespace {
const char boshlangichDoska[8][8] = {
    {'r','n','b','q','k','b','n','r'},
    {'p','p','p','p','p','p','p','p'},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {'P','P','P','P','P','P','P','P'},
    {'R','N','B','Q','K','B','N','R'}
};
}

// Shaxmat doskasi
char doska[8][8] = {
    {'r','n','b','q','k','b','n','r'},
    {'p','p','p','p','p','p','p','p'},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {' ',' ',' ',' ',' ',' ',' ',' '},
    {'P','P','P','P','P','P','P','P'},
    {'R','N','B','Q','K','B','N','R'}
};
bool yuruvchiTosh = true;

// Yangi o'yin uchun doskani boshlang'ich holatga qaytarish
void doskaniTiklash() {
    std::memcpy(doska, boshlangichDoska, sizeof(doska));
    yuruvchiTosh = true;
    rokirovkaHuquqlariniTiklash();
}

// Oq yoki qora ekanligini aniqlash
bool Tosh(char dona) {
    return std::isupper(static_cast<unsigned char>(dona));
}

// Koordinata doska ichidami?
bool mavjudPozitsiya(Pozitsiya p) {
    return p.qator >= 0 && p.qator < 8 &&
           p.ustun >= 0 && p.ustun < 8;
}

// Algebraik koordinatani raqamli koordinataga o'tkazish
bool aniqPozitsiya(std::string kiruvchi, Pozitsiya &p) {
    if (kiruvchi.length() != 2)
        return false;

    char kor1 = kiruvchi[0];
    char kor2 = kiruvchi[1];

    if (kor1 < 'a' || kor1 > 'h' ||
        kor2 < '1' || kor2 > '8')
        return false;

    p.ustun = kor1 - 'a';
    p.qator = '8' - kor2;

    return true;
}

// Konsolda doskani chiqarish
void shaxmatdoskasi() {
    std::cout << "    a b c d e f g h\n";
    std::cout << "  +-----------------+\n";

    for (int i = 0; i < 8; i++) {
        std::cout << 8 - i << " | ";

        for (int j = 0; j < 8; j++) {
            std::cout << doska[i][j] << " ";
        }

        std::cout << "| " << 8 - i << std::endl;
    }

    std::cout << "  +-----------------+\n";
    std::cout << "    a b c d e f g h\n";
}
