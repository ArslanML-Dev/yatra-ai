// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { TextIndex } from "./text-index";

/** A kind of place people look for that our own guide doesn't list. */
export interface SearchTopic {
  title: string;
  /** What people type for it, Hindi included. */
  words: string;
  /** OpenStreetMap tag, "key:value", to look it up by. */
  tag: string;
}

export const SEARCH_TOPICS: SearchTopic[] = [
  { title: "Petrol pumps", words: "petrol pump fuel gas diesel cng filling station पेट्रोल पंप", tag: "amenity:fuel" },
  { title: "EV charging", words: "ev electric charging charger", tag: "amenity:charging_station" },
  { title: "Parking", words: "parking car park पार्किंग", tag: "amenity:parking" },
  { title: "Temples, mosques and churches", words: "temple mandir mosque masjid church gurudwara prayer worship मंदिर मस्जिद गुरुद्वारा चर्च", tag: "amenity:place_of_worship" },
  { title: "Cinemas", words: "cinema movie film theatre pvr inox multiplex सिनेमा फिल्म", tag: "amenity:cinema" },
  { title: "Banks", words: "bank banking money exchange बैंक", tag: "amenity:bank" },
  { title: "Money exchange", words: "currency exchange forex dollar", tag: "amenity:bureau_de_change" },
  { title: "Post offices", words: "post office courier parcel speed post डाकघर", tag: "amenity:post_office" },
  { title: "Libraries", words: "library reading books पुस्तकालय", tag: "amenity:library" },
  { title: "Colleges and universities", words: "college university campus institute कॉलेज विश्वविद्यालय", tag: "amenity:college" },
  { title: "Schools", words: "school स्कूल", tag: "amenity:school" },
  { title: "Bus stops", words: "bus stop stand roadways बस", tag: "highway:bus_stop" },
  { title: "Railway stations", words: "railway train station charbagh junction रेलवे स्टेशन", tag: "railway:station" },
  { title: "Parks", words: "park garden walk jogging picnic पार्क बाग", tag: "leisure:park" },
  { title: "Swimming pools", words: "swimming pool swim तैराकी", tag: "leisure:swimming_pool" },
  { title: "Sports centres", words: "sports badminton cricket football tennis court turf खेल", tag: "leisure:sports_centre" },
  { title: "Museums", words: "museum gallery संग्रहालय", tag: "tourism:museum" },
  { title: "Salons", words: "salon barber haircut parlour parlor spa beauty सैलून नाई", tag: "shop:hairdresser" },
  { title: "Laundry", words: "laundry dry cleaner washing clothes धोबी", tag: "shop:laundry" },
  { title: "Mobile shops", words: "mobile phone sim recharge repair मोबाइल", tag: "shop:mobile_phone" },
  { title: "Bookshops", words: "bookshop bookstore book stationery किताब", tag: "shop:books" },
  { title: "Jewellers", words: "jeweller jewellery jewelry gold silver ज्वेलर सोना", tag: "shop:jewelry" },
  { title: "Bakeries", words: "bakery cake pastry bread birthday बेकरी केक", tag: "shop:bakery" },
  { title: "Sweet shops", words: "sweet sweets mithai laddu barfi मिठाई", tag: "shop:confectionery" },
  { title: "Bars and pubs", words: "bar pub nightlife club beer drinks", tag: "amenity:bar" },
  { title: "Vets", words: "vet veterinary pet dog cat animal doctor", tag: "amenity:veterinary" },
  { title: "Dentists", words: "dentist dental tooth teeth दांत", tag: "amenity:dentist" },
  { title: "Drinking water", words: "drinking water tap पानी", tag: "amenity:drinking_water" },
];

let index: TextIndex | null = null;

/** The kind of place a query asks for, spelling mistakes allowed; null for anything else. */
export function topicFor(query: string): SearchTopic | null {
  if (!index) {
    index = new TextIndex();
    SEARCH_TOPICS.forEach((t, i) => index!.add(i, `${t.title} ${t.words}`));
  }
  let best: SearchTopic | null = null;
  let bestScore = 5.9; // whole words or a small typo, not a chance fragment
  for (const [id, score] of index.search(query)) if (score > bestScore) [best, bestScore] = [SEARCH_TOPICS[id], score];
  return best;
}
