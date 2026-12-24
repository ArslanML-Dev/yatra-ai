// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * The story of every place, in English and Hindi, from the facts in the place
 * data. Each one is recorded in Yatra's voices under public/voice, so it plays
 * at once, at any hour, with no AI quota. After changing a text, run
 * scripts/voice/record.py: a story without a recording falls back to the
 * online narrator.
 */
export const PLACE_STORIES: Record<string, { en: string; hi: string }> = {
  "bara-imambara": {
    en: "Welcome to Bara Imambara. Nawab Asaf-ud-Daula had it built between 1780 and 1784. Its central hall is about 50 metres long and 16 metres wide, and not a single beam holds up the roof. Above it lies the Bhulbhulaiya, a maze of passages that also helps to spread the weight of that huge roof.",
    hi: "बड़ा इमामबाड़ा में आपका स्वागत है। इसे नवाब आसफ़ुद्दौला ने 1780 से 1784 के बीच बनवाया था। इसका बीच का हॉल लगभग 50 मीटर लंबा और 16 मीटर चौड़ा है, और छत को एक भी शहतीर का सहारा नहीं है। इसके ऊपर भूलभुलैया है, गलियारों का ऐसा जाल जो भारी छत का वज़न बाँटने में भी मदद करता है।",
  },
  "rumi-darwaza": {
    en: "This is Rumi Darwaza, an 18 metre gateway of brick and lime mortar. It was built in 1784 under Nawab Asaf-ud-Daula, along with Bara Imambara, and modelled on the Sublime Porte in Istanbul. It once marked the entrance to Old Lucknow.",
    hi: "यह रूमी दरवाज़ा है, ईंट और चूने से बना 18 मीटर ऊँचा द्वार। इसे 1784 में नवाब आसफ़ुद्दौला के समय बड़े इमामबाड़े के साथ बनाया गया था। इसकी बनावट इस्तांबुल के एक मशहूर दरवाज़े से प्रेरित है। कभी यहीं से पुराने लखनऊ में प्रवेश होता था।",
  },
  "chhota-imambara": {
    en: "Chhota Imambara was commissioned in 1838 by Muhammad Ali Shah, Nawab of Awadh, as a hall of congregation and a tomb for himself and his mother. Look up for the gilded dome, then step inside for the Belgian chandeliers and the mirror work.",
    hi: "छोटा इमामबाड़ा 1838 में अवध के नवाब मुहम्मद अली शाह ने बनवाया था। यह मजलिस का हॉल भी है, और उनका और उनकी माँ का मक़बरा भी। बाहर सुनहरा गुंबद देखिए, और अंदर बेल्जियम के झूमर और शीशे का बारीक काम।",
  },
  "british-residency": {
    en: "The Residency was built between 1780 and 1800 for the British Resident at the Nawab's court. From July to November 1857 it was under siege during the uprising against the East India Company. The ruins, with a cemetery of about 2,000 graves, have been kept largely as they were left.",
    hi: "रेज़ीडेंसी 1780 से 1800 के बीच नवाब के दरबार में रहने वाले ब्रिटिश रेज़िडेंट के लिए बनाई गई थी। 1857 के संग्राम में जुलाई से नवंबर तक इसकी घेराबंदी चली। यहाँ के खंडहर, और लगभग 2000 क़ब्रों वाला क़ब्रिस्तान, आज भी लगभग वैसे ही रखे गए हैं।",
  },
  qaiserbagh: {
    en: "Qaiserbagh was a walled garden palace, built by Wajid Ali Shah, the last Nawab of Awadh, around 1848 to 1850. It was meant to feel like paradise. Begum Hazrat Mahal used it as a stronghold in 1857, and the British later pulled down large parts of it. The white Safed Baradari of 1854 still stands.",
    hi: "क़ैसरबाग़ अवध के आख़िरी नवाब वाजिद अली शाह ने लगभग 1848 से 1850 के बीच बनवाया था। यह बाग़ों वाला महल जन्नत जैसा महसूस कराने के लिए बना था। 1857 में बेगम हज़रत महल ने इसे अपना गढ़ बनाया, और बाद में अंग्रेज़ों ने इसका बड़ा हिस्सा गिरा दिया। 1854 की सफ़ेद बारादरी आज भी खड़ी है।",
  },
  "husainabad-clock-tower": {
    en: "Husainabad Clock Tower rises 67 metres and is reported to be the tallest clock tower in India. It was built in 1881 to mark the arrival of Sir George Couper. The architect, Richard Roskell Bayne, mixed Victorian Gothic with Mughal touches. The pendulum is 14 feet long, and the clock face has twelve petals.",
    hi: "हुसैनाबाद घंटाघर 67 मीटर ऊँचा है, और इसे भारत का सबसे ऊँचा घंटाघर बताया जाता है। इसे 1881 में सर जॉर्ज कूपर के आगमन की याद में बनाया गया था। इसकी शैली विक्टोरियन गॉथिक है, जिसमें मुग़ल झलक भी है। इसका पेंडुलम 14 फ़ुट लंबा है, और घड़ी के चेहरे पर बारह पंखुड़ियाँ हैं।",
  },
  "chattar-manzil": {
    en: "Chattar Manzil stands on the bank of the Gomti. Its name comes alive when you look up at the golden dome, shaped like an umbrella. It was a home for the rulers of Awadh and their begums. After 1857 it became a club for the British, and from 1950 it housed the Central Drug Research Institute.",
    hi: "छतर मंज़िल गोमती के किनारे खड़ी है। ऊपर देखिए, सुनहरा गुंबद छतरी जैसा है, और यही इसकी पहचान है। यह अवध के शासकों और उनकी बेगमों का निवास था। 1857 के बाद यह अंग्रेज़ों का क्लब बनी, और 1950 से यहाँ केंद्रीय औषधि अनुसंधान संस्थान रहा।",
  },
  "shah-najaf-imambara": {
    en: "Imambara Shah Najaf has a white dome and stands near the Gomti. Ghazi-ud-din Haidar, the first King of Awadh, built it as his own tomb. It is named after Najaf in Iraq, the burial place of Ali. The king and his wives are buried here.",
    hi: "शाह नजफ़ इमामबाड़ा सफ़ेद गुंबद वाला है, और गोमती के पास है। अवध के पहले बादशाह ग़ाज़ीउद्दीन हैदर ने इसे अपने मक़बरे के रूप में बनवाया था। इसका नाम इराक़ के नजफ़ शहर पर है, जहाँ हज़रत अली दफ़न हैं। बादशाह और उनकी बेगमें यहीं दफ़न हैं।",
  },
  "sikandar-bagh": {
    en: "Sikandar Bagh was a walled summer garden, built by Wajid Ali Shah, the last Nawab of Awadh. In November 1857, during the Siege of Lucknow, British forces stormed it, and around 2,000 sepoys were killed. Today the National Botanical Research Institute is here.",
    hi: "सिकंदर बाग़ अवध के आख़िरी नवाब वाजिद अली शाह का गर्मियों का बाग़ था। नवंबर 1857 में लखनऊ की घेराबंदी के दौरान अंग्रेज़ी फ़ौज ने यहाँ हमला किया, और लगभग 2000 सिपाही मारे गए। आज यहाँ राष्ट्रीय वनस्पति अनुसंधान संस्थान है।",
  },
  "dilkusha-kothi": {
    en: "Dilkusha Kothi was built around 1800 for Nawab Saadat Ali Khan, as a hunting lodge and summer house. It was modelled on Seaton Delaval Hall in England. The siege of 1857 damaged it badly, and today a few towers and outer walls stand in wide lawns.",
    hi: "दिलकुशा कोठी लगभग 1800 में नवाब सआदत अली ख़ान के लिए बनी थी। यह शिकार और गर्मियों में आराम की जगह थी, और इसकी बनावट इंग्लैंड की एक हवेली पर आधारित थी। 1857 की लड़ाई में इसे भारी नुक़सान हुआ। आज खुले मैदान में इसकी कुछ मीनारें और दीवारें बची हैं।",
  },
  "jama-masjid-lucknow": {
    en: "Jama Masjid stands in Husainabad, close to Chhota Imambara. Its construction began in 1839 under Muhammad Ali Shah, the third King of Awadh. After his death, his wife Malika Jahan had it finished. Look for the tall minarets and the richly decorated front.",
    hi: "जामा मस्जिद हुसैनाबाद में, छोटे इमामबाड़े के पास है। इसका निर्माण 1839 में अवध के तीसरे बादशाह मुहम्मद अली शाह ने शुरू कराया था। उनके निधन के बाद उनकी पत्नी मलिका जहाँ ने इसे पूरा कराया। इसकी ऊँची मीनारें और सजावटी सामने का हिस्सा ज़रूर देखिए।",
  },
  "la-martiniere": {
    en: "This grand building is Constantia, home of La Martinière College. Major General Claude Martin designed it, and it was finished after his death in 1800. He left his fortune to found schools in Lucknow, Kolkata and Lyon. The Lucknow college opened in 1845, and Martin is buried inside the building.",
    hi: "यह शानदार इमारत कॉन्स्टेंशिया है, ला मार्टिनियर कॉलेज का घर। इसे मेजर जनरल क्लॉड मार्टिन ने डिज़ाइन किया था, और यह 1800 में उनके निधन के बाद पूरी हुई। उन्होंने अपनी दौलत लखनऊ, कोलकाता और लियोन में स्कूल खोलने के लिए छोड़ी। लखनऊ का कॉलेज 1845 में खुला, और मार्टिन इसी इमारत में दफ़न हैं।",
  },
  "tunday-kababi": {
    en: "Tunday Kababi made the galouti kebab famous, a minced meat kebab so soft that you hardly need to chew. Haji Murad Ali founded the shop in Chowk in 1905. He had only one arm, and that is where the name Tunday comes from.",
    hi: "टुंडे कबाबी ने गलौटी कबाब को मशहूर किया, इतना मुलायम कि चबाने की ज़रूरत ही नहीं पड़ती। हाजी मुराद अली ने चौक में यह दुकान 1905 में शुरू की थी। उनका एक ही हाथ था, और इसी से दुकान का नाम टुंडे पड़ा।",
  },
  "raheems-nihari": {
    en: "Raheem's, near Akbari Gate, is known for one great pair: nihari, a mutton stew cooked slowly, and soft kulcha bread. The eatery is widely said to date from around 1890.",
    hi: "अकबरी गेट के पास रहीम की पहचान एक शानदार जोड़ी से है, धीमी आँच पर पकी निहारी और मुलायम कुलचा। कहा जाता है कि यह दुकान लगभग 1890 से चल रही है।",
  },
  "royal-cafe-hazratganj": {
    en: "Royal Café was founded in 1930 by three Ahuja brothers. It helped to make basket chaat popular, a crisp fried basket filled with chaat. Several outlets in Hazratganj carry the name, so check which one you are going to.",
    hi: "रॉयल कैफ़े की शुरुआत 1930 में तीन आहूजा भाइयों ने की थी। इसने बास्केट चाट को मशहूर किया, यानी चाट से भरी कुरकुरी टोकरी। हज़रतगंज में इस नाम की कई दुकानें हैं, इसलिए जाने से पहले सही जगह देख लीजिए।",
  },
  "chowk-food-street": {
    en: "You are in the food lanes of Chowk, around Akbari Gate, one of the oldest markets in Lucknow. Its street food tradition is said to go back more than 200 years. Bara Imambara, Chhota Imambara and Rumi Darwaza are all close by.",
    hi: "आप चौक की खाने वाली गलियों में हैं, अकबरी गेट के आसपास। चौक लखनऊ के सबसे पुराने बाज़ारों में से है, और यहाँ के खाने की परंपरा 200 साल से ज़्यादा पुरानी बताई जाती है। बड़ा इमामबाड़ा, छोटा इमामबाड़ा और रूमी दरवाज़ा, तीनों पास ही हैं।",
  },
  "idrees-biryani": {
    en: "Idrees Biryani has no signboard and no menu, only mutton biryani, in a lane near Patanala in Chowk. Mohammad Idrees opened it in 1968, after 25 years of cooking under Haji Abdul Raheem. His grandson Abu Bakr runs it today.",
    hi: "इदरीस बिरयानी पर न कोई बोर्ड है, न मेन्यू, बस मटन बिरयानी है। यह चौक में पाटानाला के पास एक गली में है। मोहम्मद इदरीस ने 25 साल हाजी अब्दुल रहीम के साथ काम करने के बाद इसे 1968 में खोला। आज इसे उनके पोते अबू बकर चलाते हैं।",
  },
  "sharma-ji-ki-chai": {
    en: "Sharma Ji Ki Chai is a tea stall in Lalbagh, started in 1949 by Om Prakash Sharma, who came from Aligarh. His grandsons run it now. Order tea in a clay cup, with a buttered bun and a samosa.",
    hi: "शर्मा जी की चाय लालबाग़ की मशहूर दुकान है। इसे 1949 में अलीगढ़ के ओम प्रकाश शर्मा ने शुरू किया था, और अब उनके पोते चलाते हैं। यहाँ कुल्हड़ वाली चाय, बन मक्खन और समोसा ज़रूर लीजिए।",
  },
  "prakash-kulfi": {
    en: "Prakash Kulfi began in 1956 as a stall in Aminabad Park, started by Prakash Chandra Arora. It is now a shop at Aminabad Chauraha, still run by his family. The kulfi is made with milk simmered slowly, saffron and cardamom.",
    hi: "प्रकाश कुल्फ़ी की शुरुआत 1956 में अमीनाबाद पार्क के एक ठेले से हुई थी, जिसे प्रकाश चंद्र अरोड़ा ने लगाया था। अब यह अमीनाबाद चौराहे पर दुकान है, और उनका परिवार ही इसे चलाता है। कुल्फ़ी धीमी आँच पर पके दूध, केसर और इलायची से बनती है।",
  },
  "dastarkhwan-lalbagh": {
    en: "Dastarkhwan is a long running Awadhi restaurant just off Hazratganj. People come for the mutton korma, the biryani and the sheermal.",
    hi: "दस्तरख़्वान हज़रतगंज के पास एक पुराना अवधी रेस्टोरेंट है। लोग यहाँ मटन क़ोरमा, बिरयानी और शीरमाल के लिए आते हैं।",
  },
  "tanatan-hazratganj": {
    en: "Tanatan is an Awadhi restaurant in Hazratganj. It serves kebabs and kormas, with a few vegetarian Awadhi dishes too.",
    hi: "टनाटन हज़रतगंज का एक अवधी रेस्टोरेंट है। यहाँ कबाब और क़ोरमे मिलते हैं, और कुछ शाकाहारी अवधी व्यंजन भी।",
  },
  "naimat-khana": {
    en: "Naimat Khana describes its cooking as food from the homes of Lucknow. Come here for Awadhi recipes made the home style way.",
    hi: "नैमत ख़ाना अपने खाने को लखनऊ के घरों का खाना कहता है। यहाँ घर जैसे अंदाज़ में बने अवधी व्यंजन मिलते हैं।",
  },
  "indian-coffee-house-hazratganj": {
    en: "The Indian Coffee House on Ashok Marg has been open since 1958, and it is run by a cooperative. Sit down with a filter coffee, a dosa or a cutlet.",
    hi: "अशोक मार्ग का इंडियन कॉफ़ी हाउस 1958 से खुला है, और इसे एक सहकारी संस्था चलाती है। यहाँ बैठकर फ़िल्टर कॉफ़ी, डोसा या कटलेट का मज़ा लीजिए।",
  },
  "rattilal-khasta": {
    en: "Rattilal's is a morning shop. It serves khasta kachori with potato curry, from early morning until the afternoon, so come before lunch.",
    hi: "रत्तीलाल सुबह के नाश्ते की दुकान है। यहाँ ख़स्ता कचौड़ी और आलू की सब्ज़ी सुबह से दोपहर तक मिलती है, इसलिए जल्दी आइए।",
  },
  "madrasi-dosa-chowk": {
    en: "This small shop at Chowk circle serves South Indian food in the middle of the old city: dosa, idli and uttapam.",
    hi: "चौक चौराहे की यह छोटी सी दुकान पुराने शहर के बीच दक्षिण भारतीय खाना परोसती है, यानी डोसा, इडली और उत्तपम।",
  },
  "shukla-chaat-hazratganj": {
    en: "Shukla Chat House is a chaat stall in Hazratganj. Try the basket chaat, the golgappe or the aloo tikki.",
    hi: "शुक्ला चाट हाउस हज़रतगंज में चाट की दुकान है। यहाँ टोकरी चाट, गोलगप्पे और आलू टिक्की आज़माइए।",
  },
  "jain-chaat-hazratganj": {
    en: "Jain Chat Bhandar is a vegetarian chaat counter near Hazratganj, handy for a quick bite between shops.",
    hi: "जैन चाट भंडार हज़रतगंज के पास शाकाहारी चाट की दुकान है। ख़रीदारी के बीच कुछ चटपटा खाने के लिए अच्छी जगह है।",
  },
  "dixit-chaat-chowk": {
    en: "Dixit Chaat House is at Chowk circle, right next to the sweet and kulfi shops of the old city.",
    hi: "दीक्षित चाट हाउस चौक चौराहे पर है, पुराने शहर की मिठाई और कुल्फ़ी की दुकानों के ठीक बग़ल में।",
  },
  "prem-mishthan-chowk": {
    en: "Prem Misthan Bhandar is a traditional sweet shop in Chowk, known for mithai and milk sweets.",
    hi: "प्रेम मिष्ठान भंडार चौक की पारंपरिक मिठाई की दुकान है, जहाँ तरह तरह की मिठाइयाँ और दूध से बनी चीज़ें मिलती हैं।",
  },
  "shree-lassi-chowk": {
    en: "Shree Lassi Corner is a lassi shop in Chowk. It opens late in the morning and stays open until late evening.",
    hi: "श्री लस्सी कॉर्नर चौक में लस्सी की दुकान है। यह दिन चढ़ने पर खुलती है और देर शाम तक खुली रहती है।",
  },
  "moti-mahal-hazratganj": {
    en: "Moti Mahal is a pure vegetarian restaurant and sweet shop on the main road of Hazratganj. It has been here for many years and is a city favourite for a vegetarian meal.",
    hi: "मोती महल हज़रतगंज की मुख्य सड़क पर शुद्ध शाकाहारी रेस्टोरेंट और मिठाई की दुकान है। यह बरसों पुरानी है, और शाकाहारी खाने के लिए शहर की पसंदीदा जगह है।",
  },
  "hotel-charminar-lalbagh": {
    en: "Hotel Charminar, at Lalbagh crossing, is one of the oldest Mughlai eateries in Lucknow. It is known for chicken curry and kebabs.",
    hi: "लालबाग़ चौराहे का होटल चारमीनार लखनऊ के सबसे पुराने मुग़लई खाने की जगहों में से है। यह चिकन करी और कबाब के लिए जाना जाता है।",
  },
  "jahangir-hotel-nishatganj": {
    en: "Jahangir Hotel is a busy Awadhi and Mughlai eatery near Karamat Market in Nishatganj. The dish people name most often is the biryani.",
    hi: "जहाँगीर होटल निशातगंज में करामत मार्केट के पास है। यहाँ अवधी और मुग़लई खाना मिलता है, और लोग सबसे ज़्यादा बिरयानी का नाम लेते हैं।",
  },
  "ram-asrey-chowk": {
    en: "Ram Asrey is a pure vegetarian sweet shop in Chowk, open since the 1800s. Ask for malai gilori, the sweet it is known for.",
    hi: "राम आसरे चौक की शुद्ध शाकाहारी मिठाई की दुकान है, जो उन्नीसवीं सदी से चल रही है। यहाँ की मशहूर मिठाई मलाई गिलौरी ज़रूर चखिए।",
  },
  "netram-aminabad": {
    en: "Netram, in Aminabad, is a pure vegetarian shop. Come for a breakfast of kachori and sabzi, and stay for the sweets.",
    hi: "अमीनाबाद की नेतराम शुद्ध शाकाहारी दुकान है। नाश्ते में कचौड़ी सब्ज़ी खाइए, और फिर मिठाई भी लीजिए।",
  },
  "bajpai-kachori-hazratganj": {
    en: "Bajpai Kachori Bhandar is a pure vegetarian stall in Hazratganj, famous for one thing: khasta kachori.",
    hi: "बाजपेयी कचौड़ी भंडार हज़रतगंज की शुद्ध शाकाहारी दुकान है, जो अपनी ख़स्ता कचौड़ी के लिए मशहूर है।",
  },
  "haldirams-hazratganj": {
    en: "Haldiram's is a pure vegetarian restaurant chain. You will find thalis, chole bhature and chaat here.",
    hi: "हल्दीराम शुद्ध शाकाहारी रेस्टोरेंट है। यहाँ थाली, छोले भटूरे और चाट मिलती है।",
  },
  "sagar-ratna-gomti-nagar": {
    en: "Sagar Ratna is a pure vegetarian South Indian restaurant in Gomti Nagar, for dosa, idli and full meals.",
    hi: "सागर रत्ना गोमती नगर में शुद्ध शाकाहारी दक्षिण भारतीय रेस्टोरेंट है, जहाँ डोसा, इडली और पूरी थाली मिलती है।",
  },
  "chowk-chikankari-market": {
    en: "This market runs for about 500 metres between Gol Darwaza and Akbari Darwaza. It is the main market for chikankari, the hand embroidery of Lucknow, which received its Geographical Indication status in December 2008. Nearly 5,000 small businesses work here.",
    hi: "यह बाज़ार गोल दरवाज़े से अकबरी दरवाज़े तक लगभग 500 मीटर में फैला है। यह लखनऊ की मशहूर चिकनकारी का मुख्य बाज़ार है। दिसंबर 2008 में चिकनकारी को भौगोलिक पहचान का दर्जा मिला। यहाँ लगभग 5000 छोटे कारोबार चलते हैं।",
  },
  "aminabad-market": {
    en: "Aminabad is one of the oldest markets in Lucknow, established in the 1840s. People come for clothes, chikan embroidery, spices and wedding decorations at bargain prices. The park inside the market saw a flag hoisting of the freedom movement in 1928, and later speeches by Gandhi and Nehru.",
    hi: "अमीनाबाद लखनऊ के सबसे पुराने बाज़ारों में से है, जो 1840 के दशक में बसा था। यहाँ कपड़े, चिकन की कढ़ाई, मसाले और शादी का सामान सस्ते में मिलता है। बाज़ार के पार्क में 1928 में आज़ादी की लड़ाई का झंडा फहराया गया था, और बाद में गांधी जी और नेहरू जी ने यहाँ भाषण दिए।",
  },
  "hazratganj-market": {
    en: "Hazratganj is the heart of Lucknow for shops, cafés and cinemas. Nawab Nasir-ud-Din Haidar Shah founded the market in 1827, and in 1842 it was renamed after Nawab Amjad Ali Shah, known as Hazrat. It was rebuilt in a Victorian style after the uprising of 1857.",
    hi: "हज़रतगंज दुकानों, कैफ़े और सिनेमा के लिए लखनऊ का दिल है। नवाब नसीरुद्दीन हैदर शाह ने यह बाज़ार 1827 में बसाया था। 1842 में इसका नाम नवाब अमजद अली शाह पर रखा गया, जिन्हें हज़रत कहा जाता था। 1857 के बाद इसे विक्टोरियन शैली में फिर से बनाया गया।",
  },
  "lulu-mall-lucknow": {
    en: "Lulu Mall opened on the 11th of July 2022 in Sushant Golf City. It stands on nearly 46 acres, with about 19 lakh square feet of built up space.",
    hi: "लुलु मॉल 11 जुलाई 2022 को सुशांत गोल्फ़ सिटी में खुला था। यह लगभग 46 एकड़ में है, और इसका निर्मित क्षेत्र लगभग 19 लाख वर्ग फ़ुट है।",
  },
  "phoenix-palassio": {
    en: "Phoenix Palassio is a mall in Gomti Nagar Extension, spread over about 13 and a half acres. It has shops, places to eat and an INOX multiplex.",
    hi: "फ़ीनिक्स पलासियो गोमती नगर एक्सटेंशन का मॉल है, जो लगभग साढ़े तेरह एकड़ में फैला है। यहाँ दुकानें, खाने की जगहें और आइनॉक्स सिनेमा है।",
  },
  "sahara-ganj-mall": {
    en: "Sahara Ganj Mall is on Shahnajaf Road in Hazratganj, right in the centre of the city. It has brand stores, a food court and a multiplex.",
    hi: "सहारा गंज मॉल शहर के बीच हज़रतगंज में, शाहनजफ़ रोड पर है। यहाँ ब्रांड की दुकानें, फ़ूड कोर्ट और मल्टीप्लेक्स है।",
  },
  "phoenix-united-mall": {
    en: "Phoenix United Mall is on Kanpur Road, near Alambagh. It has shops, a food court and a multiplex.",
    hi: "फ़ीनिक्स यूनाइटेड मॉल कानपुर रोड पर, आलमबाग़ के पास है। यहाँ दुकानें, फ़ूड कोर्ट और मल्टीप्लेक्स है।",
  },
  "wave-mall-lucknow": {
    en: "Wave Mall is in Vibhuti Khand, Gomti Nagar, with a multiplex, a food court and brand stores.",
    hi: "वेव मॉल गोमती नगर के विभूति खंड में है। यहाँ मल्टीप्लेक्स, फ़ूड कोर्ट और ब्रांड की दुकानें हैं।",
  },
  "janeshwar-mishra-park": {
    en: "Janeshwar Mishra Park covers 376 acres of Gomti Nagar. It opened on the 5th of August 2014. There are three artificial lakes, boating, and tracks for cycling and jogging, so give yourself plenty of time.",
    hi: "जनेश्वर मिश्र पार्क गोमती नगर में 376 एकड़ में फैला है। यह 5 अगस्त 2014 को खुला था। यहाँ तीन कृत्रिम झीलें हैं, नाव की सैर है, और साइकिल चलाने और दौड़ने के रास्ते हैं। आराम से समय निकालकर आइए।",
  },
  "ambedkar-memorial-park": {
    en: "This 108 acre memorial honours Dr. B. R. Ambedkar. It is built entirely of red sandstone from Rajasthan, and is known for its rows of great stone elephants. The foundation was laid in 1995, and the park opened to the public on the 14th of April 2008.",
    hi: "108 एकड़ का यह स्मारक डॉक्टर भीमराव आंबेडकर के सम्मान में बना है। यह पूरा राजस्थान के लाल बलुआ पत्थर से बना है, और पत्थर के विशाल हाथी इसकी पहचान हैं। इसकी नींव 1995 में रखी गई, और यह 14 अप्रैल 2008 को जनता के लिए खुला।",
  },
  "begum-hazrat-mahal-park": {
    en: "This park was laid out in 1867 as Victoria Park. On Independence Day, the 15th of August 1962, it was renamed after Begum Hazrat Mahal, who led the resistance from Qaiserbagh in the uprising of 1857.",
    hi: "यह पार्क 1867 में विक्टोरिया पार्क के नाम से बना था। 15 अगस्त 1962 को, स्वतंत्रता दिवस पर, इसका नाम बेगम हज़रत महल पर रखा गया, जिन्होंने 1857 में क़ैसरबाग़ से अंग्रेज़ों के ख़िलाफ़ लड़ाई का नेतृत्व किया था।",
  },
  "lohia-park": {
    en: "Dr. Ram Manohar Lohia Park is in Vipin Khand, Gomti Nagar. It has lawns, fountains and walking paths, good for a quiet stroll.",
    hi: "डॉक्टर राम मनोहर लोहिया पार्क गोमती नगर के विपिन खंड में है। यहाँ हरे मैदान, फव्वारे और टहलने के रास्ते हैं।",
  },
  "ekana-stadium": {
    en: "Ekana Cricket Stadium opened in 2017 in Gomti Nagar Extension, on a 71 acre site. In 2018 it was renamed in honour of the former Prime Minister, Atal Bihari Vajpayee.",
    hi: "इकाना क्रिकेट स्टेडियम 2017 में गोमती नगर एक्सटेंशन में खुला था, और 71 एकड़ में बना है। 2018 में इसका नाम पूर्व प्रधानमंत्री अटल बिहारी वाजपेयी के सम्मान में रखा गया।",
  },
  "state-museum-lucknow": {
    en: "The State Museum is inside the zoo grounds at Banarasi Bagh. Its collection goes back to a museum founded in 1863, and it moved to this building in the 1960s. Inside you will find sculpture, coins, paintings and natural history.",
    hi: "राज्य संग्रहालय बनारसी बाग़ में, चिड़ियाघर के अंदर है। इसके संग्रह की शुरुआत 1863 के एक संग्रहालय से हुई थी, और 1960 के दशक में यह इस इमारत में आया। यहाँ मूर्तियाँ, सिक्के, चित्र और प्राकृतिक इतिहास की दीर्घाएँ हैं।",
  },
  "lucknow-zoo": {
    en: "Lucknow Zoo was founded in 1921 to mark a visit by the Prince of Wales. It covers about 72 acres of Banarasi Bagh, in the heart of the city. In 2015 it was renamed after Nawab Wajid Ali Shah.",
    hi: "लखनऊ चिड़ियाघर 1921 में प्रिंस ऑफ़ वेल्स के आगमन की याद में बना था। यह शहर के बीच बनारसी बाग़ में लगभग 72 एकड़ में फैला है। 2015 में इसका नाम नवाब वाजिद अली शाह पर रखा गया।",
  },
  "ccs-international-airport": {
    en: "This is Lucknow's international airport, at Amausi, about 14 kilometres from the city centre. It is named after former Prime Minister Chaudhary Charan Singh. Terminal 3 opened on the 10th of March 2024.",
    hi: "यह लखनऊ का अंतरराष्ट्रीय हवाई अड्डा है, जो अमौसी में, शहर के केंद्र से लगभग 14 किलोमीटर दूर है। इसका नाम पूर्व प्रधानमंत्री चौधरी चरण सिंह पर है। टर्मिनल 3 की शुरुआत 10 मार्च 2024 को हुई।",
  },
  "charbagh-railway-station": {
    en: "Charbagh is the main railway station of Lucknow, and the busiest. The architect J. H. Horniman gave it domes and minarets to echo the monuments of the Nawabs. The building was completed in 1923 and formally inaugurated in 1926.",
    hi: "चारबाग़ लखनऊ का मुख्य और सबसे व्यस्त रेलवे स्टेशन है। वास्तुकार जे एच हॉर्नीमैन ने इसे गुंबद और मीनारें दीं, ताकि यह नवाबी इमारतों की याद दिलाए। इमारत 1923 में पूरी हुई, और 1926 में इसका औपचारिक उद्घाटन हुआ।",
  },
  "gomti-riverfront-park": {
    en: "Gomti Riverfront Park is a promenade of about 2 kilometres along the river, opened in October 2016. Walk, jog or cycle beside the water, and look out for the amphitheatre.",
    hi: "गोमती रिवरफ़्रंट पार्क नदी के किनारे लगभग 2 किलोमीटर लंबा है, और अक्टूबर 2016 में खुला था। यहाँ पानी के साथ साथ टहलिए, दौड़िए या साइकिल चलाइए।",
  },
  "marine-drive-lucknow": {
    en: "Marine Drive is a road along the Gomti in Civil Lines. People come here in the evening for a drive, a walk and the view across the river.",
    hi: "मरीन ड्राइव सिविल लाइंस में गोमती के किनारे की सड़क है। लोग यहाँ शाम को घूमने, टहलने और नदी का नज़ारा देखने आते हैं।",
  },
  "ram-mandir-ayodhya": {
    en: "This is Ram Mandir in Ayodhya, the temple of Ram Lalla. It was consecrated on 22 January 2024. The building is carved stone in the Nagara style, stands on 366 columns, and has no iron or steel in its structure.",
    hi: "यह अयोध्या का राम मंदिर है, रामलला का मंदिर। इसकी प्राण प्रतिष्ठा 22 जनवरी 2024 को हुई थी। नक्काशीदार पत्थर की यह इमारत नागर शैली में बनी है। इसमें 366 स्तंभ हैं, और ढाँचे में लोहा या स्टील नहीं है।",
  },
  "hanuman-garhi-ayodhya": {
    en: "Hanuman Garhi stands on a small hill in the old part of Ayodhya. There are 76 steps to the main temple. In 1855 the Nawab of Awadh granted land revenue towards building it.",
    hi: "हनुमान गढ़ी अयोध्या के पुराने हिस्से में एक छोटी पहाड़ी पर है। मुख्य मंदिर तक 76 सीढ़ियाँ हैं। 1855 में अवध के नवाब ने इसे बनाने के लिए ज़मीन का लगान दिया था।",
  },
  "bahu-begum-maqbara": {
    en: "This is the tomb of Bahu Begum, chief consort of Nawab Shuja-ud-Daula. She died in 1816, and the work went on for decades after her. The dome rises about 42 metres. Faizabad was the capital of Awadh before Lucknow.",
    hi: "यह बहू बेगम का मक़बरा है। वे नवाब शुजाउद्दौला की मुख्य बेगम थीं। उनका निधन 1816 में हुआ, और इमारत का काम उसके बाद भी कई दशक चला। गुंबद लगभग 42 मीटर ऊँचा है। लखनऊ से पहले फ़ैज़ाबाद ही अवध की राजधानी था।",
  },
  "bithoor-brahmavart-ghat": {
    en: "Brahmavart Ghat is the holiest ghat of Bithoor, an old town on the Ganga, 25 kilometres north of Kanpur. Nana Sahib, a leader of 1857, had his headquarters here. Tradition says Lav and Kush were born in Valmiki's ashram nearby.",
    hi: "ब्रह्मावर्त घाट बिठूर का सबसे पवित्र घाट है। बिठूर गंगा के किनारे एक पुराना क़स्बा है, कानपुर से 25 किलोमीटर उत्तर में। 1857 के नेता नाना साहब का मुख्यालय यहीं था। मान्यता है कि लव और कुश का जन्म पास ही वाल्मीकि आश्रम में हुआ था।",
  },
  "kanpur-memorial-church": {
    en: "Kanpur Memorial Church was built in the 1870s to remember the British soldiers who died in the siege of 1857. Walter Granville designed it in bright red brick, in the Lombardic Gothic style. The garden has a marble angel by Carlo Marochetti.",
    hi: "कानपुर मेमोरियल चर्च 1870 के दशक में उन ब्रिटिश सैनिकों की याद में बना, जो 1857 की घेराबंदी में मारे गए थे। वॉल्टर ग्रैनविल ने इसे चटख लाल ईंट में, लोम्बार्डिक गोथिक शैली में बनाया। बगीचे में संगमरमर का एक फ़रिश्ता है।",
  },
  "naimisharanya": {
    en: "Naimisharanya, or Neemsar, is a pilgrim town on the Gomti in Sitapur district. It is held to be the forest where the Puranas were first told to the sages. See the round Chakratirth tank and the Lalita Devi temple.",
    hi: "नैमिषारण्य, यानी नीमसार, सीतापुर ज़िले में गोमती के किनारे एक तीर्थ है। माना जाता है कि पुराण पहली बार इसी वन में ऋषियों को सुनाए गए थे। यहाँ गोल चक्रतीर्थ कुंड और ललिता देवी मंदिर देखिए।",
  },
  "nawabganj-bird-sanctuary": {
    en: "Nawabganj Bird Sanctuary is a lake and wetland on the road from Lucknow to Kanpur. More than 250 kinds of bird have been reported here. It became a sanctuary in 1984 and a Ramsar wetland in 2019. Winter mornings are the best time.",
    hi: "नवाबगंज पक्षी विहार लखनऊ से कानपुर के रास्ते पर एक झील है। यहाँ 250 से ज़्यादा तरह के पक्षी देखे गए हैं। यह 1984 में अभयारण्य बना, और 2019 में रामसर स्थल। सर्दियों की सुबह यहाँ आने का सबसे अच्छा समय है।",
  },
  "dewa-sharif": {
    en: "Dewa Sharif is the shrine of the Sufi saint Haji Waris Ali Shah. It is in the small town of Dewa, about 26 kilometres from Lucknow. Cover your head and take your shoes off before you go in.",
    hi: "देवा शरीफ़ सूफ़ी संत हाजी वारिस अली शाह की दरगाह है। यह लखनऊ से लगभग 26 किलोमीटर दूर, देवा क़स्बे में है। अंदर जाने से पहले सिर ढक लीजिए और जूते उतार दीजिए।",
  },
  "chandrika-devi-temple": {
    en: "Chandrika Devi Temple stands on the bank of the Gomti at Bakshi Ka Talab. It is dedicated to Durga and has nine idols of the goddess. She is said to have appeared in the hollow of an old neem tree.",
    hi: "चंद्रिका देवी मंदिर बख्शी का तालाब में गोमती के किनारे है। यह दुर्गा का मंदिर है, और यहाँ देवी की नौ प्रतिमाएँ हैं। कहा जाता है कि देवी एक पुराने नीम के पेड़ के खोखल में प्रकट हुई थीं।",
  },
};
