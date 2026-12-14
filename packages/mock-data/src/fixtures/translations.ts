import type * as T from "../types";
import type { Db } from "./build";
import { suryodayStories, dainikStories, type StorySeed } from "./content-hi";
import { ledgerStories } from "./content-en";

// Second-language editions of the demo stories: Hindi tenants → English, The Pune Ledger → Hindi.
export type StoryTranslation = Pick<StorySeed, "title" | "subtitle" | "paras" | "quote" | "tags">;

export const storyTranslations: Record<string, StoryTranslation> = {
  // ---------- Suryoday Times (hi → en) ----------
  "ranji-4821": {
    title: "Ranji Trophy: Madhya Pradesh beat Bengal by six wickets at Holkar Stadium",
    subtitle: "Captain's unbeaten 112 eases the chase on the final day; MP now top of the group",
    paras: [
      "Madhya Pradesh beat Bengal by six wickets on the fourth day of their Ranji Trophy match at Indore's Holkar Stadium, chasing down a target of 241 soon after tea.",
      "After two early wickets in the morning session, the captain put on 138 runs with the middle order. On a pitch that offered help to the spinners, he stepped out to attack and struck 14 fours.",
      "The win takes Madhya Pradesh to 19 points and to the top of Group C. Their next match begins in Gwalior on December 18.",
    ],
    quote: "Playing in front of a home crowd is always special. The team showed patience under pressure.",
    tags: ["Cricket", "Ranji Trophy"],
  },
  "indore-metro-phase-2-trial": {
    title: "Indore Metro phase two by March; trial runs begin from Radisson Square to the airport",
    subtitle: "16 stations on the 17-km corridor; ridership estimated at 1.2 lakh passengers a day",
    paras: [
      "Trial runs on the second phase of the Indore Metro, from Radisson Square to Devi Ahilya Bai Holkar Airport, began on Tuesday morning. Officials said the target is to open passenger services by the end of March.",
      "During the trial, the train ran at 40 km per hour. Checks on the signalling and platform screen doors will continue for the next six weeks.",
      "The metro rail corporation said feeder buses and e-rickshaw stands are being set up at all stations to provide last-mile connectivity.",
    ],
    quote: "Services will open to passengers as soon as the safety certification comes through.",
    tags: ["Indore Metro", "Transport"],
  },
  "swachhata-survey-ghar-ghar": {
    title: "Eyeing an eighth straight cleanliness title, civic body begins door-to-door survey",
    subtitle: "600 workers to check waste segregation across 85 wards; citizens asked for feedback on the app",
    paras: [
      "Ahead of the Swachh Survekshan, the Indore Municipal Corporation has begun a door-to-door survey across all 85 wards of the city. Teams are checking whether households hand over wet and dry waste separately.",
      "The municipal commissioner said meetings will be held with residents' associations in colonies where segregation is below 95 per cent. Night-time sweeping has also been extended in market areas.",
      "Citizens can use the Indore 311 app to complain about a missed garbage van or waste dumped in the open. The corporation says complaints are being resolved in four hours on average.",
    ],
    tags: ["Cleanliness", "Municipal Corporation"],
  },
  "sinchai-yojana-bhopal": {
    title: "New irrigation scheme for Bhopal farmers to bring water to 1.2 lakh hectares",
    subtitle: "Pressurised pipe network to carry Narmada water to 214 villages; first phase by 2027",
    paras: [
      "The state cabinet on Wednesday approved a new micro-irrigation project that will bring water to 1.2 lakh hectares of farmland in Bhopal, Sehore and Raisen districts.",
      "The project will lay underground pipelines instead of open canals, cutting water losses. Farmers will get subsidies of up to 55 per cent on sprinkler and drip systems.",
      "According to the water resources department, work on the first phase will be completed before the 2027 rabi season.",
    ],
    tags: ["Farmers", "Irrigation"],
  },
  "sheetkalin-satra-data-suraksha": {
    title: "Parliament's winter session debates digital data protection rules",
    subtitle: "Demand for longer compliance deadlines for small businesses; Opposition presses for independent oversight",
    paras: [
      "Digital personal data protection rules were debated at length in the second week of Parliament's winter session. The government said the rules would be implemented in phases.",
      "Several MPs said small businesses and local media organisations should get more time to make the technical changes. Consumers will have the right to get their data erased from the first phase itself.",
      "Replying to the debate, the minister said an online grievance redressal portal would be launched within the next three months.",
    ],
    tags: ["Parliament", "Data protection"],
  },
  "soybean-bhav-tezi": {
    title: "Soybean prices firm up as mandi arrivals fall, bringing relief to farmers",
    subtitle: "Rates touch ₹5,180 a quintal at Chhawni mandi; demand from processing plants rises",
    paras: [
      "Soybean prices at Indore's Chhawni grain mandi rose by ₹180 on Monday to touch ₹5,180 a quintal. Traders said arrivals were about 30 per cent lower than last week.",
      "Demand has picked up on the back of rising export orders for soymeal from processing plants. Wheat and gram prices remained largely steady.",
      "The mandi committee has advised farmers to dry their produce before bringing it in, so that prices are not cut on account of moisture.",
    ],
    tags: ["Mandi prices", "Soybean"],
  },
  "laghu-film-antarrashtriya-mahotsav": {
    title: "Young Indore filmmaker's short film selected for an international festival",
    subtitle: "The 18-minute film in the Malvi dialect tells the story of a weaver family",
    paras: [
      "A short film by a 26-year-old filmmaker from Indore has been selected for the competition section of an international film festival. The film is entirely in the Malvi dialect.",
      "It follows three generations of a weaver family in Maheshwar, torn between giving up the handloom and keeping a tradition alive. It was shot in just 11 days with local actors.",
      "The filmmaker said the film would be screened free of charge at colleges in the city after the festival.",
    ],
    quote: "We wanted Malwa's dialect, and all its sweetness, to reach the big screen.",
    tags: ["Cinema", "Indore"],
  },
  "sarkari-school-ai-lab": {
    title: "AI labs in government schools: coding classes to begin in 40 Indore schools",
    subtitle: "Two periods a week for Classes 6 to 10; teacher training in January",
    paras: [
      "The district education department is set to open AI and coding labs in 40 government schools in Indore. Each lab will have 20 computers, robotics kits and internet access.",
      "Students will start with block coding, and those in Classes 9 and 10 will learn the basics of Python. The curriculum will be available in both Hindi and English.",
      "The department said rural schools will also be included next session if the first phase goes well.",
    ],
    tags: ["Education", "AI"],
  },
  "mahakal-bhasm-aarti-booking": {
    title: "New online booking system for Bhasma Aarti at Ujjain's Mahakal Lok",
    subtitle: "Slots can now be booked up to 15 days ahead; identity to be matched with Aadhaar at entry",
    paras: [
      "The Shri Mahakaleshwar Temple Management Committee has changed the online booking system for the Bhasma Aarti. Devotees can now book slots up to 15 days in advance.",
      "The committee said identity cards will be checked at the entry gate to stop touts from selling tickets on the black market. There will be a separate queue for the elderly and persons with disabilities.",
      "With crowds growing through the winter, additional bonfires and drinking water have also been arranged on the temple premises.",
    ],
    tags: ["Ujjain", "Mahakal"],
  },
  "rajwada-traffic-diversion": {
    title: "Traffic diversions around Rajwada, routes to stay changed for the next 15 days",
    subtitle: "Vehicles barred from Gorakund to Krishnapura while a heritage walkway is built",
    paras: [
      "The traffic police have put diversions in place around Rajwada for the next 15 days while a heritage walkway is built. Four-wheelers will not be allowed between Gorakund and Krishnapura Chhatri.",
      "Two-wheeler riders have been advised to take Jawahar Marg and MG Road. Goods vehicles serving traders will be exempt between 7 am and 10 am.",
      "The traffic police have put up signboards at 20 locations and deployed 60 personnel.",
    ],
    tags: ["Traffic", "Rajwada"],
  },
  "khelo-india-tairak-swarn": {
    title: "Khelo India Youth Games: Indore swimmer wins two gold medals",
    subtitle: "Equals the national youth record in the 200m freestyle; eyes now on the Asian Junior Championships",
    paras: [
      "A 16-year-old swimmer from Indore won gold in the 200m and 400m freestyle events at the Khelo India Youth Games. In the 200m, she also equalled the national youth record.",
      "She has been training at the Nehru Park swimming pool for the past five years. Her coach said she trains for four hours every day, starting at 5.30 am.",
      "The state sports department has announced a cash incentive of ₹2 lakh for her.",
    ],
    tags: ["Khelo India", "Swimming"],
  },
  "pithampur-nivesh-2000-crore": {
    title: "New investment for Pithampur industrial area: ₹2,000 crore, 5,000 jobs expected",
    subtitle: "Two units to make electric-vehicle components; production from the second quarter of 2027",
    paras: [
      "Two companies that make electric-vehicle components will invest a combined ₹2,000 crore in the Pithampur industrial area. The investment is expected to create about 5,000 direct and indirect jobs.",
      "The industrial development corporation has allotted 85 acres of land for the two units. The companies will also run skill-training programmes with local ITIs.",
      "Industry associations say small engineering units in the region will also benefit from new orders.",
    ],
    tags: ["Investment", "Jobs"],
  },
  "narmada-parikrama-vishram-grih-video": {
    title: "Video: New rest houses coming up along the Narmada Parikrama route",
    subtitle: "Stay and meals for pilgrims at 32 places from Omkareshwar to Amarkantak",
    paras: [
      "Thirty-two new rest houses are being built along the route for devotees undertaking the Narmada Parikrama. Each will have room for 50 people, along with meals and first-aid facilities.",
      "Our correspondent visited a rest house under construction near Omkareshwar. Watch the video to see what the facilities will look like.",
    ],
    tags: ["Narmada", "Tourism"],
  },
  "chappan-dukan-food-festival-photos": {
    title: "In pictures: winter's first food festival at Chappan Dukan",
    subtitle: "Crowds throng stalls of garadu, bhutte ka kees and gulab jamun late into the night",
    paras: [
      "A three-day winter food festival began at Chappan Dukan on Saturday, with 40 stalls serving traditional Malwa dishes.",
      "Take a look at the best pictures from the festival.",
    ],
    tags: ["Chappan Dukan", "Food"],
  },
  "sheetlahar-alert-live": {
    title: "Live: IMD issues cold wave alert for north India",
    subtitle: "Minimum temperatures dip below 4 degrees in Delhi, Punjab and Rajasthan; mercury falls in Madhya Pradesh too",
    paras: [
      "The India Meteorological Department has issued a cold wave warning for several north Indian states for the next three days. We are updating this page as the latest information comes in.",
    ],
    tags: ["Weather", "Cold wave"],
  },
  "ahilya-bai-web-series-maheshwar": {
    title: "Web series on the life of Devi Ahilya Bai to be shot in Maheshwar",
    subtitle: "The eight-episode series will be filmed at the fort and ghats; work for 300 local artists",
    paras: [
      "An eight-episode web series will be made on the life of Devi Ahilya Bai Holkar, the ruler of Malwa. Shooting will begin in January at Maheshwar Fort and the Narmada ghats.",
      "The producers said the series will be released in Marathi as well as Hindi. Parts of the fort will be closed to tourists during the shoot.",
    ],
    tags: ["Web series", "Maheshwar"],
  },
  "upi-mp-teesra-sthan": {
    title: "Madhya Pradesh ranks third in UPI transactions, small towns lead the growth",
    subtitle: "92 crore transactions in the state in November; 48% annual growth in tier-3 cities",
    paras: [
      "Madhya Pradesh recorded 92 crore UPI transactions in November, making it the third-ranked state in the country. The fastest growth was seen in small cities and towns.",
      "Banking experts say the growth has come from the spread of QR codes among vegetable markets and small shopkeepers.",
    ],
    tags: ["UPI", "Digital payments"],
  },
  "sirpur-talab-pravasi-pakshi": {
    title: "Migratory bird count begins at Sirpur lake",
    subtitle: "12 teams of birdwatchers to survey for three days; 112 species were spotted last year",
    paras: [
      "The annual count of migratory birds has begun at Indore's Sirpur lake. Twelve teams from the forest department and birdwatchers will carry out the survey over three days.",
      "Birds of 112 species were recorded here last year, including some that fly in from Siberia.",
    ],
    tags: ["Environment", "Birds"],
  },
  "indore-half-marathon-registration": {
    title: "Indore Half Marathon on Sunday, 12,000 runners register",
    subtitle: "Three categories of 21, 10 and 5 km; traffic to be closed on several routes from 5 am",
    paras: [
      "More than 12,000 runners have registered for Sunday's Indore Half Marathon. The race will start and finish at Nehru Stadium.",
      "The organisers said water and medical aid will be available every two kilometres along the route.",
    ],
    tags: ["Marathon", "Fitness"],
  },
  "gwalior-vyapar-mela-tarikhen": {
    title: "Gwalior Trade Fair dates announced, online vehicle registration this time",
    subtitle: "The fair will run from December 25 to February 15; 50% road tax rebate on vehicles bought there",
    paras: [
      "The Gwalior Trade Fair will be held from December 25 to February 15 this year. Visitors buying vehicles at the fair will get a 50 per cent rebate on road tax.",
      "For the first time, the entire vehicle registration process will be online, sparing buyers long queues at the fair.",
    ],
    tags: ["Gwalior", "Trade fair"],
  },

  // ---------- Dainik News (hi → en) ----------
  "lucknow-gomti-riverfront-cycle-track": {
    title: "9-km cycle track on the Gomti Riverfront opens to the public",
    subtitle: "Open from 5 am to 10 pm; rental cycles at ₹20 an hour",
    paras: [
      "The Lucknow Development Authority opened a 9-km cycle track on the Gomti Riverfront to the public on Sunday. Drinking water and seating have been provided at every kilometre.",
      "The authority has made 200 cycles available on rent, which can be booked through a mobile app.",
      "For safety at night, 180 CCTV cameras have been installed along the entire track.",
    ],
    tags: ["Gomti", "Lucknow"],
  },
  "up-board-pariksha-samay-sarini": {
    title: "UP Board exam timetable released, exams to begin on February 18",
    subtitle: "54 lakh High School and Intermediate candidates; CCTV with voice recorders at all centres",
    paras: [
      "The Board of Secondary Education has released the timetable for the High School and Intermediate examinations. The exams will be held in two shifts from February 18.",
      "According to the board, more than 54 lakh candidates have registered this year. All centres will be monitored online to prevent cheating.",
    ],
    tags: ["UP Board", "Exams"],
  },
  "ekana-stadium-t20-tickets": {
    title: "Ticket sales for the T20 match at Ekana Stadium open today",
    subtitle: "Cheapest ticket at ₹500; 20% discount for students with ID cards",
    paras: [
      "Online sales of tickets for next month's T20 international at Lucknow's Ekana Stadium will open at 12 noon today.",
      "The organisers said one person can buy a maximum of four tickets, and entry will be by digital ticket only.",
    ],
    tags: ["Cricket", "Ekana"],
  },
  "chikankari-niryat-badha": {
    title: "Chikankari exports up 22%, big orders coming in from Europe",
    subtitle: "Online sales rise after GI tag; 2 lakh artisans benefit",
    paras: [
      "Exports of Lucknow's chikankari embroidery have grown by 22 per cent this year, with big orders coming in from Europe and the Gulf.",
      "Artisan groups say the GI tag and online marketplaces have raised the incomes of women artisans.",
    ],
    tags: ["Chikankari", "Exports"],
  },
  "rail-kiraya-vande-bharat-sleeper": {
    title: "Vande Bharat sleeper train completes trials, may run on Lucknow–Delhi route from next year",
    subtitle: "Top speed of 160 km/h; berths for 823 passengers across 16 coaches",
    paras: [
      "The final trial of the Vande Bharat sleeper train has been completed successfully. The Railway Board is considering running it on three routes, including Lucknow–Delhi.",
      "The train has automatic doors, better mattresses and a charging point at every berth.",
    ],
    tags: ["Railways", "Vande Bharat"],
  },
  "lucknow-mahotsav-kalakar": {
    title: "400 folk artists at Lucknow Mahotsav this year, separate pavilion for Awadhi cuisine",
    subtitle: "The festival runs from November 25 to December 5; kavi sammelan and qawwali every evening",
    paras: [
      "Four hundred folk artists from across the country will perform at the Lucknow Mahotsav this year. A separate pavilion has been set up for Awadhi cuisine.",
      "The organising committee said entry to the festival will be free.",
    ],
    tags: ["Lucknow Mahotsav", "Culture"],
  },

  // ---------- The Pune Ledger (en → hi) ----------
  "pune-metro-line-3-hinjewadi-trial": {
    title: "हिंजवडी–शिवाजीनगर मेट्रो लाइन पर ट्रायल रन शुरू, अप्रैल में खुलने की तैयारी",
    subtitle: "23 किलोमीटर लंबा एलिवेटेड कॉरिडोर आईटी पार्क को 35 मिनट में शहर के बीचोंबीच से जोड़ेगा",
    paras: [
      "पुणे की तीसरी मेट्रो लाइन पर, जो हिंजवडी आईटी पार्क को शिवाजीनगर से जोड़ती है, मंगलवार सुबह ट्रायल रन शुरू हो गया। अधिकारियों के अनुसार सुरक्षा आयुक्त की मंज़ूरी मिलने पर यात्री सेवा अप्रैल में शुरू हो जाएगी।",
      "23 किलोमीटर लंबी इस एलिवेटेड लाइन पर 23 स्टेशन हैं और पूरी तरह चालू होने पर इससे रोज़ाना लगभग 2.6 लाख यात्री सफ़र करेंगे। अभी व्यस्त समय में इसी रास्ते पर एक घंटे से ज़्यादा लगता है।",
      "शहर परिवहन उपक्रम की फ़ीडर बसों का समय मेट्रो के हिसाब से तय किया जाएगा और हर स्टेशन पर कैब व ऑटोरिक्शा के लिए अलग ड्रॉप-ऑफ़ बे होंगे।",
    ],
    quote: "यह लाइन खुलने के बाद हिंजवडी तक रोज़ का सफ़र धैर्य की परीक्षा नहीं रहेगा।",
    tags: ["पुणे मेट्रो", "परिवहन"],
  },
  "pmc-water-cut-thursday": {
    title: "पाइपलाइन की मरम्मत के कारण गुरुवार को 14 वार्डों में जलापूर्ति बंद रहेगी",
    subtitle: "कोथरूड, वारजे और कर्वे नगर के रहवासियों को बुधवार को पानी भरकर रखने की सलाह",
    paras: [
      "पुणे महानगरपालिका ने घोषणा की है कि वारजे के पास 1,200 मिमी की रिसती मुख्य पाइपलाइन बदलने के कारण गुरुवार को 14 वार्डों में जलापूर्ति बंद रहेगी।",
      "शुक्रवार सुबह कम दबाव के साथ आपूर्ति फिर शुरू होने की उम्मीद है। ज़रूरत पड़ने पर महानगरपालिका की हेल्पलाइन से टैंकर मँगवाए जा सकते हैं।",
    ],
    tags: ["जलापूर्ति", "पीएमसी"],
  },
  "pune-startups-funding-q3": {
    title: "पुणे के स्टार्टअप्स की बड़ी फ़ंडिंग: तीसरी तिमाही में 4,200 करोड़ रुपए जुटाए, सास और ईवी कंपनियाँ आगे",
    subtitle: "सौदों की संख्या 18% बढ़ी, हालाँकि औसत निवेश राशि घटी",
    paras: [
      "पुणे में मुख्यालय वाले स्टार्टअप्स ने जुलाई से सितंबर के बीच 61 सौदों में लगभग 4,200 करोड़ रुपए जुटाए। यह जानकारी शहर के एक उद्योग संगठन की सोमवार को जारी रिपोर्ट में दी गई है।",
      "जुटाई गई राशि का लगभग आधा हिस्सा सॉफ़्टवेयर-एज़-अ-सर्विस (सास) कंपनियों को मिला, जबकि चाकण की इलेक्ट्रिक वाहन पुर्ज़ा निर्माता कंपनियों में सबसे बड़े एकल निवेश हुए।",
      "निवेशकों का कहना है कि शुरुआती चरण की फ़ंडिंग अच्छी बनी हुई है, लेकिन बाद के चरण के राउंड पूरे होने में अब ज़्यादा समय लग रहा है।",
    ],
    tags: ["स्टार्टअप", "फ़ंडिंग"],
  },
  "maharashtra-ranji-pune-win": {
    title: "एमसीए स्टेडियम में महाराष्ट्र ने सौराष्ट्र को पारी से हराया",
    subtitle: "टर्न लेती पिच पर बाएँ हाथ के स्पिनर ने मैच में 88 रन देकर 10 विकेट लिए",
    paras: [
      "गहुंजे के एमसीए स्टेडियम में महाराष्ट्र ने तीसरे ही दिन सौराष्ट्र को एक पारी और 34 रनों से हरा दिया। बाएँ हाथ के स्पिनर ने दोनों पारियों में पाँच-पाँच विकेट लिए।",
      "इस जीत के साथ महाराष्ट्र एलीट ग्रुप-बी में दूसरे स्थान पर पहुँच गया है, जबकि लीग के दो मैच बाकी हैं।",
    ],
    tags: ["क्रिकेट", "रणजी ट्रॉफी"],
  },
  "spu-admissions-online-portal": {
    title: "विश्वविद्यालय के सभी स्नातकोत्तर प्रवेश अब एक ही ऑनलाइन पोर्टल से",
    subtitle: "छात्र अब मेरिट सूची और फ़ीस भुगतान की जानकारी एक ही जगह देख सकेंगे",
    paras: [
      "सावित्रीबाई फुले पुणे विश्वविद्यालय अगले शैक्षणिक सत्र से सभी स्नातकोत्तर प्रवेश एक ही ऑनलाइन पोर्टल के ज़रिए करेगा। इससे विभागवार अलग-अलग फ़ॉर्म की व्यवस्था ख़त्म हो जाएगी।",
      "विश्वविद्यालय का कहना है कि इस बदलाव से प्रवेश प्रक्रिया लगभग तीन हफ़्ते छोटी होगी और मेरिट सूचियों में ग़लतियाँ कम होंगी।",
    ],
    tags: ["विश्वविद्यालय", "प्रवेश"],
  },
  "sawai-gandharva-festival-lineup": {
    title: "सवाई गंधर्व संगीत महोत्सव में पाँच रातों के कार्यक्रम की घोषणा",
    subtitle: "सीज़न पास की बिक्री इस सप्ताहांत से; छात्रों को 50% छूट",
    paras: [
      "सालाना शास्त्रीय संगीत महोत्सव के आयोजकों ने पाँच रातों के कार्यक्रम की घोषणा की है, जिसमें 22 कलाकार प्रस्तुति देंगे। इनमें चार युवा कलाकार पहली बार इस मंच पर आएँगे।",
      "सीज़न पास शनिवार से ऑनलाइन और शहर के दो काउंटरों पर मिलेंगे।",
    ],
    tags: ["संगीत", "महोत्सव"],
  },
  "pune-aqi-winter-advisory": {
    title: "लाइव: सर्दियों की धुंध छाई, पुणे की हवा 'ख़राब' श्रेणी में",
    subtitle: "डॉक्टरों ने सुबह टहलने वालों को मास्क पहनने की सलाह दी; निर्माण स्थलों पर मलबा ढकने के निर्देश",
    paras: [
      "पुणे के कई इलाक़ों में लगातार तीसरे दिन हवा की गुणवत्ता 'ख़राब' श्रेणी में रही। हम दिन भर के आँकड़े और सलाह यहाँ अपडेट कर रहे हैं।",
    ],
    tags: ["वायु गुणवत्ता", "स्वास्थ्य"],
  },
  "ganeshkhind-flyover-photos": {
    title: "तस्वीरों में: आकार ले रहा गणेशखिंड रोड का नया डबल-डेकर फ़्लाईओवर",
    subtitle: "ऊपरी डेक पर मेट्रो चलेगी और नीचे सड़क यातायात",
    paras: ["विश्वविद्यालय चौक के पास बन रहे डबल-डेकर फ़्लाईओवर के काम की एक झलक। इसे जून तक यातायात के लिए खोले जाने की उम्मीद है।"],
    tags: ["बुनियादी ढाँचा", "तस्वीरें"],
  },
  "chakan-ev-plant-jobs-video": {
    title: "वीडियो: चाकण का वह प्लांट जहाँ हर साल बनेंगी 2 लाख ईवी मोटरें",
    subtitle: "यहाँ 1,800 लोगों को रोज़गार मिलेगा, जिनमें एक-तिहाई महिलाएँ होंगी",
    paras: ["अगले महीने उद्घाटन से पहले हमने चाकण में इलेक्ट्रिक मोटर के नए प्लांट का दौरा किया। पूरा टूर वीडियो में देखिए।"],
    tags: ["ईवी", "रोज़गार"],
  },
  "pune-marathon-route-changes": {
    title: "पुणे मैराथन के रास्तों में बदलाव: धावक और वाहन चालक क्या जानें",
    subtitle: "रविवार सुबह 4 से 11 बजे तक सारसबाग के आसपास की सड़कें बंद रहेंगी",
    paras: ["यातायात पुलिस ने रविवार की मैराथन के लिए डायवर्ज़न जारी कर दिए हैं। यात्रियों के लिए सड़कवार पूरी जानकारी यहाँ पढ़िए।"],
    tags: ["मैराथन"],
  },
  "school-timings-winter": {
    title: "शीतलहर के दौरान स्कूलों का सुबह का समय 30 मिनट आगे बढ़ सकता है",
    subtitle: "शुक्रवार को प्राचार्यों के साथ बैठक के बाद शिक्षा अधिकारी लेंगे फ़ैसला",
    paras: ["न्यूनतम तापमान 9°C से नीचे जाने पर ज़िला शिक्षा कार्यालय प्राथमिक स्कूलों को देर से शुरू करने पर विचार कर रहा है।"],
    tags: ["स्कूल"],
  },
};

