/** Techniques: what your hands have really learned. At 25, 42, 60 and 76 in a skill you pick one of five ways to be good at it, and nobody gets them all. */
import { SI, SK, SKILLS, type Skill } from './defs.ts';
import { S, type Person } from './world.ts';
export interface Tech { id: string; s: Skill; /** A second skill, for the ways that join two trades. */ s2?: Skill; n: string; d: string; fx: Record<string, number>; /** What it lets you do: a key, and what it says. */ r: [string, string] }
/** Where in a skill a choice opens. The last two ways of each skill need 42. */
export const STEPS = [25, 42, 60, 76], PAIR = 30;
const T = (s: Skill, l: [string, string, Record<string, number>][]): Tech[] => l.map(([n, d, fx], i) => ({ id: s + i, s, n, d, fx, r: ['', ''] }));
export const TECHS: Tech[] = [
  ...T('farming', [['Late barley', 'Your fields give a fifth more', { 'make:field': 0.2 }], ['Good shepherd', 'Pens give a third more wool', { 'make:pen': 0.33 }], ['Market garden', 'Food you made sells 15% dearer', { 'sell:food': 0.15 }], ['Steady back', 'Work tires you a quarter less', { tire: 0.25 }], ['Reeve\'s eye', 'Your hired hands earn you 20% more', { hand: 0.2 }]]),
  ...T('crafting', [['Waste nothing', 'What you make takes a quarter less material', { save: 0.25 }], ['Finishing touch', 'Fine pieces come out far more often', { fine: 0.2 }], ['Quick hands', 'You make 15% more in a shift', { make: 0.15 }], ['Maker\'s mark', 'Special orders and contracts pay 20% more', { deal: 0.2 }], ['Good timber eye', 'Building materials cost a fifth less', { mats: 0.2 }]]),
  ...T('commerce', [['Hard bargain', 'Traders keep a third less of the price', { margin: 0.33 }], ['Many doors', 'You can sell twice as much before prices drop', { glut: 0.5 }], ['Word is bond', 'Contracts pay 25% more', { deal: 0.25 }], ['Double books', 'Your businesses and hands earn 12% more', { hand: 0.12, biz: 0.12 }], ['Caravan sense', 'Roads take 15% less time', { road: 0.15 }]]),
  ...T('diplomacy', [['Easy company', 'Friendships grow a quarter faster', { like: 0.25 }], ['Plain dealing', 'Trust grows a quarter faster', { trust: 0.25 }], ['Good speaker', 'Your words weigh 15% more in negotiations', { talk: 0.15 }], ['Warm heart', 'Love grows a quarter faster', { love: 0.25 }], ['Friend at court', 'You gain a quarter more influence', { inf: 0.25 }]]),
  ...T('admin', [['Clear desk', 'Office and hall work pays 20% more', { 'work:hall': 0.2, 'work:letters': 0.2 }], ['Good housekeeping', 'Your household costs 12% less', { keep: 0.12 }], ['Right people', 'Your hired hands earn you 15% more', { hand: 0.15 }], ['Tidy lands', 'Offices bring in 20% more', { off: 0.2 }], ['Long memory', 'Trust grows a fifth faster', { trust: 0.2 }]]),
  ...T('sword', [['Close guard', 'You take a tenth less in a fight', { guard: 0.1 }], ['Quick blade', 'You fight as if a tenth better', { duel: 0.1 }], ['Known face', 'Outlaws leave you alone 40% more often', { amb: 0.4 }], ['Drill sergeant', 'Soldiering pays 20% more', { 'work:arms': 0.2 }], ['Champion', 'You win a quarter more prestige', { fame: 0.25 }]]),
  ...T('riding', [['Light seat', 'Roads take 15% less time', { road: 0.15 }], ['Steady lance', 'You ride in the lists as if a tenth better', { joust: 0.1 }], ['Horse talk', 'Stable work pays 25% more', { 'work:horse': 0.25 }], ['Outrun them', 'Outlaws catch you 40% less', { amb: 0.4 }], ['Long rider', 'The road tires you half as much', { tire: 0.2 }]]),
  ...T('command', [['Loud voice', 'Your soldiers fight 10% better', { battle: 0.1 }], ['Shared bread', 'Your soldiers cost a fifth less', { men: 0.2 }], ['Good example', 'Hired hands earn you 12% more', { hand: 0.12 }], ['Old campaigner', 'Your soldiers fight 12% better', { battle: 0.12 }], ['Feared and liked', 'You gain a fifth more influence', { inf: 0.2 }]]),
  ...T('intrigue', [['Soft shoes', 'Outlaws find you 40% less', { amb: 0.4 }], ['Silver tongue', 'Your words weigh 12% more in negotiations', { talk: 0.12 }], ['Listening', 'You hear of hidden places twice as often', { rumour: 1 }], ['Fence', 'What you made sells 12% dearer', { sell: 0.12 }], ['Whisper network', 'You gain a fifth more influence', { inf: 0.2 }]]),
  ...T('scholarship', [['Method', 'Everything you learn comes 10% faster', { learn: 0.1 }], ['Fair copy', 'Your writing desk gives a quarter more', { 'make:scribe': 0.25, 'work:letters': 0.1 }], ['Free lessons', 'Teachers ask you for a third less', { fee: 0.33 }], ['Broad reading', 'You learn another 12% faster', { learn: 0.12 }], ['Famous pen', 'You gain a fifth more prestige', { fame: 0.2 }]]),
  ...T('medicine', [['Strong brews', 'Herb gardens give a quarter more', { 'make:herbs': 0.25 }], ['Good diagnosis', 'Hard cases are easier to read', { case: 1 }], ['Heal thyself', 'You mend a third faster', { heal: 0.33 }], ['Bedside manner', 'Trust grows a quarter faster', { trust: 0.25 }], ['Named remedy', 'Remedies sell a quarter dearer', { 'sell:remedy': 0.25 }]]),
  ...T('faith', [['Calm hours', 'You mend a fifth faster', { heal: 0.2 }], ['Good shepherding', 'Friendships grow a fifth faster', { like: 0.2 }], ['Pilgrim\'s feet', 'Roads take 12% less time', { road: 0.12 }], ['Well loved', 'You gain a fifth more prestige', { fame: 0.2 }], ['Voice of the Lantern', 'You gain a fifth more influence', { inf: 0.2 }]]),
  { id: 'x_apo', s: 'medicine', s2: 'commerce', n: 'Apothecary', d: 'Remedies sell a third dearer, and garden contracts pay more', fx: { 'sell:remedy': 0.33, deal: 0.1 }, r: ['', ''] },
  { id: 'x_gui', s: 'crafting', s2: 'diplomacy', n: 'Voice of the guild', d: 'Contracts pay a fifth more and trust grows faster', fx: { deal: 0.2, trust: 0.12 }, r: ['', ''] },
  { id: 'x_est', s: 'farming', s2: 'command', n: 'Master of the estate', d: 'Every hired hand earns you a quarter more', fx: { hand: 0.25 }, r: ['', ''] },
  { id: 'x_off', s: 'sword', s2: 'admin', n: 'Decorated officer', d: 'Offices bring in more, and people listen', fx: { off: 0.15, inf: 0.15 }, r: ['', ''] },
  { id: 'x_env', s: 'intrigue', s2: 'riding', n: 'Royal courier', d: 'Roads take 15% less time, and outlaws miss you', fx: { road: 0.15, amb: 0.25 }, r: ['', ''] },
  { id: 'x_abb', s: 'scholarship', s2: 'faith', n: 'Keeper of the old books', d: 'You learn 15% faster', fx: { learn: 0.15 }, r: ['', ''] },
];
/** What each way lets you do that nobody else can. The number beside it is only the small print. */
const RULES: Record<string, [string, string]> = {
  farming3: ['free', 'The first extra round each day costs you no rest'], crafting1: ['save', 'Once a day, a slip while pressing on is forgiven'], commerce2: ['ride', 'A purse can ride three times, and half comes back if you lose'], diplomacy1: ['share', 'A rival always agrees to share, and you keep four fifths'],
  admin0: ['grace', 'A season\'s undertaking may finish one day late'], sword0: ['call', 'A rival comes when you call them out, wherever they are'], riding3: ['away', 'If you run on the road, you always get away'], command2: ['teach', 'You can teach one more apprentice'],
  intrigue2: ['twice', 'You can get in a rival\'s way twice a season'], scholarship0: ['book', 'A lesson counts as half a shift in a season of that trade'], medicine2: ['blood', 'Too tired to press on? You can pay with health'], faith0: ['mercy', 'Your stake comes back if you got at least half way'],
  farming0: ['late', 'Once a season, leave a field standing a day longer: twice the pay, or rain'], farming1: ['milk', 'Your sheep feed you: a free meal a day, and cheese for the bag'], farming2: ['door', 'You can sell food you made at taverns, farms and castles too'], farming4: ['push', 'Ask a hired hand for one long day: coin now, and a cooler face'],
  crafting0: ['scrap', 'Take the offcuts home: free timber or iron, once a day'], crafting2: ['quick', 'Once a day, a shift on your own land takes three hours, not five'], crafting3: ['signed', 'Give people things you made. Your mark is worth more than a purse'], crafting4: ['stand', 'When you build, any two materials can stand in for one you lack'],
  commerce0: ['haggle', 'Haggle at a counter: a quarter off all day, or a tenth on top'], commerce1: ['bulk', 'Find one buyer for everything you made. The price does not fall'], commerce3: ['books', 'Hide a season from the tax man, if you dare. One time in five he looks'], commerce4: ['convoy', 'Travel with the traders: safe roads to every city, town and port'],
  diplomacy0: ['again', 'You can talk to the same person twice a day'], diplomacy2: ['minute', 'In a negotiation, ask for one more minute: two more tries'], diplomacy3: ['letter', 'Write letters. Friends and lovers far away stay warm'], diplomacy4: ['word', 'Spend influence to have somebody great think better of you'],
  admin1: ['belt', 'Choose your table: thin and cheap, or rich and well loved'], admin2: ['send', 'Pay somebody to do a part of your season, twice a season'], admin3: ['levytax', 'Raise a special tax where you rule: coin now, love later'], admin4: ['remind', 'In a negotiation, remind them what they owe you'],
  sword1: ['flurry', 'Once a fight: two quick blows. They cannot be blocked'], sword2: ['name', 'On the road, say your name. Some robbers have heard it'], sword3: ['recruit', 'Once a season, pick three recruits for nothing'], sword4: ['dare', 'Once a fight, dare them: you see exactly what comes next'],
  riding0: ['night', 'You ride until two in the morning before you make camp'], riding1: ['lance', 'Once a joust, a bad aim can be taken back'], riding2: ['colt', 'Break young horses at the stables: good coin, if you stay on'], riding4: ['camp', 'You sleep as well under the stars as in a bed'],
  command0: ['rally', 'Once a battle, call them back: a third of the fallen rise'], command1: ['lendmen', 'Hire your soldiers out once a season'], command3: ['ground', 'Before a battle, you choose the ground'], command4: ['order_', 'Order ordinary people to drop a quarrel'],
  intrigue0: ['slip', 'On the road, slip away into the trees'], intrigue1: ['tone', 'In a negotiation, begin again: all your words are fresh'], intrigue3: ['sellsec', 'Sell a secret without making an enemy'], intrigue4: ['ears', 'Have anybody watched, anywhere, and learn a secret for certain'],
  scholarship1: ['candle', 'Copy pages at home, at any hour of the night'], scholarship2: ['swap', 'Pay teachers with two hours of work, not coin'], scholarship3: ['tutor', 'Teach your children and friends what you know best'], scholarship4: ['pen', 'Once a season, write in praise of somebody, or mock them'],
  medicine0: ['brew', 'Drink a remedy instead of sleeping: half a night, in one cup'], medicine1: ['treat', 'Treat one person a day, for coin and trust'], medicine3: ['sitby', 'Look after somebody for an afternoon. Even a foe softens'], medicine4: ['clinic', 'Give three remedies away, and a town never forgets it'],
  faith1: ['confess', 'People who trust you tell you their secrets'], faith2: ['shelter', 'Sleep free in any chapel'], faith3: ['bless', 'Once a season, bless a town in the open. Old quarrels cool'], faith4: ['oath', 'In a negotiation, swear by the Lantern. It costs you if you fail'],
  x_apo: ['dose', 'Sell one remedy a day in private, at twice the price'], x_gui: ['guild', 'In a negotiation, speak for the whole guild'], x_est: ['anyhand', 'Anybody will work your land, even without trusting you'], x_off: ['two', 'The evening before a battle, you do two things, not one'],
  x_env: ['post', 'You carry letters: every long road pays a crown an hour'], x_abb: ['archive', 'Once a year, look for a true claim in the old books'],
};
for (const t of TECHS) t.r = RULES[t.id];
export const TC = Object.fromEntries(TECHS.map(t => [t.id, t])) as Record<string, Tech>;
export const techs = (p: Person | undefined = S.P[S.me]) => p?.tec ?? [];
/** Does one of your techniques bend this rule? */
export const rule = (k: string) => techs().some(id => TC[id]?.r[0] === k);
/** One, and whatever your techniques add to it. */
export const tk = (k: string) => { let v = 1; for (const id of techs()) v += TC[id]?.fx[k] ?? 0; return v; };
/** The same, for things you would rather have less of. */
export const tless = (k: string) => Math.max(0.35, 2 - tk(k));
const lv = (s: Skill) => S.P[S.me].sk[SI[s]];
export const stepsAt = (s: Skill) => STEPS.filter(v => lv(s) >= v).length;
export const taken = (s: Skill) => techs().filter(i => TC[i]?.s === s && !TC[i].s2).length;
export const openIn = (s: Skill) => Math.max(0, stepsAt(s) - taken(s));
/** What may be picked in a skill now, and what still has to wait. */
export const choices = (s: Skill) => TECHS.filter(t => t.s === s && !t.s2 && !techs().includes(t.id)).map(t => ({ t, no: Number(t.id.at(-1)) > 2 && lv(s) < 42 ? `Needs 42 in ${SK[s].n.toLowerCase()}` : '' }));
export const pairs = () => TECHS.filter(t => t.s2);
export const pairOpen = (t: Tech) => lv(t.s) >= PAIR && lv(t.s2!) >= PAIR && !techs().some(i => TC[i]?.s2);
/** Skills with a choice waiting. */
export const ripe = (): Skill[] => SKILLS.filter(s => openIn(s) > 0);
export const nextStep = (s: Skill) => STEPS.find(v => lv(s) < v);
export function learnTech(id: string): boolean { const t = TC[id], p = S.P[S.me]; if (!t || techs().includes(id) || (t.s2 ? !pairOpen(t) : openIn(t.s) < 1 || !!choices(t.s).find(c => c.t === t)?.no)) return false; (p.tec ??= []).push(id); return true; }
