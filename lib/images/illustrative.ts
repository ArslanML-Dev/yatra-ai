// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Free-licensed Wikimedia Commons photos of a *kind* of place, shown (and
 * labelled "Illustrative") when a place has no photo of its own, so no card
 * falls back to a blank tile or a map crop.
 */
export interface IllustrativePhoto {
  url: string;
  /** Commons file name, for credit. */
  credit: string;
}

const commons = (file: string, url: string): IllustrativePhoto => ({ url, credit: `Wikimedia Commons: ${file}` });

const PHOTOS: Record<string, IllustrativePhoto> = {
  hospital: commons("Hospital-de-Bellvitge.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/Hospital-de-Bellvitge.jpg/960px-Hospital-de-Bellvitge.jpg"),
  pharmacy: commons("Aditya pharmacy maktha hmt.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Aditya_pharmacy_maktha_hmt.jpg/960px-Aditya_pharmacy_maktha_hmt.jpg"),
  atm: commons("Bankomaty na dworcu Poznań Główny 01.JPG", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/64/Bankomaty_na_dworcu_Pozna%C5%84_G%C5%82%C3%B3wny_01.JPG/960px-Bankomaty_na_dworcu_Pozna%C5%84_G%C5%82%C3%B3wny_01.JPG"),
  grocery: commons("Groceries shop in Salem.JPG", "https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/Groceries_shop_in_Salem.JPG/960px-Groceries_shop_in_Salem.JPG"),
  food: commons("Gaggenau 2016 -Restaurant- by-RaBoe 118.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/Gaggenau_2016_-Restaurant-_by-RaBoe_118.jpg/960px-Gaggenau_2016_-Restaurant-_by-RaBoe_118.jpg"),
  mall: commons("City Centre Mall Mangalore general view.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/City_Centre_Mall_Mangalore_general_view.jpg/960px-City_Centre_Mall_Mangalore_general_view.jpg"),
  shop: commons("Comercio en la plaza del 9 de abril de 1947, Tánger, Marruecos, 2015-12-11, DD 78.JPG", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Comercio_en_la_plaza_del_9_de_abril_de_1947%2C_T%C3%A1nger%2C_Marruecos%2C_2015-12-11%2C_DD_78.JPG/960px-Comercio_en_la_plaza_del_9_de_abril_de_1947%2C_T%C3%A1nger%2C_Marruecos%2C_2015-12-11%2C_DD_78.JPG"),
  gym: commons("Salle de musculation de l'École polytechnique.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f0/Salle_de_musculation_de_l%27%C3%89cole_polytechnique.jpg/960px-Salle_de_musculation_de_l%27%C3%89cole_polytechnique.jpg"),
  toilet: commons("First public toilet for transgender in Bhopal Madhya Pradesh.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/First_public_toilet_for_transgender_in_Bhopal_Madhya_Pradesh.jpg/960px-First_public_toilet_for_transgender_in_Bhopal_Madhya_Pradesh.jpg"),
  hotel: commons("Mercure hotel taksim.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Mercure_hotel_taksim.jpg/960px-Mercure_hotel_taksim.jpg"),
  water_park: commons("Anandi Water Park located by the Sharda Canal on eastern outskirts of Lucknow.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Anandi_Water_Park_located_by_the_Sharda_Canal_on_eastern_outskirts_of_Lucknow.jpg/960px-Anandi_Water_Park_located_by_the_Sharda_Canal_on_eastern_outskirts_of_Lucknow.jpg"),
  swimming_pool: commons("Aurangabad, piscina dell'hotel lemontree.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Aurangabad%2C_piscina_dell%27hotel_lemontree.jpg/960px-Aurangabad%2C_piscina_dell%27hotel_lemontree.jpg"),
  theme_park: commons("Amaazia Imagicaa DJI 2017.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Amaazia_Imagicaa_DJI_2017.jpg/960px-Amaazia_Imagicaa_DJI_2017.jpg"),
  zoo: commons("Przewalskis horses exposition, Zoo Prague.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/Przewalskis_horses_exposition%2C_Zoo_Prague.jpg/960px-Przewalskis_horses_exposition%2C_Zoo_Prague.jpg"),
  aquarium: commons("Male whale shark at Georgia Aquarium.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Male_whale_shark_at_Georgia_Aquarium.jpg/960px-Male_whale_shark_at_Georgia_Aquarium.jpg"),
  planetarium: commons("Planetarium Ślaski Park Nauki.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Planetarium_%C5%9Alaski_Park_Nauki.jpg/960px-Planetarium_%C5%9Alaski_Park_Nauki.jpg"),
  playground: commons("Playground.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/1/17/Playground.jpg/960px-Playground.jpg"),
  miniature_golf: commons("An old mini golf track.jpg", "https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/An_old_mini_golf_track.jpg/960px-An_old_mini_golf_track.jpg"),
};

/** Kinds (OSM types, place subcategories and categories) that share a photo. */
const ALIASES: Record<string, string> = {
  shopping: "mall",
  amusement_arcade: "mall",
  trampoline_park: "playground",
  kids: "playground",
  parks: "playground",
  restaurant: "food",
  "veg-restaurant": "food",
  cafe: "food",
  fast_food: "food",
  street_food: "food",
  supermarket: "grocery",
  convenience: "grocery",
  jewelry: "shop",
  clothes: "shop",
  market: "shop",
  clinic: "hospital",
  doctors: "hospital",
  bank: "atm",
  fitness_centre: "gym",
  sports_centre: "gym",
  guest_house: "hotel",
  hostel: "hotel",
};

/** A photo for this kind of place; a generic shop photo when nothing closer fits. */
export function illustrativePhoto(kind: string): IllustrativePhoto {
  return PHOTOS[kind] ?? PHOTOS[ALIASES[kind] ?? ""] ?? PHOTOS.shop;
}