// Category names by slug, keyed by the tenant's own language (the catSets in build.ts).
export const categoryTranslations: Record<"hi" | "en", Record<string, string>> = {
  hi: { desh: "India", pradesh: "Madhya Pradesh", shahar: "City", khel: "Sports", vyapar: "Business", manoranjan: "Entertainment", tech: "Tech", dharm: "Religion & Faith" },
  en: { city: "शहर", business: "व्यापार", sports: "खेल", education: "शिक्षा", culture: "संस्कृति", india: "देश", opinion: "विचार", tech: "टेक" },
};

// Fixed strings from build.ts (taglines, polls, live updates, gallery captions), keyed by the original text.
// Keyed by text rather than id so anything an editor has since changed is left alone.
const fixedText: [string, string][] = [
  ["मालवा की सच्ची आवाज़", "The true voice of Malwa"],
  ["लखनऊ से हर सुबह", "Every morning, from Lucknow"],
  ["Pune, every morning", "पुणे, हर सुबह"],
  ["क्या शहर में मेट्रो शुरू होने के बाद आप निजी वाहन का उपयोग कम करेंगे?", "Will you use your own vehicle less once the metro starts running in the city?"],
  ["हाँ, ज़रूर", "Yes, definitely"], ["कुछ हद तक", "To some extent"], ["नहीं", "No"], ["हाँ", "Yes"],
  ["स्वच्छता सर्वेक्षण में इंदौर फिर नंबर वन बनेगा?", "Will Indore top the cleanliness survey again?"],
  ["Will you switch to the metro for your daily commute once Line 3 opens?", "लाइन 3 शुरू होने के बाद क्या आप रोज़ के आने-जाने के लिए मेट्रो अपनाएँगे?"],
  ["Yes, every day", "हाँ, रोज़"], ["A few days a week", "हफ़्ते में कुछ दिन"], ["No", "नहीं"], ["Yes", "हाँ"],
  ["Should schools shift timings during the cold wave?", "क्या शीतलहर के दौरान स्कूलों का समय बदला जाना चाहिए?"],
  ["दिल्ली के सफ़दरजंग में न्यूनतम तापमान 3.8 डिग्री दर्ज किया गया।", "Delhi's Safdarjung records a minimum temperature of 3.8 degrees."],
  ["इंदौर में सुबह 7 बजे पारा 8.2 डिग्री, घना कोहरा रहा।", "Mercury at 8.2 degrees in Indore at 7 am, with dense fog."],
  ["रेलवे ने कोहरे के कारण 22 ट्रेनों के देरी से चलने की सूचना दी।", "Railways say 22 trains are running late because of fog."],
  ["मौसम विभाग: अगले 48 घंटे में तापमान 2-3 डिग्री और गिरेगा।", "IMD: temperatures to drop by another 2-3 degrees over the next 48 hours."],
  ["Shivajinagar AQI reads 212 at 10 am; Hadapsar at 198.", "सुबह 10 बजे शिवाजीनगर का एक्यूआई 212 और हडपसर का 198 रहा।"],
  ["Civic body orders sprinklers at 40 construction sites.", "महानगरपालिका ने 40 निर्माण स्थलों पर स्प्रिंकलर लगाने के आदेश दिए।"],
  ["Doctors at Sassoon hospital report a rise in respiratory cases.", "ससून अस्पताल के डॉक्टरों के अनुसार साँस की बीमारी के मामले बढ़े हैं।"],
  ["IMD expects winds to pick up by Friday, improving air quality.", "मौसम विभाग के अनुसार शुक्रवार तक हवा तेज़ होगी, जिससे वायु गुणवत्ता सुधरेगी।"],
  ...Array.from({ length: 6 }, (_, g): [string, string] => [`फ़ेस्टिवल की झलक ${g + 1}`, `Festival snapshot ${g + 1}`]),
  ...Array.from({ length: 6 }, (_, g): [string, string] => [`Construction progress, view ${g + 1}`, `निर्माण की प्रगति, दृश्य ${g + 1}`]),
];

