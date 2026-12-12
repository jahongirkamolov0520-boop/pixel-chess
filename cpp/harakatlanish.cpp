#include "shaxmat.h"
#include <cstdlib>

namespace {
bool oqQisqaRokirovka = true;
bool oqUzunRokirovka = true;
bool qoraQisqaRokirovka = true;
bool qoraUzunRokirovka = true;

bool katakHujumOstidami(Pozitsiya katak, bool katakRangi);

bool rokirovkaMumkinmi(Yurish yurish, bool rang) {
    Pozitsiya from = yurish.from;
    Pozitsiya to = yurish.to;
    bool qisqa = to.ustun == 6;
    bool huquqBor = rang
        ? (qisqa ? oqQisqaRokirovka : oqUzunRokirovka)
        : (qisqa ? qoraQisqaRokirovka : qoraUzunRokirovka);
    int ruxUstuni = qisqa ? 7 : 0;
    char kerakliRux = rang ? 'R' : 'r';

    if (!huquqBor || doska[from.qator][ruxUstuni] != kerakliRux)
        return false;

    int birinchiOraliq =
        (from.ustun < to.ustun ? from.ustun : to.ustun) + 1;
    int oxirgiOraliq =
        from.ustun > to.ustun ? from.ustun : to.ustun;
    for (int u = birinchiOraliq; u < oxirgiOraliq; ++u) {
        if (doska[from.qator][u] != ' ')
            return false;
    }

    if (katakHujumOstidami(from, rang))
        return false;

    Pozitsiya oraliqKatak{from.qator, (from.ustun + to.ustun) / 2};
    char shoh = doska[from.qator][from.ustun];
    doska[from.qator][from.ustun] = ' ';
    doska[oraliqKatak.qator][oraliqKatak.ustun] = shoh;
    bool oraliqXavfsiz = !katakHujumOstidami(oraliqKatak, rang);
    doska[oraliqKatak.qator][oraliqKatak.ustun] = ' ';
    doska[from.qator][from.ustun] = shoh;

    return oraliqXavfsiz;
}

bool yurishdanKeyinShohXavfsizmi(Yurish yurish, bool rang) {
    Pozitsiya from = yurish.from;
    Pozitsiya to = yurish.to;
    char dona = doska[from.qator][from.ustun];
    char nishon = doska[to.qator][to.ustun];
    bool rokirovka = (dona == 'K' || dona == 'k') &&
                     from.qator == to.qator &&
                     std::abs(to.ustun - from.ustun) == 2;
    int ruxManbaUstuni = to.ustun > from.ustun ? 7 : 0;
    int ruxMaqsadUstuni = to.ustun > from.ustun ? 5 : 3;
    char rux = rokirovka ? doska[from.qator][ruxManbaUstuni] : ' ';

    doska[from.qator][from.ustun] = ' ';
    doska[to.qator][to.ustun] = dona;
    if (rokirovka) {
        doska[from.qator][ruxManbaUstuni] = ' ';
        doska[from.qator][ruxMaqsadUstuni] = rux;
    }

    bool xavfsiz = !shohHujumOstidami(rang);

    doska[from.qator][from.ustun] = dona;
    doska[to.qator][to.ustun] = nishon;
    if (rokirovka) {
        doska[from.qator][ruxManbaUstuni] = rux;
        doska[from.qator][ruxMaqsadUstuni] = ' ';
    }

    return xavfsiz;
}

void rokirovkaHuquqlariniYangilash(
    Yurish yurish, char yurganTosh, char urilganTosh
) {
    if (yurganTosh == 'K') {
        oqQisqaRokirovka = false;
        oqUzunRokirovka = false;
    } else if (yurganTosh == 'k') {
        qoraQisqaRokirovka = false;
        qoraUzunRokirovka = false;
    } else if (yurganTosh == 'R') {
        if (yurish.from.qator == 7 && yurish.from.ustun == 0)
            oqUzunRokirovka = false;
        if (yurish.from.qator == 7 && yurish.from.ustun == 7)
            oqQisqaRokirovka = false;
    } else if (yurganTosh == 'r') {
        if (yurish.from.qator == 0 && yurish.from.ustun == 0)
            qoraUzunRokirovka = false;
        if (yurish.from.qator == 0 && yurish.from.ustun == 7)
            qoraQisqaRokirovka = false;
    }

    if (urilganTosh == 'R') {
        if (yurish.to.qator == 7 && yurish.to.ustun == 0)
            oqUzunRokirovka = false;
        if (yurish.to.qator == 7 && yurish.to.ustun == 7)
            oqQisqaRokirovka = false;
    } else if (urilganTosh == 'r') {
        if (yurish.to.qator == 0 && yurish.to.ustun == 0)
            qoraUzunRokirovka = false;
        if (yurish.to.qator == 0 && yurish.to.ustun == 7)
            qoraQisqaRokirovka = false;
    }
}
}

// Yangi o'yin boshlanganda rokirovka huquqlarini qaytarish
void rokirovkaHuquqlariniTiklash() {
    oqQisqaRokirovka = true;
    oqUzunRokirovka = true;
    qoraQisqaRokirovka = true;
    qoraUzunRokirovka = true;
}

bool yolOchiq(Pozitsiya from, Pozitsiya to) {
    int qadamQator = (to.qator > from.qator) - (to.qator < from.qator);
    int qadamUstun = (to.ustun > from.ustun) - (to.ustun < from.ustun);
    int qator = from.qator + qadamQator;
    int ustun = from.ustun + qadamUstun;

    while (qator != to.qator || ustun != to.ustun) {
        if (doska[qator][ustun] != ' ')
            return false;
        qator += qadamQator;
        ustun += qadamUstun;
    }
    return true;
}

