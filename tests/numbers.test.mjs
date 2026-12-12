import test from "node:test"; import assert from "node:assert"; import { numbers, unproved } from "../server/numbers.js"; import { locate } from "../server/quote.js";
const is = (t, ...n) => assert.deepEqual([...numbers(t)].sort((a, b) => a - b), n, t);
test("numbers in words and figures", () => {
  is("ثمان وأربعين ساعة", 48); is("quarante-huit heures", 48); is("48 hours", 48); is("quatre-vingt-seize heures", 96); is("soixante-dix jours", 70); is("مائة وعشرين (120) يوما", 120); is("من ستة أشهر إلى ثلاث سنوات وبغرامة تتراوح بين 5.000 و 20.000 درهم", 3, 6, 5000, 20000);
  is("من سنة إلى خمس سنوات وغرامة من مائتين إلى خمسمائة درهم", 5, 200, 500); is("deux cents à cinq mille dirhams", 200, 5000); is("خمسة عشر يوما", 15); is("أربعة عشر أسبوعا", 14); is("fifteen years", 15); is("1,5 %", 1.5); is("2 000 à 20 000 dirhams", 2000, 20000); is("أربعمائة درهم", 400); is("cent vingt jours", 120); is("ستة وتسعون ساعة", 96); is("twenty-four hours", 24); is("خمسة آلاف درهم", 5000); is("أربعاً وعشرين ساعة", 24); is("one year, a month");
});
test("a number from another paragraph is refused", () => {
  const a = { ar: ["يعاقب بالحبس من ستة أشهر إلى ثلاث سنوات وبغرامة تتراوح بين 5.000 و 20.000 درهم:", "يعاقب بالحبس من سنة إلى خمس سنوات وبغرامة تتراوح بين 20.000 و 50.000 درهم:"] };
  assert.deepEqual(unproved("Six mois à trois ans de prison et 5 000 à 20 000 dh (article 316)", [a.ar[0]], "316"), []); assert.deepEqual(unproved("Un à cinq ans de prison", [a.ar[0]], "316"), [5]);
});
test("quotes", () => {
  const a = { ar: ["سن الرشد القانوني 18 سنة شمسية كاملة."], fr: ["L'âge de la majorité légale est fixé à dix-huit années grégoriennes révolues."] };
  assert.equal(locate("l’âge de la majorité légale est fixé à dix-huit années", a)[0].lang, "fr"); assert.equal(locate("سن الرشد القانوني ١٨ سنة", a), null); assert.equal(locate("la majorité est fixée à seize années révolues", a), null);
  const m = locate("سن الرّشد القانوني … شمسية كاملة", a); assert.equal(m.length, 2); assert.equal(a.ar[0].slice(m[0].from, m[0].to), "سن الرشد القانوني");
});