// Same structure as bodyHtml() in build.ts (not exported there).
function bodyHtml(seed: StoryTranslation) {
  const [first, ...rest] = seed.paras;
  let html = `<p>${first}</p>`;
  if (seed.quote) html += `<blockquote><p>${seed.quote}</p></blockquote>`;
  rest.forEach((p, i) => { html += i === 0 && rest.length > 1 ? `<h2>${seed.title.split(":")[0]!.split(",")[0]}</h2><p>${p}</p>` : `<p>${p}</p>`; });
  return html;
}

// ---------- Lookup tables, built once at module load ----------
const text = new Map<string, string>();
const articleFields = new Map<string, { originalTitle: string; fields: Partial<T.Article> }>();
for (const s of [...suryodayStories, ...dainikStories, ...ledgerStories]) {
  const t = storyTranslations[s.slug];
  if (!t) continue;
  s.tags.forEach((name, i) => { if (t.tags[i] && !text.has(name)) text.set(name, t.tags[i]!); });
  articleFields.set(s.slug, {
    originalTitle: s.title,
    fields: {
      title: t.title, subtitle: t.subtitle, excerpt: t.paras[0]!.slice(0, 180), bodyHtml: bodyHtml(t),
      imageAlt: t.subtitle.slice(0, 90), seoTitle: t.title.slice(0, 68), seoDescription: t.subtitle.slice(0, 155),
    },
  });
}
for (const [from, to] of fixedText) text.set(from, to);
const tr = (s: string) => text.get(s) ?? s;
const locale = { hi: "hi-IN", en: "en-IN" } as const;

