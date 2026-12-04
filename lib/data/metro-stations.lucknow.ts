// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Lucknow Metro Red Line stations, in line order.
 *
 * Source: OpenStreetMap — station nodes tagged network="Lucknow Metro"
 * (operator: Lucknow Metro Rail Corporation Limited); order from route
 * relation 8299495 "Red Line (Chaudhary Charan Singh International Airport → Munshipulia)".
 * © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright).
 * OSM data as of 2026-12-02T10:09:36Z, retrieved 2026-12-02.
 * Each row keeps its OSM node id so any coordinate can be re-checked at
 * https://www.openstreetmap.org/node/<id>.
 */
export interface MetroStation {
  osmNodeId: number;
  name: string;
  nameHi: string;
  lat: number;
  lng: number;
}

export const METRO_SOURCE = "OpenStreetMap contributors (ODbL), relation 8299495";

export const LUCKNOW_METRO_RED_LINE: MetroStation[] = [
  { osmNodeId: 8001538669, name: "Chaudhary Charan Singh International Airport", nameHi: "चौधरी चरण सिंह अंतरराष्ट्रीय हवाई अड्डा", lat: 26.766282, lng: 80.883639 },
  { osmNodeId: 8006089162, name: "Amausi", nameHi: "अमौसी", lat: 26.771364, lng: 80.878698 },
  { osmNodeId: 8006089161, name: "Transport Nagar", nameHi: "ट्रांसपोर्ट नगर", lat: 26.777877, lng: 80.882651 },
  { osmNodeId: 3997322402, name: "Krishna Nagar", nameHi: "कृष्णा नगर", lat: 26.794391, lng: 80.891762 },
  { osmNodeId: 3997322776, name: "Singar Nagar", nameHi: "सिंगार नगर", lat: 26.803100, lng: 80.896427 },
  { osmNodeId: 3997322401, name: "Alambagh", nameHi: "आलमबाग़", lat: 26.814010, lng: 80.902512 },
  { osmNodeId: 3997322400, name: "Alambagh Bus Station", nameHi: "आलमबाग बस स्टेशन", lat: 26.818473, lng: 80.907293 },
  { osmNodeId: 3997322403, name: "Mawaiya", nameHi: "मवईया", lat: 26.825310, lng: 80.909858 },
  { osmNodeId: 4244207703, name: "Durgapuri", nameHi: "दुर्गापुरी", lat: 26.832003, lng: 80.915408 },
  { osmNodeId: 4244207702, name: "Charbagh Railway Station", nameHi: "चारबाग़ रेलवे स्टेशन", lat: 26.832402, lng: 80.923113 },
  { osmNodeId: 6445132137, name: "Hussainganj", nameHi: "हुसैनगंज", lat: 26.838428, lng: 80.934330 },
  { osmNodeId: 4244207745, name: "Sachivalaya", nameHi: "सचिवालय", lat: 26.841597, lng: 80.939906 },
  { osmNodeId: 9655708801, name: "Hazratganj", nameHi: "हज़रतगंज", lat: 26.850033, lng: 80.941594 },
  { osmNodeId: 9655708800, name: "KD Singh Babu Stadium", nameHi: "केडी सिंह बाबू स्टेडियम", lat: 26.853945, lng: 80.936808 },
  { osmNodeId: 9655708799, name: "Vishwavidyalaya", nameHi: "विश्वविद्यालय", lat: 26.865529, lng: 80.939546 },
  { osmNodeId: 9655708798, name: "IT College", nameHi: "आईटी कॉलेज", lat: 26.871027, lng: 80.945648 },
  { osmNodeId: 9655708797, name: "Badshah Nagar", nameHi: "बादशाह नगर", lat: 26.870698, lng: 80.961013 },
  { osmNodeId: 9655708793, name: "Lekhraj Market", nameHi: "लेखराज मार्केट", lat: 26.870969, lng: 80.973896 },
  { osmNodeId: 9655708796, name: "Bhootnath Market", nameHi: "भूतनाथ मार्केट", lat: 26.872237, lng: 80.982347 },
  { osmNodeId: 9655708795, name: "Indira Nagar", nameHi: "इंदिरा नगर", lat: 26.872766, lng: 80.990973 },
  { osmNodeId: 9655708794, name: "Munshipulia", nameHi: "मुंशी पुलिया", lat: 26.887965, lng: 80.995986 },
];
