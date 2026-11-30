// Výpočet KUNSTERS bodů podle pravidel ročníku z data/rules.json (přepis PDF propozic).
// Čisté funkce bez závislostí: pořadí turnaje, body za turnaj a součty sezóny.
//
// rules.tie – pořadí při shodě STB na turnaji i při shodě Kunsters bodů v sezóně:
//   'higherHcp'          – lepší místo má hráč s horším (vyšším) HCP (2017–2018)
//   'kunraticeHigherHcp' – nejdřív trvalé bydliště v Kunraticích, pak horší HCP (2019–2023)
//   'lowerHcp'           – lepší místo má hráč s nižším HCP (2024–)

// Záporné číslo = a má lepší umístění než b; 0 = pravidla shodu nerozhodnou.
const tieCompare = (tie, a, b) => {
  if (tie === 'kunraticeHigherHcp' && !!a.kunratice !== !!b.kunratice) return a.kunratice ? -1 : 1;
  if (a.hcp == null || b.hcp == null || a.hcp === b.hcp) return 0;
  return tie === 'lowerHcp' ? a.hcp - b.hcp : b.hcp - a.hcp;
};

// Seřadí podle klíče sestupně, shodu rozhodne tie-break ročníku.
// Dvojice, které ani tie-break nerozhodne, vrací v ties – jejich pořadí musí potvrdit člověk.
function rank(rules, players, key) {
  const sorted = [...players].sort((a, b) => b[key] - a[key] || tieCompare(rules.tie, a, b));
  const ties = [];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1], b = sorted[i];
    if (a[key] === b[key] && tieCompare(rules.tie, a, b) === 0) ties.push([a.name, b.name]);
  }
  return { sorted, ties };
}

// Počty jamek ze skórkarty importu ČGF (pole holes[].type ze scripts/import-cgf.js).
export function countHoles(holes) {
  const c = { pars: 0, birdies: 0, eagles: 0, albatrosses: 0, holesInOne: 0 };
  for (const h of holes) {
    if (h.type === 'PAR') c.pars++;
    else if (h.type === 'BIRDIE') c.birdies++;
    else if (h.type === 'EAGLE') c.eagles++;
    else if (h.type === 'ALBATROS') c.albatrosses++;
    else if (h.type === 'HOLE IN ONE') c.holesInOne++;
  }
  return c;
}

// Body za jeden výsledek před koeficientem turnaje.
export function resultPoints(rules, { place, stb, pars = 0, birdies = 0, eagles = 0, albatrosses = 0, holesInOne = 0 }) {
  if (albatrosses && rules.albatross == null) throw new Error('Propozice ročníku neznají body za albatros.');
  const penalty = rules.stbPenalties.find(p => stb <= p.max)?.points ?? 0;
  return (rules.placePoints[place - 1] ?? 0) + pars * rules.par + birdies * rules.birdie + eagles * rules.eagle
    + albatrosses * (rules.albatross ?? 0) + holesInOne * rules.holeInOne + penalty;
}

// Pořadí a body členů v jednom turnaji.
// players: [{ name, stb, hcp, kunratice, pars, birdies, eagles, albatrosses, holesInOne }], hcp = HCP před turnajem.
// Vrací kopie hráčů s place, total (před koeficientem) a bonus (po koeficientu, jen když coef ≠ 1).
export function scoreTournament(rules, coef, players) {
  const { sorted, ties } = rank(rules, players, 'stb');
  const results = sorted.map((p, i) => {
    const total = resultPoints(rules, { ...p, place: i + 1 });
    return coef === 1 ? { ...p, place: i + 1, total } : { ...p, place: i + 1, total, bonus: total * coef };
  });
  return { results, ties };
}

// Součty sezóny jednoho hráče.
// results: [{ played, total, bonus }], adjustments: [{ points }] (body rozdělené vítězem 2020–2022).
// best = `counted` nejlepších turnajů (neodehraný turnaj = 0) + kladné úpravy;
// totalAll = všechny turnaje + všechny úpravy.
export function seasonTotals(rules, results, adjustments = []) {
  const values = results.map(r => (r.played ? r.bonus ?? r.total : 0)).sort((a, b) => b - a);
  const bestPicked = values.slice(0, rules.counted);
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  const adj = adjustments.map(a => a.points);
  return { totalAll: sum(values) + sum(adj), best: sum(bestPicked) + sum(adj.filter(p => p > 0)), bestPicked };
}

// Pořadí sezóny podle best; players: [{ name, best, hcp, kunratice }], hcp = HCP po skončení tour.
export function rankSeason(rules, players) {
  const { sorted, ties } = rank(rules, players, 'best');
  return { results: sorted.map((p, i) => ({ ...p, rank: i + 1 })), ties };
}
