// Vybere turnaj KUNSTERS, který se právě hraje, pro workflow Live results.
// Vypíše řádky pro $GITHUB_OUTPUT: id=<ČGF id> a categories=<kategorie oddělené mezerou>, nebo nic.
//
//   node scripts/live-tournament.js                 podle dnešního data a času startu (Europe/Prague)
//   node scripts/live-tournament.js --year 2027 --no 1   konkrétní turnaj bez kontroly času
//
// Okno: od startu + 2 h (první flighty dohrají kolem startu + 4 h) do startu + 10 h.
import fs from 'node:fs/promises';

const arg = name => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : null; };
const FROM_MIN = 2 * 60, TO_MIN = 10 * 60;

// Datum (YYYY-MM-DD) a minuty od půlnoci v Praze.
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(arg('now') ? new Date(arg('now')) : new Date()).map(p => [p.type, p.value]));
const today = `${parts.year}-${parts.month}-${parts.day}`, nowMin = +parts.hour * 60 + +parts.minute;

const year = arg('year') ?? parts.year;
const season = JSON.parse(await fs.readFile(`data/seasons/${year}.json`, 'utf8').catch(() => '{"tournaments":[]}'));
const t = arg('no')
  ? season.tournaments.find(x => x.no === Number(arg('no')))
  : season.tournaments.find(x => {
      if (x.date !== today) return false;
      const [h, m] = (x.start ?? '13:00').split(':').map(Number), since = nowMin - (h * 60 + m);
      return since >= FROM_MIN && since <= TO_MIN;
    });
const id = t?.cgfId ?? t?.cgfTournamentId;
const categories = t ? (t.cgfCategories ?? [t.cgfCategory ?? t.categoryId]).filter(Boolean) : [];
if (!t) console.error(`Žádný turnaj právě neběží (${today}, ${parts.hour}:${parts.minute}).`);
else if (!id || !categories.length) console.error(`${year} #${t.no} ${t.name}: chybí cgfId nebo cgfCategory.`);
else {
  console.error(`${year} #${t.no} ${t.name}: ČGF ${id}, kategorie ${categories.join(', ')}`);
  console.log(`id=${id}`);
  console.log(`categories=${categories.join(' ')}`);
}
