// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";

/** Places worth a day out of Lucknow. Only trip planning and their own pages use them:
 * maps, metro tours and "near me" lists stay inside the city. */
export const dayTripPlaces: Place[] = [
  {
    id: "ram-mandir-ayodhya",
    destinationId: "lucknow",
    name: "Ram Mandir, Ayodhya",
    category: "heritage",
    subcategory: "temple",
    description: "The temple of Ram Lalla in Ayodhya, built of carved stone in the Nagara style, with no iron or steel in its structure.",
    whyVisit: "Look closely at the carving. The building stands on 366 columns.",
    historicalContext: "Consecrated on 22 January 2024. The flag-hoisting ceremony of 25 November 2025 marked the end of the main construction.",
    bestTime: "Late morning on a weekday. Leave Lucknow early",
    estimatedVisitMinutes: 120,
    suitableTimesOfDay: [
      "morning",
      "afternoon"
    ],
    coordinates: {
      lat: 26.7956,
      lng: 82.1943
    },
    dayTripKm: 135,
    images: [
      {
        url: "/places/ram-mandir-ayodhya.webp",
        alt: "The carved stone front and spire of Ram Mandir, Ayodhya",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Shri_Ram_Janambhoomi_Mandir,_Ayodhya_Dham.jpg",
        license: "GODL-India, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "366 carved columns",
      "Built by the Sompura family of temple architects"
    ],
    tags: [
      "heritage",
      "temple",
      "day-trip"
    ],
    nearbyIds: [],
    visitingNorms: [
      "Take your shoes off before you go in and dress modestly.",
      "Check the darshan times and what you can carry inside before you leave Lucknow."
    ],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Ram_Mandir",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "hanuman-garhi-ayodhya",
    destinationId: "lucknow",
    name: "Hanuman Garhi, Ayodhya",
    category: "heritage",
    subcategory: "temple",
    description: "A hilltop Hanuman temple in the old part of Ayodhya, reached by 76 steps.",
    whyVisit: "The climb is short, and it is the other temple everyone in Ayodhya will send you to.",
    historicalContext: "In 1855 the Nawab of Awadh granted land revenue towards building the temple.",
    bestTime: "Afternoon, after the Ram temple",
    estimatedVisitMinutes: 60,
    suitableTimesOfDay: [
      "morning",
      "afternoon",
      "evening"
    ],
    coordinates: {
      lat: 26.79556,
      lng: 82.20164
    },
    dayTripKm: 135,
    images: [
      {
        url: "/places/hanuman-garhi-ayodhya.webp",
        alt: "Hanuman Garhi temple, Ayodhya",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Ayodhya.jpg",
        license: "CC BY-SA 4.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "76 steps to the main temple"
    ],
    tags: [
      "heritage",
      "temple",
      "day-trip"
    ],
    nearbyIds: [],
    visitingNorms: [
      "Take your shoes off before you go in and dress modestly."
    ],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Hanuman_Garhi_Temple",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "bahu-begum-maqbara",
    destinationId: "lucknow",
    name: "Bahu Begum ka Maqbara, Faizabad",
    category: "heritage",
    subcategory: "tomb",
    description: "The domed tomb of Bahu Begum, about 42 metres tall, in Faizabad, the capital of Awadh before Lucknow.",
    whyVisit: "The Nawabs ruled from Faizabad first, so this is the chapter before Lucknow.",
    historicalContext: "Bahu Begum, chief consort of Nawab Shuja-ud-Daula, died in 1816. Building went on for decades after her.",
    bestTime: "Late afternoon light, on the way back from Ayodhya",
    estimatedVisitMinutes: 45,
    suitableTimesOfDay: [
      "morning",
      "afternoon",
      "evening"
    ],
    coordinates: {
      lat: 26.76611,
      lng: 82.14444
    },
    dayTripKm: 130,
    images: [
      {
        url: "/places/bahu-begum-maqbara.webp",
        alt: "Carved stucco front of Bahu Begum ka Maqbara, Faizabad",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Facade_of_maqabara.JPG",
        license: "CC BY-SA 3.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "Stucco ceilings",
      "The royal fish of Awadh on its lamp posts"
    ],
    tags: [
      "heritage",
      "tomb",
      "day-trip"
    ],
    nearbyIds: [],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Bahu_Begum_ka_Maqbara",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "bithoor-brahmavart-ghat",
    destinationId: "lucknow",
    name: "Brahmavart Ghat, Bithoor",
    category: "riverfront_evening",
    subcategory: "ghat",
    description: "The holiest of the ghats at Bithoor, a small old town on the Ganga, 25 km north of Kanpur.",
    whyVisit: "Lucknow has the Gomti. This is your afternoon on the Ganga, with old steps and boats instead of a big-city riverfront.",
    historicalContext: "Nana Sahib, a leader of 1857, had his headquarters at Bithoor. Tradition also places Valmiki's ashram here, where Lav and Kush were born.",
    bestTime: "Afternoon, before sunset",
    estimatedVisitMinutes: 90,
    suitableTimesOfDay: [
      "morning",
      "afternoon",
      "evening"
    ],
    coordinates: {
      lat: 26.6127,
      lng: 80.2719
    },
    dayTripKm: 90,
    images: [
      {
        url: "/places/bithoor-brahmavart-ghat.webp",
        alt: "Steps and a boat on the Ganga at Bithoor",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Bithoor_001.jpg",
        license: "CC BY-SA 3.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "A nail said to come from Brahma's horse",
      "Valmiki ashram"
    ],
    tags: [
      "riverfront_evening",
      "ghat",
      "day-trip"
    ],
    nearbyIds: [],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Bithoor",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "kanpur-memorial-church",
    destinationId: "lucknow",
    name: "Kanpur Memorial Church",
    category: "heritage",
    subcategory: "church",
    description: "A bright red-brick church of the 1870s in Lombardic Gothic style, in Kanpur Cantonment.",
    whyVisit: "It tells the Kanpur side of 1857, so it makes sense of what you saw at the Residency.",
    historicalContext: "Designed by Walter Granville to remember the British soldiers who died in the siege of 1857. The garden has a carved Gothic screen and a marble angel.",
    bestTime: "Morning. Check that it is open before you go",
    estimatedVisitMinutes: 60,
    suitableTimesOfDay: [
      "morning",
      "afternoon"
    ],
    coordinates: {
      lat: 26.4506,
      lng: 80.3693
    },
    dayTripKm: 90,
    images: [
      {
        url: "/places/kanpur-memorial-church.webp",
        alt: "The red-brick tower of the Memorial Church, Kanpur, in an old colour print",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:The_Memorial_Church,_Kanpur.jpg",
        license: "CC BY 4.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "Marble angel by Carlo Marochetti"
    ],
    tags: [
      "heritage",
      "church",
      "1857",
      "day-trip"
    ],
    nearbyIds: [],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Kanpur_Memorial_Church",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "naimisharanya",
    destinationId: "lucknow",
    name: "Naimisharanya (Neemsar)",
    category: "culture",
    subcategory: "pilgrim-town",
    description: "A pilgrim town on the Gomti in Sitapur district, held to be the forest where the Puranas were first told to the sages.",
    whyVisit: "A slow day in small-town Awadh: the round Chakratirth tank, the Lalita Devi temple and the river you know from Lucknow, much quieter here.",
    historicalContext: "Named in the Puranas, the Ramayana and the Mahabharata as a sacred forest.",
    bestTime: "Morning",
    estimatedVisitMinutes: 180,
    suitableTimesOfDay: [
      "morning",
      "afternoon"
    ],
    coordinates: {
      lat: 27.34249,
      lng: 80.49133
    },
    dayTripKm: 95,
    images: [
      {
        url: "/places/naimisharanya.webp",
        alt: "Pilgrims at the round Chakratirth tank, Naimisharanya",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Cakratirtham.jpg",
        license: "CC BY-SA 3.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "Chakratirth",
      "Lalita Devi temple",
      "Dashashwamedha Ghat"
    ],
    tags: [
      "culture",
      "temple",
      "day-trip"
    ],
    nearbyIds: [],
    visitingNorms: [
      "Take your shoes off before you go in and dress modestly."
    ],
    source: "incredible-india",
    sourceUrl: "https://prod.incredibleindia.gov.in/content/incredible-india-v2/en/destinations/lucknow/naimisharanya.html",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "nawabganj-bird-sanctuary",
    destinationId: "lucknow",
    name: "Nawabganj Bird Sanctuary",
    category: "parks",
    subcategory: "bird-sanctuary",
    description: "A lake and wetland on the Lucknow to Kanpur road, with a 2.6 km lakeside trail for walking or cycling.",
    whyVisit: "In winter, geese and ducks fly in from across the Himalayas. Look for sarus cranes and painted storks too.",
    historicalContext: "Declared a sanctuary in 1984 and a Ramsar wetland in 2019. Also called the Shahid Chandra Shekhar Azad Bird Sanctuary.",
    bestTime: "Early morning, November to March",
    openingHours: {
      weekdayText: [
        "7 AM to 5 PM"
      ],
      opensHour: 7,
      closesHour: 17
    },
    estimatedVisitMinutes: 150,
    suitableTimesOfDay: [
      "morning"
    ],
    coordinates: {
      lat: 26.61919,
      lng: 80.65312
    },
    dayTripKm: 43,
    images: [
      {
        url: "/places/nawabganj-bird-sanctuary.webp",
        alt: "A pond heron at Nawabganj Bird Sanctuary, Unnao",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Birds_at_Nawabganj_bird_sanctuary,_Unnao_02.JPG",
        license: "CC BY-SA 3.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "Over 250 kinds of bird reported",
      "Watchtower"
    ],
    tags: [
      "parks",
      "birds",
      "family-friendly",
      "day-trip"
    ],
    nearbyIds: [],
    source: "incredible-india",
    sourceUrl: "https://incredibleindia.gov.in/en/uttar-pradesh/lucknow/nawabganj-bird-sanctuary",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "dewa-sharif",
    destinationId: "lucknow",
    name: "Dewa Sharif",
    category: "culture",
    subcategory: "sufi-shrine",
    description: "The shrine of the Sufi saint Haji Waris Ali Shah in Dewa, a small town in Barabanki district.",
    whyVisit: "The easiest day out from the city, and a side of Awadh that is about saints, not Nawabs.",
    historicalContext: "The town of Dewa took the name Dewa Sharif out of respect for the shrine.",
    bestTime: "Morning",
    estimatedVisitMinutes: 90,
    suitableTimesOfDay: [
      "morning",
      "afternoon",
      "evening"
    ],
    coordinates: {
      lat: 27.03,
      lng: 81.17
    },
    dayTripKm: 26,
    images: [],
    priceRange: "unknown",
    knownFor: [
      "Shrine of Haji Waris Ali Shah"
    ],
    tags: [
      "culture",
      "dargah",
      "day-trip"
    ],
    nearbyIds: [],
    visitingNorms: [
      "Cover your head and take your shoes off before you go in."
    ],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Dewa,_India",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  },
  {
    id: "chandrika-devi-temple",
    destinationId: "lucknow",
    name: "Chandrika Devi Temple",
    category: "culture",
    subcategory: "temple",
    description: "A Durga temple on the bank of the Gomti at Bakshi Ka Talab, on the northern edge of Lucknow district.",
    whyVisit: "The Gomti before it reaches the city, with a temple on its bank.",
    historicalContext: "The goddess is said to have appeared in the hollow of an old neem tree.",
    bestTime: "Morning. It is crowded on Amavasya and in Navratri",
    estimatedVisitMinutes: 75,
    suitableTimesOfDay: [
      "morning",
      "afternoon"
    ],
    coordinates: {
      lat: 27.02031,
      lng: 80.82953
    },
    dayTripKm: 28,
    images: [
      {
        url: "/places/chandrika-devi-temple.webp",
        alt: "The entrance arch of Chandrika Devi Temple, Lucknow",
        source: "Wikimedia Commons",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:Chandrika_devi_temple_lucknow.jpg",
        license: "CC BY 4.0, resized"
      }
    ],
    priceRange: "unknown",
    knownFor: [
      "Nine idols of Durga"
    ],
    tags: [
      "culture",
      "temple",
      "day-trip"
    ],
    nearbyIds: [],
    visitingNorms: [
      "Take your shoes off before you go in and dress modestly."
    ],
    source: "wikipedia",
    sourceUrl: "https://en.wikipedia.org/wiki/Chandrika_Devi_Temple,_Lucknow",
    retrievedAt: "2026-12-24",
    verificationStatus: "CURATED",
    dataType: "CURATED"
  }
];
