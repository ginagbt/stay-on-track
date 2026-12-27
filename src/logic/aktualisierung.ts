/**
 * Beim Öffnen oder Neuladen übernimmt die App eine neue Fassung sofort von selbst. Später fragt sie mit einem Hinweis,
 * damit sich beim Lesen oder Tippen nichts von allein neu lädt. Während eines Eintrags passiert beides nicht.
 */
export const sofortUebernehmen = (msSeitOeffnen: number, hash: string) => msSeitOeffnen < 5000 && !hash.startsWith('#/eintrag')
