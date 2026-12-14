// Tiny typed dictionary for the shared UI strings in Hindi and English.
export type Locale = "hi" | "en";

const en = {
  home: "Home", latest: "Latest news", popular: "Most read", trending: "Trending", breaking: "Breaking",
  readMore: "Read more", epaper: "E-paper", video: "Videos", photos: "Photos", live: "Live",
  search: "Search", searchPlaceholder: "Search news…", login: "Sign in", register: "Create account",
  subscribe: "Subscribe", newsletter: "Newsletter", newsletterText: "Morning headlines in your inbox at 7 AM.",
  email: "Email", share: "Share", copyLink: "Copy link", copied: "Link copied", comments: "Comments",
  writeComment: "Write a comment", post: "Post", relatedNews: "Related news", tags: "Tags", by: "By",
  updated: "Updated", published: "Published", minRead: "min read", ad: "AD / विज्ञापन", poll: "Poll",
  vote: "Vote", votes: "votes", weather: "Weather", aqi: "Air quality", cricket: "Cricket", liveTv: "Live TV",
  radio: "Radio", rashifal: "Horoscope", bookmarks: "Bookmarks", profile: "Profile", logout: "Sign out",
  allCategories: "All sections", noResults: "No stories match your search.", todayEdition: "Today's edition",
  readEpaper: "Read e-paper", galleries: "Photo galleries", author: "Author", archive: "Archive",
  footerAbout: "Independent local journalism, published with KhabarCloud.", grievance: "Grievance officer",
  privacy: "Privacy", terms: "Terms", contact: "Contact", about: "About us", language: "Language",
  dashboard: "Dashboard", save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", create: "Create",
  publish: "Publish", draft: "Draft", preview: "Preview", settings: "Settings", status: "Status",
  simulated: "Simulated locally — no backend",
};

export type MessageKey = keyof typeof en;

const hi: Record<MessageKey, string> = {
  home: "होम", latest: "ताज़ा ख़बरें", popular: "सबसे ज़्यादा पढ़ी गईं", trending: "ट्रेंडिंग", breaking: "ब्रेकिंग",
  readMore: "पूरी ख़बर पढ़ें", epaper: "ई-पेपर", video: "वीडियो", photos: "फ़ोटो", live: "लाइव",
  search: "खोजें", searchPlaceholder: "ख़बरें खोजें…", login: "साइन इन", register: "खाता बनाएँ",
  subscribe: "सदस्यता लें", newsletter: "न्यूज़लेटर", newsletterText: "सुबह 7 बजे की सुर्ख़ियाँ सीधे आपके ईमेल में।",
  email: "ईमेल", share: "शेयर करें", copyLink: "लिंक कॉपी करें", copied: "लिंक कॉपी हो गया", comments: "टिप्पणियाँ",
  writeComment: "अपनी टिप्पणी लिखें", post: "भेजें", relatedNews: "संबंधित ख़बरें", tags: "टैग", by: "लेखक",
  updated: "अपडेट", published: "प्रकाशित", minRead: "मिनट पढ़ें", ad: "AD / विज्ञापन", poll: "जनमत",
  vote: "वोट दें", votes: "वोट", weather: "मौसम", aqi: "वायु गुणवत्ता", cricket: "क्रिकेट", liveTv: "लाइव टीवी",
  radio: "रेडियो", rashifal: "राशिफल", bookmarks: "सहेजी गई ख़बरें", profile: "प्रोफ़ाइल", logout: "साइन आउट",
  allCategories: "सभी सेक्शन", noResults: "आपकी खोज से कोई ख़बर नहीं मिली।", todayEdition: "आज का अंक",
  readEpaper: "ई-पेपर पढ़ें", galleries: "फ़ोटो गैलरी", author: "लेखक", archive: "पुरालेख",
  footerAbout: "स्वतंत्र स्थानीय पत्रकारिता, KhabarCloud पर प्रकाशित।", grievance: "शिकायत अधिकारी",
  privacy: "गोपनीयता", terms: "नियम व शर्तें", contact: "संपर्क", about: "हमारे बारे में", language: "भाषा",
  dashboard: "डैशबोर्ड", save: "सहेजें", cancel: "रद्द करें", delete: "हटाएँ", edit: "संपादित करें", create: "बनाएँ",
  publish: "प्रकाशित करें", draft: "ड्राफ़्ट", preview: "पूर्वावलोकन", settings: "सेटिंग्स", status: "स्थिति",
  simulated: "स्थानीय सिमुलेशन — कोई बैकएंड नहीं",
};

export const messages: Record<Locale, Record<MessageKey, string>> = { en, hi };

export const t = (locale: Locale, key: MessageKey) => messages[locale][key];

export const localeFromLanguage = (lang: string): Locale => (lang.startsWith("hi") ? "hi" : "en");

const hiDigits = "०१२३४५६७८९";
export const formatDate = (iso: string, locale: Locale, withTime = false) =>
  new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric", month: "long", year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));

export const toHindiDigits = (s: string | number) => String(s).replace(/[0-9]/g, (d) => hiDigits[Number(d)]!);
