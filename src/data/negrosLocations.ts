export interface CityAddressData {
  city: string;
  postalCode: string;
  barangays: Record<string, string[]>;
}

export const NEGROS_OCCIDENTAL_LOCATIONS: CityAddressData[] = [
  {
    city: "Bacolod City",
    postalCode: "6100",
    barangays: {
      "Mandalagan": ["Lacson Street", "Circumferential Road", "Villa Angela Subdivision", "Capitolville", "Lopues Mandalagan Ave"],
      "Bata": ["Lacson Extension", "Peñafrancia Avenue", "Narra Street", "Mahogany Street"],
      "Estefania": ["Burgos Extension", "Fortune Towne Road", "Circumferential Road", "Camella Homes Ave"],
      "Villamonte": ["Burgos Street", "BS Aquino Drive", "Kamagong Street", "Narra Avenue"],
      "Taculing": ["Hernaez Street", "Taculing Road", "Alijis-Taculing Link", "Doña Juliana Street"],
      "Singcang-Airport": ["Araneta Street", "Magsaysay Avenue", "Airport Subdivision Road"],
      "Tangub": ["Araneta Highway", "South Capitol Road", "San Patricio Village"],
      "Alangilan": ["Alangilan Main Road", "Granada-Alangilan Road", "Highland Ridge Drive"],
    },
  },
  {
    city: "Silay City",
    postalCode: "6116",
    barangays: {
      "Barangay E. Lopez": ["Aguinaldo Street", "Rizal Street", "E. Lopez Main Road", "Hacienda Road"],
      "Barangay Guinhalaran": ["National Highway", "Guinhalaran Coastal Road", "Villa Rose Street"],
      "Barangay Rizal": ["Zamora Street", "Plaridel Street", "Rizal Avenue"],
      "Barangay Hawaiian": ["Hawaiian-Philippine Road", "Sugarland Drive"],
      "Barangay Lantad": ["Lantad Main Road", "Mabini Extension"],
    },
  },
  {
    city: "Talisay City",
    postalCode: "6115",
    barangays: {
      "Barangay Zone 2": ["Lacson Street", "Mabini Street", "Bonifacio Street", "North Point Blvd"],
      "Barangay Zone 12-A": ["Rizal Street", "Burgos Street", "Matab-ang Road"],
      "Barangay Bubog": ["Circumferential Road", "Ayala North Point Parkway", "Dos Hermanas Road"],
      "Barangay Concepcion": ["Concepcion Main Road", "San Fernando Street"],
      "Barangay Matab-ang": ["Matab-ang Coastal Road", "Talisay Bay Drive"],
    },
  },
  {
    city: "Murcia",
    postalCode: "6129",
    barangays: {
      "Barangay Minoyan": ["Mambukal Road", "Serene Ridge Drive", "Minoyan Main Street"],
      "Barangay Blumentritt": ["Murcia-Bacolod Highway", "Blumentritt Street"],
      "Barangay Cansilayan": ["Cansilayan Road", "San Miguel Street"],
      "Barangay Pandanon Silos": ["Don Salvador Benedicto Road", "Highland View Drive"],
    },
  },
  {
    city: "Bago City",
    postalCode: "6101",
    barangays: {
      "Barangay Taloc": ["Bacolod South Road", "Taloc Main Avenue", "Casa Verde Drive"],
      "Barangay Poblacion": ["Araneta Street", "Rafael Salas Drive", "Gen. Luna Street"],
      "Barangay Lag-asan": ["Lag-asan Coastal Road", "San Juan Street"],
      "Barangay Calumangan": ["Calumangan Highway", "Bantayan Park Road"],
    },
  },
  {
    city: "Victorias City",
    postalCode: "6119",
    barangays: {
      "Barangay I (Poblacion)": ["Osmeña Avenue", "Yap Quiña Street", "Magsaysay Street"],
      "Barangay XIII": ["Victorias Milling Road", "San Jose Street"],
      "Barangay VI": ["National Highway", "Rizal Street"],
    },
  },
  {
    city: "Kabankalan City",
    postalCode: "6111",
    barangays: {
      "Barangay 1 (Poblacion)": ["Guanzon Street", "Bonifacio Street", "Aquino Street"],
      "Barangay Talubangi": ["Kabankalan-Bais Highway", "Talubangi Main Road"],
      "Barangay Hilamonan": ["Hilamonan Road", "Southern Negros Highway"],
    },
  },
];
