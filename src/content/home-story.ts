/**
 * Kadrovi za početnu na telefonu, po putovanju (najviše 5, uspravan isečak).
 * `focus` je deo kadra koji mora da ostane vidljiv. Potpis kaže samo šta je na slici.
 */
export type StoryFrame = { src: string; caption: string; focus?: string };

const O = "/images/trips/offroad-bih";
export const homeStory: Record<string, StoryFrame[] | undefined> = {
  "offroad-bih": [
    { src: `${O}/dan-2.jpg`, caption: "Drugi dan, pred mrak", focus: "50% 50%" },
    { src: `${O}/gallery-1.jpg`, caption: "Makadam", focus: "50% 50%" },
    { src: `${O}/modul-04.jpg`, caption: "Tiganj na vatri", focus: "50% 50%" },
    { src: `${O}/gallery-2.jpg`, caption: "Lukomir", focus: "46% 50%" },
    { src: `${O}/gallery-6.jpg`, caption: "U kampu", focus: "52% 50%" },
  ],
};
