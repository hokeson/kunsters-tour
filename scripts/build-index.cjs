// Sestavi prehled turnaju pro web: <dir>/index.json
const fs=require('fs');const path=require('path');
const dir=process.argv[2]||'data/imports';
// Turnaj sezóny KUNSTERS, ke kterému import patří (rok + číslo), aby web ukazoval počet hráčů KUNSTERS, ne všech účastníků ČGF.
const season={};for(const f of fs.readdirSync('data/seasons').filter(f=>/^\d{4}\.json$/.test(f))){const s=JSON.parse(fs.readFileSync(path.join('data/seasons',f),'utf8'));for(const t of s.tournaments||[]){const id=t.cgfId??t.cgfTournamentId;if(id)season[String(id)]={year:s.year,no:t.no};}}
const files=fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f));
const tournaments=files.map(f=>{const d=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  const w=[...d.players].sort((a,b)=>(a.rank??999)-(b.rank??999))[0];
  return {tournamentId:d.tournamentId,...season[String(d.tournamentId)],categoryId:d.categoryId,name:d.tournament?.name,date:d.tournament?.date,venue:d.tournament?.venue,format:d.tournament?.format,players:d.players.length,winner:w?.name,winnerScore:w?.officialScore??w?.stbTotal};});
fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify({generatedAt:new Date().toISOString(),tournaments},null,1));
console.log('index.json:',tournaments.length,'turnaju');
