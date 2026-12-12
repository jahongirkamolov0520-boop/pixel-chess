#include "shaxmat.h"
#include <cstdlib>

// Piyoda
bool piyodaYurishi(Pozitsiya from, Pozitsiya to, bool rang) {
    int yonalish = rang ? -1 : 1;
    int boshlangichQator = rang ? 6 : 1;
    int qatorFarqi = to.qator - from.qator;
    int ustunFarqi = to.ustun - from.ustun;
    char nishon = doska[to.qator][to.ustun];

    if (qatorFarqi == yonalish && ustunFarqi == 0)
        return nishon == ' ';

    if (from.qator == boshlangichQator &&
        qatorFarqi == 2 * yonalish &&
        ustunFarqi == 0 &&
        nishon == ' ' &&
        doska[from.qator + yonalish][from.ustun] == ' ')
        return true;

    return qatorFarqi == yonalish &&
           std::abs(ustunFarqi) == 1 &&
           nishon != ' ' &&
           Tosh(nishon) != rang;
}

bool ruxYurishi(Pozitsiya from, Pozitsiya to) {
    int qatorFarqi = std::abs(to.qator - from.qator);
    int ustunFarqi = std::abs(to.ustun - from.ustun);

    return (qatorFarqi == 0 || ustunFarqi == 0) &&
           (qatorFarqi > 0 || ustunFarqi > 0) &&
           yolOchiq(from, to);
}

bool otYurishi(Pozitsiya from, Pozitsiya to) {
    int qatorFarqi = std::abs(to.qator - from.qator);
    int ustunFarqi = std::abs(to.ustun - from.ustun);

    return (qatorFarqi == 2 && ustunFarqi == 1) ||
           (qatorFarqi == 1 && ustunFarqi == 2);
}

bool filYurishi(Pozitsiya from, Pozitsiya to) {
    int qatorFarqi = std::abs(to.qator - from.qator);
    int ustunFarqi = std::abs(to.ustun - from.ustun);

    return qatorFarqi == ustunFarqi &&
           qatorFarqi != 0 &&
           yolOchiq(from, to);
}

bool farzinYurishi(Pozitsiya from, Pozitsiya to) {
    int qatorFarqi = std::abs(to.qator - from.qator);
    int ustunFarqi = std::abs(to.ustun - from.ustun);

    return ((qatorFarqi == ustunFarqi) ||
            (qatorFarqi == 0 || ustunFarqi == 0)) &&
           qatorFarqi + ustunFarqi > 0 &&
           yolOchiq(from, to);
}

bool shohYurishi(Pozitsiya from, Pozitsiya to) {
    int qatorFarqi = std::abs(to.qator - from.qator);
    int ustunFarqi = std::abs(to.ustun - from.ustun);

    return qatorFarqi <= 1 &&
           ustunFarqi <= 1 &&
           qatorFarqi + ustunFarqi > 0;
}
