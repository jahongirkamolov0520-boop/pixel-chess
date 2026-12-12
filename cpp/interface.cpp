#include "shaxmat.h"

// Konsol versiyasi. WebAssembly yig'ilganda bu fayl qo'shilmaydi
// (build.sh faqat dvigatel fayllarini kompilyatsiya qiladi).
int main() {
    while (true) {
        shaxmatdoskasi();

        std::cout << (yuruvchiTosh ? "OQ" : "QORA")
             << " NAVBATI\n";

        std::cout << "Yurish (e2 e4) yoki 0: ";

        std::string from, to;
        if (!(std::cin >> from))
            break;

        if (from == "0")
            break;

        if (!(std::cin >> to)) {
            std::cout << "Yurishning ikkinchi koordinatasi kiritilmadi.\n";
            break;
        }

        Yurish harakat;

        if (!aniqPozitsiya(from, harakat.from) ||
            !aniqPozitsiya(to, harakat.to)) {
            std::cout << "Noto'g'ri koordinata!\n";
            continue;
        }

        if (YurishniBajar(harakat, yuruvchiTosh)) {
            yuruvchiTosh = !yuruvchiTosh;
            if (!qonuniyYurishBormi(yuruvchiTosh)) {
                if (shohHujumOstidami(yuruvchiTosh)) {
                    std::cout << (yuruvchiTosh ? "QORA" : "OQ")
                              << " g'alaba qozondi. "
                              << (yuruvchiTosh ? "OQ" : "QORA")
                              << " shoh-mot bo'ldi.\n";
                } else {
                    std::cout << "Pat. O'yin durang.\n";
                }
                shaxmatdoskasi();
                break;
            }
        } else {
            std::cout << "Noto'g'ri yurish!\n";
        }
    }

    return 0;
}