bool Harakat(Yurish yurish, bool yuruvchiTosh, bool hujumTekshiruvi) {
    Pozitsiya from = yurish.from;
    Pozitsiya to = yurish.to;

    if (!mavjudPozitsiya(from) ||
        !mavjudPozitsiya(to))
        return false;

    char dona = doska[from.qator][from.ustun];
    char nishon = doska[to.qator][to.ustun];

    // Boshlang'ich katak bo'sh bo'lmasligi kerak
    if (dona == ' ')
        return false;

    // Navbatdagi rangni tekshirish
    if (Tosh(dona) != yuruvchiTosh)
        return false;

    // O'z donasini urib bo'lmaydi
    if (nishon != ' ' && Tosh(dona) == Tosh(nishon))
        return false;

    if (!hujumTekshiruvi &&
        nishon == (yuruvchiTosh ? 'k' : 'K'))
        return false;

    bool shohYuryapti = dona == 'K' || dona == 'k';
    bool rokirovkaSoradi = shohYuryapti &&
        from.qator == (yuruvchiTosh ? 7 : 0) &&
        from.ustun == 4 &&
        to.qator == from.qator &&
        std::abs(to.ustun - from.ustun) == 2;

    if (rokirovkaSoradi) {
        if (hujumTekshiruvi ||
            (to.ustun != 2 && to.ustun != 6) ||
            !rokirovkaMumkinmi(yurish, yuruvchiTosh))
            return false;
    } else {
        bool yurishMumkin = false;
        if (dona == 'P' || dona == 'p')
            yurishMumkin = piyodaYurishi(from, to, yuruvchiTosh);
        else if (dona == 'R' || dona == 'r')
            yurishMumkin = ruxYurishi(from, to);
        else if (dona == 'N' || dona == 'n')
            yurishMumkin = otYurishi(from, to);
        else if (dona == 'B' || dona == 'b')
            yurishMumkin = filYurishi(from, to);
        else if (dona == 'Q' || dona == 'q')
            yurishMumkin = farzinYurishi(from, to);
        else if (shohYuryapti)
            yurishMumkin = shohYurishi(from, to);

        if (!yurishMumkin)
            return false;
    }

    return hujumTekshiruvi ||
           yurishdanKeyinShohXavfsizmi(yurish, yuruvchiTosh);
}

namespace {
bool katakHujumOstidami(Pozitsiya katak, bool katakRangi) {
    for (int q = 0; q < 8; ++q) {
        for (int u = 0; u < 8; ++u) {
            char dona = doska[q][u];
            if (dona != ' ' && Tosh(dona) != katakRangi &&
                Harakat({{q, u}, katak}, !katakRangi, true))
                return true;
        }
    }
    return false;
}
}

bool shohHujumOstidami(bool shohRangi) {
    char shohBelgi = shohRangi ? 'K' : 'k';
    Pozitsiya shoh{-1, -1};

    for (int q = 0; q < 8 && shoh.qator == -1; ++q) {
        for (int u = 0; u < 8; ++u) {
            if (doska[q][u] == shohBelgi) {
                shoh = {q, u};
                break;
            }
        }
    }

    return shoh.qator == -1 || katakHujumOstidami(shoh, shohRangi);
}

bool YurishniBajar(Yurish yurish, bool yuruvchiTosh) {
    if (!Harakat(yurish, yuruvchiTosh))
        return false;

    char dona = doska[yurish.from.qator][yurish.from.ustun];
    char urilganDona = doska[yurish.to.qator][yurish.to.ustun];
    bool rokirovka = (dona == 'K' || dona == 'k') &&
                     yurish.from.qator == yurish.to.qator &&
                     std::abs(yurish.to.ustun - yurish.from.ustun) == 2;

    rokirovkaHuquqlariniYangilash(yurish, dona, urilganDona);
    doska[yurish.from.qator][yurish.from.ustun] = ' ';
    doska[yurish.to.qator][yurish.to.ustun] = dona;

    if (rokirovka) {
        int ruxManba = yurish.to.ustun > yurish.from.ustun ? 7 : 0;
        int ruxMaqsad = yurish.to.ustun > yurish.from.ustun ? 5 : 3;
        doska[yurish.from.qator][ruxMaqsad] =
            doska[yurish.from.qator][ruxManba];
        doska[yurish.from.qator][ruxManba] = ' ';
    }

    if (dona == 'P' && yurish.to.qator == 0)
        doska[yurish.to.qator][yurish.to.ustun] = 'Q';
    else if (dona == 'p' && yurish.to.qator == 7)
        doska[yurish.to.qator][yurish.to.ustun] = 'q';

    return true;
}

bool qonuniyYurishBormi(bool yuruvchiTosh) {
    for (int fromQator = 0; fromQator < 8; ++fromQator) {
        for (int fromUstun = 0; fromUstun < 8; ++fromUstun) {
            char dona = doska[fromQator][fromUstun];
            if (dona == ' ' || Tosh(dona) != yuruvchiTosh)
                continue;

            for (int toQator = 0; toQator < 8; ++toQator) {
                for (int toUstun = 0; toUstun < 8; ++toUstun) {
                    if (Harakat(
                        {{fromQator, fromUstun}, {toQator, toUstun}},
                        yuruvchiTosh
                    ))
                        return true;
                }
            }
        }
    }
    return false;
}
