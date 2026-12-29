// Every place, screen and prop once, with made-up names. No voices, so it is quick to try:
//   node make.mjs examples/all-options.js --stills          pictures: out/all-options-stills
// Copy the line you like into your own story, then change  hold  to  say  and  caption.
// A crowd, laptop, notice or newspaper stays until its scene ends, so each one has a scene of its own here.
export default {
  brand: {
    name: "YourApp", tagline: "Poora business, ek app", services: "Websites | Apps | Online orders", logo: "", primary: "#1d4fd8", accent: "#ff9f1c",
    storeButton: "YourApp", contact: ["hello@yourapp.com"], commentWord: "DEMO", qr: "https://example.com",
    plan: { title: "Ready in 10 days", note: "Har din update", steps: [{ name: "Plan", note: "Day 1", to: 1, icon: "📝" }, { name: "Design", note: "Day 2-4", to: 4, icon: "🎨" }, { name: "Build", note: "Day 5-9", to: 9, icon: "🛠️" }, { name: "Launch", note: "Day 10", to: 10, icon: "🚀" }] },
  },
  shop: {
    name: "MEENA STORE", doctor: "Dr. Verma", address: "Main Market", line: "FRESH • FAST • LOCAL", sells: "grocery", link: "meena-store.example.com", signColor: "#b3123b", signText: "#ffd84d", awning: ["#e8352e", "#fff3dc"], wall: "#1f8f7a",
    products: [{ name: "Basmati rice", price: "₹120", icon: "🍚" }, { name: "Fresh milk", price: "₹60", icon: "🥛" }, { name: "Apples", price: "₹180", icon: "🍎" }],
  },
  cast: {
    meena: { skin: "#b9774a", hair: "bun", hairColor: "#241722", flowers: true, earrings: true, bindi: true, top: "saree", topColor: "#e8407a", trim: "#ffc93c", inner: "#2456c7", bottom: "skirt", bottomColor: "#e8407a", shoes: "#7a1f3d" },
    guide: { skin: "#c98a55", hair: "side", hairColor: "#2a2130", streak: "#ffd23f", top: "jacket", topColor: "#6a35c9", trim: "#ffd23f", inner: "#ffffff", bottomColor: "#23253f", shoes: "#ffffff" },
    doctor: { skin: "#d9a272", hair: "short", hairColor: "#4a4550", glasses: true, top: "coat", topColor: "#fbfdff", inner: "#9cc8f0", trim: "#1a7a5a", bottomColor: "#3a4256", shoes: "#4a2a18" },
  },
  scenes: [
    { set: "shop", time: "night", camera: "medium", people: [{ who: "meena", x: 0 }], lines: [
      { hold: 2, do: { meena: "shrug" }, mood: { meena: "shock" }, bubbles: ["Order?", "Rate?", "Delivery?"] },
      { hold: 2.5, move: { meena: -0.58 }, focus: "all", do: { meena: "sad" }, mood: { meena: "sad" }, calendar: { pages: ["JAN", "FEB", "MAR", "APR"], x: 0.4, y: 1.72 } },
    ] },
    { set: "shop", time: "day", camera: "medium", focus: "all", people: [{ who: "meena", x: 0 }], lines: [
      { hold: 2, crowd: 4, fx: "coins", big: "ORDERS!", bigColor: "gold", bigY: 1400, do: { meena: "cheer" }, mood: { meena: "happy" } },
    ] },
    { set: "street", time: "night", camera: "phone", people: [{ who: "meena", x: 0.98 }], lines: [
      { hold: 2.5, screen: "chat", chatName: "Supplier", messages: [{ day: "MONDAY", text: "Maal kab aayega?", me: true }, { text: "Kal pakka!" }, { day: "FRIDAY", text: "Kal pakka! 🙏" }], do: { meena: "scratch" }, mood: { meena: "sad" } },
    ] },
    { set: "street", time: "day", camera: "phone", people: [{ who: "guide", x: -1 }, { who: "meena", x: 0.98 }], lines: [
      { hold: 2, screen: "plan", step: 2, do: { guide: "point", meena: "thumb" } },
      { hold: 2, screen: "site", fx: "confetti", do: { guide: "cheer", meena: "cheer" }, mood: { guide: "happy", meena: "happy" } },
      { hold: 2, screen: "order", fx: "money", do: { guide: "thumb", meena: "cheer" }, mood: { guide: "happy", meena: "shock" } },
    ] },
    { set: "studio", time: "night", camera: "phone", captionAt: "bottom", note: "Small print for a fact or a source.", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, panel: { title: "KYA MILEGA?", sub: "Sab ek jagah", rows: [["🛒", "Online orders", "Din raat"], ["💬", "Customer chat", "Turant jawab"], ["📦", "Stock list", "Hamesha sahi"]] }, rows: [[0, 0.1], [1, 0.35], [2, 0.6]], do: { guide: "point", meena: "talk" } },
    ] },
    { set: "office", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, newspaper: { name: "SAMACHAR", place: "Delhi", date: "January 2027", headline: ["CHHOTI DUKAAN,", "BADA KAAM!"], sub: "Meena Store online", note: "" }, do: { guide: "point", meena: "cheer" }, mood: { meena: "happy" } },
    ] },
    { set: "clinic", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "doctor", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 3, laptop: "old", do: { doctor: "scratch", meena: "shrug" }, mood: { doctor: "sad" } },
    ] },
    { set: "clinic", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "doctor", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, laptop: "new", fx: "sparkle", chips: [["FAST", 0.4], ["EASY", 0.6]], do: { doctor: "cheer", meena: "thumb" }, mood: { doctor: "happy" } },
    ] },
    { set: "clinic", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "doctor", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, screen: "booking", rates: [["👨‍⚕️", "Consultation", "₹500"], ["🔁", "Follow-up", "₹300"]], do: { doctor: "thumb", meena: "phone" }, mood: { meena: "happy" } },
    ] },
    { set: "pharmacy", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2, notice: { title: "NOTICE", head: ["STOCK", "CHECK"], sub: "Aaj shaam tak", date: "5 January 2027", stamp: "7 DIN" }, alarm: true, do: { guide: "scratch", meena: "shrug" }, mood: { guide: "shock" } },
    ] },
    { set: "pharmacy", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, laptop: "store", do: { guide: "talk", meena: "cheer" }, mood: { meena: "happy" } },
    ] },
    { set: "pharmacy", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, qr: { x: 0, y: 2.15, z: 0.75, size: 1.14 }, do: { guide: "point", meena: "phone" } },
    ] },
    { set: "pharmacy", time: "day", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 3, screen: "pharmacy", scan: true, do: { guide: "point", meena: "phone" } },
    ] },
    { set: "room", time: "day", camera: "medium", people: [{ who: "guide", x: 0, enter: "left" }], lines: [
      { hold: 2, tag: "GUIDE", do: { guide: "wave" }, mood: { guide: "happy" } },
      { hold: 2.5, comment: true, do: { guide: "point" }, mood: { guide: "happy" } },
    ] },
    { set: "studio", time: "night", camera: "phone", captionAt: "bottom", people: [{ who: "guide", x: -0.9 }, { who: "meena", x: 0.9 }], lines: [
      { hold: 2.5, laptop: "end", do: { guide: "thumb", meena: "wave" }, mood: { guide: "happy", meena: "happy" } },
    ] },
  ],
};
