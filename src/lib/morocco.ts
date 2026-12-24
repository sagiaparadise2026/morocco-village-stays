import type { LucideIcon } from "lucide-react";
import {
  Wifi, Coffee, UtensilsCrossed, CircleParking, Waves, Flame, Snowflake, Mountain, Sailboat, Sun,
  Footprints, PawPrint, ChefHat, Leaf, Moon, Bath, Music, Fish, Wind, MountainSnow, Tent,
} from "lucide-react";

export type Region = {
  id: string;
  name: string;
  nameAr: string;
  image: string;
  tagline: string;
  center: { lat: number; lng: number };
  provinces: string[];
};

export const REGIONS: Region[] = [
  { id: "tanger", name: "Tanger-Tétouan-Al Hoceima", nameAr: "طنجة تطوان الحسيمة", image: "/images/region-tanger.jpg", tagline: "Rif, villages bleus et Méditerranée", center: { lat: 35.2, lng: -5.2 },
    provinces: ["Tanger-Assilah", "M'diq-Fnideq", "Tétouan", "Fahs-Anjra", "Larache", "Al Hoceima", "Chefchaouen", "Ouezzane"] },
  { id: "oriental", name: "Oriental", nameAr: "الشرق", image: "/images/region-oriental.jpg", tagline: "Béni Snassen, oasis de Figuig", center: { lat: 34.0, lng: -2.5 },
    provinces: ["Oujda-Angad", "Nador", "Driouch", "Jerada", "Berkane", "Taourirt", "Guercif", "Figuig"] },
  { id: "fes", name: "Fès-Meknès", nameAr: "فاس مكناس", image: "/images/region-fes.jpg", tagline: "Cédraies et lacs du Moyen Atlas", center: { lat: 33.8, lng: -4.8 },
    provinces: ["Fès", "Meknès", "El Hajeb", "Ifrane", "Moulay Yacoub", "Sefrou", "Boulemane", "Taounate", "Taza"] },
  { id: "rabat", name: "Rabat-Salé-Kénitra", nameAr: "الرباط سلا القنيطرة", image: "/images/region-rabat.jpg", tagline: "Forêt de la Maâmora et campagne du Gharb", center: { lat: 34.1, lng: -6.3 },
    provinces: ["Rabat", "Salé", "Skhirate-Témara", "Kénitra", "Khémisset", "Sidi Kacem", "Sidi Slimane"] },
  { id: "benimellal", name: "Béni Mellal-Khénifra", nameAr: "بني ملال خنيفرة", image: "/images/region-benimellal.jpg", tagline: "Cascades d'Ouzoud et vallées heureuses", center: { lat: 32.4, lng: -6.2 },
    provinces: ["Béni Mellal", "Azilal", "Fquih Ben Salah", "Khénifra", "Khouribga"] },
  { id: "casablanca", name: "Casablanca-Settat", nameAr: "الدار البيضاء سطات", image: "/images/region-casablanca.jpg", tagline: "Lagunes atlantiques et terres des Doukkala", center: { lat: 33.1, lng: -7.9 },
    provinces: ["Casablanca", "Mohammédia", "El Jadida", "Nouaceur", "Médiouna", "Benslimane", "Berrechid", "Settat", "Sidi Bennour"] },
  { id: "marrakech", name: "Marrakech-Safi", nameAr: "مراكش آسفي", image: "/images/region-marrakech.jpg", tagline: "Haut Atlas, Toubkal et villages berbères", center: { lat: 31.5, lng: -8.3 },
    provinces: ["Marrakech", "Chichaoua", "Al Haouz", "El Kelâa des Sraghna", "Essaouira", "Rehamna", "Safi", "Youssoufia"] },
  { id: "draa", name: "Drâa-Tafilalet", nameAr: "درعة تافيلالت", image: "/images/region-draa.jpg", tagline: "Kasbahs, palmeraies et dunes de Merzouga", center: { lat: 31.2, lng: -5.3 },
    provinces: ["Errachidia", "Ouarzazate", "Midelt", "Tinghir", "Zagora"] },
  { id: "souss", name: "Souss-Massa", nameAr: "سوس ماسة", image: "/images/region-souss.jpg", tagline: "Arganiers, Anti-Atlas et océan", center: { lat: 30.1, lng: -8.9 },
    provinces: ["Agadir Ida-Outanane", "Inezgane-Aït Melloul", "Chtouka-Aït Baha", "Taroudannt", "Tiznit", "Tata"] },
  { id: "guelmim", name: "Guelmim-Oued Noun", nameAr: "كلميم واد نون", image: "/images/region-guelmim.jpg", tagline: "Oasis aux portes du Sahara", center: { lat: 28.8, lng: -10.0 },
    provinces: ["Guelmim", "Assa-Zag", "Tan-Tan", "Sidi Ifni"] },
  { id: "laayoune", name: "Laâyoune-Sakia El Hamra", nameAr: "العيون الساقية الحمراء", image: "/images/region-laayoune.jpg", tagline: "Dunes, khaïmas et grand large", center: { lat: 27.0, lng: -12.6 },
    provinces: ["Laâyoune", "Boujdour", "Tarfaya", "Es-Semara"] },
  { id: "dakhla", name: "Dakhla-Oued Ed-Dahab", nameAr: "الداخلة وادي الذهب", image: "/images/region-dakhla.jpg", tagline: "Lagune turquoise et désert", center: { lat: 23.4, lng: -15.6 },
    provinces: ["Oued Ed-Dahab", "Aousserd"] },
];

export function regionById(id: string | undefined): Region | undefined {
  return REGIONS.find((r) => r.id === id);
}

export type Option = { id: string; label: string; icon: LucideIcon };

export const SERVICES: Option[] = [
  { id: "wifi", label: "WiFi", icon: Wifi },
  { id: "breakfast", label: "Petit-déjeuner", icon: Coffee },
  { id: "dinner", label: "Dîner traditionnel", icon: UtensilsCrossed },
  { id: "parking", label: "Parking", icon: CircleParking },
  { id: "pool", label: "Piscine", icon: Waves },
  { id: "heating", label: "Chauffage", icon: Flame },
  { id: "ac", label: "Climatisation", icon: Snowflake },
  { id: "view_mountain", label: "Vue montagne", icon: Mountain },
  { id: "view_sea", label: "Vue mer", icon: Sailboat },
  { id: "view_desert", label: "Vue désert", icon: Sun },
];

export const ACTIVITIES: Option[] = [
  { id: "hiking", label: "Randonnée", icon: Footprints },
  { id: "horse", label: "Cheval", icon: PawPrint },
  { id: "camel", label: "Dromadaire", icon: Tent },
  { id: "cooking", label: "Cuisine marocaine", icon: ChefHat },
  { id: "argan", label: "Coopérative argan", icon: Leaf },
  { id: "desert_night", label: "Nuit désert", icon: Moon },
  { id: "hammam", label: "Hammam", icon: Bath },
  { id: "music", label: "Musique berbère", icon: Music },
  { id: "fishing", label: "Pêche", icon: Fish },
  { id: "surf", label: "Surf", icon: Wind },
  { id: "ski", label: "Ski", icon: MountainSnow },
];

export const SOS_NUMBERS = [
  { number: "15", label: "Ambulance" },
  { number: "19", label: "Police" },
  { number: "177", label: "Gendarmerie" },
] as const;

export function optionLabel(list: Option[], id: string): string {
  return list.find((o) => o.id === id)?.label ?? id;
}
