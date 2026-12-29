// ============================================================
//  EDIT ONLY THIS FILE.   Then run:   npm run make
//  The full list of options is in README.md
//
//  say      = what the voice speaks. Hindi words in हिंदी, English words in English.
//  caption  = what shows on screen. Put *stars* around yellow words.
// ============================================================

export default {
  // ---------- 1. YOUR BRAND (used on the phone and end card) ----------
  brand: {
    name: "YourApp",
    tagline: "Poora business, ek app",
    logo: "",                       // e.g. "assets/logo.png" (empty = name as text)
    primary: "#1d4fd8",             // buttons
    accent: "#ff9f1c",              // highlights
    storeButton: "YourApp",         // "Play Store pe ..." button. "" hides it
    contact: ["hello@yourapp.com", "98XXXXXXXX"],
    commentWord: "STORE",           // "Comment karo STORE"
  },

  // ---------- 2. THE SHOP ----------
  shop: {
    name: "MEENA SWEETS",
    line: "LADDU • BARFI • JALEBI",
    sells: "sweets",                // sweets | clothes | toys | grocery | crockery | gadgets
    link: "meena-sweets.yourapp.com", // store link shown on the phone
    signColor: "#b3123b",
    signText: "#ffd84d",
    awning: ["#e8352e", "#fff3dc"],
    wall: "#1f8f7a",
    products: [                     // shown on the phone screen (up to 3)
      { name: "Besan laddu", price: "₹250", icon: "🟡" },
      { name: "Kaju barfi",  price: "₹480", icon: "🔷" },
      { name: "Jalebi",      price: "₹180", icon: "🥨" },
    ],
  },

  // ---------- 3. THE PEOPLE ----------
  // hair: curly short side bun long beanie cap bald topi turban
  // top:  shirt kurta saree hoodie jacket overalls vest
  // pattern: none check dots stripes zigzag     bottom: pants skirt
  cast: {
    guide: {
      skin: "#c98a55", hair: "side", hairColor: "#2a2130", streak: "#ffd23f",
      top: "jacket", topColor: "#6a35c9", trim: "#ffd23f", inner: "#ffffff",
      bottom: "pants", bottomColor: "#23253f", shoes: "#ffffff",
    },
    meena: {
      skin: "#b9774a", hair: "bun", hairColor: "#241722", flowers: true,
      top: "saree", topColor: "#e8407a", trim: "#ffc93c", inner: "#2456c7",
      bottom: "skirt", bottomColor: "#e8407a", shoes: "#7a1f3d",
      earrings: true, bindi: true,
    },
    customer: {
      skin: "#d79c68", hair: "curly", hairColor: "#33221c", glasses: true,
      top: "shirt", topColor: "#2fa7df", pattern: "check", trim: "#ffffff",
      bottom: "pants", bottomColor: "#e9dfc8", shoes: "#8a4b22", stubble: true,
    },
  },

  // ---------- 4. VOICES ----------
  // hi-IN-MadhurNeural = man     hi-IN-SwaraNeural = woman     (more in README.md)
  voices: { guide: "hi-IN-MadhurNeural", meena: "hi-IN-SwaraNeural", customer: "hi-IN-MadhurNeural" },
  voicePitch: { guide: 6, customer: -12 },
  voiceSpeed: 1.16,
  music: 0.5,                       // 0 = no music, 1 = loud

  // ---------- 5. THE STORY ----------
  scenes: [
    {
      set: "shop", time: "night", camera: "medium",
      people: [{ who: "guide", x: 0 }],
      lines: [
        { who: "guide", say: "दुकान पर इतनी भीड़, और ऑनलाइन ऑर्डर ज़ीरो?",
          caption: "Dukaan pe itni bheed, aur online order *ZERO?*",
          do: { guide: "shrug" }, mood: { guide: "shock" }, bubbles: ["Order?", "Rate kya hai?", "Delivery?"] },
      ],
    },
    {
      set: "shop", time: "night", camera: "wide",
      people: [{ who: "meena", x: 0 }],
      lines: [
        { who: "guide", say: "ये हैं मीना दीदी।", caption: "Ye hain *Meena didi*",
          do: { meena: "wave" }, mood: { meena: "happy" }, tag: "MEENA DIDI" },
        { who: "guide", say: "इनके लड्डू पूरे शहर में मशहूर हैं।", caption: "Inke laddu poore shehar mein *mashhoor* hain",
          do: { meena: "hips" }, mood: { meena: "happy" } },
      ],
    },
    {
      set: "shop", time: "night", camera: "close",
      people: [{ who: "meena", x: 0 }],
      lines: [
        { who: "meena", say: "पर ऑनलाइन दुकान? बहुत मुश्किल है भैया!", caption: "Par online dukaan? Bahut *mushkil* hai bhaiya!",
          do: { meena: "scratch" }, mood: { meena: "sad" }, big: "MUSHKIL?", bigColor: "red" },
      ],
    },
    {
      set: "street", time: "night", camera: "phone",
      people: [{ who: "meena", x: 0.95 }, { who: "guide", x: -1.0 }],
      lines: [
        { who: "guide", say: "दीदी, बस ये ऐप खोलो।", caption: "Didi, bas ye *app kholo*",
          screen: "home", do: { guide: "point", meena: "idle" } },
        { who: "guide", say: "सामान की फोटो और रेट डालो।", caption: "Saamaan ki photo aur *rate daalo*",
          screen: "products", do: { meena: "point", guide: "hips" } },
        { who: "guide", say: "और दबाओ, गो लाइव!", caption: "Aur dabao, *GO LIVE!*",
          screen: "golive", do: { meena: "point", guide: "cheer" }, mood: { guide: "happy" } },
      ],
    },
    {
      set: "street", time: "day", camera: "phone",
      people: [{ who: "meena", x: 0.95 }, { who: "guide", x: -1.0 }],
      lines: [
        { who: "guide", say: "लो जी, दुकान ऑनलाइन हो गई!", caption: "Lo ji, dukaan *online* ho gayi!",
          screen: "live", fx: "confetti", do: { meena: "cheer", guide: "cheer" }, mood: { meena: "happy", guide: "happy" } },
        { who: "guide", say: "और तभी, पहला ऑर्डर आ गया!", caption: "Aur tabhi, *pehla order* aa gaya!",
          screen: "order", do: { meena: "cheer", guide: "thumb" }, mood: { meena: "shock", guide: "happy" } },
      ],
    },
    {
      set: "shop", time: "day", camera: "medium",
      people: [{ who: "meena", x: -0.42 }, { who: "customer", x: 0.45 }],
      lines: [
        { who: "guide", say: "मेहनत भी आपकी, और कमाई भी आपकी!", caption: "Mehnat bhi aapki, aur *kamaai* bhi aapki!",
          fx: "coins", big: "KAMAAI", bigColor: "gold", do: { meena: "cheer", customer: "thumb" }, mood: { meena: "happy", customer: "happy" } },
      ],
    },
    {
      set: "shop", time: "day", camera: "medium",
      people: [{ who: "guide", x: 0 }],
      lines: [
        { who: "guide", say: "कमेंट में लिखो, स्टोर। मैं सारे स्टेप भेज दूँगा।", caption: "Comment mein likho *STORE* main saare step bhej doonga",
          comment: true, do: { guide: "talk" }, mood: { guide: "happy" } },
      ],
    },
    {
      set: "street", time: "day", camera: "phone",
      people: [{ who: "meena", x: 0.95 }, { who: "guide", x: -1.0 }],
      lines: [
        { hold: 3, screen: "end", do: { meena: "wave", guide: "thumb" }, mood: { meena: "happy", guide: "happy" } },
      ],
    },
  ],
};
