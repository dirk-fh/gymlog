// Kalorien: Schätzung aus Mahlzeiten-Beschreibungen und Rezepten, Grundumsatz und Verbrauch beim Sport.
// Alles läuft auf dem Gerät. Werte sind Richtwerte („ca.“), keine exakte Messung.

import { splitIngredient } from './recipes.js';

// ---------- Lebensmittel ----------
// Format: 'stichwort/stichwort|kcal je 100 g|übliche Portion in g|Gewicht pro Stück/Scheibe in g|Flags'
// Statt kcal je 100 g steht bei fertigen Gerichten „P650“ = kcal pro Portion.
// Flags: d = Getränk (zero/light = fast 0 kcal), c = Kaffee/Tee (Milch danach nur ein Schuss),
//        t = trocken/gekocht: Grammangaben bis 160 g gelten als Trockengewicht (Nudeln, Reis …) mit Wert nach dem Komma
const RAW = `
brötchen/semmel/schrippe/weck/weckle/kaiserbrötchen|270|55|55
vollkornbrötchen/körnerbrötchen/dinkelbrötchen|250|60|60
croissant/hörnchen|420|60|60
brezel/breze/brezn/laugenbrezel/laugenstange/laugenbrötchen|280|80|80
toast/toastbrot/toastscheibe|260|50|25
vollkornbrot/roggenbrot/schwarzbrot/pumpernickel/dinkelbrot/körnerbrot/vollkorntoast|220|50|50
brot/mischbrot/graubrot/weißbrot/bauernbrot/baguette/ciabatta/fladenbrot|250|50|45
knäckebrot/knäcke|340|20|10
reiswaffel/reiswaffeln|380|16|8
tortilla|310|60|60
wrap/wraps|P450|1|1
sandwich/belegtes brötchen/belegtes brot|P350|1|1
toast hawaii|P320|1|1
kuchen/rührkuchen/marmorkuchen/streuselkuchen/apfelkuchen/obstkuchen|330|110|110
torte/sahnetorte|330|120|120
käsekuchen|250|130|130
muffin/muffins/cupcake|400|90|90
berliner/krapfen/donut/donuts|380|70|70
keks/kekse/cookie/cookies/plätzchen/butterkeks|480|30|12
zwieback|390|20|10
haferflocken/hafer/oats|370|50|50
müsli|370|60|60
knuspermüsli/granola/crunchy|450|50|50
cornflakes/frühstücksflocken/cerealien|380|35|35
porridge/haferbrei/overnight oats/oatmeal|P320|1|1
butter/kräuterbutter|740|10|10
margarine|720|10|10
marmelade/konfitüre/gelee/aufstrich|250|20|20
honig|310|20|20
nutella/nuss-nougat-creme/schokocreme/nougatcreme|540|20|20
erdnussbutter/erdnussmus/mandelmus/nussmus|600|20|20
frischkäse/philadelphia/kräuterfrischkäse|250|30|30
hummus/humus|250|50|50
avocado/avocados|160|80|160
käse/gouda/emmentaler/cheddar/bergkäse/tilsiter/edamer/butterkäse/appenzeller/leerdammer|370|30|25
mozzarella|250|60|125
feta/schafskäse/hirtenkäse/halloumi|280|50|50
parmesan/grana padano/pecorino|400|10|10
camembert/brie|320|40|40
hüttenkäse/körniger frischkäse/cottage cheese|100|150|200
magerquark/quark/speisequark|80|150|250
skyr|65|150|150
joghurt/naturjoghurt|65|150|150
griechischer joghurt/griechischen joghurt|120|150|150
fruchtjoghurt/jogurt|95|150|150
pudding/grießbrei/milchreis|110|150|150
milch/vollmilch/fettarme milch|64|200|200|d
hafermilch/haferdrink|45|200|200|d
mandelmilch/mandeldrink|20|200|200|d
sojamilch/sojadrink|40|200|200|d
sahne/schlagsahne/sprühsahne|300|30|30
schmand/crème fraîche/creme fraiche/creme fraîche|290|30|30
saure sahne/sauerrahm|115|30|30
ei/eier/frühstücksei/gekochtes ei/gekochte eier/hartgekochtes ei|150|60|60
spiegelei/spiegeleier|200|70|70
rührei/rühreier|160|140|140
omelett/omelette|170|160|160
pfannkuchen/pancakes/pancake/crêpes/crepes/eierkuchen/palatschinken|220|80|80
waffel/waffeln|400|60|60
hähnchen/hühnchen/hähnchenbrust/hühnerbrust/hähnchenbrustfilet/chicken/pute/putenbrust/putenfleisch/geflügel/hühnerfleisch|130|150|150
hähnchenschenkel/hähnchenkeule/chicken wings/hähnchenflügel|220|200|120
chicken nuggets/nuggets/chicken nugget|270|150|18
rind/rindfleisch/steak/rumpsteak/hüftsteak/entrecote/filetsteak|180|200|200
hackfleisch/hack/gehacktes/rinderhack/gemischtes hack|250|125|125
schnitzel/wiener schnitzel/jägerschnitzel/zigeunerschnitzel/paprikaschnitzel|230|180|180
cordon bleu|250|200|200
schweinefleisch/schweinefilet/schwein/geschnetzeltes|150|180|180
kotelett/schweinekotelett/nackensteak/grillfleisch|220|180|180
braten/schweinebraten/rinderbraten/sauerbraten|200|200|200
frikadelle/frikadellen/bulette/buletten/fleischpflanzerl/fleischküchle|250|100|100
bratwurst/würstchen/wiener/wienerle/bockwurst/frankfurter/grillwurst/nürnberger|300|100|100
currywurst|P450|1|1
leberkäse/fleischkäse/leberkäs|300|120|120
salami/mettwurst/chorizo|380|30|8
schinken/kochschinken/putenaufschnitt/aufschnitt/wurst/lyoner/fleischwurst/mortadella|180|30|15
speck/bacon/räucherschinken/serrano/parmaschinken/prosciutto/schinkenspeck|420|30|15
lachs/lachsfilet|200|125|125
räucherlachs/graved lachs|180|50|50
thunfisch|110|80|150
fisch/fischfilet/seelachs/kabeljau/forelle/dorade/zander/pangasius/scholle|90|150|150
fischstäbchen|200|140|28
garnelen/shrimps/scampi/krabben/gambas|80|100|10
tofu/räuchertofu|130|150|150
tempeh|190|100|100
falafel|300|150|25
nudeln/pasta/spaghetti/penne/fusilli/tagliatelle/makkaroni/farfalle/linguine/rigatoni/bandnudeln|150|250|250|t350
reis/basmati/basmatireis/jasminreis/vollkornreis/naturreis|130|200|200|t350
kartoffeln/kartoffel/salzkartoffeln/pellkartoffeln/ofenkartoffel/backkartoffel|75|250|90
süßkartoffel/süßkartoffeln|90|200|200
pommes/pommes frites/fritten/süßkartoffelpommes|290|150|150
bratkartoffeln|150|250|250
kartoffelpüree/püree/kartoffelbrei/stampf/kartoffelstampf|100|250|250
kroketten/rösti/kartoffelpuffer/reibekuchen/reibekuchen|200|150|50
kartoffelsalat|150|200|200
nudelsalat|190|200|200
couscous/bulgur/quinoa/hirse/graupen|120|200|200|t360
gnocchi/schupfnudeln|160|250|250
spätzle/käsespätzle|170|250|250
knödel/klöße/kloß/semmelknödel/kartoffelknödel/serviettenknödel|130|180|90
linsen/kichererbsen/kidneybohnen/weiße bohnen/bohneneintopf/dal/dhal|115|150|150
pizza/tiefkühlpizza/pizza margherita/pizza salami/calzone|P850|1|1
flammkuchen|P700|1|1
quiche|280|200|200
börek/burek/teigtasche|300|150|150
spaghetti bolognese/bolognese/spaghetti bolo/nudeln bolognese/nudeln mit hackfleischsoße|P700|1|1
lasagne|P650|1|1
carbonara/spaghetti carbonara|P800|1|1
nudelauflauf/auflauf/gratin/kartoffelgratin|P600|1|1
mac and cheese/käsenudeln|P650|1|1
risotto|P550|1|1
paella|P600|1|1
burger/hamburger/cheeseburger/veggieburger/big mac/whopper|P550|1|1
döner/döner kebab/kebab/dürüm/yufka|P700|1|1
gyros|240|200|200
gyrosteller/gyros teller|P900|1|1
sushi/maki/nigiri/inside out/california roll|150|300|30
bowl/buddha bowl/poke bowl/poké bowl/poke|P600|1|1
ramen|P550|1|1
pho/phở|P450|1|1
curry/thai curry/grünes curry/rotes curry/chicken curry/gemüsecurry/tikka masala/butter chicken|130|350|350
chili con carne/chili sin carne/chili|120|400|400
gulasch/gulaschsuppe|120|300|300
rouladen/roulade|P450|1|1
eintopf/erbseneintopf/linseneintopf/kartoffelsuppe|90|400|400
suppe/brühe/tomatensuppe/gemüsesuppe/hühnersuppe/nudelsuppe/kürbissuppe/cremesuppe|55|350|350
kaiserschmarrn|P600|1|1
salat/blattsalat/gemischter salat/beilagensalat/grüner salat/rucola/feldsalat/eisbergsalat|20|150|150
caesar salad/caesar salat/hähnchensalat|P450|1|1
dressing/vinaigrette/salatdressing|300|30|30
tomatensoße/tomatensauce/passata/pastasauce|50|150|150
soße/sauce/bratensoße/rahmsoße/sahnesoße|90|80|80
pesto|500|30|30
gemüse/mischgemüse/ofengemüse/pfannengemüse/grillgemüse/wokgemüse|45|200|200
brokkoli/broccoli|35|200|200
blumenkohl|25|200|200
karotte/karotten/möhre/möhren|36|100|80
gurke/gurken/salatgurke|12|100|300
tomate/tomaten/cherrytomaten/kirschtomaten|18|100|80
paprika/paprikaschote|30|150|150
zucchini|20|200|200
spinat/blattspinat|23|150|150
pilze/champignons/pfifferlinge/steinpilze|22|150|150
zwiebel/zwiebeln/röstzwiebeln|40|80|80
mais|90|100|140
erbsen|80|100|100
grüne bohnen/brechbohnen/prinzessbohnen/bohnen|30|150|150
aubergine/auberginen|20|200|250
kürbis/hokkaido/butternut|30|200|200
rotkohl/blaukraut/rotkraut|30|200|200
sauerkraut|20|200|200
spargel|20|250|250
rosenkohl|45|150|150
apfel/äpfel|55|150|150
banane/bananen|95|120|120
birne/birnen|55|160|160
orange/orangen/apfelsine|45|180|180
mandarine/mandarinen/clementine/clementinen|45|70|70
kiwi/kiwis|60|75|75
beeren/heidelbeeren/blaubeeren/himbeeren/erdbeeren/brombeeren/johannisbeeren|40|125|10
trauben/weintrauben|70|125|5
mango|60|150|300
ananas|55|150|150
melone/wassermelone/honigmelone|30|300|300
obst/obstsalat/früchte|55|150|150
trockenobst/datteln/rosinen/trockenfrüchte/feigen|290|30|8
nüsse/nuss/mandeln/walnüsse/cashews/cashewkerne/erdnüsse/haselnüsse/studentenfutter/pistazien/nussmischung|600|30|1
chips/kartoffelchips/tortillachips/nachos|540|50|2
erdnussflips/flips|520|40|2
popcorn|450|30|1
salzstangen/salzbrezeln/cracker|400|30|3
schokolade/schoki/zartbitterschokolade/vollmilchschokolade|540|25|5
schokoriegel/snickers/mars/twix/kitkat/bounty/duplo/kinderriegel/hanuta/knoppers|490|40|40
müsliriegel/energy ball/energieriegel/fruchtriegel|400|35|35
proteinriegel/eiweißriegel|370|50|50
gummibärchen/fruchtgummi/haribo/gummibären/lakritz|340|30|2
eis/eiscreme/speiseeis/vanilleeis/schokoeis/erdbeereis/softeis/eisbecher|200|100|60
wasser/mineralwasser/sprudel/leitungswasser|0|250|250|d
tee/kräutertee/grüner tee/schwarztee/früchtetee/pfefferminztee/ingwertee|1|250|250|dc
kaffee/filterkaffee/espresso/americano/café crema/kaffee schwarz|2|200|200|dc
cappuccino/cappucino|40|200|200|d
latte macchiato/latte/milchkaffee/flat white/café au lait/chai latte|55|300|300|d
kakao/heiße schokolade/trinkschokolade|80|250|250|d
saft/orangensaft/apfelsaft/o-saft/multivitaminsaft/traubensaft|45|200|200|d
schorle/apfelschorle/saftschorle/johannisbeerschorle|25|300|300|d
cola/limo/limonade/fanta/sprite/spezi/eistee/mezzo mix/brause/softdrink|42|330|330|d
energy drink/energydrink/red bull/monster|45|250|250|d
smoothie|55|250|250|d
milchshake/milkshake|110|300|300|d
proteinshake/eiweißshake/protein shake/shake|P130|1|1
bier/pils/helles/weizen/weißbier/hefeweizen/kölsch/altbier/craft beer|43|500|500|d
radler/alster|30|500|500|d
alkoholfreies bier/alkoholfrei/alkoholfreies weizen|25|500|500|d
wein/rotwein/weißwein/rosé/rosewein/glühwein|75|200|200|d
sekt/prosecco/champagner/crémant/secco|80|100|100|d
schnaps/wodka/gin/rum/whisky/whiskey/likör/tequila/jägermeister/ouzo/shot/obstler|230|20|20|d
cocktail/aperol/aperol spritz/hugo/mojito/caipirinha/gin tonic/longdrink/spritz/cuba libre/piña colada|P200|1|1
olivenöl/öl/rapsöl/sonnenblumenöl/kokosöl/bratöl|880|10|10
mayo/mayonnaise/remoulade/aioli|680|20|20
ketchup|110|20|20
senf|90|10|10
zucker/rohrzucker|400|5|4
`;
const FOODS = RAW.trim().split('\n').map(line => {
  const [keys, kcal, portion, piece, flags = ''] = line.split('|');
  const perPortion = kcal.startsWith('P');
  const dry = (flags.match(/t(\d+)/) || [])[1];
  return { keys: keys.split('/').map(s => s.trim()), label: keys.split('/')[0], k100: perPortion ? null : Number(kcal), kp: perPortion ? Number(kcal.slice(1)) : null,
    portion: Number(portion), piece: Number(piece), drink: flags.includes('d'), coffee: flags.includes('c'), dry: dry ? Number(dry) : null };
});

