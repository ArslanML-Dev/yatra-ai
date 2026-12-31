// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";

export interface City extends Coordinates {
  id: string;
  name: string;
  state: string;
}

/** Cities the bot knows by name, and where travellers can add places (traveller_pick_cities holds the same ids). */
const ROWS = `lucknow,Lucknow,Uttar Pradesh,26.85,80.95|agra,Agra,Uttar Pradesh,27.18,78.01|varanasi,Varanasi,Uttar Pradesh,25.32,82.99|ayodhya,Ayodhya,Uttar Pradesh,26.80,82.20|prayagraj,Prayagraj,Uttar Pradesh,25.44,81.85|kanpur,Kanpur,Uttar Pradesh,26.45,80.33|mathura,Mathura,Uttar Pradesh,27.50,77.68|jhansi,Jhansi,Uttar Pradesh,25.45,78.57|delhi,Delhi,Delhi,28.63,77.22|jaipur,Jaipur,Rajasthan,26.91,75.79|udaipur,Udaipur,Rajasthan,24.58,73.71|jodhpur,Jodhpur,Rajasthan,26.27,73.02|jaisalmer,Jaisalmer,Rajasthan,26.92,70.91|pushkar,Pushkar,Rajasthan,26.49,74.55|bikaner,Bikaner,Rajasthan,28.02,73.31|amritsar,Amritsar,Punjab,31.63,74.87|chandigarh,Chandigarh,Chandigarh,30.73,76.78|rishikesh,Rishikesh,Uttarakhand,30.09,78.27|haridwar,Haridwar,Uttarakhand,29.95,78.16|dehradun,Dehradun,Uttarakhand,30.32,78.03|nainital,Nainital,Uttarakhand,29.38,79.46|shimla,Shimla,Himachal Pradesh,31.10,77.17|manali,Manali,Himachal Pradesh,32.24,77.19|srinagar,Srinagar,Jammu and Kashmir,34.08,74.80|leh,Leh,Ladakh,34.15,77.58|mumbai,Mumbai,Maharashtra,19.03,72.86|pune,Pune,Maharashtra,18.52,73.86|nashik,Nashik,Maharashtra,20.00,73.79|aurangabad,Chhatrapati Sambhajinagar,Maharashtra,19.88,75.34|goa,Goa,Goa,15.40,73.95|ahmedabad,Ahmedabad,Gujarat,23.02,72.57|bhuj,Bhuj,Gujarat,23.24,69.67|bhopal,Bhopal,Madhya Pradesh,23.26,77.41|indore,Indore,Madhya Pradesh,22.72,75.86|gwalior,Gwalior,Madhya Pradesh,26.22,78.18|khajuraho,Khajuraho,Madhya Pradesh,24.83,79.92|orchha,Orchha,Madhya Pradesh,25.35,78.64|patna,Patna,Bihar,25.60,85.13|gaya,Gaya,Bihar,24.75,85.00|ranchi,Ranchi,Jharkhand,23.35,85.32|kolkata,Kolkata,West Bengal,22.57,88.36|darjeeling,Darjeeling,West Bengal,27.04,88.26|gangtok,Gangtok,Sikkim,27.33,88.61|guwahati,Guwahati,Assam,26.16,91.75|shillong,Shillong,Meghalaya,25.57,91.88|bhubaneswar,Bhubaneswar,Odisha,20.28,85.82|puri,Puri,Odisha,19.81,85.83|hyderabad,Hyderabad,Telangana,17.40,78.47|visakhapatnam,Visakhapatnam,Andhra Pradesh,17.71,83.28|tirupati,Tirupati,Andhra Pradesh,13.63,79.42|bengaluru,Bengaluru,Karnataka,12.97,77.59|mysuru,Mysuru,Karnataka,12.30,76.65|hampi,Hampi,Karnataka,15.33,76.46|chennai,Chennai,Tamil Nadu,13.06,80.25|madurai,Madurai,Tamil Nadu,9.92,78.12|thanjavur,Thanjavur,Tamil Nadu,10.79,79.14|puducherry,Puducherry,Puducherry,11.93,79.82|kochi,Kochi,Kerala,9.96,76.27|thiruvananthapuram,Thiruvananthapuram,Kerala,8.51,76.95|munnar,Munnar,Kerala,10.09,77.06`;
export const CITIES: City[] = ROWS.split("|").map((row) => {
  const [id, name, state, lat, lng] = row.split(",");
  return { id, name, state, lat: Number(lat), lng: Number(lng) };
});

const ALSO: Record<string, string> = {
  banaras: "varanasi", benares: "varanasi", kashi: "varanasi", allahabad: "prayagraj", vrindavan: "mathura", bombay: "mumbai", calcutta: "kolkata",
  bangalore: "bengaluru", mysore: "mysuru", madras: "chennai", cochin: "kochi", trivandrum: "thiruvananthapuram", pondicherry: "puducherry", pondy: "puducherry",
  vizag: "visakhapatnam", sambhajinagar: "aurangabad", kutch: "bhuj", ladakh: "leh", "bodh gaya": "gaya", tanjore: "thanjavur",
  "लखनऊ": "lucknow", "आगरा": "agra", "वाराणसी": "varanasi", "बनारस": "varanasi", "काशी": "varanasi", "अयोध्या": "ayodhya", "दिल्ली": "delhi", "जयपुर": "jaipur", "मुंबई": "mumbai",
};
const NAMES = [...CITIES.flatMap((c) => [[c.id, c.id], [c.name.toLowerCase(), c.id]]), ...Object.entries(ALSO)];
const letter = /[\p{L}\p{M}]/u;

/** The known cities named in a sentence, in the order they appear. */
export function citiesIn(text: string): City[] {
  const low = text.toLowerCase();
  const at = new Map<string, number>();
  for (const [name, id] of NAMES) {
    for (let i = low.indexOf(name); i >= 0; i = low.indexOf(name, i + 1)) {
      if (letter.test(low[i - 1] ?? " ") || letter.test(low[i + name.length] ?? " ")) continue;
      at.set(id, Math.min(at.get(id) ?? Infinity, i));
      break;
    }
  }
  return [...at].sort((a, b) => a[1] - b[1]).map(([id]) => CITIES.find((c) => c.id === id)!);
}
