// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/**
 * Puts the words that matter in a request (numbers, days, money, diet, company
 * and well-known places) into plain English, so one set of rules reads Hindi,
 * Hinglish and the other languages. Everything else is left as it was typed.
 */

/** Where 0 sits in each script's digits: Arabic, Persian/Urdu, Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam. */
const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];

const asciiDigits = (text: string) =>
  text.replace(/\p{Nd}/gu, (ch) => {
    const code = ch.codePointAt(0)!;
    const zero = ZEROS.find((z) => code >= z && code <= z + 9);
    return zero === undefined ? ch : String(code - zero);
  });

/** Words in their own script. Longer phrases first where one holds another. */
const NATIVE: [RegExp, string][] = [
  // Places
  [/बड़ा इमामबाड़ा|बड़े इमामबाड़े/g, "bara imambara"], [/छोटा इमामबाड़ा|छोटे इमामबाड़े/g, "chhota imambara"],
  [/भूल ?-?भुलैया/g, "bhulbhulaiya"], [/रूमी (?:दरवाज़ा|दरवाजा|दरवाज़े|गेट)/g, "rumi darwaza"],
  [/रेज़?ीडेंसी|रेसीडेंसी/g, "residency"], [/हज़?रतगंज/g, "hazratganj"], [/अमीनाबाद/g, "aminabad"],
  [/चिड़ियाघर|चिड़िया घर/g, "zoo"], [/टुंडे कबाब(?:ी)?/g, "tunday kababi"], [/(?:अयोध्या )?राम मंदिर/g, "ram mandir"],
  [/अयोध्या/g, "ayodhya"], [/देवा शरीफ़?/g, "dewa sharif"], [/अंबेडकर पार्क|आंबेडकर पार्क/g, "ambedkar park"],
  [/जनेश्वर मिश्र(?:ा)? पार्क/g, "janeshwar mishra park"], [/लुलु मॉल/g, "lulu mall"], [/घंटाघर|घंटा घर/g, "clock tower"],
  [/लखनऊ|लखनौ/g, "lucknow"], [/मॉल/g, "malls"],
  // Diet, before the general words
  [/नॉन ?-?वेज|मांसाहारी|मांसाहार|মাংসাশী|अमांसाहारी/g, "non-veg"],
  [/शाकाहारी|शाकाहार|वेज|নিরামিষ|શાકાહારી|சைவ|శాకాహారం|శాకాహార|ಸಸ್ಯಾಹಾರಿ|സസ്യാഹാരം|ਸ਼ਾਕਾਹਾਰੀ|سبزی خور|ନିରାମିଷ/g, "vegetarian"],
  [/जैन/g, "jain"], [/वीगन|विगन/g, "vegan"], [/मांस|गोश्त|मछली|چکن|گوشت/g, "meat"], [/कबाब|کباب|কাবাব/g, "kebab"], [/बिरयानी|بریانی|বিরিয়ানি/g, "biryani"],
  // Length
  [/वीकेंड|वीकएंड/g, "weekend"], [/शनिवार और रविवार/g, "saturday and sunday"], [/सुबह से शाम/g, "one full day"],
  [/आधा दिन|आधे दिन/g, "half day"], [/हफ़्ते|हफ्ते|हफ़्ता|हफ्ता|सप्ताह/g, " week "],
  [/घंटे|घंटा/g, " hours "], [/रातें|रात/g, " nights "],
  [/दिनों|दिन|दिवस|দিন|દિવસ|நாட்கள்|நாள்|రోజులు|రోజు|ದಿನಗಳು|ದಿನ|ദിവസം|ਦਿਨ|دنوں|دن|ଦିନ/g, " days "],
  // Money
  [/हज़ार|हजार|হাজার|હજાર/g, " thousand "], [/लाख|লাখ|લાખ/g, " lakh "], [/रुपये|रुपए|रूपये|रुपया|टাকা|টাকা|રૂપિયા|ரூபாய்|రూపాయలు|روپے/g, " rupees "], [/बजट|বাজেট|બજેટ/g, "budget"], [/रोज़|रोज़ाना|हर दिन/g, "per day"],
  // Company
  [/परिवार|बच्चों|बच्चे|माता ?-?पिता|मम्मी ?-?पापा|बुज़ुर्गों|बुजुर्गों|परिवार|পরিবার|પરિવાર|குடும்ப|కుటుంబ|خاندان/g, "family"],
  [/दोस्तों|दोस्त|বন্ধু|મિત્રો|دوست/g, "friends"], [/पत्नी|पति|हनीमून|স্ত্রী|પત્ની|بیوی/g, "couple"], [/अकेले|अकेला|अकेली|একা|એકલા|اکیلے/g, "alone"],
  // What they like
  [/इतिहास|ऐतिहासिक|ইতিহাস|ઇતિહાસ|வரலாறு|చరిత్ర|ಇತಿಹಾಸ|ചരിത്രം|ਇਤਿਹਾਸ|تاریخ|ଇତିହାସ/g, "history"], [/खाना|खाने|খাবার|ખોરાક|உணவு|ఆహారం|کھانا|जेवण/g, "food"],
  [/खरीदारी|ख़रीदारी|शॉपिंग|কেনাকাটা/g, "shopping"], [/चिकनकारी/g, "chikankari"], [/संग्रहालय|म्यूज़ियम/g, "museum"], [/बाग़|बाग|पार्क/g, "park"], [/नदी|गोमती/g, "gomti"], [/शाम/g, "evening"],
  // A refusal said after the thing: "मॉल नहीं"
  [/नहीं|मत|ना जाना/g, " nahi "], [/छोड़ ?कर|छोड़ ?के/g, " chhod ke "],
  // Numbers
  [/एक(?=\s)|এক(?=\s)|એક(?=\s)/g, "1"], [/दो(?=\s)|दोन(?=\s)|দুই|બે(?=\s)|இரண்டு|రెండు|ಎರಡು|രണ്ട്|ਦੋ(?=\s)|دو(?=\s)|ଦୁଇ/g, "2"],
  [/तीन|তিন|ત્રણ|மூன்று|మూడు|ಮೂರು|മൂന്ന്|ਤਿੰਨ|تین|ତିନି/g, "3"], [/चार|চার|ચાર|நான்கு|నాలుగు|ನಾಲ್ಕು|നാല്|ਚਾਰ|چار|ଚାରି/g, "4"],
  [/पाँच|पांच|पाच|পাঁচ|પાંચ|ஐந்து|ఐదు|ಐದು|അഞ്ച്|ਪੰਜ|پانچ|ପାଞ୍ଚ/g, "5"], [/छह|छः|छे(?=\s)/g, "6"], [/सात(?=\s)/g, "7"], [/आठ(?=\s)/g, "8"], [/दस(?=\s)/g, "10"],
];