// Einheiten → Gramm (Stück/Scheibe/Becher … nutzen das Stückgewicht des Lebensmittels)
const UNIT_G = { g: 1, gr: 1, gramm: 1, kg: 1000, ml: 1, l: 1000, liter: 1000, cl: 10, dl: 100, el: 12, esslöffel: 12, tl: 5, teelöffel: 5,
  tasse: 200, tassen: 200, glas: 200, gläser: 200, schüssel: 300, schüsseln: 300, schale: 250, teller: 350, handvoll: 30, prise: 0.5, prisen: 0.5, schuss: 20,
  flasche: 500, flaschen: 500, tafel: 100, tafeln: 100, kugel: 60, kugeln: 60, riegel: 40, packung: 200, packungen: 200, pck: 200, päckchen: 200 };
const PIECE_UNITS = new Set(['stück', 'stk', 'scheibe', 'scheiben', 'becher', 'dose', 'dosen', 'stange', 'stangen', 'zehe', 'zehen', 'knolle', 'kopf']);
const PORTION_UNITS = new Set(['portion', 'portionen', 'teller', 'port']);
const WORD_NUM = { ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, halb: 0.5, halbe: 0.5, halben: 0.5, halber: 0.5, anderthalb: 1.5, eineinhalb: 1.5, paar: 2, einige: 3, viertel: 0.25 };
const SIZE = [[/\b(kleine[rsnm]?|klein|mini)\b/, 0.7], [/\b(große[rsnm]?|groß|riesige[rsnm]?|xxl)\b/, 1.4], [/\b(doppelte[rsnm]?|doppelt)\b/, 2]];

