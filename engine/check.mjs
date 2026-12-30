// The choices a story can use, and a check that explains mistakes in plain words. Used by make.mjs.
export const OK = { set: ["shop", "street", "office", "room", "clinic", "studio", "pharmacy"], time: ["day", "night"], camera: ["wide", "medium", "close", "face", "phone"],
  screen: ["home", "products", "golive", "live", "order", "end", "chat", "plan", "site", "booking", "pharmacy"], laptop: ["old", "new", "end", "blank", "store"], fx: ["confetti", "coins", "money", "rocket", "sparkle"], bigColor: ["red", "gold", "green", "purple"],
  action: ["idle", "talk", "wave", "hips", "cheer", "point", "thumb", "shrug", "scratch", "phone", "sad"], mood: ["smile", "happy", "sad", "shock", "angry"] };

// exists(file) says whether a file is there. Every problem is { scene, line, text }; scene and line count from 0 and are empty when they do not apply.
export function check(story, exists = () => true) {
  const bad = [], warn = []; let scene, line;
  const no = (text) => bad.push({ scene, line, text }), one = (k, v) => v !== undefined && !OK[k].includes(v) && no(`${k} "${v}" is not available. Use one of: ${OK[k].join(", ")}`);
  story.scenes.forEach((s, i) => {
    scene = i; line = undefined; ["set", "time", "camera"].forEach((k) => one(k, s[k]));
    (s.people || []).forEach((p) => Object.hasOwn(story.cast || {}, p.who) || no(`person "${p.who}" is not in cast`));
    if (!s.lines?.length) no("needs at least one line");
    (s.lines || []).forEach((l, j) => {
      line = j; ["screen", "laptop", "fx", "bigColor", "camera", "time"].forEach((k) => one(k, l[k])); for (const w of Object.keys({ ...l.move, ...l.do, ...l.mood })) if (!(s.people || []).some((p) => p.who === w)) no(`"${w}" is not in this scene's people`);
      Object.values(l.do || {}).forEach((a) => one("action", a)); Object.values(l.mood || {}).forEach((a) => one("mood", a));
      if (!l.say && !l.audio && !l.hold) no('needs "say", "audio" or "hold"');
      if (l.audio && !exists(l.audio)) no(`audio file not found: ${l.audio}`);
      if (l.screen === "plan" && !story.brand.plan?.steps?.length) no("the plan on the phone needs brand.plan with steps");
      if (l.panel && !l.panel.rows?.length) no("the list needs at least one point (rows)"); if (l.newspaper && !l.newspaper.headline?.length) no("the newspaper needs a headline"); if (l.notice && !l.notice.head?.length) no("the notice needs a heading (head)"); if (l.calendar && !l.calendar.pages?.length) no("the calendar needs pages");
      if (l.say && !l.audio && !/[\u0900-\u097F]/.test(l.say)) warn.push({ scene, line, text: '"say" is not in हिंदी letters, so the voice may mispronounce it.' });
    });
  });
  scene = line = undefined; if (!story.scenes.length) no("The story needs at least one scene");
  if (story.brand.logo && !exists(story.brand.logo)) no(`brand.logo not found: ${story.brand.logo}`);
  if (!story.brand.qr && story.scenes.some((s) => s.lines?.some((l) => l.qr || l.scan))) no('brand.qr is missing: add the address your QR code should open, e.g. qr: "https://your-shop.com"');
  return { bad, warn };
}
export const where = ({ scene, line }) => (scene === undefined ? "" : `Scene ${scene + 1}${line === undefined ? "" : `, line ${line + 1}`}: `);