const ROMAN_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14, fifteen: 15,
  ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chhah: 6, saat: 7, sat: 7, aath: 8, nau: 9, das: 10, dus: 10,
};
// "do" and "sat" are English words too, so a number word only counts beside a unit.
const NUMBER_WORD = new RegExp(`\\b(${Object.keys(ROMAN_NUMBERS).join("|")})(?=(?:\\s+(?:free|full|whole|single|lazy))?[\\s-]*(?:\\(\\d+\\)\\s*)?(?:days?|nights?|weeks?|hours?|thousand|lakh)\\b)`, "g");

/** Hinglish spelled in Latin letters, and common short forms. */
const ROMAN: [RegExp, string][] = [
  [/\b(?:bara|bada|bade) (?:imambara|imambada)\b/g, "bara imambara"], [/\b(?:chota|chhota|chhoti) (?:imambara|imambada)\b/g, "chhota imambara"],
  [/\bbh?[ou]+l\s*-?\s*bh?ul+ai?y+a\b/g, "bhulbhulaiya"], [/\btund[ae]y? kabab?i?s?\b/g, "tunday kababi"], [/\bghanta ?ghar\b/g, "clock tower"],
  [/\bchidiya ?ghar\b/g, "zoo"], [/\ba+dha din\b/g, "half day"], [/\bsubah se (?:shaa?m|raat)\b/g, "one full day"], [/\bshanivar aur ravivar\b/g, "saturday and sunday"],
  [/\bnon ?-?veg(?:etarian)?\b|\bmans(?:a|aa)hari\b/g, "non-veg"], [/\bsha?a?kahari\b/g, "vegetarian"], [/\bgosht\b|\bmaans\b/g, "meat"],
  [/(\d)\s*(?:din|dino|dys?|day)\b/g, "$1 days"], [/\bdin(?:on)?\b/g, "days"], [/(\d)\s*raat(?:ein)?\b/g, "$1 nights"], [/\b(ek|do|teen|cha+r|pa+n?ch) raat\b/g, "$1 nights"],
  [/\bhaf(?:ta|te|tey)\b/g, "week"], [/\bghant[ae]\b/g, "hours"], [/\bha[jz]a+r\b/g, "thousand"], [/\blaa?kh?\b|\blac\b/g, "lakh"], [/\brupa?[iy]?[ay]?[ey]?\b|\brupaye\b|\brupay\b/g, "rupees"],
  [/\broz(?:ana)? (?:ka|ke)?\b/g, "per day"], [/\bdost(?:o|on|on)?\b|\b(?:girls|boys) trip\b/g, "friends"], [/\bbiwi\b|\bpati\b/g, "wife"], [/\bakel[aei]\b/g, "alone"],
  [/\bbac?hch?[eo]n?\b/g, "kids"], [/\bmummy ?-?papa\b|\bmaa ?-?(?:baap|papa)\b|\bgrand(?:parents|mother|father)\b|\btoddler\b|\bbaby\b|\bparivar\b/g, "family"],
  [/\boffice ke kaa?m\b/g, "business"], [/\bkhana\b/g, "food"], [/\bsha+m\b/g, "evening"], [/\bitihaa?s\b/g, "history"],
];

export function normalizeRequest(raw: string): string {
  let text = asciiDigits(raw.normalize("NFC").replace(/[\uFE0F\u20E3]/g, " ")).toLowerCase();
  // Devanagari nukta letters can be typed as one or two characters; make both the same.
  for (const [pattern, word] of NATIVE) text = text.replace(new RegExp(pattern.source.normalize("NFC"), "g"), word);
  for (const [pattern, word] of ROMAN) text = text.replace(pattern, word);
  text = text.replace(NUMBER_WORD, (word) => String(ROMAN_NUMBERS[word]));
  // "gosht nahi khate", "hazratganj chhod ke": put the refusal first, as English does.
  text = text.replace(/([^,.;!?]*?)\s*\b(?:nahi|nahin|mat|chh?od ke|chh?od kar)\b[^,.;!?]*/g, " not $1 ");
  return text.replace(/\s+/g, " ").trim();
}