const norm = s => String(s).toLowerCase().replace(/[„“"()]/g, ' ').replace(/\s+/g, ' ').trim();
const variants = t => [t, t.replace(/(en|er|n|e|s)$/, ''), t.replace(/n$/, '')];

// Passendstes Lebensmittel zu einem Text finden: ganze Phrase > ganzes Wort > Wortende (Kompositum, z. B. „Vollkorn|brot“) > Wortanfang
function findFood(text) {
  const t = ` ${norm(text)} `;
  const tokens = norm(text).split(/[\s\-]+/).filter(Boolean);
  let best = null;
  for (const f of FOODS) for (const k of f.keys) {
    let score = 0;
    if (k.includes(' ')) { if (t.includes(` ${k} `) || t.includes(` ${k}`)) score = 100 + k.length; }
    else for (const tok of tokens) {
      const vs = variants(tok);
      if (vs.includes(k)) score = Math.max(score, 80 + k.length);
      else if (k.length >= 4 && tok.length > k.length && tok.endsWith(k)) score = Math.max(score, 60 + k.length);
      else if (k.length >= 4 && tok.length > k.length && tok.startsWith(k)) score = Math.max(score, 40 + k.length);
    }
    if (score && (!best || score > best.score)) best = { f, score };
  }
  return best?.f || null;
}

// Menge aus „2 Scheiben …“, „200 g …“, „eine halbe …“, „½ …“
function parseAmount(text) {
  let s = norm(text);
  let n = null, unit = null;
  const frac = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
  const m = s.match(/^(?:ca\.?\s*)?(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾])\s*([a-zäöüß.]+)?\s*/);
  if (m) {
    const raw = m[1];
    n = frac[raw] ?? (raw.includes('/') ? raw.split('/').map(Number).reduce((a, b) => a / b) : parseFloat(raw.replace(',', '.')));
    const u = (m[2] || '').replace(/\.$/, '');
    if (u && (UNIT_G[u] || PIECE_UNITS.has(u) || PORTION_UNITS.has(u))) { unit = u; s = s.slice(m[0].length); }
    else s = s.slice(m[1].length).trim();
  } else {
    const w = s.match(/^(ein(?:e[nmr]?)?|zwei|drei|vier|fünf|sechs|halb(?:e[nr]?)?|anderthalb|eineinhalb|paar|einige|viertel)\s+/);
    if (w) { n = WORD_NUM[w[1]]; s = s.slice(w[0].length); if (/^halb/.test(s)) { n *= 0.5; s = s.replace(/^halbe?[nr]?\s*/, ''); } }
    const u = s.match(/^([a-zäöüß]+)\s+/);
    if (u && (UNIT_G[u[1]] || PIECE_UNITS.has(u[1]) || PORTION_UNITS.has(u[1]))) { unit = u[1]; s = s.slice(u[0].length); }
  }
  return { n, unit, rest: s };
}

// Ein einzelnes Lebensmittel („2 Scheiben Vollkornbrot“) → { name, kcal, grams, food }
function estimateItem(text, prev) {
  const { n, unit, rest } = parseAmount(text);
  const f = findFood(rest || text);
  if (!f) return { text: text.trim(), kcal: null };
  let size = 1; for (const [re, k] of SIZE) if (re.test(norm(text))) size = k;
  let kcal, grams = null;
  if (f.kp != null) {
    const portions = unit && UNIT_G[unit] && !PORTION_UNITS.has(unit) ? 1 : (n || 1);
    kcal = f.kp * portions * size;
  } else {
    if (unit && UNIT_G[unit]) grams = (n ?? 1) * UNIT_G[unit];
    else if (unit && PIECE_UNITS.has(unit)) grams = (n ?? 1) * f.piece;
    else if (unit && PORTION_UNITS.has(unit)) grams = (n ?? 1) * f.portion;
    else if (n != null) grams = n * (f.piece || f.portion);
    else {
      grams = f.portion;
      // Milch, Sahne oder Zucker direkt nach Kaffee/Tee: nur ein Schuss
      if (prev?.coffee && /milch|sahne|drink/.test(f.label)) grams = f.label.includes('sahne') ? 15 : 30;
    }
    grams *= size;
    let k100 = f.k100;
    if (f.dry && unit && /^(g|gr|gramm)$/.test(unit) && grams <= 160) k100 = f.dry; // „125 g Nudeln“ = trocken abgewogen
    if (f.drink && /\b(zero|light|diät|diet|ohne zucker|zuckerfrei)\b/.test(norm(text)) && k100 > 5) k100 = 1;
    kcal = grams * k100 / 100;
  }
  return { text: text.trim(), kcal: Math.round(kcal), grams: grams && Math.round(grams), food: f };
}

// Freitext einer Mahlzeit → { kcal, items, unknown }. opts.recipes = Rezeptsammlung (Titel werden erkannt)
export function estimateMeal(text, opts = {}) {
  const src = String(text || '').trim();
  if (!src) return { kcal: 0, items: [], unknown: [], empty: true };
  const items = [];
  // Ganzer Text ist ein Rezept aus der Sammlung?
  const recipes = (opts.recipes || []).filter(r => r.title && r.kind !== 'pdf');
  const whole = norm(src);
  const rec = recipes.find(r => norm(r.title) === whole) || recipes.filter(r => norm(r.title).length >= 6 && whole.includes(norm(r.title))).sort((a, b) => b.title.length - a.title.length)[0];
  let rest = src;
  if (rec) {
    const est = estimateRecipe(rec);
    if (est.perPortion) { items.push({ text: rec.title, kcal: est.perPortion, recipe: true, sure: est.coverage >= 0.6 }); rest = whole.replace(norm(rec.title), ' '); }
  }
  const parts = rest.split(/\s*(?:,|;|\+|&|\n|\bund\b|\bmit\b|\bdazu\b|\bsowie\b|\bplus\b)\s*/i).map(s => s.trim()).filter(s => s && /[a-zäöüß]/i.test(s));
  let prev = null;
  for (const p of parts) {
    const it = estimateItem(p, prev);
    if (it.kcal != null) { items.push(it); prev = it.food; }
    else if (!/^(etwas|bisschen|viel|wenig|frisch|frischem|frischen|selbstgemacht)$/i.test(p)) items.push(it);
  }
  const known = items.filter(i => i.kcal != null);
  return { kcal: known.reduce((a, i) => a + i.kcal, 0), items, unknown: items.filter(i => i.kcal == null).map(i => i.text), empty: false };
}

// Rezept → kcal pro Portion aus den Zutaten (Mengen + Lebensmittel-Tabelle)
export function estimateRecipe(r) {
  const lines = (r.groups || []).flatMap(g => g.items || []);
  if (!lines.length) return { perPortion: null, coverage: 0 };
  let total = 0, known = 0;
  for (const line of lines) {
    const p = splitIngredient(line);
    const f = findFood(p.name || line);
    if (!f) continue;
    const q = p.qty ? p.qty[p.qty.length - 1] : null;
    const u = String(p.unit || '').toLowerCase().replace(/\.$/, '');
    let kcal;
    if (f.kp != null) kcal = f.kp * (q || 1);
    else {
      let g;
      if (u && UNIT_G[u]) g = (q ?? 1) * UNIT_G[u];
      else if (/^(dose|dosen)$/.test(u)) g = (q ?? 1) * (f.drink ? 330 : 400);
      else if (/^(becher)$/.test(u)) g = (q ?? 1) * 200;
      else if (q != null) g = q * (f.piece || f.portion);
      else g = /salz|pfeffer|gewürz|kräuter/.test(line.toLowerCase()) ? 0 : f.portion * 0.5;
      if (/öl/.test(f.label) && (u === 'el' || u === 'esslöffel')) g = (q ?? 1) * 10;
      kcal = g * f.k100 / 100;
    }
    total += kcal; known++;
  }
  const serv = parseFloat(String(r.servings || '').replace(',', '.').match(/\d+(?:\.\d+)?/)?.[0]) || 2;
  return { perPortion: known ? Math.round(total / serv / 10) * 10 : null, coverage: known / lines.length, servings: serv };
}

// ---------- Verbrauch ----------
// Grundumsatz nach Mifflin-St Jeor. Ohne Angabe zum Geschlecht: Mittelwert beider Formeln.
export function bmr(profile, kg) {
  const h = Number(profile?.height) || 170, age = profile?.birthYear ? new Date().getFullYear() - Number(profile.birthYear) : 35;
  const base = 10 * kg + 6.25 * h - 5 * age;
  return Math.round(base + (profile?.sex === 'm' ? 5 : profile?.sex === 'w' ? -161 : -78));
}
// Alltag ohne Sport (PAL): Sport wird getrennt dazugerechnet
export const PAL = { sitzend: { f: 1.35, label: 'Viel Sitzen', sub: 'Büro, Homeoffice' }, gemischt: { f: 1.55, label: 'Gemischt', sub: 'Stehen, Gehen' }, aktiv: { f: 1.75, label: 'Körperlich', sub: 'Handwerk, Pflege' } };
export const KCAL_GOALS = { abnehmen: { label: 'Abnehmen', delta: -400 }, halten: { label: 'Halten', delta: 0 }, zunehmen: { label: 'Aufbauen', delta: 300 } };

// MET-Werte (Compendium of Physical Activities); kcal = MET × persönlicher Grundumsatz pro Stunde × Stunden
const MACHINE_MET = { laufband: 8, stepper: 9, fahrrad: 6.8, rudergeraet: 7, crosstrainer: 6, seilspringen: 11 };
export const machineMet = id => MACHINE_MET[id] || 6;
// Krafttraining: je dichter (Sätze pro Minute), desto intensiver
export const strengthMet = setsPerMin => setsPerMin >= 0.45 ? 6 : setsPerMin >= 0.25 ? 5 : 3.5;
// Draußen: nach Tempo (ACSM-Formeln für Laufen/Gehen, Tabellenwerte fürs Radfahren/Schwimmen)
export function outdoorMet(act, km, min, gain = 0) {
  if (!min) return 0;
  const v = km ? km * 1000 / min : 0; // m/min
  const grade = km && gain ? Math.min(0.15, gain / (km * 1000)) : 0;
  if (act === 'laufen') return v ? (3.5 + 0.2 * v + 0.9 * v * grade) / 3.5 : 9;
  if (act === 'wandern') return v ? Math.max(3, (3.5 + 0.1 * v + 1.8 * v * grade) / 3.5) : 6;
  if (act === 'radfahren') { const kmh = v * 0.06; return !kmh ? 7 : kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : kmh < 25 ? 10 : kmh < 30 ? 12 : 15.8; }
  if (act === 'schwimmen') return !v ? 7 : v < 30 ? 6 : v < 45 ? 8 : 10;
  return 6;
}
export const metKcal = (met, bmrDay, minutes) => Math.round(met * bmrDay / 24 * minutes / 60);
