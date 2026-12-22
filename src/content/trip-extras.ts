/**
 * Uređivački dodaci uz putovanja: putna knjiga (kilometraža po etapama) i potpisi ispod fotografija.
 * Kilometri su zbirovi iz materijala (`distanceKm` po danu) i ukupne dužine rute; ne unositi procene.
 */
export type RoadbookStop = { km: number; name: string };
export type TripExtras = {
  /** Tačke koje su snimljene: početak + kraj svakog dana, redom. */
  stops: RoadbookStop[];
  /** Kraj cele rute, ako video za ostale dane još nije objavljen. */
  finish?: RoadbookStop;
  /** Potpisi uz `gallery`, istim redom. */
  captions: string[];
};

export const tripExtras: Record<string, TripExtras | undefined> = {
  "offroad-bih": {
    stops: [
      { km: 0, name: "Sarajevo" },
      { km: 52, name: "Bjelašnica" },
      { km: 139, name: "Blace" },
    ],
    finish: { km: 530, name: "Mostar" },
    captions: ["Makadam", "Lukomir", "Kamp kod jezera", "Bjelašnica", "Igman, kroz vetrobran", "Ekipa u kampu"],
  },
};
