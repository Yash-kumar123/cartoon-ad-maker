// The smallest story that works. Setup uses it as a test. To see it:  node make.mjs examples/hello.js --draft
export default {
  brand: { name: "YourApp", tagline: "Poora business, ek app", logo: "", primary: "#1d4fd8", accent: "#ff9f1c", storeButton: "YourApp", contact: [], commentWord: "HELLO" },
  shop: { name: "MEENA SWEETS", line: "LADDU • BARFI • JALEBI", sells: "sweets", signColor: "#b3123b", signText: "#ffd84d", awning: ["#e8352e", "#fff3dc"], wall: "#1f8f7a", products: [] },
  cast: {
    meena: { skin: "#b9774a", hair: "bun", hairColor: "#241722", flowers: true, earrings: true, bindi: true, top: "saree", topColor: "#e8407a", trim: "#ffc93c", inner: "#2456c7", bottom: "skirt", bottomColor: "#e8407a", shoes: "#7a1f3d" },
  },
  voices: { meena: "hf_alpha" }, // works without internet
  scenes: [
    { set: "shop", time: "day", camera: "medium", people: [{ who: "meena", x: 0 }], lines: [
      { who: "meena", say: "नमस्ते! सब तैयार है।", caption: "Namaste! *Sab taiyaar hai*", do: { meena: "wave" }, mood: { meena: "happy" } },
    ] },
  ],
};