/** Returns a new Db with one tenant's reader-facing content in `lang`. Same reference if nothing to do. */
export function translateDb(db: Db, tenantId: string, lang: "hi" | "en"): Db {
  const tenant = db.tenants.find((t) => t.id === tenantId);
  const target = locale[lang];
  if (!tenant || tenant.language === target) return db;
  const cats = categoryTranslations[tenant.language === "hi-IN" ? "hi" : "en"];
  return {
    ...db,
    tenants: db.tenants.map((t) => (t.id === tenantId ? { ...t, tagline: tr(t.tagline) } : t)),
    categories: db.categories.map((c) => (c.tenantId === tenantId && cats[c.slug] ? { ...c, name: cats[c.slug]! } : c)),
    tags: db.tags.map((t) => (t.tenantId === tenantId && text.has(t.name) ? { ...t, name: tr(t.name) } : t)),
    polls: db.polls.map((p) => (p.tenantId === tenantId ? { ...p, question: tr(p.question), options: p.options.map((o) => ({ ...o, label: tr(o.label) })) } : p)),
    articles: db.articles.map((a) => {
      if (a.tenantId !== tenantId) return a;
      const hit = articleFields.get(a.slug);
      // An article whose headline an editor has changed no longer matches our translation.
      if (!hit || hit.originalTitle !== a.title) return a;
      return {
        ...a, ...hit.fields, language: target,
        gallery: a.gallery.map((g) => ({ ...g, caption: tr(g.caption) })),
        liveUpdates: a.liveUpdates.map((u) => ({ ...u, text: tr(u.text) })),
      };
    }),
  };
}
