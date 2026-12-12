#ifndef CHESS_H
#define CHESS_H

#include <iostream>
#include <string>

// Koordinata
struct Pozitsiya {
    int qator;
    int ustun;
};

// Yurish
struct Yurish {
    Pozitsiya from;
    Pozitsiya to;
};

// Global o'zgaruvchilar
extern char doska[8][8];
extern bool yuruvchiTosh;

// Doska funksiyalari
bool Tosh(char dona);
bool mavjudPozitsiya(Pozitsiya p);
bool aniqPozitsiya(std::string kiruvchi, Pozitsiya &p);
void shaxmatdoskasi();
void doskaniTiklash();

// Donalar yurishi
bool yolOchiq(Pozitsiya from, Pozitsiya to);
bool piyodaYurishi(Pozitsiya from, Pozitsiya to, bool rang);
bool ruxYurishi(Pozitsiya from, Pozitsiya to);
bool otYurishi(Pozitsiya from, Pozitsiya to);
bool filYurishi(Pozitsiya from, Pozitsiya to);
bool farzinYurishi(Pozitsiya from, Pozitsiya to);
bool shohYurishi(Pozitsiya from, Pozitsiya to);

// Qonuniy yurish va o'yin holati
bool shohHujumOstidami(bool shohRangi);
bool Harakat(Yurish yurish, bool yuruvchiTosh, bool hujumTekshiruvi = false);
bool YurishniBajar(Yurish yurish, bool yuruvchiTosh);
bool qonuniyYurishBormi(bool yuruvchiTosh);
void rokirovkaHuquqlariniTiklash();

#endif
