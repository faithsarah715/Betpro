(async function () {
  'use strict';

  const icons = {
    home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5z"/><path d="M9 21v-7h6v7"/></svg>',
    sports:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m8 4 3 4-1 4-5 1M16 4l-3 4 1 4 5 1M7 19l3-3h4l3 3"/></svg>',
    live:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8.5 8.5a5 5 0 0 0 0 7M5 5a10 10 0 0 0 0 14M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
    history:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
    wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M16 10h5v4h-5a2 2 0 0 1 0-4Z"/></svg>',
    user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
    support:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-.9.8-1.7 1.3-1.7 2.2"/><path d="M12 16.8h.01"/></svg>',
    menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    transaction:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m7 7 3-3 3 3M10 4v12M17 17l-3 3-3-3M14 20V8"/></svg>',
    affiliate:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    kyc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 0 0 1.946-.806 3.42 3.42 0 0 1 4.438 0 3.42 3.42 0 0 0 1.946.806 3.42 3.42 0 0 1 3.138 3.138 3.42 3.42 0 0 0 .806 1.946 3.42 3.42 0 0 1 0 4.438 3.42 3.42 0 0 0-.806 1.946 3.42 3.42 0 0 1-3.138 3.138 3.42 3.42 0 0 0-1.946.806 3.42 3.42 0 0 1-4.438 0 3.42 3.42 0 0 0-1.946-.806 3.42 3.42 0 0 1-3.138-3.138 3.42 3.42 0 0 0-.806-1.946 3.42 3.42 0 0 1 0-4.438 3.42 3.42 0 0 0 .806-1.946 3.42 3.42 0 0 1 3.138-3.138z"/></svg>'
  };

  const teamLogos = {
    Arsenal:'images/Arsenal.png',
    Liverpool:'images/liverpool.png',
    'Man United':'images/ManUnited.png',
    Chelsea:'images/Chelsea.png',
    'Man City':'images/clubs/mancity.svg',
    Tottenham:'images/clubs/tottenham.svg',
    Newcastle:'images/clubs/newcastle.svg',
    'Aston Villa':'images/clubs/astonvilla.svg',
    Brighton:'images/clubs/brighton.svg',
    'West Ham':'images/clubs/westham.svg',
    Brentford:'images/clubs/brentford.svg',
    Fulham:'images/clubs/fulham.svg',
    'Crystal Palace':'images/clubs/crystalpalace.svg',
    Everton:'images/clubs/everton.svg',
    'Nottingham Forest':'images/clubs/nottinghamforest.svg',
    Wolves:'images/clubs/wolves.svg',
    Southampton:'images/clubs/southampton.svg',
    Bournemouth:'images/clubs/bournemouth.svg',
    Leicester:'images/clubs/leicester.svg',
    Ipswich:'images/clubs/ipswich.svg',
    'Real Madrid':'images/RealMadrid.png',
    Barcelona:'images/Barcelona.png',
    'Atletico Madrid':'images/clubs/atleticomadrid.svg',
    Sevilla:'images/clubs/sevilla.svg',
    'Real Betis':'images/clubs/realbetis.svg',
    'Athletic Bilbao':'images/clubs/athleticbilbao.svg',
    Villarreal:'images/clubs/villarreal.svg',
    Valencia:'images/clubs/valencia.svg',
    Osasuna:'images/clubs/osasuna.svg',
    'Real Sociedad':'images/clubs/realsociedad.svg',
    Malaga:'images/clubs/malaga.svg',
    Almeria:'images/clubs/almeria.svg',
    'Sporting Gijon':'images/clubs/sportinggijon.svg',
    'Rayo Vallecano':'images/clubs/rayovallecano.svg',
    Getafe:'images/clubs/getafe.svg',
    Cadiz:'images/clubs/cadiz.svg',
    'Las Palmas':'images/clubs/laspalmas.svg',
    Alaves:'images/clubs/alaves.svg',
    Leganes:'images/clubs/leganes.svg',
    Granada:'images/clubs/granada.svg',
    Juventus:'images/clubs/juventus.svg',
    'AC Milan':'images/clubs/acmilan.svg',
    'Inter Milan':'images/clubs/intermilan.svg',
    'AS Roma':'images/clubs/asroma.svg',
    Napoli:'images/clubs/napoli.svg',
    Lazio:'images/clubs/lazio.svg',
    'AC Fiorentina':'images/clubs/acfiorentina.svg',
    Fiorentina:'images/clubs/acfiorentina.svg',
    Atalanta:'images/clubs/atalanta.svg',
    Bologna:'images/clubs/bologna.svg',
    Monza:'images/clubs/monza.svg',
    Torino:'images/clubs/torino.svg',
    Sampdoria:'images/clubs/sampdoria.svg',
    Genoa:'images/clubs/genoa.svg',
    Udinese:'images/clubs/udinese.svg',
    Cagliari:'images/clubs/cagliari.svg',
    Parma:'images/clubs/parma.svg',
    Pescara:'images/clubs/pescara.svg',
    Venezia:'images/clubs/venezia.svg',
    Salernitana:'images/clubs/salernitana.svg',
    Como:'images/clubs/como.svg',
    'Borussia Dortmund':'images/Dortmund.png',
    Schalke:'images/clubs/schalke.svg',
    'Bayern Munich':'images/Bayern.png',
    Hamburg:'images/clubs/hamburg.svg',
    'Bayer Leverkusen':'images/clubs/bayerleverkusen.svg',
    'Eintracht Frankfurt':'images/clubs/frankfurt.svg',
    Cologne:'images/clubs/cologne.svg',
    'Borussia Monchengladbach':'images/clubs/borussiamonchengladbach.svg',
    Monchengladbach:'images/clubs/borussiamonchengladbach.svg',
    Frankfurt:'images/clubs/frankfurt.svg',
    'TSV 1860 Munich':'images/clubs/tsv1860munich.svg',
    Stuttgart:'images/clubs/stuttgart.svg',
    'FC Augsburg':'images/clubs/fcaugsburg.svg',
    Augsburg:'images/clubs/fcaugsburg.svg',
    Hannover:'images/clubs/hannover.svg',
    'VfL Wolfsburg':'images/clubs/vflwolfsburg.svg',
    Wolfsburg:'images/clubs/vflwolfsburg.svg',
    'Werder Bremen':'images/clubs/werderbremen.svg',
    '1899 Hoffenheim':'images/clubs/hoffenheim.svg',
    Hoffenheim:'images/clubs/hoffenheim.svg',
    Bochum:'images/clubs/bochum.svg',
    'Union Berlin':'images/clubs/unionberlin.svg',
    'Hertha Berlin':'images/clubs/herthaberlin.svg',
    Freiburg:'images/clubs/freiburg.svg',
    Fürth:'images/clubs/furth.svg',
    'Paris Saint-Germain':'images/clubs/psg.svg',
    'AS Monaco':'images/clubs/asmonaco.svg',
    'Olympique Lyonnais':'images/clubs/ol.svg',
    'RC Strasbourg':'images/clubs/rcstrasbourg.svg',
    'RC Nantes':'images/clubs/rcnantes.svg',
    Marseille:'images/clubs/marseille.svg',
    'RC Lens':'images/clubs/rclens.svg',
    'Angers SCO':'images/clubs/angersco.svg',
    'Toulouse FC':'images/clubs/toulousefc.svg',
    Nice:'images/clubs/nice.svg',
    Montpellier:'images/clubs/montpellier.svg',
    Bordeaux:'images/clubs/bordeaux.svg',
    Reims:'images/clubs/reims.svg',
    'Saint-Etienne':'images/clubs/stetienne.svg',
    Auxerre:'images/clubs/auxerre.svg',
    'Lille OSC':'images/clubs/lilleosc.svg',
    Lorient:'images/clubs/lorient.svg',
    Rennes:'images/clubs/rennes.svg',
    Dijon:'images/clubs/dijon.svg',
    Lakers:'images/basketball/lakers.svg',
    Warriors:'images/basketball/warriors.svg',
    Celtics:'images/basketball/celtics.svg',
    Heat:'images/basketball/heat.svg',
    Bucks:'images/basketball/bucks.svg',
    Suns:'images/basketball/suns.svg',
    Mavericks:'images/basketball/mavericks.svg',
    Nuggets:'images/basketball/nuggets.svg',
    Knicks:'images/basketball/knicks.svg',
    '76ers':'images/basketball/sixers.svg',
    Nets:'images/basketball/nets.svg',
    Bulls:'images/basketball/bulls.svg',
    Cavaliers:'images/basketball/cavaliers.svg',
    Clippers:'images/basketball/clippers.svg',
    Timberwolves:'images/basketball/timberwolves.svg',
    Pelicans:'images/basketball/pelicans.svg',
    Kings:'images/basketball/kings.svg',
    Hawks:'images/basketball/hawks.svg',
    Raptors:'images/basketball/raptors.svg',
    Magic:'images/basketball/magic.svg',
    default:'images/clubs/default.svg'
  };
  function logoFor(team){
    const fallback = teamLogos[team] || teamLogos.default;
    return { primary: fallback, secondary: teamLogos.default, fallback: teamLogos.default };
  }

  const matches = [
    {id:'ars-liv', sport:'Football', league:'England · Premier League', flag:'🏴', time:'12:30', date:'Saturday', home:'Arsenal', away:'Liverpool', homeImg:logoFor('Arsenal'), awayImg:logoFor('Liverpool'), odds:[2.35,3.40,2.80], live:false},
    {id:'mun-che', sport:'Football', league:'England · Premier League', flag:'🏴', time:'15:00', date:'Saturday', home:'Man United', away:'Chelsea', homeImg:logoFor('Man United'), awayImg:logoFor('Chelsea'), odds:[2.55,3.20,2.65], live:false},
    {id:'mci-tot', sport:'Football', league:'England · Premier League', flag:'🏴', time:'15:00', date:'Saturday', home:'Man City', away:'Tottenham', homeImg:logoFor('Man City'), awayImg:logoFor('Tottenham'), odds:[1.78,4.10,4.55], live:false},
    {id:'new-ava', sport:'Football', league:'England · Premier League', flag:'🏴', time:'15:00', date:'Saturday', home:'Newcastle', away:'Aston Villa', homeImg:logoFor('Newcastle'), awayImg:logoFor('Aston Villa'), odds:[2.20,3.45,3.10], live:false},
    {id:'bha-whu', sport:'Football', league:'England · Premier League', flag:'🏴', time:'15:00', date:'Saturday', home:'Brighton', away:'West Ham', homeImg:logoFor('Brighton'), awayImg:logoFor('West Ham'), odds:[2.08,3.50,3.40], live:false},
    {id:'bre-ful', sport:'Football', league:'England · Premier League', flag:'🏴', time:'15:00', date:'Saturday', home:'Brentford', away:'Fulham', homeImg:logoFor('Brentford'), awayImg:logoFor('Fulham'), odds:[2.42,3.15,2.95], live:false},
    {id:'cry-eve', sport:'Football', league:'England · Premier League', flag:'🏴', time:'17:30', date:'Saturday', home:'Crystal Palace', away:'Everton', homeImg:logoFor('Crystal Palace'), awayImg:logoFor('Everton'), odds:[2.30,3.10,3.20], live:false},
    {id:'nfo-wol', sport:'Football', league:'England · Premier League', flag:'🏴', time:'14:00', date:'Sunday', home:'Nottingham Forest', away:'Wolves', homeImg:logoFor('Nottingham Forest'), awayImg:logoFor('Wolves'), odds:[2.50,3.05,2.90], live:false},
    {id:'sou-bou', sport:'Football', league:'England · Premier League', flag:'🏴', time:'14:00', date:'Sunday', home:'Southampton', away:'Bournemouth', homeImg:logoFor('Southampton'), awayImg:logoFor('Bournemouth'), odds:[2.62,3.20,2.75], live:false},
    {id:'lei-ips', sport:'Football', league:'England · Premier League', flag:'🏴', time:'16:30', date:'Sunday', home:'Leicester', away:'Ipswich', homeImg:logoFor('Leicester'), awayImg:logoFor('Ipswich'), odds:[2.12,3.35,3.35], live:false},
    {id:'rma-fcb', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'12:00', date:'Saturday', home:'Real Madrid', away:'Barcelona', homeImg:logoFor('Real Madrid'), awayImg:logoFor('Barcelona'), odds:[2.10,3.60,3.45], live:false},
    {id:'atm-sev', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'14:30', date:'Saturday', home:'Atletico Madrid', away:'Sevilla', homeImg:logoFor('Atletico Madrid'), awayImg:logoFor('Sevilla'), odds:[2.38,3.25,2.95], live:false},
    {id:'bth-bil', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'16:15', date:'Saturday', home:'Real Betis', away:'Athletic Bilbao', homeImg:logoFor('Real Betis'), awayImg:logoFor('Athletic Bilbao'), odds:[2.45,3.10,2.85], live:false},
    {id:'vil-val', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'18:30', date:'Saturday', home:'Villarreal', away:'Valencia', homeImg:logoFor('Villarreal'), awayImg:logoFor('Valencia'), odds:[2.20,3.40,3.20], live:false},
    {id:'osa-rso', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'13:00', date:'Sunday', home:'Osasuna', away:'Real Sociedad', homeImg:logoFor('Osasuna'), awayImg:logoFor('Real Sociedad'), odds:[2.55,3.00,2.75], live:false},
    {id:'mal-alm', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'15:15', date:'Sunday', home:'Malaga', away:'Almeria', homeImg:logoFor('Malaga'), awayImg:logoFor('Almeria'), odds:[2.30,3.15,3.15], live:false},
    {id:'spa-ray', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'17:30', date:'Sunday', home:'Sporting Gijon', away:'Rayo Vallecano', homeImg:logoFor('Sporting Gijon'), awayImg:logoFor('Rayo Vallecano'), odds:[2.35,3.20,3.10], live:false},
    {id:'gel-cad', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'19:00', date:'Sunday', home:'Getafe', away:'Cadiz', homeImg:logoFor('Getafe'), awayImg:logoFor('Cadiz'), odds:[2.28,3.25,3.05], live:false},
    {id:'lpa-aln', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'14:00', date:'Monday', home:'Las Palmas', away:'Alaves', homeImg:logoFor('Las Palmas'), awayImg:logoFor('Alaves'), odds:[2.40,3.10,2.95], live:false},
    {id:'lau-gra', sport:'Football', league:'Spain · La Liga', flag:'🇪🇸', time:'16:00', date:'Monday', home:'Leganes', away:'Granada', homeImg:logoFor('Leganes'), awayImg:logoFor('Granada'), odds:[2.32,3.20,3.10], live:false},
    {id:'jvu-mil', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'12:30', date:'Saturday', home:'Juventus', away:'AC Milan', homeImg:logoFor('Juventus'), awayImg:logoFor('AC Milan'), odds:[2.08,3.70,3.40], live:false},
    {id:'int-asa', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Saturday', home:'Inter Milan', away:'AS Roma', homeImg:logoFor('Inter Milan'), awayImg:logoFor('AS Roma'), odds:[1.95,3.85,3.75], live:false},
    {id:'nap-laz', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Saturday', home:'Napoli', away:'Lazio', homeImg:logoFor('Napoli'), awayImg:logoFor('Lazio'), odds:[2.18,3.50,3.20], live:false},
    {id:'ace-fio', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Saturday', home:'AC Fiorentina', away:'Atalanta', homeImg:logoFor('AC Fiorentina'), awayImg:logoFor('Atalanta'), odds:[2.40,3.15,2.90], live:false},
    {id:'bol-mon', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'18:00', date:'Saturday', home:'Bologna', away:'Monza', homeImg:logoFor('Bologna'), awayImg:logoFor('Monza'), odds:[2.15,3.50,3.35], live:false},
    {id:'tor-sam', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'12:30', date:'Sunday', home:'Torino', away:'Sampdoria', homeImg:logoFor('Torino'), awayImg:logoFor('Sampdoria'), odds:[2.22,3.40,3.15], live:false},
    {id:'gem-udn', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Sunday', home:'Genoa', away:'Udinese', homeImg:logoFor('Genoa'), awayImg:logoFor('Udinese'), odds:[2.30,3.30,3.05], live:false},
    {id:'cag-par', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Sunday', home:'Cagliari', away:'Parma', homeImg:logoFor('Cagliari'), awayImg:logoFor('Parma'), odds:[2.25,3.35,3.10], live:false},
    {id:'pds-vec', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'18:00', date:'Sunday', home:'Pescara', away:'Venezia', homeImg:logoFor('Pescara'), awayImg:logoFor('Venezia'), odds:[2.35,3.25,2.95], live:false},
    {id:'sal-cmt', sport:'Football', league:'Italy · Serie A', flag:'🇮🇹', time:'15:00', date:'Monday', home:'Salernitana', away:'Como', homeImg:logoFor('Salernitana'), awayImg:logoFor('Como'), odds:[2.28,3.30,3.05], live:false},
    {id:'bvb-scl', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Saturday', home:'Borussia Dortmund', away:'Schalke', homeImg:logoFor('Borussia Dortmund'), awayImg:logoFor('Schalke'), odds:[1.88,3.95,4.25], live:false},
    {id:'bym-haf', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Saturday', home:'Bayern Munich', away:'Hamburg', homeImg:logoFor('Bayern Munich'), awayImg:logoFor('Hamburg'), odds:[1.45,5.50,8.00], live:false},
    {id:'lev-kln', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Saturday', home:'Bayer Leverkusen', away:'Cologne', homeImg:logoFor('Bayer Leverkusen'), awayImg:logoFor('Cologne'), odds:[2.05,3.65,3.55], live:false},
    {id:'mgl-frf', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Saturday', home:'Borussia Monchengladbach', away:'Frankfurt', homeImg:logoFor('Borussia Monchengladbach'), awayImg:logoFor('Frankfurt'), odds:[2.25,3.40,3.05], live:false},
    {id:'hst-stg', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Saturday', home:'TSV 1860 Munich', away:'Stuttgart', homeImg:logoFor('TSV 1860 Munich'), awayImg:logoFor('Stuttgart'), odds:[2.50,3.20,2.80], live:false},
    {id:'aug-hnn', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Sunday', home:'FC Augsburg', away:'Hannover', homeImg:logoFor('FC Augsburg'), awayImg:logoFor('Hannover'), odds:[2.15,3.50,3.30], live:false},
    {id:'vfl-wrf', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Sunday', home:'VfL Wolfsburg', away:'Werder Bremen', homeImg:logoFor('VfL Wolfsburg'), awayImg:logoFor('Werder Bremen'), odds:[2.05,3.65,3.60], live:false},
    {id:'hfd-bch', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Sunday', home:'1899 Hoffenheim', away:'Bochum', homeImg:logoFor('1899 Hoffenheim'), awayImg:logoFor('Bochum'), odds:[2.20,3.45,3.15], live:false},
    {id:'unin-bln', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'18:00', date:'Sunday', home:'Union Berlin', away:'Hertha Berlin', homeImg:logoFor('Union Berlin'), awayImg:logoFor('Hertha Berlin'), odds:[2.30,3.30,3.05], live:false},
    {id:'frl-fcs', sport:'Football', league:'Germany · Bundesliga', flag:'🇩🇪', time:'15:30', date:'Monday', home:'Freiburg', away:'Fürth', homeImg:logoFor('Freiburg'), awayImg:logoFor('Fürth'), odds:[2.18,3.45,3.20], live:false},
    {id:'psg-asm', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'12:00', date:'Saturday', home:'Paris Saint-Germain', away:'AS Monaco', homeImg:logoFor('Paris Saint-Germain'), awayImg:logoFor('AS Monaco'), odds:[1.72,4.20,4.85], live:false},
    {id:'ole-rcs', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'14:00', date:'Saturday', home:'Olympique Lyonnais', away:'RC Strasbourg', homeImg:logoFor('Olympique Lyonnais'), awayImg:logoFor('RC Strasbourg'), odds:[2.10,3.60,3.45], live:false},
    {id:'rcom-fcn', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'16:00', date:'Saturday', home:'RC Nantes', away:'Marseille', homeImg:logoFor('RC Nantes'), awayImg:logoFor('Marseille'), odds:[2.30,3.25,3.05], live:false},
    {id:'msll-rcl', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'17:00', date:'Saturday', home:'Marseille', away:'RC Lens', homeImg:logoFor('Marseille'), awayImg:logoFor('RC Lens'), odds:[1.95,3.75,3.70], live:false},
    {id:'asm-aos', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'13:00', date:'Sunday', home:'Angers SCO', away:'Toulouse FC', homeImg:logoFor('Angers SCO'), awayImg:logoFor('Toulouse FC'), odds:[2.25,3.40,3.05], live:false},
    {id:'nco-lfp', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'15:00', date:'Sunday', home:'Nice', away:'Montpellier', homeImg:logoFor('Nice'), awayImg:logoFor('Montpellier'), odds:[2.15,3.50,3.30], live:false},
    {id:'brd-rsa', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'17:00', date:'Sunday', home:'Bordeaux', away:'Reims', homeImg:logoFor('Bordeaux'), awayImg:logoFor('Reims'), odds:[2.20,3.45,3.10], live:false},
    {id:'sbr-aos', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'19:00', date:'Sunday', home:'Saint-Etienne', away:'Auxerre', homeImg:logoFor('Saint-Etienne'), awayImg:logoFor('Auxerre'), odds:[2.30,3.35,3.00], live:false},
    {id:'lil-lrg', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'14:00', date:'Monday', home:'Lille OSC', away:'Lorient', homeImg:logoFor('Lille OSC'), awayImg:logoFor('Lorient'), odds:[2.05,3.65,3.55], live:false},
    {id:'rna-dgr', sport:'Football', league:'France · Ligue 1', flag:'🇫🇷', time:'16:00', date:'Monday', home:'Rennes', away:'Dijon', homeImg:logoFor('Rennes'), awayImg:logoFor('Dijon'), odds:[2.12,3.55,3.35], live:false},
    {id:'lal-gsw', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'01:00', date:'Monday', home:'Lakers', away:'Warriors', homeImg:logoFor('Lakers'), awayImg:logoFor('Warriors'), odds:[1.88,2.02], live:false},
    {id:'bos-mia', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'01:30', date:'Monday', home:'Celtics', away:'Heat', homeImg:logoFor('Celtics'), awayImg:logoFor('Heat'), odds:[1.76,2.20], live:false},
    {id:'mil-phx', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'02:00', date:'Monday', home:'Bucks', away:'Suns', homeImg:logoFor('Bucks'), awayImg:logoFor('Suns'), odds:[1.95,1.93], live:false},
    {id:'dal-den', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'03:00', date:'Monday', home:'Mavericks', away:'Nuggets', homeImg:logoFor('Mavericks'), awayImg:logoFor('Nuggets'), odds:[2.12,1.78], live:false},
    {id:'nyk-phi', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'00:30', date:'Tuesday', home:'Knicks', away:'76ers', homeImg:logoFor('Knicks'), awayImg:logoFor('76ers'), odds:[1.98,1.89], live:false},
    {id:'bkn-chi', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'01:30', date:'Tuesday', home:'Nets', away:'Bulls', homeImg:logoFor('Nets'), awayImg:logoFor('Bulls'), odds:[2.30,1.67], live:false},
    {id:'cle-lac', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'02:00', date:'Tuesday', home:'Cavaliers', away:'Clippers', homeImg:logoFor('Cavaliers'), awayImg:logoFor('Clippers'), odds:[1.84,2.05], live:false},
    {id:'min-nop', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'02:30', date:'Tuesday', home:'Timberwolves', away:'Pelicans', homeImg:logoFor('Timberwolves'), awayImg:logoFor('Pelicans'), odds:[1.72,2.25], live:false},
    {id:'sac-atl', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'03:00', date:'Tuesday', home:'Kings', away:'Hawks', homeImg:logoFor('Kings'), awayImg:logoFor('Hawks'), odds:[1.91,1.96], live:false},
    {id:'tor-orl', sport:'Basketball', league:'USA · NBA', flag:'🇺🇸', time:'23:30', date:'Tuesday', home:'Raptors', away:'Magic', homeImg:logoFor('Raptors'), awayImg:logoFor('Magic'), odds:[2.18,1.74], live:false},
    {id:'v-ars-mci', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Arsenal', away:'Man City', homeImg:logoFor('Arsenal'), awayImg:logoFor('Man City'), odds:[2.40,3.25,2.70], live:false},
    {id:'v-liv-che', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Liverpool', away:'Chelsea', homeImg:logoFor('Liverpool'), awayImg:logoFor('Chelsea'), odds:[2.15,3.35,3.05], live:false},
    {id:'v-mun-tot', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Man United', away:'Tottenham', homeImg:logoFor('Man United'), awayImg:logoFor('Tottenham'), odds:[2.38,3.30,2.78], live:false},
    {id:'v-new-ava', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Newcastle', away:'Aston Villa', homeImg:logoFor('Newcastle'), awayImg:logoFor('Aston Villa'), odds:[2.24,3.28,3.06], live:false},
    {id:'v-bha-whu', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Brighton', away:'West Ham', homeImg:logoFor('Brighton'), awayImg:logoFor('West Ham'), odds:[2.10,3.48,3.42], live:false},
    {id:'v-bre-ful', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Brentford', away:'Fulham', homeImg:logoFor('Brentford'), awayImg:logoFor('Fulham'), odds:[2.42,3.15,2.95], live:false},
    {id:'v-eve-wol', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Everton', away:'Wolves', homeImg:logoFor('Everton'), awayImg:logoFor('Wolves'), odds:[2.42,3.08,2.96], live:false},
    {id:'v-cry-lei', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Crystal Palace', away:'Leicester', homeImg:logoFor('Crystal Palace'), awayImg:logoFor('Leicester'), odds:[2.36,3.12,2.92], live:false},
    {id:'v-bou-nfo', sport:'Virtuals', league:'Virtuals League - Premier League', flag:'V', time:'Every 4 min', date:'Today', home:'Bournemouth', away:'Nottingham Forest', homeImg:logoFor('Bournemouth'), awayImg:logoFor('Nottingham Forest'), odds:[2.32,3.20,3.08], live:false},
      {id:'v-sp-rma-barc', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Real Madrid', away:'Barcelona', homeImg:logoFor('Real Madrid'), awayImg:logoFor('Barcelona'), odds:[2.30,3.40,2.90], live:false},
    {id:'v-sp-atm-sev', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Atletico Madrid', away:'Sevilla', homeImg:logoFor('Atletico Madrid'), awayImg:logoFor('Sevilla'), odds:[2.28,3.25,3.00], live:false},
    {id:'v-sp-val-vil', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Valencia', away:'Villarreal', homeImg:logoFor('Valencia'), awayImg:logoFor('Villarreal'), odds:[2.20,3.40,3.20], live:false},
    {id:'v-sp-bet-ath', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Real Betis', away:'Athletic Bilbao', homeImg:logoFor('Real Betis'), awayImg:logoFor('Athletic Bilbao'), odds:[2.44,3.16,2.86], live:false},
    {id:'v-sp-rso-osa', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Real Sociedad', away:'Osasuna', homeImg:logoFor('Real Sociedad'), awayImg:logoFor('Osasuna'), odds:[2.18,3.12,3.30], live:false},
    {id:'v-sp-cel-get', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Celta Vigo', away:'Getafe', homeImg:logoFor('Celta Vigo'), awayImg:logoFor('Getafe'), odds:[2.22,3.20,3.18], live:false},
    {id:'v-sp-gir-ray', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Girona', away:'Rayo Vallecano', homeImg:logoFor('Girona'), awayImg:logoFor('Rayo Vallecano'), odds:[2.06,3.36,3.62], live:false},
    {id:'v-sp-mal-las', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Mallorca', away:'Las Palmas', homeImg:logoFor('Mallorca'), awayImg:logoFor('Las Palmas'), odds:[2.26,3.06,3.24], live:false},
    {id:'v-sp-ala-esp', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Alaves', away:'Espanyol', homeImg:logoFor('Alaves'), awayImg:logoFor('Espanyol'), odds:[2.34,3.02,3.06], live:false},
    {id:'v-sp-leg-vall', sport:'Virtuals', league:'Virtuals League - Spain', flag:'V', time:'Every 4 min', date:'Today', home:'Leganes', away:'Valladolid', homeImg:logoFor('Leganes'), awayImg:logoFor('Valladolid'), odds:[2.30,3.08,3.02], live:false},
    {id:'v-de-bay-bvb', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Bayern Munich', away:'Borussia Dortmund', homeImg:logoFor('Bayern Munich'), awayImg:logoFor('Borussia Dortmund'), odds:[1.95,3.70,3.75], live:false},
    {id:'v-de-lev-rbl', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Bayer Leverkusen', away:'RB Leipzig', homeImg:logoFor('Bayer Leverkusen'), awayImg:logoFor('RB Leipzig'), odds:[2.14,3.42,3.16], live:false},
    {id:'v-de-fra-stu', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Eintracht Frankfurt', away:'Stuttgart', homeImg:logoFor('Eintracht Frankfurt'), awayImg:logoFor('Stuttgart'), odds:[2.32,3.26,2.96], live:false},
    {id:'v-de-fre-hof', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Freiburg', away:'Hoffenheim', homeImg:logoFor('Freiburg'), awayImg:logoFor('Hoffenheim'), odds:[2.36,3.20,2.94], live:false},
    {id:'v-de-wob-aug', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Wolfsburg', away:'Augsburg', homeImg:logoFor('Wolfsburg'), awayImg:logoFor('Augsburg'), odds:[2.22,3.18,3.12], live:false},
    {id:'v-de-uni-boc', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Union Berlin', away:'Bochum', homeImg:logoFor('Union Berlin'), awayImg:logoFor('Bochum'), odds:[2.08,3.22,3.48], live:false},
    {id:'v-de-wer-mai', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Werder Bremen', away:'Mainz', homeImg:logoFor('Werder Bremen'), awayImg:logoFor('Mainz'), odds:[2.34,3.12,3.02], live:false},
    {id:'v-de-gla-kol', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Monchengladbach', away:'Cologne', homeImg:logoFor('Monchengladbach'), awayImg:logoFor('Cologne'), odds:[2.26,3.16,3.10], live:false},
    {id:'v-de-hei-s04', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'Heidenheim', away:'Schalke', homeImg:logoFor('Heidenheim'), awayImg:logoFor('Schalke'), odds:[2.28,3.10,3.08], live:false},
    {id:'v-de-rbl-stp', sport:'Virtuals', league:'Virtuals League - Germany', flag:'V', time:'Every 4 min', date:'Today', home:'RB Leipzig', away:'St. Pauli', homeImg:logoFor('RB Leipzig'), awayImg:logoFor('St. Pauli'), odds:[1.88,3.62,4.10], live:false},
    {id:'v-it-juv-int', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Juventus', away:'Inter Milan', homeImg:logoFor('Juventus'), awayImg:logoFor('Inter Milan'), odds:[2.35,3.15,2.95], live:false},
    {id:'v-it-mil-nap', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'AC Milan', away:'Napoli', homeImg:logoFor('AC Milan'), awayImg:logoFor('Napoli'), odds:[2.28,3.20,3.04], live:false},
    {id:'v-it-rom-laz', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'AS Roma', away:'Lazio', homeImg:logoFor('AS Roma'), awayImg:logoFor('Lazio'), odds:[2.26,3.18,3.06], live:false},
    {id:'v-it-ata-fio', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Atalanta', away:'Fiorentina', homeImg:logoFor('Atalanta'), awayImg:logoFor('Fiorentina'), odds:[2.18,3.24,3.12], live:false},
    {id:'v-it-bol-tor', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Bologna', away:'Torino', homeImg:logoFor('Bologna'), awayImg:logoFor('Torino'), odds:[2.22,3.12,3.18], live:false},
    {id:'v-it-udi-cag', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Udinese', away:'Cagliari', homeImg:logoFor('Udinese'), awayImg:logoFor('Cagliari'), odds:[2.30,3.08,3.02], live:false},
    {id:'v-it-gen-sam', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Genoa', away:'Sampdoria', homeImg:logoFor('Genoa'), awayImg:logoFor('Sampdoria'), odds:[2.34,3.04,3.00], live:false},
    {id:'v-it-sas-ver', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Sassuolo', away:'Verona', homeImg:logoFor('Sassuolo'), awayImg:logoFor('Verona'), odds:[2.24,3.14,3.10], live:false},
    {id:'v-it-par-mon', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Parma', away:'Monza', homeImg:logoFor('Parma'), awayImg:logoFor('Monza'), odds:[2.28,3.10,3.06], live:false},
    {id:'v-it-lec-emp', sport:'Virtuals', league:'Virtuals League - Italy', flag:'V', time:'Every 4 min', date:'Today', home:'Lecce', away:'Empoli', homeImg:logoFor('Lecce'), awayImg:logoFor('Empoli'), odds:[2.20,3.16,3.14], live:false},    {id:'v-bay-bvb', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Bayern Munich', away:'Borussia Dortmund', homeImg:logoFor('Bayern Munich'), awayImg:logoFor('Borussia Dortmund'), odds:[1.95,3.70,3.75], live:false},
    {id:'v-juv-int', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Juventus', away:'Inter Milan', homeImg:logoFor('Juventus'), awayImg:logoFor('Inter Milan'), odds:[2.35,3.15,2.95], live:false},
    {id:'v-psg-lyo', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Paris Saint-Germain', away:'Olympique Lyonnais', homeImg:logoFor('Paris Saint-Germain'), awayImg:logoFor('Olympique Lyonnais'), odds:[1.82,3.95,4.40], live:false},
    {id:'v-nap-laz', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Napoli', away:'Lazio', homeImg:logoFor('Napoli'), awayImg:logoFor('Lazio'), odds:[2.18,3.50,3.20], live:false},
    {id:'v-mil-rom', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'AC Milan', away:'AS Roma', homeImg:logoFor('AC Milan'), awayImg:logoFor('AS Roma'), odds:[2.14,3.46,3.30], live:false},
    {id:'v-lev-kol', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Bayer Leverkusen', away:'Cologne', homeImg:logoFor('Bayer Leverkusen'), awayImg:logoFor('Cologne'), odds:[2.05,3.65,3.55], live:false},
    {id:'v-dor-stu', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Borussia Dortmund', away:'Stuttgart', homeImg:logoFor('Borussia Dortmund'), awayImg:logoFor('Stuttgart'), odds:[2.08,3.50,3.42], live:false},
    {id:'v-int-nap', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Inter Milan', away:'Napoli', homeImg:logoFor('Inter Milan'), awayImg:logoFor('Napoli'), odds:[2.20,3.30,3.10], live:false},
    {id:'v-juv-mil', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Juventus', away:'AC Milan', homeImg:logoFor('Juventus'), awayImg:logoFor('AC Milan'), odds:[2.26,3.18,3.04], live:false},
    {id:'v-psg-mon', sport:'Virtuals', league:'Virtuals League - Elite', flag:'V', time:'Every 5 min', date:'Today', home:'Paris Saint-Germain', away:'AS Monaco', homeImg:logoFor('Paris Saint-Germain'), awayImg:logoFor('AS Monaco'), odds:[1.90,3.82,4.12], live:false},  ];
  const page = document.body.dataset.page || 'dashboard';
  const titles = {dashboard:['Overview','Sportsbook'],football:['Markets','Football'],basketball:['Markets','Basketball'],virtuals:['',''],vfootball:['Virtuals','Virtual Football'],sports:['Discover','All sports'],wallet:['Funds','My wallet'],transactions:['Activity','Transactions'],history:['Bets','Bet history'],profile:['Account','My profile'],live:['In-Play','Live Betting'],affiliate:['Grow','Referrals'],kyc:['Identity','KYC Verification']};
  const money = value => new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2}).format(Number(value)||0);
  const get = (key,fallback) => { try { const value=localStorage.getItem(key); return value===null?fallback:JSON.parse(value); } catch { return fallback; } };
  const set = (key,value) => localStorage.setItem(key,JSON.stringify(value));
  const getList = (key,fallback=[]) => { const value=get(key,fallback); return Array.isArray(value)?value:fallback; };
  const notifications = getList('notifications', []);
  const API_BASE = localStorage.getItem('betproApiBase') || 'http://127.0.0.1:3000/api';
  async function apiFetch(path,{method='GET',body=null,auth=false}={}){
    const headers = {};
    if(body) headers['Content-Type'] = 'application/json';
    if(auth){
      const token = localStorage.getItem('authToken');
      if(token) headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const json = await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(json.error || `API ${response.status}`);
    return json;
  }
  function loadHistory(){
    const primary = getList('betHistory');
    const legacy = getList('history');
    const source = primary.length ? primary : legacy;
    const normalized = source
      .filter(item => item && typeof item === 'object')
      .map(item => ({
        id: item.id || ('BP-' + Date.now().toString().slice(-6)),
        team: item.team || 'Selection',
        match: item.match || '',
        home: item.home || '',
        away: item.away || '',
        pick: Number.isInteger(item.pick) ? item.pick : null,
        settledPick: Number.isInteger(item.settledPick) ? item.settledPick : null,
        outcome: item.outcome || '',
        score: item.score || '',
        reason: item.reason || '',
        odd: Number(item.odd) || 1,
        odds: Number(item.odds ?? item.odd) || 1,
        stake: Number(item.stake) || 0,
        result: item.result === 'Won' ? 'Won' : item.result === 'Pending' ? 'Pending' : 'Lost',
        status: item.status || item.result || 'Lost',
        date: item.date || new Date().toISOString(),
        gameCode: item.gameCode || undefined,
        pendingSelections: Array.isArray(item.pendingSelections) ? item.pendingSelections : []
      }));

    if (!normalized.length) {
      normalized.push({
        id: 'BP-' + Date.now().toString().slice(-6),
        team: 'Liverpool',
        match: '',
        home: '',
        away: '',
        pick: null,
        settledPick: null,
        outcome: '',
        score: '',
        reason: '',
        odd: 2.8,
        odds: 2.8,
        stake: 1000,
        result: 'Pending',
        status: 'Pending',
        date: new Date().toISOString(),
        pendingSelections: []
      });
    }

    if (normalized.length) set('betHistory', normalized);
    return normalized;
  }

  const defaultMarketSport = page === 'football' ? 'Football' : page === 'basketball' ? 'Basketball' : (page === 'virtuals' || page === 'vfootball') ? 'Virtuals' : 'Popular';
  const marketSport = (page === 'football' || page === 'basketball' || page === 'virtuals' || page === 'vfootball') ? defaultMarketSport : get('marketSport',defaultMarketSport);
  const VIRTUAL_LEAGUES = ['All','Premier League','Spain','Germany','Italy','Elite'];
  const VIRTUAL_LEAGUE_LABEL_MAP = {
    'Sim Premier':'Premier League',
    'Sim Spain':'Spain',
    'Sim Germany':'Germany',
    'Sim Italy':'Italy',
    'Sim Elite':'Elite',
    'Sim Europa':'Italy'
  };
  const VIRTUAL_LEAGUE_TOKENS = {
    'Premier League':['Premier League','Sim Premier'],
    'Spain':['Spain','Sim Spain'],
    'Germany':['Germany','Sim Germany'],
    'Italy':['Italy','Sim Italy','Sim Europa'],
    'Elite':['Elite','Sim Elite']
  };
  function normalizeVirtualLeagueLabel(value){
    return VIRTUAL_LEAGUE_LABEL_MAP[String(value || '').trim()] || String(value || '').trim();
  }
  function virtualLeagueTokens(value){
    const clean = normalizeVirtualLeagueLabel(value);
    return clean === 'All' ? [] : (VIRTUAL_LEAGUE_TOKENS[clean] || [clean]);
  }
  function displayLeagueName(value){
    let league = String(value || '').replace(/�/g, '-').replace(/\s*-\s*/g, ' · ').replace(/\s+/g, ' ').trim();
    league = league
      .replace('Sim Premier', 'Premier League')
      .replace('Sim Spain', 'Spain')
      .replace('Sim Germany', 'Germany')
      .replace('Sim Italy', 'Italy')
      .replace('Sim Elite', 'Elite')
      .replace('Sim Europa', 'Italy');
    return league;
  }
  const BET_SLIP_STORAGE_KEY = 'betSlipDraft';
  const BET_SLIP_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  let slipDraftRecovered = false;
  const restoredSlipOddsMap = new Map();
  function normalizeSlipSelections(selections){
    if(!Array.isArray(selections)) return [];
    const normalized=[];
    const seen=new Set();
    selections.forEach(selection=>{
      if(!selection || typeof selection!=='object') return;
      const id=String(selection.id||'').trim();
      const pick=Number(selection.pick);
      if(!id || !Number.isInteger(pick)) return;
      if(seen.has(id)) return;
      const match=matches.find(m=>m.id===id);
      if(!match || !Array.isArray(match.odds) || pick<0 || pick>=match.odds.length) return;
      seen.add(id);
      normalized.push({id,pick});
    });
    return normalized;
  }
  function loadSlipDraft(){
    const savedDraft = get(BET_SLIP_STORAGE_KEY, null);
    let rawSelections = [];
    restoredSlipOddsMap.clear();

    if (Array.isArray(savedDraft)) {
      // Legacy format support: previously saved as raw selections array.
      rawSelections = savedDraft;
    } else if (savedDraft && typeof savedDraft === 'object' && Array.isArray(savedDraft.selections)) {
      const savedAt = Number(savedDraft.savedAt || 0);
      if (!savedAt || (Date.now() - savedAt) > BET_SLIP_MAX_AGE_MS) {
        localStorage.removeItem(BET_SLIP_STORAGE_KEY);
        slipDraftRecovered = false;
        return [];
      }
      rawSelections = savedDraft.selections;
    }

    if (Array.isArray(rawSelections)) {
      rawSelections.forEach(selection => {
        if (!selection || typeof selection !== 'object') return;
        const id = String(selection.id || '').trim();
        const pick = Number(selection.pick);
        const odd = Number(selection.odd);
        if (!id || !Number.isInteger(pick) || !Number.isFinite(odd) || odd <= 0) return;
        restoredSlipOddsMap.set(`${id}:${pick}`, odd);
      });
    }

    const restored = normalizeSlipSelections(rawSelections);
    if (!restored.length) localStorage.removeItem(BET_SLIP_STORAGE_KEY);
    slipDraftRecovered = restored.length > 0;
    return restored;
  }
  function saveSlipDraft(){
    if(state.bets.length===0){
      localStorage.removeItem(BET_SLIP_STORAGE_KEY);
      return;
    }
    const selectionsWithOdds = state.bets.map(bet=>{
      const match = matches.find(m=>m.id===bet.id);
      const odd = Number(match?.odds?.[bet.pick] || 0);
      return { id: bet.id, pick: bet.pick, odd: Number.isFinite(odd) ? odd : 0 };
    });
    set(BET_SLIP_STORAGE_KEY,{ savedAt: Date.now(), selections: selectionsWithOdds });
  }
  const state = { balance:get('balance',250000), bets:loadSlipDraft(), transactions:getList('transactions',[{type:'Deposit',amount:250000,date:new Date(Date.now()-86400000).toISOString(),status:'Completed',ref:'BP-10482'}]), history:loadHistory(), historyFilter:get('historyFilter','all'), marketSport:marketSport, virtualLeague:get('virtualLeague','All'), virtualMarket:get('virtualMarket','1X2'), footballMarket:get('footballMarket','1X2'), env:'production' };
  function getSlipOddsChanges(){
    if(!restoredSlipOddsMap.size || !state.bets.length) return [];
    return state.bets.map(selection=>{
      const key = `${selection.id}:${selection.pick}`;
      const previousOdd = restoredSlipOddsMap.get(key);
      if(!Number.isFinite(previousOdd)) return null;
      const match = matches.find(m=>m.id===selection.id);
      const currentOdd = Number(match?.odds?.[selection.pick]);
      if(!Number.isFinite(currentOdd)) return null;
      if(Math.abs(currentOdd - previousOdd) < 0.001) return null;
      return { id: selection.id, pick: selection.pick, previousOdd, currentOdd };
    }).filter(Boolean);
  }
  function removeChangedOddsSelections(){
    const changed = getSlipOddsChanges();
    if(!changed.length) return 0;
    const changedKeys = new Set(changed.map(item=>`${item.id}:${item.pick}`));
    state.bets = state.bets.filter(selection=>!changedKeys.has(`${selection.id}:${selection.pick}`));
    return changed.length;
  }
  async function syncStateFromApi(){
    const token = localStorage.getItem('authToken');
    if(!token) return;
    try {
      const [me,wallet,txs,bets] = await Promise.all([
        apiFetch('/auth/me',{auth:true}),
        apiFetch('/wallet',{auth:true}),
        apiFetch('/transactions',{auth:true}),
        apiFetch('/bets/history',{auth:true})
      ]);

      if(me?.user?.name) localStorage.setItem('username', me.user.name);
      if(typeof wallet?.balance === 'number') {
        state.balance = wallet.balance;
        set('balance', state.balance);
      }
      if(Array.isArray(txs?.transactions)) {
        state.transactions = txs.transactions;
        set('transactions', state.transactions);
      }
      if(Array.isArray(bets?.history)) {
        state.history = bets.history;
        set('betHistory', state.history);
      }
    } catch {
      // Use local state if backend API is unavailable.
    }
  }

  async function fetchEnvInfo() {
    try {
      const base = API_BASE.replace(/\/api$/, '');
      const r = await fetch(`${base}/api/info`);
      if (r.ok) {
        const data = await r.json();
        state.env = data.environment || 'production';
      }
    } catch {
      /* non-critical — default 'production' is safe */
    }
  }

  const normalizedVirtualLeague = normalizeVirtualLeagueLabel(state.virtualLeague);
  if (normalizedVirtualLeague && normalizedVirtualLeague !== state.virtualLeague) {
    state.virtualLeague = normalizedVirtualLeague;
    set('virtualLeague', state.virtualLeague);
  }
  let virtualRefreshTimer = null;
  let virtualCountdownTimer = null;
  let virtualNextRefreshAt = 0;
  let virtualRoundTransitioning = false;
  let oddBtnSelectionBound = false;

  function randomGoals() {
    return Math.floor(Math.random() * 5);
  }

  function buildPickedGamesResultsFromSelections(selections){
    return (Array.isArray(selections) ? selections : [])
      .map(sel => {
        const match = matches.find(m => m.id === sel.id);
        if(!match) return null;
        const outcomes = marketOutcomeNames(match);
        const settledPick = Math.floor(Math.random() * Math.max(1, match.odds.length));
        const hs = randomGoals();
        const as = randomGoals();
        return {
          id: match.id,
          home: match.home,
          away: match.away,
          hs,
          as,
          selected: outcomes[sel.pick] || 'Pick',
          outcome: outcomes[settledPick] || 'Result',
          won: Number(sel.pick) === settledPick
        };
      })
      .filter(Boolean);
  }

  function scheduleVirtualLiveWatch(selections, delayMs=240000){
    const virtualSelections = (Array.isArray(selections) ? selections : []).filter(sel => {
      const match = matches.find(m => m.id === sel.id);
      return match ? match.sport === 'Virtuals' : false;
    });
    if(!virtualSelections.length) return false;

    const key = 'virtualLiveWatch';
    const existing = get(key, null);
    const triggerAt = Date.now() + delayMs;
    const nextPayload = {
      triggerAt: existing?.triggerAt ? Math.min(existing.triggerAt, triggerAt) : triggerAt,
      selections: existing?.selections?.length ? existing.selections : virtualSelections
    };
    set(key, nextPayload);
    return true;
  }

  function clearVirtualLiveWatch(){
    localStorage.removeItem('virtualLiveWatch');
  }

  function launchVirtualLiveWatch(){
    const payload = get('virtualLiveWatch', null);
    const selections = Array.isArray(payload?.selections) ? payload.selections : [];
    const results = buildPickedGamesResultsFromSelections(selections);
    if(!results.length) return false;
    localStorage.setItem('liveTvSlipResults', JSON.stringify({
      createdAt: new Date().toISOString(),
      results
    }));
    clearVirtualLiveWatch();
    location.href = 'watch-virtual.html?mode=slip';
    return true;
  }

  function checkVirtualLiveWatch(){
    if(page === 'watch-virtual') return;
    const payload = get('virtualLiveWatch', null);
    if(!payload?.triggerAt || !Array.isArray(payload?.selections) || !payload.selections.length) return;
    if(Date.now() < Number(payload.triggerAt)) return;
    launchVirtualLiveWatch();
  }

  function normalizedVirtualOdds(match){
    if (match.sport !== 'Virtuals') return match.odds;
    if (Array.isArray(match.odds) && match.odds.length >= 12) return match.odds;
    const idSeed = String(match.id || '').split('').reduce((sum,ch)=>sum + ch.charCodeAt(0), 0);
    const swing = (idSeed % 9) / 100;
    const clampOdd = (value,min=1.20,max=9.50) => Number(Math.min(max,Math.max(min,value)).toFixed(2));
    let home = Number(match.odds?.[0] || 2.25);
    let draw = Number(match.odds?.[1] || 3.30);
    let away = Number(match.odds?.[2] || 3.05);

    // Around 30% of fixtures have a stronger favorite with bigger underdog prices.
    if (idSeed % 10 <= 2) {
      const homeFav = idSeed % 2 === 0;
      const favoriteOdd = clampOdd(1.48 + ((idSeed % 33) / 100), 1.38, 2.05);
      const underdogOdd = clampOdd(4.65 + ((idSeed % 39) / 10), 4.60, 8.80);
      const drawOdd = clampOdd(3.85 + ((idSeed % 27) / 20), 3.80, 5.70);
      home = homeFav ? favoriteOdd : underdogOdd;
      away = homeFav ? underdogOdd : favoriteOdd;
      draw = drawOdd;
    }

    const over = Number((1.78 + swing).toFixed(2));
    const under = Number((2.04 - swing).toFixed(2));
    const gg = Number((1.74 + swing).toFixed(2));
    const ng = Number((2.10 - swing).toFixed(2));
    const over35 = Number((2.10 + swing).toFixed(2));
    const under35 = Number((1.74 - swing).toFixed(2));
    const clampDC = (v) => Number(Math.min(2.20, Math.max(1.05, v)).toFixed(2));
    const dc1X = clampDC(1 / (1/home + 1/draw));
    const dc12 = clampDC(1 / (1/home + 1/away));
    const dcX2 = clampDC(1 / (1/draw + 1/away));
    return [home,draw,away,over,under,gg,ng,over35,under35,dc1X,dc12,dcX2];
  }

  function freshVirtualOdds(match){
    const homeSeed = String(match.home || '').split('').reduce((sum,ch)=>sum + ch.charCodeAt(0), 0);
    const awaySeed = String(match.away || '').split('').reduce((sum,ch)=>sum + ch.charCodeAt(0), 0);
    const seedSwing = ((homeSeed - awaySeed) % 14) / 100;
    const randomShift = () => (Math.random() * 0.36) - 0.18;
    const clampOdd = (value,min=1.20,max=9.50) => Number(Math.min(max,Math.max(min,value)).toFixed(2));

    let home = clampOdd(2.35 - seedSwing + randomShift());
    let draw = clampOdd(3.20 + Math.abs(seedSwing * 1.2) + randomShift(), 2.60, 5.50);
    let away = clampOdd(2.35 + seedSwing + randomShift());

    // Some rounds should show bigger odds for clear underdogs.
    if (Math.random() < 0.35) {
      const homeFav = Math.random() < 0.5;
      const favoriteOdd = clampOdd(1.36 + Math.random() * 0.62, 1.32, 2.08);
      const underdogOdd = clampOdd(4.60 + Math.random() * 4.10, 4.50, 8.90);
      const drawOdd = clampOdd(3.85 + Math.random() * 2.10, 3.75, 5.95);
      home = homeFav ? favoriteOdd : underdogOdd;
      away = homeFav ? underdogOdd : favoriteOdd;
      draw = drawOdd;
    }

    const over25 = clampOdd(1.78 + randomShift(), 1.40, 2.60);
    const under25 = clampOdd(2.02 + randomShift(), 1.55, 2.90);
    const gg = clampOdd(1.80 + randomShift(), 1.45, 2.70);
    const ng = clampOdd(2.00 + randomShift(), 1.60, 3.20);
    const over35 = clampOdd(2.10 + randomShift(), 1.75, 3.40);
    const under35 = clampOdd(1.72 + randomShift(), 1.30, 2.60);

    const clampDC = (v) => Number(Math.min(2.20, Math.max(1.05, v)).toFixed(2));
    const dc1X = clampDC(1 / (1/home + 1/draw));
    const dc12 = clampDC(1 / (1/home + 1/away));
    const dcX2 = clampDC(1 / (1/draw + 1/away));
    return [home,draw,away,over25,under25,gg,ng,over35,under35,dc1X,dc12,dcX2];
  }

  function normalizedFootballOdds(match){
    if (match.sport !== 'Football') return match.odds;
    let baseOdds = match.odds;
    if (!Array.isArray(baseOdds)) {
      baseOdds = [
        Number(match.odds?.home || 2.20),
        Number(match.odds?.draw || 3.30),
        Number(match.odds?.away || 3.10)
      ];
    }
    if (baseOdds.length >= 7) return baseOdds;
    const idSeed = String(match.id || '').split('').reduce((sum,ch)=>sum + ch.charCodeAt(0), 0);
    const swing = (idSeed % 9) / 100;
    return [
      Number(baseOdds[0] || 2.20),
      Number(baseOdds[1] || 3.30),
      Number(baseOdds[2] || 3.10),
      Number((1.78 + swing).toFixed(2)),
      Number((2.04 - swing).toFixed(2)),
      Number((1.74 + swing).toFixed(2)),
      Number((2.10 - swing).toFixed(2))
    ];
  }

  function matchLogo(match, side){
    const teamName = side === 'home' ? match.home : match.away;
    const defaultLogo = logoFor(teamName);
    const explicitPath = side === 'home' ? match.homeLogo : match.awayLogo;
    const legacyLogo = side === 'home' ? match.homeImg : match.awayImg;
    if (typeof explicitPath === 'string' && explicitPath.trim()) {
      return { primary: explicitPath, secondary: defaultLogo.primary, fallback: defaultLogo.fallback };
    }
    if (legacyLogo && typeof legacyLogo === 'object' && legacyLogo.primary) {
      return {
        primary: legacyLogo.primary,
        secondary: legacyLogo.secondary || defaultLogo.primary,
        fallback: legacyLogo.fallback || defaultLogo.fallback
      };
    }
    return defaultLogo;
  }

  function toSlug(value=''){
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g,'-')
      .replace(/^-+|-+$/g,'') || 'match';
  }

  function mapJsonMatch(raw, index){
    const home = String(raw?.home || 'Home').trim();
    const away = String(raw?.away || 'Away').trim();
    const leagueName = String(raw?.league || 'Premier League').trim();
    const league = leagueName.includes(' · ') ? leagueName : `England · ${leagueName}`;
    const id = raw?.id || `${toSlug(home)}-${toSlug(away)}-${index+1}`;
    return {
      id,
      sport: String(raw?.sport || 'Football'),
      league,
      flag: raw?.flag || '🏴',
      time: raw?.time || '15:00',
      date: raw?.date || 'Saturday',
      home,
      away,
      homeLogo: raw?.homeLogo || '',
      awayLogo: raw?.awayLogo || '',
      odds: raw?.odds || {},
      live: Boolean(raw?.live)
    };
  }

  async function hydrateMatchesFromJson(){
    try {
      const response = await fetch('data/matches.json', { cache: 'no-store' });
      if (!response.ok) return;
      const json = await response.json();
      if (!Array.isArray(json) || !json.length) return;

      const incoming = json.map(mapJsonMatch);
      const existingIds = new Set(matches.map(m => m.id));
      incoming.forEach(m => {
        if (!existingIds.has(m.id)) matches.push(m);
      });
    } catch (e) {
      // Keep built-in fixtures when external JSON is unavailable.
    }
  }

  async function hydrateMatchesFromApi(){
    try {
      const payload = await apiFetch('/matches');
      const incoming = Array.isArray(payload.matches) ? payload.matches : [];
      if(!incoming.length) return;
      const existingIds = new Set(matches.map(m=>m.id));
      incoming.forEach(raw=>{
        if(existingIds.has(raw.id)) return;
        matches.push({
          id: String(raw.id),
          sport: String(raw.sport || 'Football'),
          league: String(raw.league || 'League'),
          flag: raw.sport==='Basketball'?'🇺🇸':(raw.sport==='Virtuals'?'V':'🏴'),
          time: String(raw.time || raw.time_label || '15:00'),
          date: String(raw.date || raw.date_label || 'Today'),
          home: String(raw.home || 'Home'),
          away: String(raw.away || 'Away'),
          homeImg: logoFor(String(raw.home || 'default')),
          awayImg: logoFor(String(raw.away || 'default')),
          odds: Array.isArray(raw.odds) ? raw.odds : [2.0,3.0,3.5],
          live: Boolean(raw.live)
        });
      });
    } catch {
      // Keep local fixtures when backend API is unavailable.
    }
  }

  await hydrateMatchesFromApi();
  await hydrateMatchesFromJson();
  matches.forEach(match=>{ 
    if(match.sport==='Virtuals') match.odds = normalizedVirtualOdds(match);
    if(match.sport==='Football') match.odds = normalizedFootballOdds(match);
  });

  function splitMatchTeams(match=''){
    const parts = String(match).split(' - ');
    return { home: parts[0] || 'Home team', away: parts[1] || 'Away team' };
  }
  function outcomeText(bet){
    if (bet.result === 'Pending') return 'match has not started';
    if (bet.outcome) return bet.outcome;
    if (bet.result === 'Won') return bet.team || 'your selection';
    return 'a different match result';
  }
  function betReasonText(bet){
    if (bet.reason) return bet.reason;
    const teams = splitMatchTeams(bet.match);
    const selected = bet.team || 'your selection';
    const finalOutcome = outcomeText(bet);
    if (bet.result === 'Pending') return 'This bet is pending until kickoff. Results will appear once the game starts playing.';
    if (bet.result === 'Won') return `You selected ${selected}, and the match ended in ${finalOutcome}.`;
    return `You selected ${selected}, but ${teams.home} vs ${teams.away} ended in ${finalOutcome}.`;
  }
  function historyInsightCard(bet){
    const teams = splitMatchTeams(bet.match);
    const finalOutcome = outcomeText(bet);
    const payout = bet.result === 'Won' ? bet.stake * bet.odd : 0;
    return `<div class="card-head"><h3>Bet breakdown</h3><span class="status ${bet.result.toLowerCase()}">${bet.result}</span></div><div class="card-body"><div class="history-grid"><div class="history-line"><span>Match</span><strong>${teams.home} vs ${teams.away}</strong></div><div class="history-line"><span>Your pick</span><strong>${bet.team || 'Selection'} @ ${Number(bet.odd).toFixed(2)}</strong></div><div class="history-line"><span>Final result</span><strong>${finalOutcome}${bet.score ? ` (${bet.score})` : ''}</strong></div><div class="history-line"><span>Stake / Return</span><strong>${money(bet.stake)} / ${money(payout)}</strong></div></div><p class="history-reason">${betReasonText(bet)}</p></div>`;
  }
  function showHistoryInsight(betId){
    const selected = state.history.find(b => String(b.id) === String(betId));
    const mount = document.getElementById('historyInsight');
    if (!selected || !mount) return;
    mount.innerHTML = historyInsightCard(selected);
    document.querySelectorAll('[data-history-open]').forEach(el=>el.classList.toggle('active',el.dataset.historyOpen===String(betId)));
  }
  function getHistoryBetFromQuery(){
    if (page !== 'history') return null;
    const betId = new URLSearchParams(location.search).get('bet');
    if (!betId) return null;
    return state.history.find(b => String(b.id) === String(betId)) || null;
  }
  function filteredHistory(){
    if (state.historyFilter === 'won') return state.history.filter(b => b.result === 'Won');
    if (state.historyFilter === 'lost') return state.history.filter(b => b.result === 'Lost');
    if (state.historyFilter === 'pending') return state.history.filter(b => b.result === 'Pending');
    return state.history;
  }
  function applyHistoryFilter(filter){
    state.historyFilter = ['all','won','lost','pending'].includes(filter) ? filter : 'all';
    set('historyFilter', state.historyFilter);
    if (page !== 'history') return;
    const mount = document.getElementById('pageContent');
    if (!mount) return;
    mount.innerHTML = renderHistory();
    bind();
  }
  function renderHistoryCards(){
    const history = JSON.parse(
      localStorage.getItem("betHistory")
    ) || [];

    let container = document.getElementById(
      "historyContainer"
    );

    if (!container) {
      const mount = document.getElementById('pageContent');
      if (!mount) return;
      mount.insertAdjacentHTML('afterbegin','<div id="historyContainer"></div>');
      container = document.getElementById("historyContainer");
    }

    if (!container) return;

    container.innerHTML = '';

    history.forEach(bet => {

        container.innerHTML += `
        <div class="history-card">

            <h3>${bet.status}</h3>

            <p>
                Stake:
                ₦${bet.stake}
            </p>

            <p>
                Odds:
                ${bet.odds}
            </p>

            <p>
                Payout:
                ₦${bet.payout}
            </p>

            <small>
                ${bet.date}
            </small>

        </div>
    `;
    });
  }
  function applyMarketSportFilter(sport){
    const allowed=['Popular','Football','Basketball','Virtuals'];
    state.marketSport = allowed.includes(sport) ? sport : 'Popular';
    set('marketSport', state.marketSport);
  }
  function marketLabelsFor(match){
    if (match.sport === 'Basketball') return ['1','2'];
    if (match.sport === 'Virtuals') return ['1','X','2','O2.5','U2.5','GG','NG','O3.5','U3.5','1X','12','X2'];
    if (match.sport === 'Football') return ['1','X','2','O2.5','U2.5','GG','NG'];
    return ['1','X','2'];
  }
  function marketOutcomeNames(match){
    if (match.sport === 'Basketball') return [match.home,match.away];
    if (match.sport === 'Virtuals') return [match.home,'Draw',match.away,'O2.5','U2.5','GG','NG','O3.5','U3.5','Home or Draw','Home or Away','Draw or Away'];
    if (match.sport === 'Football') return [match.home,'Draw',match.away,'O2.5','U2.5','GG','NG'];
    return [match.home,'Draw',match.away];
  }
  function marketTypeLabel(match,pick){
    if (match.sport === 'Basketball') return 'Match winner';
    if (match.sport === 'Virtuals' || match.sport === 'Football') {
      if (pick <= 2) return 'Match result';
      if (pick <= 4) return 'Total goals 2.5';
      if (pick >= 9) return 'Double chance';
      if (pick >= 7) return 'Total goals 3.5';
      return 'Both teams to score';
    }
    return 'Match result';
  }
  function shortTeamOddLabel(name){
    const clean=String(name||'').trim();
    if(!clean) return '';
    if(clean.length<=9) return clean;
    const words=clean.split(' ').filter(Boolean);
    if(words.length===1) return words[0].slice(0,7);
    if(words.length===2) return `${words[0].slice(0,1)}.${words[1].slice(0,5)}`;
    return words.map(w=>w[0]).join('').slice(0,5).toUpperCase();
  }
  function filteredMatchesBySport(){
    if (state.marketSport === 'Football') return matches.filter(m=>m.sport==='Football');
    if (state.marketSport === 'Basketball') return matches.filter(m=>m.sport==='Basketball');
    if (state.marketSport === 'Virtuals') {
      const virtuals = matches.filter(m=>m.sport==='Virtuals');
      if (state.virtualLeague === 'All') return virtuals;
      const tokens = virtualLeagueTokens(state.virtualLeague);
      return virtuals.filter(m => {
        const league = displayLeagueName(m.league);
        return tokens.some(token => league.includes(token));
      });
    }
    return matches;
  }

  function virtualLeagueTabs(){
    return `<div class="virtual-league-tabs">${VIRTUAL_LEAGUES.map(league=>`<button class="virtual-tab ${state.virtualLeague===league?'active':''}" data-virtual-league="${league}">${league}</button>`).join('')}</div>`;
  }

  function virtualMarketLabel(market){
    const labels = {
      '1X2': ['Match result', '1X2'],
      'O2.5': ['Over 2.5 goals', 'O2.5'],
      'U2.5': ['Under 2.5 goals', 'U2.5'],
      'GG/NG': ['Both teams to score', 'GG/NG'],
      'O3.5': ['Over 3.5 goals', 'O3.5'],
      'U3.5': ['Under 3.5 goals', 'U3.5'],
      '1X': ['Home or Draw', '1X'],
      '12': ['Home or Away', '12'],
      'X2': ['Draw or Away', 'X2']
    };
    return labels[market] || [market, market];
  }

  function virtualMarketTitle(market){
    return virtualMarketLabel(market)[0];
  }

  function virtualMarketBar(){
    const markets=['1X2','O2.5','U2.5','GG/NG','O3.5','U3.5'];
    const dcOptions=['1X','12','X2'];
    return `<div class="virtual-market-wrap"><div class="virtual-market-bar">${markets.map(m=>{ const [label,sub]=virtualMarketLabel(m); return `<button class="virtual-market-tab ${state.virtualMarket===m?'active':''}" data-virtual-market="${m}"><span>${label}</span><small>${sub}</small></button>`; }).join('')}</div><div class="virtual-round-meta"><span>Next Round Starts</span><strong id="virtualRoundCountdown">4:00</strong><div class="virtual-dc-bar">${dcOptions.map(m=>{ const [label]=virtualMarketLabel(m); return `<button class="virtual-dc-tab ${state.virtualMarket===m?'active':''}" data-virtual-market="${m}">${m}</button>`; }).join('')}</div></div><button class="button secondary small" data-virtual-refresh>Refresh rounds</button></div>`;
  }
  function footballMarketBar(){
    const footballMatches = matches.filter(m => m.sport === 'Football');
    const firstMatch = footballMatches[0];
    const o25Odds = firstMatch ? `${firstMatch.odds[3].toFixed(2)} / ${firstMatch.odds[4].toFixed(2)}` : '—';
    const ggngOdds = firstMatch ? `${firstMatch.odds[5].toFixed(2)} / ${firstMatch.odds[6].toFixed(2)}` : '—';
    const x1x2Odds = firstMatch ? `${firstMatch.odds[0].toFixed(2)} ${firstMatch.odds[1].toFixed(2)} ${firstMatch.odds[2].toFixed(2)}` : '—';
    
    return `<div class="virtual-market-wrap"><div class="virtual-market-bar">${[
      {label:'1X2', odds: x1x2Odds, key: '1X2'},
      {label:'O2.5', odds: o25Odds, key: 'O2.5'},
      {label:'GG/NG', odds: ggngOdds, key: 'GG/NG'}
    ].map(m=>`<button class="virtual-market-tab ${state.footballMarket===m.key?'active':''}" data-football-market="${m.key}"><span>${m.odds}</span></button>`).join('')}</div></div>`;
  }
  function navItem(href,key,label,badge='') { return `<a class="nav-item ${page===key?'active':''}" href="${href}">${icons[key]||icons.sports}<span>${label}</span>${badge?`<b class="nav-badge">${badge}</b>`:''}</a>`; }
  function shell() {
    const [kicker,name]=titles[page]||['BETPRO','Sportsbook'];
    const adminLink = localStorage.getItem('adminLoggedIn') ? '<a href="admin.html" class="button secondary small full" style="margin-bottom: 8px;">🛡️ Admin Panel</a>' : '';
    const stagingBanner = state.env === 'staging'
      ? `<div class="staging-banner" role="alert"><span class="staging-pulse"></span>⚠ STAGING ENVIRONMENT — Test only. Do not use real money.</div>`
      : '';
    if (state.env === 'staging') document.body.classList.add('has-staging-banner');
    document.body.innerHTML = stagingBanner + `<div class="app-shell"><aside class="sidebar"><a class="brand" href="dashboard.html"><span class="brand-mark">B</span><span>BET<span>PRO</span></span></a><div class="nav-label">Sportsbook</div><nav class="nav-list">${navItem('dashboard.html','dashboard','Overview')}${navItem('sports.html','sports','Sports')}${navItem('football.html','football','Football')}${navItem('basketball.html','basketball','Basketball')}${navItem('virtual.html','virtuals','Virtuals League')}${navItem('live.html','live','Live','12')}</nav><div class="nav-label">My account</div><nav class="nav-list">${navItem('history.html','history','Bet history')}${navItem('wallet.html','wallet','Wallet')}${navItem('transaction.html','transactions','Transactions')}${navItem('profile.html','profile','Profile')}${navItem('affiliate.html','affiliate','Referrals')}${navItem('kyc.html','kyc','Verify ID')}</nav><div class="sidebar-foot">${adminLink}<div class="support-card"><strong>Need a hand?</strong><p>Our support team is available around the clock.</p><a href="support.html" class="button secondary small full">💬 Contact support</a></div></div></aside><main class="app-main"><header class="topbar"><div class="topbar-left"><button class="icon-button menu-toggle" aria-label="Open menu">${icons.menu}</button><div><div class="page-kicker">${kicker}</div><h1 class="page-name">${name}</h1></div></div><div class="topbar-right"><a class="balance" href="wallet.html"><small>Balance</small><strong id="navBalance">${money(state.balance)}</strong></a><button class="icon-button" aria-label="Notifications" data-toast="You’re all caught up.">${icons.bell}</button><a class="profile-chip" href="profile.html"><span class="avatar">LU</span><div><strong>Linda User</strong></div></a></div></header><div class="content" id="pageContent"></div></main></div><nav class="mobile-nav">${mobileLink('dashboard.html','dashboard','Home')}${mobileLink('sports.html','sports','Sports')}${mobileLink('live.html','live','Live')}${mobileLink('history.html','history','Bets')}${mobileLink('wallet.html','wallet','Wallet')}${mobileLink('virtual.html','virtuals','Virtuals League')}${mobileLink('support.html','support','Help')}</nav><a class="support-fab" href="support.html" aria-label="Get help from support">💬 Help</a><div class="toast-region" aria-live="polite"></div>`;
  }
  function mobileLink(href,key,label){ return `<a href="${href}" class="${page===key?'active':''}">${icons[key]||icons.sports}<span>${label}</span></a>`; }
  function sportStrip(){ return ``; }
  function matchRows(filter='') {
    const source=filteredMatchesBySport();
    const visible=source.filter(m=>{
      const league = m.sport==='Virtuals' ? displayLeagueName(m.league) : m.league;
      return (m.home+' '+m.away+' '+league).toLowerCase().includes(filter.toLowerCase());
    });
    const groups={};
    visible.forEach(m=>{
      const league = m.sport==='Virtuals' ? displayLeagueName(m.league) : m.league;
      (groups[league]??=[]).push(m);
    });
    if(!visible.length) return `<div class="card empty-state"><strong>No matching events</strong><p>Try another team or competition.</p></div>`;
    return Object.entries(groups).map(([league,items])=>`<section class="league" data-league="${league}"><button class="league-head" type="button" aria-expanded="true"><span class="league-icon">${items[0].flag}</span><div><strong>${league.split(' · ')[1]}</strong><br><span>${league.split(' · ')[0]}</span></div><span class="chevron">⌄</span></button><div class="league-body">${items.map(matchRow).join('')}</div></section>`).join('');
  }
  function matchRowsByDate(filter='') {
    const source=filteredMatchesBySport();
    const visible=source.filter(m=>{
      const league = m.sport==='Virtuals' ? displayLeagueName(m.league) : m.league;
      return (m.home+' '+m.away+' '+league+' '+m.date).toLowerCase().includes(filter.toLowerCase());
    });
    const leagues={};
    visible.forEach(m=>{
      const league = m.sport==='Virtuals' ? displayLeagueName(m.league) : m.league;
      (leagues[league]??=[]).push(m);
    });
    if(!visible.length) return `<div class="card empty-state"><strong>No matching events</strong><p>Try another team or competition.</p></div>`;
    return Object.entries(leagues).map(([league,items])=>{
      const dates={};
      items.forEach(m=>(dates[m.date]??=[]).push(m));
      return `<section class="league" data-league="${league}"><button class="league-head" type="button" aria-expanded="true"><span class="league-icon">${items[0].flag}</span><div><strong>${league.split(' · ')[1]}</strong><br><span>${league.split(' · ')[0]}</span></div><span class="chevron">⌄</span></button><div class="league-body">${Object.entries(dates).map(([date,dayItems])=>`<div class="kickoff-group"><div class="kickoff-group-head">${date}</div>${dayItems.map(matchRow).join('')}</div>`).join('')}</div></section>`;
    }).join('');
  }
  function matchRow(m){
    const labels=marketLabelsFor(m);
    const homeLogo=matchLogo(m,'home'), awayLogo=matchLogo(m,'away');
    const matchOdds=m.odds;
    const getCurrentMarket = () => {
      if (m.sport==='Virtuals') return state.virtualMarket;
      if (m.sport==='Football') return state.footballMarket;
      return '1X2';
    };
    if (m.sport==='Virtuals' || m.sport==='Football') {
      // Render only the odds for the current market selection
      const currentMarket = getCurrentMarket();
      const isVirtualTotals = m.sport==='Virtuals' && (currentMarket==='O2.5' || currentMarket==='U2.5' || currentMarket==='GG/NG' || currentMarket==='O3.5' || currentMarket==='U3.5');
      const gridClass = isVirtualTotals ? 'odds-grid virtual-main odds-grid--totals' : 'odds-grid virtual-main';
      let oddsIndices = [0,1,2]; // Default to 1X2
      let oddsLabels = ['1','X','2'];
      let outcomeNames = [m.home, 'Draw', m.away];
      
      if (currentMarket === 'O2.5') {
        oddsIndices = [3,4];
        oddsLabels = ['O2.5','U2.5'];
        outcomeNames = ['O2.5','U2.5'];
      } else if (currentMarket === 'U2.5') {
        oddsIndices = [4,3];
        oddsLabels = ['U2.5','O2.5'];
        outcomeNames = ['U2.5','O2.5'];
      } else if (currentMarket === 'GG/NG') {
        oddsIndices = [5,6];
        oddsLabels = ['GG','NG'];
        outcomeNames = ['GG','NG'];
      } else if (currentMarket === 'O3.5' && m.sport==='Virtuals') {
        oddsIndices = [7,8];
        oddsLabels = ['O3.5','U3.5'];
        outcomeNames = ['O3.5','U3.5'];
      } else if (currentMarket === 'U3.5' && m.sport==='Virtuals') {
        oddsIndices = [8,7];
        oddsLabels = ['U3.5','O3.5'];
        outcomeNames = ['U3.5','O3.5'];
      } else if (currentMarket === '1X' && m.sport==='Virtuals') {
        oddsIndices = [9];
        oddsLabels = ['1X'];
        outcomeNames = ['Home or Draw'];
      } else if (currentMarket === '12' && m.sport==='Virtuals') {
        oddsIndices = [10];
        oddsLabels = ['12'];
        outcomeNames = ['Home or Away'];
      } else if (currentMarket === 'X2' && m.sport==='Virtuals') {
        oddsIndices = [11];
        oddsLabels = ['X2'];
        outcomeNames = ['Draw or Away'];
      }

      const marketNote = '';
      
      const mainOdds = oddsIndices.map((i, idx)=>{ 
        const aria=outcomeNames[idx]; 
        const oddValue = Number(matchOdds?.[i] || 1.01);
        return `<button class="odd is-focused" data-bet="${m.id}" data-pick="${i}" aria-label="Bet ${aria} at ${oddValue}"><span>${oddsLabels[idx]}</span><strong>${oddValue.toFixed(2)}</strong></button>`; 
      }).join('');
      const watchBtn = '';
      return `<article class="match-row"><div class="teams-mini" style="flex:1;"><div class="team-mini"><img src="${homeLogo.primary}" data-alt1="${homeLogo.secondary}" data-alt2="${homeLogo.fallback}" onerror="if(this.dataset.alt1){this.src=this.dataset.alt1;this.dataset.alt1='';}else if(this.dataset.alt2){this.src=this.dataset.alt2;this.dataset.alt2='';}else{this.onerror=null;}" alt=""><span>${m.home}</span></div><div class="team-mini"><img src="${awayLogo.primary}" data-alt1="${awayLogo.secondary}" data-alt2="${awayLogo.fallback}" onerror="if(this.dataset.alt1){this.src=this.dataset.alt1;this.dataset.alt1='';}else if(this.dataset.alt2){this.src=this.dataset.alt2;this.dataset.alt2='';}else{this.onerror=null;}" alt=""><span>${m.away}</span></div>${watchBtn}</div><div class="odds-stack">${marketNote}<div class="${gridClass}">${mainOdds}</div></div></article>`;
    }
    const oddsMarkup=labels.map((label,i)=>`<button class="odd" data-bet="${m.id}" data-pick="${i}" aria-label="Bet ${label} at ${matchOdds[i]}"><span>${label}</span><strong>${matchOdds[i].toFixed(2)}</strong></button>`).join('');
    return `<article class="match-row"><div class="match-meta"><div class="match-time"><strong>${m.live?'LIVE':m.time}</strong><span class="${m.live?'match-live':''}">${m.live?'64′ · 1–1':m.date}</span></div></div><div class="teams-mini"><div class="team-mini"><img src="${homeLogo.primary}" data-alt1="${homeLogo.secondary}" data-alt2="${homeLogo.fallback}" onerror="if(this.dataset.alt1){this.src=this.dataset.alt1;this.dataset.alt1='';}else if(this.dataset.alt2){this.src=this.dataset.alt2;this.dataset.alt2='';}else{this.onerror=null;}" alt=""><span>${m.home}</span></div><div class="team-mini"><img src="${awayLogo.primary}" data-alt1="${awayLogo.secondary}" data-alt2="${awayLogo.fallback}" onerror="if(this.dataset.alt1){this.src=this.dataset.alt1;this.dataset.alt1='';}else if(this.dataset.alt2){this.src=this.dataset.alt2;this.dataset.alt2='';}else{this.onerror=null;}" alt=""><span>${m.away}</span></div></div><div class="odds-stack"><div class="odds-grid">${oddsMarkup}</div></div></article>`;
  }
  function latestBookedBet(){ return getList('bookedBets')[0] || null; }
  function bookingCodeFooter(){ const booked=latestBookedBet(); if(!booked) return `<div class="booked-code-empty">No booking code yet.</div>`; return `<div class="booked-code-card"><small>Latest booking code</small><strong>${booked.gameCode}</strong><button class="button secondary small" id="copyBookedCode" type="button">Copy code</button></div>`; }
  function betSlip(){ return `<aside class="card betslip"><div class="card-head"><h3>Parlay <span id="betCount">${state.bets.length?'('+state.bets.length+')':''}</span></h3><button class="remove-bet" id="clearBet">Clear</button></div><div id="betContent">${betContent()}</div><div id="bookingCodeFooter" class="booking-code-footer">${bookingCodeFooter()}</div></aside>`; }
  function betContent(){ if(state.bets.length===0) return `<div class="betslip-empty"><span class="empty-icon">＋</span><strong>Your bet slip is empty</strong><p>Click odds to add multiple games.</p></div>`; const totalOdds=state.bets.reduce((sum,b)=>{const m=matches.find(x=>x.id===b.id);return sum*m.odds[b.pick];},1); const selections=state.bets.map(b=>{const m=matches.find(x=>x.id===b.id);const names=marketOutcomeNames(m);return `<div class="bet-item" data-bet-id="${b.id}"><div class="bet-item-head"><small>${marketTypeLabel(m,b.pick)}</small><button class="remove-bet-item" data-bet-id="${b.id}">×</button></div><div class="market-label"><strong>${names[b.pick]}</strong><b>${m.odds[b.pick].toFixed(2)}</b></div><small>${m.home} – ${m.away}</small></div>`}).join(''); return `<div class="card-body"><div class="bet-selections">${selections}</div><div class="field"><label for="stake">STAKE</label><div class="input-wrap"><input id="stake" type="number" min="100" step="100" placeholder="0.00"><span>NGN</span></div><div class="stake-presets" aria-label="Quick stake presets"><button type="button" class="stake-preset" data-stake-preset="500">500</button><button type="button" class="stake-preset" data-stake-preset="1000">1000</button><button type="button" class="stake-preset" data-stake-preset="5000">5000</button><button type="button" class="stake-preset" data-stake-preset="10000">10000</button></div><div id="stakeError" class="stake-error" aria-live="polite"></div><div id="stakeHelper" class="stake-helper" aria-live="polite">Enter stake to see estimated payout at current odds.</div></div><div class="summary-line"><span>Total odds (${state.bets.length} games)</span><strong>${totalOdds.toFixed(2)}</strong></div><div class="summary-line payout"><span>Potential payout</span><strong id="payout">${money(0)}</strong></div><div class="bet-actions"><button class="button" id="bookBet">Book bet</button><button class="button" id="placeBet">Place bet</button></div><div class="book-code-panel"><label for="bookCodeInput">Enter booking code to get game</label><div class="book-code-row"><input id="bookCodeInput" type="text" placeholder="e.g., BOOK-ABC-DEFG-HIJ" style="text-transform:uppercase;"><button class="button secondary small" id="findBookCode" type="button">Get game</button></div><div id="bookCodeResult" class="book-code-result"></div></div><div class="trust-line"><span>🔒 Secure</span><span>✓ Instant confirmation</span></div></div>`; }
  function sectionHeader(title,sub,search=true){ return `<div class="section-head"><div>${title?`<h2>${title}</h2>`:''}<p>${sub}</p></div>${search?'<input class="search" id="matchSearch" type="search" placeholder="Search teams…" aria-label="Search teams">':''}</div>`; }
  function getAnnouncements(){ const announcements=JSON.parse(localStorage.getItem('announcements')||'[]'); return announcements.slice(-1).map(a=>`<div style="background:linear-gradient(135deg,var(--brand),#0a0f1a);padding:16px;border-radius:8px;margin-bottom:20px;color:white;"><strong>${a.title}</strong><p style="margin:6px 0;font-size:0.95em;">${a.message}</p></div>`).join(''); }
  function renderDashboard(){ return `<div class="page-grid"><div class="main-column">${getAnnouncements()}<section class="hero"><div class="hero-content"><div class="eyebrow"><span class="live-dot"></span> Tonight's headline event</div><h1>Big nights deserve smarter picks.</h1><p>Explore top football markets, live prices and a faster way to build your slip.</p><div style="display:flex;gap:10px;flex-wrap:wrap;"><a class="button" href="#markets">Explore markets →</a><a class="button secondary" href="virtuals.html">Play Virtuals League</a></div></div></section>${sportStrip()}<div id="markets">${sectionHeader('Main Event','Best available markets')}</div><div id="matchesContainer">${matchRows()}</div></div><div class="side-column">${betSlip()}</div></div>`; }
  function renderFootball(){ return `<div class="page-grid"><div class="main-column">${sportStrip()}${sectionHeader('Football markets','Football and Basketball markets · Grouped by kickoff day')}${footballMarketBar()}<div id="matchesContainer">${matchRowsByDate()}</div></div><div class="side-column">${betSlip()}</div></div>`; }
  function renderBasketball(){ return `<div class="page-grid"><div class="main-column">${sportStrip()}${sectionHeader('Basketball markets','NBA fixtures · Grouped by tipoff date')}<div id="matchesContainer">${matchRowsByDate()}</div></div><div class="side-column">${betSlip()}</div></div>`; }
  function renderVirtuals(){ return `<div class="page-grid"><div class="main-column">${sportStrip()}${virtualLeagueTabs()}${virtualMarketBar()}<div id="matchesContainer">${matchRowsByDate()}</div></div><div class="side-column">${betSlip()}</div></div>`; }
  function renderVfootball(){ return `<div class="page-grid"><div class="main-column">${sportStrip()}${virtualLeagueTabs()}${virtualMarketBar()}<div id="matchesContainer">${matchRowsByDate()}</div></div><div class="side-column">${betSlip()}</div></div>`; }

  function matchesMount(){ return document.getElementById('matchesContainer') || document.getElementById('matches'); }

  function rerenderVirtualBoard(){
    const matchMount=matchesMount();
    if(!matchMount) return;
    const searchValue=document.getElementById('matchSearch')?.value||'';
    matchMount.innerHTML=matchRowsByDate(searchValue);
    bind();
    updateVirtualCountdownLabel();
    updateVirtualLiveWatchBadge();
    updateBetSlip();
  }

  function formatCountdown(totalSeconds){
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function ensureVirtualLiveWatchBadge(){
    if(page!=='virtuals'&&page!=='vfootball') return null;
    const mount=document.getElementById('matchesContainer');
    if(!mount) return null;
    let badge=document.getElementById('virtualLiveWatchBadge');
    if(!badge){
      badge=document.createElement('div');
      badge.id='virtualLiveWatchBadge';
      badge.className='virtual-live-badge';
      badge.textContent='No live TV scheduled';
      mount.parentNode.insertBefore(badge, mount);
    }
    return badge;
  }

  function updateVirtualLiveWatchBadge(){
    const el=ensureVirtualLiveWatchBadge();
    if(!el) return;
    const payload=get('virtualLiveWatch',null);
    if(!payload?.triggerAt || !Array.isArray(payload?.selections) || !payload.selections.length){
      el.textContent='No live TV scheduled';
      el.classList.remove('active');
      return;
    }
    const remainingMs=Math.max(0, Number(payload.triggerAt) - Date.now());
    if(remainingMs<=0){
      el.textContent='Live TV starts now';
      el.classList.add('active');
      return;
    }
    el.textContent=`Live TV starts in ${formatCountdown(Math.ceil(remainingMs/1000))}`;
    el.classList.add('active');
  }

  function updateVirtualCountdownLabel(){
    if(page!=='virtuals'&&page!=='vfootball') return;
    const el=document.getElementById('virtualRoundCountdown');
    if(!el) return;
    const remainingMs=Math.max(0,virtualNextRefreshAt-Date.now());
    const remainingSeconds=Math.ceil(remainingMs/1000);
    if(remainingMs<=0){
      el.textContent='0:00';
      if(!virtualRoundTransitioning){
        virtualRoundTransitioning=true;
        refreshVirtualRounds(true);
      }
      return;
    }
    el.textContent=formatCountdown(remainingSeconds);
  }

  function startVirtualCountdown(reset=false){
    if(page!=='virtuals'&&page!=='vfootball') return;
    if(reset || !virtualNextRefreshAt) virtualNextRefreshAt=Date.now()+240000;
    if(virtualCountdownTimer) clearInterval(virtualCountdownTimer);
    updateVirtualCountdownLabel();
    virtualCountdownTimer=setInterval(updateVirtualCountdownLabel,1000);
  }

  function buildPickedGamesResults(){
    const pickedMap = new Map();
    state.bets.forEach(bet=>{ if(!pickedMap.has(bet.id)) pickedMap.set(bet.id, bet); });
    const pickedGames = Array.from(pickedMap.values())
      .map(bet=>{
        const match = matches.find(m=>m.id===bet.id);
        if(!match) return null;
        const outcomes = marketOutcomeNames(match);
        const settledPick = Math.floor(Math.random()*Math.max(1,match.odds.length));
        const hs = Math.floor(Math.random()*5);
        const as = Math.floor(Math.random()*5);
        return {
          id: match.id,
          home: match.home,
          away: match.away,
          hs,
          as,
          selected: outcomes[bet.pick] || 'Pick',
          outcome: outcomes[settledPick] || 'Result',
          won: bet.pick===settledPick
        };
      })
      .filter(Boolean);
    return pickedGames;
  }

  function openLiveTvForPickedGames(){
    const payload = get('virtualLiveWatch', null);
    const selections = Array.isArray(payload?.selections) && payload.selections.length
      ? payload.selections
      : state.bets.map(b=>({id:b.id,pick:b.pick}));
    const results = buildPickedGamesResultsFromSelections(selections);
    if(!results.length) return false;
    localStorage.setItem('liveTvSlipResults', JSON.stringify({
      createdAt: new Date().toISOString(),
      results
    }));
    clearVirtualLiveWatch();
    location.href='watch-virtual.html?mode=slip';
    return true;
  }

  function settlePendingBets(){
    let settledAny=false;
    const history=getList('betHistory');
    const updated=history.map(bet=>{
      if(bet.result!=='Pending' || !Array.isArray(bet.pendingSelections) || !bet.pendingSelections.length) return bet;
      const canSettle=bet.pendingSelections.every(sel=>{
        const m=matches.find(x=>x.id===sel.id);
        return m ? m.sport==='Virtuals' : false;
      });
      if(!canSettle) return bet;

      settledAny=true;
      let parlayWon=true;
      const details=[];
      bet.pendingSelections.forEach(sel=>{
        const m=matches.find(x=>x.id===sel.id);
        if(!m) return;
        const settledPick=Math.floor(Math.random()*m.odds.length);
        const won=Number(sel.pick)===settledPick;
        const scorePool=m.sport==='Basketball' ? ['106-101','99-104','118-112','95-101','121-114'] : ['2-1','1-1','1-2'];
        const score=scorePool[Math.floor(Math.random()*scorePool.length)];
        const names=marketOutcomeNames(m);
        const selection=names[Number(sel.pick)] || 'Pick';
        const outcome=names[settledPick] || 'Result';
        details.push({match:`${m.home}-${m.away}`,selection,outcome,score,won});
        if(!won) parlayWon=false;
      });
      const matchText=details.map(x=>`${x.match}: ${x.selection} vs ${x.outcome} (${x.score})`).join(' | ');
      return {
        ...bet,
        match:(matchText || bet.match || '').substring(0,60)+'...',
        status:parlayWon?'Won':'Lost',
        result:parlayWon?'Won':'Lost',
        outcome:parlayWon?'Parlay won':'Parlay lost',
        score:(bet.pendingSelections.length||0)+'G',
        reason:parlayWon?`All ${bet.pendingSelections.length} games won!`:`At least one game lost.`,
        pendingSelections:[]
      };
    });
    if(!settledAny) return;

    set('betHistory',updated);
    state.history=updated;

    const tx=getList('transactions').map(t=>{
      if(t.status!=='Pending') return t;
      const found=updated.find(b=>b.id===t.ref && (b.status!=='Pending' && b.result!=='Pending'));
      if(!found) return t;
      const payout = Number(found.payout ?? (Number(found.stake||0)*Number(found.odd||0)));
      if(found.status==='Won' || found.result==='Won'){
        const transactions = getList('transactions');
        transactions.push({
           type: "Bet Won",
           amount: payout,
           date: new Date().toLocaleString()
        });
        set('transactions', transactions);
          localStorage.setItem(
            "transactions",
            JSON.stringify(transactions)
          );
        state.balance += payout;
        return { ...t, type:'Win', amount:payout, status:'Completed' };
      }
      return { ...t, status:'Completed' };
    });
    state.transactions=tx;
    set('transactions',tx);
       localStorage.setItem(
         "transactions",
         JSON.stringify(tx)
       );
    updateBalances();
    if(page==='history'){
      const mount=document.getElementById('pageContent');
      if(mount){ mount.innerHTML=renderHistory(); bind(); }
    }
    toast('Pending bet settled','Your pending game result is now available.');
  }

  function randomFrom(list){
    return list[Math.floor(Math.random()*list.length)];
  }

  function rotateVirtualTeams(){
    const teamPool=[...new Set(matches.filter(m=>m.sport==='Virtuals').flatMap(m=>[m.home,m.away]))];
    if(teamPool.length<2) return;
    matches.forEach(m=>{
      if(m.sport!=='Virtuals') return;
      let nextHome=randomFrom(teamPool);
      let guard=0;
      while((nextHome===m.home || nextHome===m.away) && guard<20){ nextHome=randomFrom(teamPool); guard++; }
      let nextAway=randomFrom(teamPool);
      guard=0;
      while((nextAway===nextHome || nextAway===m.home || nextAway===m.away) && guard<20){ nextAway=randomFrom(teamPool); guard++; }
      if(nextHome===nextAway) return;
      m.home=nextHome;
      m.away=nextAway;
      m.homeImg=logoFor(nextHome);
      m.awayImg=logoFor(nextAway);
    });
  }

  function refreshVirtualRounds(silent=false){
    if(silent && (page==='virtuals'||page==='vfootball') && openLiveTvForPickedGames()) return;
    virtualNextRefreshAt=Date.now()+240000;
    rotateVirtualTeams();
    matches.forEach(m=>{
      if(m.sport!=='Virtuals') return;
      m.odds=freshVirtualOdds(m);
      m.time='Every 4 min';
    });
    settlePendingBets();
    if(page==='virtuals'||page==='vfootball') rerenderVirtualBoard();
    startVirtualCountdown(false);
    virtualRoundTransitioning=false;
    if(!silent) toast('Virtual teams and odds refreshed','New teams and fresh odds are now live.');
  }

  function initVirtualAutoRefresh(){
    if(page!=='virtuals'&&page!=='vfootball') return;
    startVirtualCountdown(!virtualNextRefreshAt);
    updateVirtualLiveWatchBadge();
    if(virtualRefreshTimer) return;
    virtualRefreshTimer=setInterval(()=>refreshVirtualRounds(true),240000);
  }

  function bindOddButtonSelection(){
    if (oddBtnSelectionBound) return;
    oddBtnSelectionBound = true;
    document.addEventListener('click', function(e){
      const target = e.target;
      if (!target || !target.classList || !target.classList.contains('odd-btn')) return;
      const odd = target.dataset.odd;
      const selectionMount = document.getElementById('betSelections');
      if (selectionMount) selectionMount.innerHTML = `Selected Odd: ${odd}`;
    });
  }
  function renderSports(){ const sports=[['⚽','Football','1,284 events'],['🏀','Basketball','642 events'],['🕹️','Virtuals League','960 events'],['🎾','Tennis','329 events'],['🏓','Table tennis','216 events'],['🏐','Volleyball','168 events'],['🏒','Ice hockey','94 events'],['🏏','Cricket','56 events'],['🎮','eSports','71 events']]; return `<section class="hero"><div class="hero-content"><div class="eyebrow">Explore the sportsbook</div><h1>Every game. One clean view.</h1><p>Browse popular sports, upcoming fixtures and live markets from one place.</p></div></section>${sectionHeader('All sports','Choose a sport to see available markets',false)}<div class="stats-grid">${sports.map((s,i)=>`<a class="stat" href="${i===0?'football.html':i===1?'basketball.html':i===2?'virtuals.html':'#'}" ${i>2?'data-toast="'+s[1]+' markets are coming next."':''}><div class="stat-top"><span>${s[0]} ${s[1]}</span><span>→</span></div><strong>${s[2].split(' ')[0]}</strong><small>${s[2].split(' ').slice(1).join(' ')}</small></a>`).join('')}</div><section class="card" style="margin-top:32px;"><div class="card-head"><h3>🔍 Retrieve Your Bet</h3></div><div class="card-body"><p style="color:var(--muted);margin-bottom:16px;">Have a game code? Enter it to view your bet details.</p><button class="button full secondary" id="lookupCodeBtn">Lookup Game Code</button></div></section>`; }
  function renderWallet(){ return `<div class="wallet-hero"><section class="balance-card"><p>Available balance</p><h1 id="walletBalance">${money(state.balance)}</h1><small class="positive">● Account active</small><div class="wallet-actions"><button class="button" id="depositBtn">Deposit</button><button class="button secondary" id="withdrawBtn">Withdraw</button></div></section><section class="card quick-card"><h3>Quick deposit</h3><div class="quick-amounts">${[5000,10000,25000,50000].map(v=>`<button class="quick-amount" data-amount="${v}">${money(v)}</button>`).join('')}</div><div class="field"><label for="walletAmount">AMOUNT</label><div class="input-wrap"><input id="walletAmount" type="number" min="100" placeholder="Enter amount"><span>NGN</span></div></div><button class="button full" id="quickDeposit">Continue</button></section></div>${sectionHeader('Recent transactions','Your latest wallet activity',false)}${transactionTable(state.transactions.slice(0,5))}`; }
  function transactionTable(items){ return `<section class="card table-card">${items.length?`<table class="data-table"><thead><tr><th>Transaction</th><th>Amount</th><th>Reference</th><th>Status</th></tr></thead><tbody>${items.map(t=>`<tr><td><strong>${t.type}</strong><small>${new Date(t.date).toLocaleString()}</small></td><td class="${t.type==='Deposit'||t.type==='Win'?'positive':'negative'}">${t.type==='Deposit'||t.type==='Win'?'+':'−'}${money(t.amount)}</td><td>${t.ref||'BP-'+Math.floor(Math.random()*90000+10000)}</td><td><span class="status ${t.type.toLowerCase()}">${t.status||'Completed'}</span></td></tr>`).join('')}</tbody></table>`:`<div class="empty-state"><strong>No transactions yet</strong><p>Your wallet activity will appear here.</p></div>`}</section>`; }
  function renderTransactions(){ return `${sectionHeader('Transactions','A complete record of deposits, withdrawals and payouts',false)}${transactionTable(state.transactions)}`; }
  function renderHistory(){ const list=filteredHistory(); const focusedBet=getHistoryBetFromQuery(); if(focusedBet){ return `${sectionHeader('Bet details','Review why this bet was won or lost',false)}<div class="section-actions"><a class="button secondary small" href="history.html">← Back to history</a></div><section class="card history-insight" id="historyInsight">${historyInsightCard(focusedBet)}</section>`; } return `${sectionHeader('Bet history','Review every bet and result',false)}${state.history.length?`<div class="section-actions"><button class="button secondary small history-filter ${state.historyFilter==='all'?'active':''}" data-history-filter="all">All</button><button class="button secondary small history-filter ${state.historyFilter==='won'?'active':''}" data-history-filter="won">Won</button><button class="button secondary small history-filter ${state.historyFilter==='lost'?'active':''}" data-history-filter="lost">Lost</button><button class="button secondary small history-filter ${state.historyFilter==='pending'?'active':''}" data-history-filter="pending">Pending</button></div>`:''}<section class="card table-card">${state.history.length?`${list.length?`<table class="data-table"><thead><tr><th>Selection</th><th>Stake</th><th>Date</th><th>Result</th><th></th></tr></thead><tbody>${list.map(b=>`<tr><td><strong>${b.team}</strong><small>Odds ${b.odd}</small></td><td>${money(b.stake)}</td><td>${new Date(b.date).toLocaleString()}</td><td><span class="status ${b.result.toLowerCase()} history-open" role="button" tabindex="0" data-history-open="${b.id}">${b.result}</span></td><td><a class="button secondary small" href="history.html?bet=${encodeURIComponent(b.id)}">View</a></td></tr>`).join('')}</tbody></table>`:`<div class="empty-state"><span class="empty-icon">⌁</span><strong>No ${state.historyFilter} bets yet</strong><p>Try another filter to see more entries.</p></div>`}`:`<div class="empty-state"><span class="empty-icon">⌁</span><strong>No bets placed yet</strong><p>Your settled and open bets will appear here.</p><a class="button small" href="football.html" style="margin-top:15px">Browse markets</a></div>`}</section>${state.history.length&&list.length?`<section class="card history-insight" id="historyInsight">${historyInsightCard(list[0])}</section>`:''}${state.history.length?'<div style="margin-top:14px"><button class="button danger small" id="clearHistory">Clear history</button></div>':''}`; }
  function renderProfile(){ return `<div class="profile-grid"><section class="card profile-overview"><div class="avatar-large">LU</div><h2>Linda User</h2><p>linda@example.com</p><span class="verified">✓ Identity verified</span><div class="account-list"><div class="account-row"><span>Account ID</span><strong>BP-208491</strong></div><div class="account-row"><span>Member since</span><strong>June 2026</strong></div><div class="account-row"><span>Currency</span><strong>NGN</strong></div><div class="account-row"><span>Betting status</span><strong class="positive">Active</strong></div></div></section><section class="card"><div class="card-head"><h2>Personal information</h2><span class="verified">Protected</span></div><form class="settings-form" id="profileForm"><div class="notice">Your details are stored in this browser for this front-end prototype. Connect a secure backend before using real customer data.</div><div class="form-row"><div class="field"><label>FIRST NAME</label><input value="Linda" required></div><div class="field"><label>LAST NAME</label><input value="User" required></div></div><div class="field"><label>EMAIL ADDRESS</label><input type="email" value="linda@example.com" required></div><div class="form-row"><div class="field"><label>PHONE</label><input value="+234 801 234 5678"></div><div class="field"><label>COUNTRY</label><select><option>Nigeria</option><option>Ghana</option><option>Kenya</option></select></div></div><button class="button" type="submit">Save changes</button><button class="button danger" type="button" id="logoutBtn" style="margin-left:8px">Log out</button></form></section></div>`; }
  const renderers={dashboard:renderDashboard,football:renderFootball,basketball:renderBasketball,virtuals:renderVirtuals,vfootball:renderVfootball,sports:renderSports,wallet:renderWallet,transactions:renderTransactions,history:renderHistory,profile:renderProfile};

  function generateGameCode(){ const chars='ABCDEFGHJKMNPQRSTVWXYZ0123456789'; let code=''; for(let i=0;i<12;i++){ code+=chars.charAt(Math.floor(Math.random()*chars.length)); if(i===3||i===7) code+='-'; } return 'BETPRO-'+code; }
  function generateBookingCode(){ const chars='ABCDEFGHJKMNPQRSTVWXYZ0123456789'; let code=''; for(let i=0;i<10;i++){ code+=chars.charAt(Math.floor(Math.random()*chars.length)); if(i===2||i===6) code+='-'; } return 'BOOK-'+code; }
  function findBetByCode(code){ const settled=state.history.find(b=>b.gameCode===code); if(settled) return settled; const booked=getList('bookedBets').find(b=>b.gameCode===code); return booked || null; }
  function showGameCodeLookup(){ const modal=document.createElement('div'); modal.className='modal-overlay'; modal.id='codeSearchModal'; modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card"><h2>Retrieve Your Bet</h2><p style="color:var(--muted);margin-bottom:20px;">Enter your game code to view bet details</p><div class="field"><label>GAME CODE</label><div class="input-wrap"><input type="text" id="codeSearchInput" placeholder="e.g., BETPRO-RESE-DF6H" style="text-transform:uppercase;"></div></div><button class="button full" id="searchCodeBtn" style="margin-top:16px;">Find Bet</button><div id="codeSearchResult" style="margin-top:16px;"></div></div></div>`; document.body.appendChild(modal); const searchBtn=document.getElementById('searchCodeBtn'); const codeInput=document.getElementById('codeSearchInput'); const resultDiv=document.getElementById('codeSearchResult'); searchBtn.addEventListener('click',()=>{ const code=codeInput.value.toUpperCase().trim(); const bet=findBetByCode(code); if(!bet){ resultDiv.innerHTML='<p style="color:var(--danger);text-align:center;">❌ Code not found</p>'; return; } const payout=bet.result==='Won'?bet.stake*bet.odd:bet.result==='Booked'?Number(bet.stake||0)*Number(bet.odd||0):0; resultDiv.innerHTML=`<div style="background:var(--surface-3);border-radius:8px;padding:16px;"><p><strong>Status:</strong> ${bet.result}</p><p><strong>Games:</strong> ${bet.team}</p><p><strong>Odds:</strong> ${bet.odd.toFixed(2)}</p><p><strong>Stake:</strong> ${money(bet.stake)}</p><p><strong>Payout:</strong> ${money(payout)}</p></div>`; }); codeInput.addEventListener('keypress',e=>{if(e.key==='Enter') searchBtn.click();}); document.getElementById('codeSearchModal').addEventListener('click',e=>{if(e.target===modal) modal.remove();}); modal.querySelector('.modal-close').addEventListener('click',()=>modal.remove()); setTimeout(()=>codeInput.focus(),200); }
  function showGameCodeModal(betCode,result,payout){ const modal=document.createElement('div'); modal.className='modal-overlay'; modal.id='gameCodeModal'; modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card"><h2>Your Game Code</h2><div class="code-display"><code id="gameCodeDisplay">${betCode}</code><button id="copyCodeBtn" class="button small">Copy</button></div><div class="code-info"><p><strong>Status:</strong> ${result}</p><p><strong>Potential Payout:</strong> ${money(payout)}</p><p style="margin-top:15px;font-size:0.9em;color:#999;">Share this code with friends or save it to retrieve your bet details anytime.</p></div><button class="button full" id="closeCodeModal">Place Another Bet</button></div></div>`; document.body.appendChild(modal); document.getElementById('copyCodeBtn').addEventListener('click',()=>{ const code=document.getElementById('gameCodeDisplay').textContent; navigator.clipboard.writeText(code).then(()=>toast('Copied!','Game code copied to clipboard')); }); document.getElementById('closeCodeModal').addEventListener('click',()=>modal.remove()); document.getElementById('gameCodeModal').addEventListener('click',e=>{if(e.target===modal) modal.remove();}); modal.querySelector('.modal-close').addEventListener('click',()=>modal.remove()); }
  function toast(title,message=''){
    notifications.unshift({
      title,
      message,
      date: new Date().toISOString()
    });
    if (notifications.length > 50) notifications.length = 50;
    localStorage.setItem(
      "notifications",
      JSON.stringify(notifications)
    );
    const el=document.createElement('div');
    el.className='toast';
    el.innerHTML=`<strong>${title}</strong>${message?`<span>${message}</span>`:''}`;
    document.querySelector('.toast-region').appendChild(el);
    setTimeout(()=>el.remove(),3200);
  }
  function updateBalances(){
    const balance = state.balance;
    document.querySelectorAll('#navBalance').forEach(el=>el.textContent=money(balance));
    const storedBalance = localStorage.getItem("balance") || 0;
    const walletBalance = document.getElementById(
      "walletBalance"
    );
    if (walletBalance) {
      walletBalance.innerText =
      "₦" + Number(storedBalance).toLocaleString();
    }
    localStorage.setItem(
      "balance",
      balance
    );
    set('balance',balance);
  }
  function bindBookedCodeActions(){ const copyBtn=document.getElementById('copyBookedCode'); if(copyBtn) copyBtn.onclick=()=>{ const latest=latestBookedBet(); if(!latest?.gameCode) return; navigator.clipboard.writeText(latest.gameCode).then(()=>toast('Copied!','Booking code copied to clipboard')); }; }
  function findDuplicateMatchId(selections){ const ids=new Set(); for(const selection of selections){ if(ids.has(selection.id)) return selection.id; ids.add(selection.id); } return null; }
  function hasDuplicateMatchInSlip(){ return Boolean(findDuplicateMatchId(state.bets)); }
  function sanitizeSlipSelections(){
    const seen = new Set();
    const unique = [];
    for(let i=state.bets.length-1;i>=0;i--){
      const bet = state.bets[i];
      if(seen.has(bet.id)) continue;
      seen.add(bet.id);
      unique.unshift(bet);
    }
    const removed = state.bets.length - unique.length;
    state.bets = unique;
    return removed;
  }
  function showViewBetResultsModal(betRef, gameCount){
    const modal=document.createElement('div');
    modal.className='modal-overlay';
    modal.id='viewBetResultsModal';
    modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card" style="text-align:center;"><h2>✓ Bet Placed</h2><p style="color:var(--muted);margin-bottom:18px;"><strong>${gameCount} games</strong> in your parlay. View live results instantly.</p><div class="deposit-method-actions"><button class="button full" id="viewLiveTvBtn">📺 View Live TV</button><button class="button secondary full" id="closeBetModal">Close</button></div></div></div>`;
    document.body.appendChild(modal);
    const close=()=>modal.remove();
    document.getElementById('viewLiveTvBtn')?.addEventListener('click',()=>{ close(); location.href='watch-virtual.html?mode=slip'; });
    document.getElementById('closeBetModal')?.addEventListener('click',close);
    modal.querySelector('.modal-close')?.addEventListener('click',close);
    modal.addEventListener('click',e=>{ if(e.target===modal) close(); });
  }
  function showDuplicateSelectionModal(selection){ const match=matches.find(m=>m.id===selection.id); const modal=document.createElement('div'); modal.className='modal-overlay'; modal.id='duplicateSelectionModal'; modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card"><h2>Same Game Selected Twice</h2><p style="color:var(--muted);margin-bottom:18px;">${match?`${match.home} vs ${match.away}`:'This match'} is already in your slip. You can play it as a single bet or remove the old selection.</p><div class="deposit-method-actions"><button class="button full" id="playSingleFromDuplicate">Play it single</button><button class="button secondary full" id="keepSlipFromDuplicate">Keep current slip</button></div></div></div>`; document.body.appendChild(modal); const close=()=>modal.remove(); document.getElementById('playSingleFromDuplicate')?.addEventListener('click',()=>{ state.bets=[selection]; close(); updateBetSlip(); toast('Single bet ready','Parlay cleared. You can now place this game as single.'); }); document.getElementById('keepSlipFromDuplicate')?.addEventListener('click',()=>{ close(); toast('Duplicate game blocked','Remove the first pick from this match before placing bet.'); }); modal.querySelector('.modal-close')?.addEventListener('click',close); modal.addEventListener('click',e=>{ if(e.target===modal) close(); }); }
  function updateBetSlip(){ saveSlipDraft(); const el=document.getElementById('betContent'); if(el) el.innerHTML=betContent(); const count=document.getElementById('betCount'); if(count) count.textContent=state.bets.length?'('+state.bets.length+')':''; const footer=document.getElementById('bookingCodeFooter'); if(footer) footer.innerHTML=bookingCodeFooter(); document.querySelectorAll('.odd').forEach(x=>{const isSelected=state.bets.some(b=>b.id===x.dataset.bet&&b.pick===Number(x.dataset.pick));x.classList.toggle('selected',isSelected);}); bindBetControls(); bindBookedCodeActions(); }
  let placeBetInFlight = false;
  let bookBetInFlight = false;
  function syncBetSubmitButtons(){
    const isAnySubmitting = placeBetInFlight || bookBetInFlight;
    const placeBtn = document.getElementById('placeBet');
    const bookBtn = document.getElementById('bookBet');

    if(placeBtn){
      placeBtn.disabled = isAnySubmitting;
      placeBtn.setAttribute('aria-busy', placeBetInFlight ? 'true' : 'false');
      placeBtn.textContent = placeBetInFlight ? 'Placing...' : 'Place bet';
    }

    if(bookBtn){
      bookBtn.disabled = isAnySubmitting;
      bookBtn.setAttribute('aria-busy', bookBetInFlight ? 'true' : 'false');
      bookBtn.textContent = bookBetInFlight ? 'Booking...' : 'Book bet';
    }
  }
  function setPlaceBetSubmitState(isSubmitting){
    placeBetInFlight = Boolean(isSubmitting);
    syncBetSubmitButtons();
  }
  function setBookBetSubmitState(isSubmitting){
    bookBetInFlight = Boolean(isSubmitting);
    syncBetSubmitButtons();
  }
  function setStakeError(message=''){
    const errorEl = document.getElementById('stakeError');
    const stakeInput = document.getElementById('stake');
    if(errorEl) errorEl.textContent = message;
    if(stakeInput) stakeInput.classList.toggle('is-invalid', Boolean(message));
  }
  function setStakeHelper(message='', type='neutral'){
    const helperEl = document.getElementById('stakeHelper');
    if(!helperEl) return;
    if(type === 'neutral' && message === 'Enter stake to see estimated payout at current odds.'){
      message = stakeNeutralHelperText();
    }
    helperEl.textContent = message;
    helperEl.classList.remove('is-valid','is-invalid');
    if(type === 'valid') helperEl.classList.add('is-valid');
    if(type === 'invalid') helperEl.classList.add('is-invalid');
    updateStakeSuggestionAction(type, message);
  }
  function ensureStakeSuggestionAction(){
    const helperEl = document.getElementById('stakeHelper');
    if(!helperEl) return { wrap:null, button:null, topUpLink:null };
    let wrap = document.getElementById('stakeSuggestionAction');
    if(!wrap){
      helperEl.insertAdjacentHTML('afterend','<div id="stakeSuggestionAction" class="stake-suggestion-action" hidden><button type="button" class="button secondary small" id="applySuggestedStake">Use suggested stake</button><a id="stakeTopUpLink" class="button ghost small" href="wallet.html" hidden>Top up wallet</a></div>');
      wrap = document.getElementById('stakeSuggestionAction');
    }
    const button = document.getElementById('applySuggestedStake');
    const topUpLink = document.getElementById('stakeTopUpLink');
    if(button && button.dataset.suggestionBound !== '1'){
      button.addEventListener('click',()=>{
        const value = Number(button.dataset.stakeSuggestion || smartStakeSuggestionValue());
        if(!Number.isFinite(value) || value < STAKE_SMART_DEFAULT_MIN) return;
        applyStakePreset(value);
      });
      button.dataset.suggestionBound = '1';
    }
    if(topUpLink && topUpLink.dataset.topupBound !== '1'){
      topUpLink.addEventListener('keydown',e=>{
        if(e.key !== ' ' && e.key !== 'Spacebar') return;
        e.preventDefault();
        topUpLink.click();
      });
      topUpLink.setAttribute('aria-label','Top up wallet to meet minimum stake');
      topUpLink.dataset.topupBound = '1';
    }
    return { wrap, button, topUpLink };
  }
  function updateStakeSuggestionAction(type='neutral', helperMessage=''){
    const ui = ensureStakeSuggestionAction();
    if(!ui.wrap || !ui.button) return;
    const stakeInput = document.getElementById('stake');
    const raw = String(stakeInput?.value || '').trim();
    const hasStakeValue = raw !== '';
    const hasSavedStake = Boolean(loadSessionStake());
    const balance = Number(state.balance) || 0;
    const suggestion = smartStakeSuggestionValue();
    const shouldShowSuggestion =
      type === 'neutral' &&
      !hasStakeValue &&
      !hasSavedStake &&
      suggestion >= STAKE_SMART_DEFAULT_MIN &&
      helperMessage === stakeNeutralHelperText();
    const shouldShowTopUp =
      type === 'neutral' &&
      !hasStakeValue &&
      !hasSavedStake &&
      balance > 0 &&
      balance < STAKE_SMART_DEFAULT_MIN;

    ui.wrap.hidden = !shouldShowSuggestion && !shouldShowTopUp;
    ui.button.hidden = !shouldShowSuggestion;
    if(ui.topUpLink) ui.topUpLink.hidden = !shouldShowTopUp;
    if(!shouldShowSuggestion) return;
    ui.button.dataset.stakeSuggestion = String(suggestion);
    ui.button.textContent = `Use ${money(suggestion)}`;
    ui.button.setAttribute('aria-label',`Use suggested stake ${money(suggestion)}`);
  }
  function applyStakePreset(value){
    const stakeInput = document.getElementById('stake');
    if(!stakeInput) return;
    const amount = Number(value);
    if(!Number.isFinite(amount) || amount <= 0) return;
    stakeInput.value = String(amount);
    stakeInput.dispatchEvent(new Event('input',{bubbles:true}));
    stakeInput.focus();
  }
  function updateStakePresetState(rawValue){
    const amount = Number(String(rawValue ?? '').trim());
    document.querySelectorAll('[data-stake-preset]').forEach(btn=>{
      const preset = Number(btn.dataset.stakePreset);
      const isActive = Number.isFinite(amount) && Number.isFinite(preset) && amount === preset;
      btn.classList.toggle('active', isActive);
    });
    setupStakePresetKeyboardNav();
  }
  function stakePresetColumnCount(container){
    if(!container) return 1;
    const template = getComputedStyle(container).gridTemplateColumns;
    if(!template || template === 'none') return 1;
    const count = template.split(' ').filter(Boolean).length;
    return count > 0 ? count : 1;
  }
  function hideStakePresetKeyboardHint(){
    const hint = document.querySelector('.stake-keyboard-hint');
    if(hint) hint.hidden = true;
  }
  function ensureStakeA11yLiveRegion(){
    const field = document.getElementById('stake')?.closest('.field') || document.querySelector('.stake-presets')?.parentElement;
    if(!field) return null;
    let region = field.querySelector('#stakeA11yLive');
    if(!region){
      field.insertAdjacentHTML('beforeend','<div id="stakeA11yLive" class="stake-a11y-live" aria-live="polite" aria-atomic="true"></div>');
      region = field.querySelector('#stakeA11yLive');
    }
    return region;
  }
  /**
   * STAKE A11Y TELEMETRY SYSTEM
   * ─────────────────────────────────────────────────────────────
   * Comprehensive accessibility and keyboard navigation instrumentation for bet slip stake controls.
   * Tracks user interactions, keyboard navigation patterns, and burst sequences to identify UX friction.
   *
   * CONSTANTS & BOUNDARIES:
   *   STAKE_A11Y_ANNOUNCE_MIN_INTERVAL_MS (220ms):
   *     - Throttle interval for live region announcements to avoid sr-only region spam
   *     - Prevents duplicate announcements in rapid keyboard sequences
   *   STAKE_A11Y_NAV_BURST_IDLE_MS (650ms):
   *     - Idle gap threshold for grouping rapid keyboard navigation into bursts
   *     - 650ms idle triggers auto-flush of current burst; shorter gaps extend burst
   *   STAKE_A11Y_TIMELINE_LIMIT (10 events):
   *     - Maximum rolling event history stored in sessionStorage
   *     - Maintains recent telemetry for debug analysis without excessive storage
   *   STAKE_A11Y_TELEMETRY_SESSION_KEY ('stakeA11yTelemetry'):
   *     - sessionStorage key for telemetry JSON { counters, timeline, updatedAt }
   *
   * CORE FUNCTIONS:
   *   readStakeA11yTelemetry() / writeStakeA11yTelemetry(payload):
   *     - Read/write telemetry JSON from sessionStorage with error handling
   *   recordStakeA11yTelemetry(eventName, detail={}):
   *     - Append event to rolling timeline (last 10), increment counter, update timestamp
   *     - Supports nested detail fields: key, control, startAt/endAt (burst markers), durationMs, moves, quality, reason
   *   announceStakeA11y(message):
   *     - Emit live region announcements with 220ms throttle and dedup logic
   *     - Prevents sr-only spam during rapid keyboard interactions
   *   trackStakeNavigationBurst({key, control}):
   *     - Increment burst move count; reset start/end on 650ms idle gap
   *     - Sets auto-flush timer and records last key/control
   *   flushStakeNavigationBurst(reason='idle'):
   *     - Record summarized presetArrowBurst event with duration markers, move count, and quality label
   *     - Called on: 650ms idle, ESC key, focus exit, pointer/touch interaction
   *   classifyBurstQuality(moves, durationMs) → 'short'|'medium'|'long':
   *     - short: ≤3 moves and <500ms (quick taps)
   *     - medium: ≤8 moves and <500-1500ms (normal sequences)
   *     - long: 9+ moves or >1500ms (extended navigation, potential friction)
   *   telemetryControlToken(element) → string:
   *     - Derive compact element ID: "tag#id" or "tag.class1.class2" or "tag"
   *     - Used to group interactions by UI component in debug output
   *
   * TELEMETRY DATA STRUCTURE:
   *   sessionStorage['stakeA11yTelemetry'] = {
   *     counters: { eventName: count, ... },
   *     timeline: [ { event, key?, control?, startAt?, endAt?, durationMs?, moves?, quality?, reason?, at }, ... ],
   *     updatedAt: "2026-06-23T14:30:45.123Z"
   *   }
   *   Event Types Recorded:
   *     - presetEscToInput: User pressed ESC from preset chip, focus returned to input
   *     - presetArrowMoves: Individual arrow-key navigation event (tracked for burst grouping)
   *     - presetArrowBurst: Summarized burst of arrow keys { startAt, endAt, durationMs, moves, quality, reason }
   *     - stakeEscClear: User pressed ESC from stake input, cleared transient UI state
   *
   * INTEGRATION POINTS:
   *   Stake Preset Grid Keyboard Navigation:
   *     - setupStakePresetKeyboardNav() wires arrow keys → trackStakeNavigationBurst() → live announcements
   *     - ESC from preset → flushStakeNavigationBurst('escape') → focus return to input → announceStakeA11y()
   *     - pointer/touch interaction → flushStakeNavigationBurst('pointer'|'touch') to finalize burst
   *   Stake Input Controls:
   *     - ESC from input → flushStakeNavigationBurst('focusout') → clearStakeTransientUiState()
   *     - "Max stake" button applies preset value → trackStakeNavigationBurst() if clicked via keyboard
   *   Debug Helpers (localhost/127.0.0.1 or ?debugStakeA11y=1):
   *     - window.printStakeA11yTelemetry(): Console table of counters + timeline with all event metadata
   *     - window.clearStakeA11yTelemetry(): Flush pending burst, clear telemetry, log confirmation
   *
   * USAGE EXAMPLES:
   *   // Check telemetry in console:
   *   window.printStakeA11yTelemetry();
   *
   *   // Read programmatically:
   *   const telemetry = readStakeA11yTelemetry();
   *   console.log("Arrow key bursts:", telemetry.counters.presetArrowBurst || 0);
   *   console.log("Last 10 events:", telemetry.timeline);
   *
   *   // Analyze burst quality:
   *   telemetry.timeline.forEach(ev => {
   *     if(ev.event === 'presetArrowBurst') {
   *       console.log(`Burst quality: ${ev.quality} (${ev.moves} moves, ${ev.durationMs}ms)`);
   *     }
   *   });
   *
   * QA TRIAGE WORKFLOW:
   *   1. User navigates preset grid with arrow keys in various patterns
   *   2. Each burst (650ms idle gap or explicit flush) recorded with duration, move count, quality
   *   3. QA calls window.printStakeA11yTelemetry() to see summary table
   *   4. 'short' bursts = normal tapping; 'medium' = standard sequences; 'long' = friction indicator
   *   5. Drill into timeline for detailed key/control/reason metadata to identify UX gaps
   */
  const STAKE_A11Y_ANNOUNCE_MIN_INTERVAL_MS = 220;
  const STAKE_A11Y_TELEMETRY_SESSION_KEY = 'stakeA11yTelemetry';
  const STAKE_A11Y_TIMELINE_LIMIT = 10;
  const STAKE_A11Y_NAV_BURST_IDLE_MS = 650;
  let lastStakeA11yAnnounceAt = 0;
  let lastStakeA11yMessage = '';
  let stakeA11yAnnounceTimer = null;
  let stakeNavBurstStartMs = 0;
  let stakeNavBurstLastMoveMs = 0;
  let stakeNavBurstMoveCount = 0;
  let stakeNavBurstLastKey = '';
  let stakeNavBurstLastControl = '';
  let stakeNavBurstFlushTimer = null;
  function readStakeA11yTelemetry(){
    try {
      const raw = sessionStorage.getItem(STAKE_A11Y_TELEMETRY_SESSION_KEY);
      if(!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  function writeStakeA11yTelemetry(payload){
    try { sessionStorage.setItem(STAKE_A11Y_TELEMETRY_SESSION_KEY, JSON.stringify(payload)); }
    catch { /* Ignore storage errors in restricted environments. */ }
  }
  function telemetryControlToken(element){
    if(!element || typeof element !== 'object') return '';
    const tag = String(element.tagName || '').toLowerCase();
    const id = String(element.id || '').trim();
    if(id) return `${tag}#${id}`;
    const className = String(element.className || '').trim().split(/\s+/).filter(Boolean).slice(0,2).join('.');
    return className ? `${tag}.${className}` : tag;
  }
  function recordStakeA11yTelemetry(eventName, detail={}){
    if(!eventName) return;
    const current = readStakeA11yTelemetry();
    const nowIso = new Date().toISOString();
    const timeline = Array.isArray(current.timeline) ? current.timeline : [];
    const key = String(detail.key || '').trim();
    const control = String(detail.control || '').trim();
    const entry = { event:eventName, at:nowIso };
    if(key) entry.key = key;
    if(control) entry.control = control;
    const startAt = String(detail.startAt || '').trim();
    const endAt = String(detail.endAt || '').trim();
    const reason = String(detail.reason || '').trim();
    const quality = String(detail.quality || '').trim();
    const metadata = detail.metadata && typeof detail.metadata === 'object' ? detail.metadata : null;
    const durationMs = Number(detail.durationMs);
    const moves = Number(detail.moves);
    if(startAt) entry.startAt = startAt;
    if(endAt) entry.endAt = endAt;
    if(reason) entry.reason = reason;
    if(quality) entry.quality = quality;
    if(metadata) entry.metadata = metadata;
    if(Number.isFinite(durationMs) && durationMs >= 0) entry.durationMs = Math.round(durationMs);
    if(Number.isFinite(moves) && moves > 0) entry.moves = Math.round(moves);
    const nextTimeline = [entry, ...timeline].slice(0, STAKE_A11Y_TIMELINE_LIMIT);
    const next = {
      ...current,
      [eventName]: Number(current[eventName] || 0) + 1,
      updatedAt: nowIso,
      timeline: nextTimeline
    };
    writeStakeA11yTelemetry(next);
  }
  function classifyBurstQuality(moves, durationMs){
    if(moves <= 3 && durationMs < 500) return 'short';
    if(moves <= 8 && durationMs < 1500) return 'medium';
    return 'long';
  }
  function flushStakeNavigationBurst(reason='idle'){
    if(!stakeNavBurstStartMs || stakeNavBurstMoveCount <= 0) return;
    const endMs = stakeNavBurstLastMoveMs || Date.now();
    const duration = Math.max(0, endMs - stakeNavBurstStartMs);
    const metadata = captureSessionMetadata();
    recordStakeA11yTelemetry('presetArrowBurst',{
      key: stakeNavBurstLastKey,
      control: stakeNavBurstLastControl,
      startAt: new Date(stakeNavBurstStartMs).toISOString(),
      endAt: new Date(endMs).toISOString(),
      durationMs: duration,
      moves: stakeNavBurstMoveCount,
      quality: classifyBurstQuality(stakeNavBurstMoveCount, duration),
      reason,
      metadata
    });
    stakeNavBurstStartMs = 0;
    stakeNavBurstLastMoveMs = 0;
    stakeNavBurstMoveCount = 0;
    stakeNavBurstLastKey = '';
    stakeNavBurstLastControl = '';
    if(stakeNavBurstFlushTimer) clearTimeout(stakeNavBurstFlushTimer);
    stakeNavBurstFlushTimer = null;
  }
  function trackStakeNavigationBurst(detail={}){
    const now = Date.now();
    if(!stakeNavBurstStartMs || (now - stakeNavBurstLastMoveMs) > STAKE_A11Y_NAV_BURST_IDLE_MS){
      flushStakeNavigationBurst('idle');
      stakeNavBurstStartMs = now;
      stakeNavBurstMoveCount = 0;
    }
    stakeNavBurstLastMoveMs = now;
    stakeNavBurstMoveCount += 1;
    stakeNavBurstLastKey = String(detail.key || '').trim();
    stakeNavBurstLastControl = String(detail.control || '').trim();
    if(stakeNavBurstFlushTimer) clearTimeout(stakeNavBurstFlushTimer);
    stakeNavBurstFlushTimer = setTimeout(()=>flushStakeNavigationBurst('idle'), STAKE_A11Y_NAV_BURST_IDLE_MS);
  }
  function capturePresetGridMetadata(){
    const container = document.getElementById('stakePresets');
    if(!container) return {};
    const chips = container.querySelectorAll('button');
    const style = window.getComputedStyle(container);
    const gridCols = style.gridTemplateColumns ? String(style.gridTemplateColumns).split(/\s+/).length : 0;
    const maxStakeBtn = container.querySelector('[data-max-stake]');
    return {
      columnCount: gridCols,
      visibleChips: chips.length,
      hasMaxButton: maxStakeBtn ? 1 : 0,
      gridTemplate: String(style.gridTemplateColumns || '').slice(0, 50)
    };
  }
  function captureStakeInputMetadata(){
    const input = document.getElementById('stakeAmount');
    if(!input) return {};
    return {
      placeholder: String(input.placeholder || '').slice(0, 30),
      valueLength: String(input.value || '').length,
      hasValue: input.value ? 1 : 0,
      isReadOnly: input.readOnly ? 1 : 0
    };
  }
  function captureBalanceMetadata(){
    if(typeof state === 'undefined' || !state.balance) return {};
    return {
      balance: Number(state.balance) || 0,
      balanceFormatted: typeof money === 'function' ? money(state.balance) : String(state.balance)
    };
  }
  function captureSessionMetadata(){
    return {
      preset: capturePresetGridMetadata(),
      input: captureStakeInputMetadata(),
      balance: captureBalanceMetadata()
    };
  }
  function storeStakeA11yBaseline(){
    const stats = aggregateStakeA11yStats();
    if(stats.error) return { error: 'Cannot store baseline: ' + stats.error };
    const baseline = {
      storedAt: new Date().toISOString(),
      stats: {
        burstCount: stats.burstCount,
        avgDuration: stats.stats.duration.avg,
        maxDuration: stats.stats.duration.max,
        minDuration: stats.stats.duration.min,
        stdDev: stats.stats.duration.stdDev,
        avgMoves: stats.stats.moves.avg,
        totalMoves: stats.stats.moves.total,
        quality: { ...stats.stats.quality },
        reasons: { ...stats.stats.reasons },
        outlierCount: stats.outliers.count,
        outlierThreshold: stats.outliers.threshold
      },
      balanceStats: correlateStakeA11yWithBalance(),
      patterns: identifyStakeA11yFrictionPatterns()
    };
    try {
      sessionStorage.setItem('stakeA11yBaseline', JSON.stringify(baseline));
      return { success: true, baseline };
    } catch(err){
      return { error: 'Failed to store baseline: ' + String(err) };
    }
  }
  function loadStakeA11yBaseline(){
    try {
      const raw = sessionStorage.getItem('stakeA11yBaseline');
      if(!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  function detectStakeA11yRegressions(){
    const baseline = loadStakeA11yBaseline();
    if(!baseline){
      return { error: 'No baseline available; run window.saveStakeA11yBaseline() first', recommendation: 'Capture a clean session as baseline before testing changes' };
    }

    const current = aggregateStakeA11yStats();
    if(current.error){
      return { error: 'Cannot compute current stats: ' + current.error };
    }

    const regressions = [];

    // Regression 1: Significant increase in average burst duration
    const durationDelta = current.stats.duration.avg - baseline.stats.avgDuration;
    const durationPctChange = baseline.stats.avgDuration > 0 ? (durationDelta / baseline.stats.avgDuration) * 100 : 0;
    if(durationPctChange > 15){
      regressions.push({
        type: 'DURATION_REGRESSION',
        severity: durationPctChange > 40 ? 'high' : 'medium',
        metric: 'avg_burst_duration',
        baseline: baseline.stats.avgDuration,
        current: current.stats.duration.avg,
        delta: Math.round(durationDelta),
        pctChange: Math.round(durationPctChange),
        interpretation: `Burst duration increased by ${Math.round(durationPctChange)}% (${Math.round(durationDelta)}ms longer)`
      });
    }

    // Regression 2: Increased outlier count
    const outlierDelta = current.stats.outliers.count - baseline.stats.outlierCount;
    const outlierPctChange = baseline.stats.outlierCount > 0 ? (outlierDelta / baseline.stats.outlierCount) * 100 : (outlierDelta > 0 ? 100 : 0);
    if(outlierDelta > 0 && outlierPctChange > 25){
      regressions.push({
        type: 'OUTLIER_SPIKE',
        severity: outlierDelta >= 3 ? 'high' : 'medium',
        metric: 'outlier_count',
        baseline: baseline.stats.outlierCount,
        current: current.stats.outliers.count,
        delta: outlierDelta,
        pctChange: Math.round(outlierPctChange),
        interpretation: `Outlier bursts increased by ${outlierDelta} (${Math.round(outlierPctChange)}% more than baseline)`
      });
    }

    // Regression 3: Quality distribution shift towards 'long'
    const baselineLongRatio = baseline.stats.quality.long / (baseline.stats.quality.short + baseline.stats.quality.medium + baseline.stats.quality.long || 1);
    const currentLongRatio = current.stats.quality.long / (current.stats.quality.short + current.stats.quality.medium + current.stats.quality.long || 1);
    const longRatioDelta = currentLongRatio - baselineLongRatio;
    if(longRatioDelta > 0.15){
      regressions.push({
        type: 'QUALITY_SHIFT',
        severity: longRatioDelta > 0.3 ? 'high' : 'medium',
        metric: 'long_quality_ratio',
        baseline: Math.round(baselineLongRatio * 100) + '%',
        current: Math.round(currentLongRatio * 100) + '%',
        delta: Math.round(longRatioDelta * 100) + '%',
        interpretation: `'Long' quality bursts increased from ${Math.round(baselineLongRatio * 100)}% to ${Math.round(currentLongRatio * 100)}%`
      });
    }

    // Regression 4: New friction patterns emerged
    const baselinePatternTypes = new Set(baseline.patterns.patterns?.map(p => p.pattern) || []);
    const currentPatternTypes = new Set(current.patterns.patterns?.map(p => p.pattern) || []);
    const newPatterns = [...currentPatternTypes].filter(p => !baselinePatternTypes.has(p));
    if(newPatterns.length > 0){
      const newPatternDetails = current.patterns.patterns?.filter(p => newPatterns.includes(p.pattern)) || [];
      regressions.push({
        type: 'NEW_FRICTION_PATTERNS',
        severity: newPatternDetails.some(p => p.severity === 'high') ? 'high' : 'medium',
        metric: 'friction_patterns',
        baseline: baselinePatternTypes.size,
        current: currentPatternTypes.size,
        delta: newPatterns.length,
        newPatterns,
        interpretation: `${newPatterns.length} new friction pattern(s) detected that were not in baseline`
      });
    }

    // Regression 5: Move count increase (UI requires more navigation)
    const movesDelta = current.stats.stats.moves.avg - baseline.stats.avgMoves;
    const movesPctChange = baseline.stats.avgMoves > 0 ? (movesDelta / baseline.stats.avgMoves) * 100 : 0;
    if(movesPctChange > 20){
      regressions.push({
        type: 'MOVE_COUNT_INCREASE',
        severity: movesPctChange > 40 ? 'high' : 'medium',
        metric: 'avg_moves_per_burst',
        baseline: Math.round(baseline.stats.avgMoves * 100) / 100,
        current: Math.round(current.stats.stats.moves.avg * 100) / 100,
        delta: Math.round(movesDelta * 100) / 100,
        pctChange: Math.round(movesPctChange),
        interpretation: `Users need ${Math.round(movesPctChange)}% more moves per burst; possible layout/labeling issue`
      });
    }

    return {
      timestamp: new Date().toISOString(),
      baselineTime: baseline.storedAt,
      regressionCount: regressions.length,
      overallHealth: regressions.length === 0 ? 'no-regression' : regressions.some(r => r.severity === 'high') ? 'critical' : 'caution',
      regressions,
      summary: regressions.length === 0
        ? 'No regressions detected; performance metrics stable'
        : `${regressions.length} regression(s) detected: ${regressions.map(r => r.type).join(', ')}`
    };
  }
  function createStakeA11ySummarySnapshot(){
    const stats = aggregateStakeA11yStats();
    if(stats.error) return { error: stats.error };

    return {
      timestamp: new Date().toISOString(),
      version: 1,
      metrics: {
        burstCount: stats.burstCount,
        avgDuration: Math.round(stats.stats.duration.avg),
        maxDuration: stats.stats.duration.max,
        minDuration: stats.stats.duration.min,
        stdDev: Math.round(stats.stats.duration.stdDev),
        avgMoves: Math.round(stats.stats.moves.avg * 100) / 100,
        totalMoves: stats.stats.moves.total,
        qualityShort: stats.stats.quality.short,
        qualityMedium: stats.stats.quality.medium,
        qualityLong: stats.stats.quality.long,
        outlierCount: stats.outliers.count,
        outlierThreshold: Math.round(stats.outliers.threshold),
        reasonIdle: stats.stats.reasons.idle || 0,
        reasonEscape: stats.stats.reasons.escape || 0,
        reasonFocusOut: stats.stats.reasons['focusout'] || 0,
        reasonPointer: stats.stats.reasons.pointer || 0,
        reasonTouch: stats.stats.reasons.touch || 0
      },
      health: identifyStakeA11yFrictionPatterns().patterns.length === 0 ? 'healthy' : 'friction-detected'
    };
  }
  function storeStakeA11ySnapshots(snapshot){
    if(!snapshot || snapshot.error) return { error: 'Invalid snapshot' };
    try {
      const key = 'stakeA11ySnapshots';
      const existing = sessionStorage.getItem(key);
      let snapshots = [];
      if(existing){
        try { snapshots = JSON.parse(existing); } catch { snapshots = []; }
      }
      snapshots.push(snapshot);
      const maxSnapshots = 20;
      if(snapshots.length > maxSnapshots){
        snapshots = snapshots.slice(-maxSnapshots);
      }
      sessionStorage.setItem(key, JSON.stringify(snapshots));
      return { success: true, snapshotCount: snapshots.length };
    } catch(err){
      return { error: 'Failed to store snapshot: ' + String(err) };
    }
  }
  function loadStakeA11ySnapshots(){
    try {
      const raw = sessionStorage.getItem('stakeA11ySnapshots');
      if(!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function trendStakeA11yMetrics(){
    const snapshots = loadStakeA11ySnapshots();
    if(snapshots.length === 0){
      return { error: 'No snapshots available for trending', recommendation: 'Run window.captureStakeA11ySnapshot() multiple times' };
    }

    const trends = {
      timestamp: new Date().toISOString(),
      snapshotCount: snapshots.length,
      timeSpan: snapshots.length > 1 ? {
        start: snapshots[0].timestamp,
        end: snapshots[snapshots.length - 1].timestamp
      } : null,
      metrics: {}
    };

    const metricKeys = ['burstCount', 'avgDuration', 'avgMoves', 'outlierCount', 'qualityLong'];
    metricKeys.forEach(key => {
      const values = snapshots.map(s => Number(s.metrics[key]) || 0).filter(v => v > 0);
      if(values.length > 0){
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = Math.round(values.reduce((a, b) => a + b) / values.length * 100) / 100;
        const trend = snapshots.length >= 2
          ? ((values[values.length - 1] - values[0]) / values[0] * 100)
          : 0;

        trends.metrics[key] = {
          min,
          max,
          avg,
          current: values[values.length - 1],
          pctTrend: Math.round(trend),
          direction: trend > 5 ? 'increasing' : trend < -5 ? 'decreasing' : 'stable'
        };
      }
    });

    return trends;
  }
  function compareStakeA11ySnapshots(indexA=0, indexB=-1){
    const snapshots = loadStakeA11ySnapshots();
    if(snapshots.length < 2){
      return { error: 'Need at least 2 snapshots for comparison' };
    }

    const idxA = indexA >= 0 ? indexA : Math.max(0, snapshots.length + indexA);
    const idxB = indexB >= 0 ? indexB : Math.max(0, snapshots.length + indexB);

    if(idxA >= snapshots.length || idxB >= snapshots.length || idxA === idxB){
      return { error: 'Invalid snapshot indices' };
    }

    const snap1 = snapshots[idxA];
    const snap2 = snapshots[idxB];
    const comparison = {
      snapshot1: { index: idxA, timestamp: snap1.timestamp },
      snapshot2: { index: idxB, timestamp: snap2.timestamp },
      deltas: {}
    };

    Object.keys(snap2.metrics).forEach(key => {
      const val1 = Number(snap1.metrics[key]) || 0;
      const val2 = Number(snap2.metrics[key]) || 0;
      const delta = val2 - val1;
      const pctChange = val1 > 0 ? (delta / val1) * 100 : (val2 > 0 ? 100 : 0);

      comparison.deltas[key] = {
        before: val1,
        after: val2,
        delta,
        pctChange: Math.round(pctChange)
      };
    });

    return comparison;
  }
  function aggregateStakeA11yStats(){
    const data = readStakeA11yTelemetry();
    const timeline = Array.isArray(data.timeline) ? data.timeline : [];
    const bursts = timeline.filter(e => e.event === 'presetArrowBurst');

    if(bursts.length === 0){
      return { error: 'No bursts recorded', timestamp: new Date().toISOString() };
    }

    // Burst frequency & duration stats
    const durations = bursts.map(b => Number(b.durationMs) || 0);
    const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b) / durations.length : 0;
    const maxDuration = Math.max(...durations);
    const minDuration = Math.min(...durations);

    // Quality distribution
    const qualityCounts = { short: 0, medium: 0, long: 0 };
    bursts.forEach(b => {
      const q = String(b.quality || 'unknown').toLowerCase();
      if(q === 'short') qualityCounts.short++;
      else if(q === 'medium') qualityCounts.medium++;
      else if(q === 'long') qualityCounts.long++;
    });

    // Burst stats by grid column count
    const byGridCols = {};
    bursts.forEach(b => {
      const cols = b.metadata?.preset?.columnCount || 0;
      if(!byGridCols[cols]) byGridCols[cols] = { count: 0, durations: [], moves: [] };
      byGridCols[cols].count++;
      byGridCols[cols].durations.push(Number(b.durationMs) || 0);
      byGridCols[cols].moves.push(Number(b.moves) || 0);
    });

    const statsByGridCols = Object.entries(byGridCols).map(([cols, data]) => {
      const avgDur = data.durations.length > 0 ? data.durations.reduce((a, b) => a + b) / data.durations.length : 0;
      const avgMoves = data.moves.length > 0 ? data.moves.reduce((a, b) => a + b) / data.moves.length : 0;
      return {
        columnCount: Number(cols),
        burstCount: data.count,
        avgDuration: Math.round(avgDur),
        avgMoves: Math.round(avgMoves * 100) / 100,
        maxDuration: Math.max(...data.durations),
        minDuration: Math.min(...data.durations)
      };
    }).sort((a, b) => a.columnCount - b.columnCount);

    // Move count distribution
    const moves = bursts.map(b => Number(b.moves) || 0);
    const avgMoves = moves.length > 0 ? moves.reduce((a, b) => a + b) / moves.length : 0;

    // Identify outliers (bursts >2 std deviations from mean)
    const variance = durations.length > 0
      ? durations.reduce((sum, d) => sum + Math.pow(d - avgDuration, 2), 0) / durations.length
      : 0;
    const stdDev = Math.sqrt(variance);
    const outlierThreshold = avgDuration + (2 * stdDev);
    const outliers = bursts.filter(b => (Number(b.durationMs) || 0) > outlierThreshold);

    // Reason distribution
    const reasonCounts = {};
    bursts.forEach(b => {
      const reason = String(b.reason || 'unknown');
      reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
    });

    return {
      timestamp: new Date().toISOString(),
      burstCount: bursts.length,
      stats: {
        duration: {
          avg: Math.round(avgDuration),
          max: maxDuration,
          min: minDuration,
          stdDev: Math.round(stdDev)
        },
        moves: {
          avg: Math.round(avgMoves * 100) / 100,
          total: moves.reduce((a, b) => a + b, 0)
        },
        quality: qualityCounts,
        reasons: reasonCounts
      },
      byGridColumns: statsByGridCols,
      outliers: {
        count: outliers.length,
        threshold: Math.round(outlierThreshold),
        examples: outliers.slice(0, 3).map(b => ({
          duration: b.durationMs,
          moves: b.moves,
          quality: b.quality,
          at: String(b.at || '').slice(-8)
        }))
      }
    };
  }
  function correlateStakeA11yWithBalance(){
    const data = readStakeA11yTelemetry();
    const timeline = Array.isArray(data.timeline) ? data.timeline : [];
    const bursts = timeline.filter(e => e.event === 'presetArrowBurst' && e.metadata);

    if(bursts.length === 0){
      return { error: 'No burst metadata recorded', timestamp: new Date().toISOString() };
    }

    const balances = bursts.map(b => Number(b.metadata?.balance?.balance) || 0).filter(b => b > 0);
    const balanceRange = balances.length > 0 ? { min: Math.min(...balances), max: Math.max(...balances) } : null;

    // Group bursts by balance tier
    const tiers = {};
    bursts.forEach(b => {
      const bal = Number(b.metadata?.balance?.balance) || 0;
      const tier = bal < 1000 ? 'low' : bal < 5000 ? 'medium' : 'high';
      if(!tiers[tier]) tiers[tier] = { count: 0, durations: [], moves: [] };
      tiers[tier].count++;
      tiers[tier].durations.push(Number(b.durationMs) || 0);
      tiers[tier].moves.push(Number(b.moves) || 0);
    });

    const statsByBalance = Object.entries(tiers).map(([tier, data]) => {
      const avgDur = data.durations.length > 0 ? data.durations.reduce((a, b) => a + b) / data.durations.length : 0;
      const avgMoves = data.moves.length > 0 ? data.moves.reduce((a, b) => a + b) / data.moves.length : 0;
      return {
        tier,
        burstCount: data.count,
        avgDuration: Math.round(avgDur),
        avgMoves: Math.round(avgMoves * 100) / 100,
        maxDuration: Math.max(...data.durations)
      };
    });

    return {
      timestamp: new Date().toISOString(),
      balanceRange,
      statsByBalanceTier: statsByBalance,
      interpretation: balanceRange
        ? `Low balance (₦${balanceRange.min}) shows different interaction patterns than high balance (₦${balanceRange.max})`
        : 'Insufficient balance data'
    };
  }
  function identifyStakeA11yFrictionPatterns(){
    const stats = aggregateStakeA11yStats();
    const balanceCorr = correlateStakeA11yWithBalance();

    if(stats.error || balanceCorr.error){
      return { error: 'Insufficient data for pattern analysis', timestamp: new Date().toISOString() };
    }

    const patterns = [];

    // Pattern 1: High average burst duration
    if(stats.stats.duration.avg > 1200){
      patterns.push({
        pattern: 'EXTENDED_BURST_DURATION',
        severity: 'medium',
        finding: `Average burst duration ${stats.stats.duration.avg}ms exceeds 1200ms threshold`,
        insight: 'Navigation may require excessive interaction; consider preset layout optimization',
        recommendation: 'Analyze byGridColumns; check if certain column counts correlate with friction'
      });
    }

    // Pattern 2: High outlier count
    if(stats.outliers.count > Math.max(1, stats.burstCount * 0.2)){
      patterns.push({
        pattern: 'FREQUENT_OUTLIERS',
        severity: 'high',
        finding: `${stats.outliers.count} outlier bursts (>2σ) detected`,
        insight: 'Irregular, protracted navigation sequences; potential UX friction points',
        recommendation: 'Review outlier examples; test grid layout edge cases'
      });
    }

    // Pattern 3: Quality skew towards 'long'
    const longRatio = stats.stats.quality.long / stats.burstCount;
    if(longRatio > 0.4){
      patterns.push({
        pattern: 'HIGH_LONG_QUALITY_RATIO',
        severity: 'low',
        finding: `${Math.round(longRatio * 100)}% of bursts classified as 'long'`,
        insight: 'Extended navigation sequences are common; normal for large grids or exploratory behavior',
        recommendation: 'Monitor if combined with high duration; otherwise may be expected'
      });
    }

    // Pattern 4: Balance tier friction correlation
    const lowTierStats = balanceCorr.statsByBalanceTier?.find(t => t.tier === 'low');
    const highTierStats = balanceCorr.statsByBalanceTier?.find(t => t.tier === 'high');
    if(lowTierStats && highTierStats && lowTierStats.avgDuration > highTierStats.avgDuration * 1.3){
      patterns.push({
        pattern: 'LOW_BALANCE_FRICTION',
        severity: 'medium',
        finding: `Low balance users show ${Math.round(lowTierStats.avgDuration / highTierStats.avgDuration * 100)}% longer bursts`,
        insight: 'Suggest "Top up wallet" or reduced preset options for low-balance users',
        recommendation: 'Consider smart defaults or guidance tuning for balance tiers'
      });
    }

    return {
      timestamp: new Date().toISOString(),
      patternCount: patterns.length,
      patterns,
      summary: patterns.length === 0
        ? 'No friction patterns detected; interaction metrics within normal range'
        : `${patterns.length} potential friction pattern(s) identified for review`
    };
  }
  function trackStakeNavigationBurst(detail={}){
    const now = Date.now();
    if(!stakeNavBurstStartMs || (now - stakeNavBurstLastMoveMs) > STAKE_A11Y_NAV_BURST_IDLE_MS){
      flushStakeNavigationBurst('idle');
      stakeNavBurstStartMs = now;
      stakeNavBurstMoveCount = 0;
    }
    stakeNavBurstLastMoveMs = now;
    stakeNavBurstMoveCount += 1;
    stakeNavBurstLastKey = String(detail.key || '').trim();
    stakeNavBurstLastControl = String(detail.control || '').trim();
    if(stakeNavBurstFlushTimer) clearTimeout(stakeNavBurstFlushTimer);
    stakeNavBurstFlushTimer = setTimeout(()=>flushStakeNavigationBurst('idle'), STAKE_A11Y_NAV_BURST_IDLE_MS);
  }
  function auditStakeA11yPerformance(){
    const data = readStakeA11yTelemetry();
    const timeline = Array.isArray(data.timeline) ? data.timeline : [];
    const findings = { issues: [], summary: {} };

    // Issue 1: Long bursts (>2000ms = potential friction)
    const longBursts = timeline.filter(e => e.event === 'presetArrowBurst' && (e.durationMs || 0) > 2000);
    if(longBursts.length > 0){
      findings.issues.push({
        type: 'LONG_BURST',
        severity: 'medium',
        count: longBursts.length,
        description: `${longBursts.length} burst(s) exceeded 2000ms—potential navigation friction`,
        examples: longBursts.slice(0, 3).map(b => ({
          duration: `${b.durationMs}ms`,
          moves: b.moves || 0,
          quality: b.quality || 'unknown',
          reason: b.reason || 'unknown'
        }))
      });
    }

    // Issue 2: Multiple ESC clears in succession (user frustration signal)
    let consecutiveEscs = 0;
    let maxConsecutiveEscs = 0;
    for(let i = 0; i < timeline.length; i++){
      const isEsc = timeline[i].event === 'stakeEscClear' || timeline[i].event === 'presetEscToInput';
      if(isEsc){
        consecutiveEscs += 1;
        maxConsecutiveEscs = Math.max(maxConsecutiveEscs, consecutiveEscs);
      } else {
        consecutiveEscs = 0;
      }
    }
    if(maxConsecutiveEscs >= 3){
      findings.issues.push({
        type: 'REPEATED_ESC',
        severity: 'high',
        count: maxConsecutiveEscs,
        description: `${maxConsecutiveEscs} consecutive ESC events—potential user frustration with interaction flow`,
        examples: timeline.filter(e => e.event === 'stakeEscClear' || e.event === 'presetEscToInput').slice(-5).map(e => ({
          event: e.event,
          at: e.at || 'unknown'
        }))
      });
    }

    // Issue 3: Long quality bursts (9+ moves or complex navigation)
    const complexBursts = timeline.filter(e => e.event === 'presetArrowBurst' && e.quality === 'long');
    if(complexBursts.length > 2){
      findings.issues.push({
        type: 'EXTENDED_NAVIGATION',
        severity: 'low',
        count: complexBursts.length,
        description: `${complexBursts.length} 'long' quality bursts—user navigating extended sequences (expected for large grids)`,
        examples: complexBursts.slice(0, 2).map(b => ({
          moves: b.moves || 0,
          duration: `${b.durationMs}ms`,
          reason: b.reason || 'unknown'
        }))
      });
    }

    // Summary stats
    const totalBursts = timeline.filter(e => e.event === 'presetArrowBurst').length;
    const totalEscClears = timeline.filter(e => e.event === 'stakeEscClear').length;
    const avgBurstDuration = totalBursts > 0 
      ? Math.round(timeline.filter(e => e.event === 'presetArrowBurst').reduce((sum, e) => sum + (e.durationMs || 0), 0) / totalBursts)
      : 0;

    findings.summary = {
      totalBursts,
      totalEscClears,
      avgBurstDuration: `${avgBurstDuration}ms`,
      sessionHealth: findings.issues.length === 0 ? 'healthy' : findings.issues.some(i => i.severity === 'high') ? 'needs-review' : 'caution'
    };

    return findings;
  }
  function shouldEnableStakeA11yDebugHelpers(){
    const host = String(location.hostname || '').toLowerCase();
    const isLocalHost = host === '' || host === 'localhost' || host === '127.0.0.1';
    const hasDebugFlag = new URLSearchParams(location.search).get('debugStakeA11y') === '1';
    return isLocalHost || hasDebugFlag;
  }
  function registerStakeA11yDebugHelpers(){
    if(typeof window === 'undefined') return;
    if(!shouldEnableStakeA11yDebugHelpers()) return;
    if(window.__stakeA11yDebugRegistered) return;
    window.__stakeA11yDebugRegistered = true;

    window.printStakeA11yTelemetry = ()=>{
      const data = readStakeA11yTelemetry();
      const rows = Object.entries(data)
        .filter(([key])=>key !== 'updatedAt' && key !== 'timeline')
        .sort((a,b)=>String(a[0]).localeCompare(String(b[0])))
        .map(([event,count])=>({ event, count:Number(count) || 0 }));
      const timelineRows = Array.isArray(data.timeline) ? data.timeline : [];

      if(!rows.length && !timelineRows.length){
        console.info('[stake-a11y] No telemetry events recorded in this session.');
        return;
      }

      if(rows.length) console.table(rows);
      if(timelineRows.length){
        console.table(timelineRows.map(item=>({ event:String(item.event || ''), key:String(item.key || ''), control:String(item.control || ''), moves:Number(item.moves || 0) || '', durationMs:Number(item.durationMs || 0) || '', quality:String(item.quality || ''), startAt:String(item.startAt || ''), endAt:String(item.endAt || ''), reason:String(item.reason || ''), at:String(item.at || '') })));
      }
      if(data.updatedAt) console.info(`[stake-a11y] Updated: ${data.updatedAt}`);
    };

    window.clearStakeA11yTelemetry = ()=>{
      flushStakeNavigationBurst('manual-clear');
      writeStakeA11yTelemetry({});
      console.info('[stake-a11y] Telemetry cleared for this session.');
    };

    window.auditStakeA11yPerformance = ()=>{
      const findings = auditStakeA11yPerformance();
      console.info('[stake-a11y] PERFORMANCE AUDIT REPORT');
      console.info('─'.repeat(50));
      console.info(`Session Health: ${findings.summary.sessionHealth.toUpperCase()}`);
      console.info(`Total Bursts: ${findings.summary.totalBursts} | Avg Duration: ${findings.summary.avgBurstDuration} | ESC Clears: ${findings.summary.totalEscClears}`);

      if(findings.issues.length === 0){
        console.info('✓ No issues detected. Interaction patterns look healthy.');
      } else {
        console.info(`\n${findings.issues.length} ISSUE(S) FOUND:\n`);
        findings.issues.forEach((issue, idx) => {
          const severityBadge = issue.severity === 'high' ? '⚠️ HIGH' : issue.severity === 'medium' ? '⚡ MED' : 'ℹ️ LOW';
          console.group(`${severityBadge} ${issue.type} (${issue.count})`);
          console.info(issue.description);
          if(issue.examples && issue.examples.length){
            console.info('Examples:');
            console.table(issue.examples);
          }
          console.groupEnd();
        });
      }
      console.info('─'.repeat(50));
      console.info('For detailed timeline: window.printStakeA11yTelemetry()');
      return findings;
    };

    window.exportStakeA11yTelemetry = ()=>{
      const data = readStakeA11yTelemetry();
      const timestamp = new Date().toISOString();
      const userAgent = navigator.userAgent || 'unknown';
      const url = String(window.location.href || '');
      const hostname = String(window.location.hostname || '');

      const exportPayload = {
        export: {
          timestamp,
          userAgent,
          hostname,
          url
        },
        telemetry: data,
        audit: auditStakeA11yPerformance()
      };

      const jsonStr = JSON.stringify(exportPayload, null, 2);
      const filename = `stake-a11y-${hostname}-${new Date().toISOString().slice(0,10)}-${Date.now()}.json`;

      try {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        console.info(`[stake-a11y] Exported: ${filename}`);
      } catch(err){
        console.error('[stake-a11y] Export failed:', err);
        console.info('[stake-a11y] Copy this JSON manually:');
        console.info(exportPayload);
      }
    };

    window.shareStakeA11yTelemetry = ()=>{
      const data = readStakeA11yTelemetry();
      const audit = auditStakeA11yPerformance();
      console.info('[stake-a11y] SHAREABLE TELEMETRY SNAPSHOT');
      console.info('Copy the JSON below for cross-browser analysis:');
      console.info(JSON.stringify({ data, audit }, null, 2));
    };

    window.printStakeA11yMetadata = ()=>{
      const data = readStakeA11yTelemetry();
      const timeline = Array.isArray(data.timeline) ? data.timeline : [];
      const eventsWithMetadata = timeline.filter(e => e.metadata);

      if(!eventsWithMetadata.length){
        console.info('[stake-a11y] No metadata captured in this session.');
        return;
      }

      console.info(`[stake-a11y] METADATA SNAPSHOT (${eventsWithMetadata.length} events)`);
      console.info('─'.repeat(50));

      const metadataTable = eventsWithMetadata.map(e => ({
        event: String(e.event || ''),
        time: String(e.at || '').slice(-8),
        gridCols: e.metadata?.preset?.columnCount || '',
        visibleChips: e.metadata?.preset?.visibleChips || '',
        hasMaxBtn: e.metadata?.preset?.hasMaxButton || '',
        inputLen: e.metadata?.input?.valueLength || '',
        balance: e.metadata?.balance?.balanceFormatted || '',
        moves: e.moves || '',
        quality: e.quality || ''
      }));

      console.table(metadataTable);
      console.info('For full metadata object per event: window.printStakeA11yTelemetry()');
    };

    window.statsStakeA11y = ()=>{
      const stats = aggregateStakeA11yStats();
      console.info('[stake-a11y] AGGREGATED STATISTICS');
      console.info('─'.repeat(50));
      if(stats.error){
        console.info(stats.error);
        return stats;
      }
      console.info(`Total Bursts: ${stats.burstCount}`);
      console.info(`Avg Duration: ${stats.stats.duration.avg}ms | Max: ${stats.stats.duration.max}ms | Min: ${stats.stats.duration.min}ms | StdDev: ${stats.stats.duration.stdDev}ms`);
      console.info(`Avg Moves: ${stats.stats.moves.avg} | Total: ${stats.stats.moves.total}`);
      console.info('\nQuality Distribution:');
      console.table(stats.stats.quality);
      console.info('\nBurst Reasons:');
      console.table(stats.stats.reasons);
      if(stats.byGridColumns.length){
        console.info('\nStats by Grid Column Count:');
        console.table(stats.byGridColumns);
      }
      if(stats.outliers.count){
        console.info(`\nOutliers: ${stats.outliers.count} bursts exceeding ${stats.outliers.threshold}ms`);
        if(stats.outliers.examples.length){
          console.info('Examples:');
          console.table(stats.outliers.examples);
        }
      }
      return stats;
    };

    window.correlateStakeA11yBalance = ()=>{
      const corr = correlateStakeA11yWithBalance();
      console.info('[stake-a11y] BALANCE CORRELATION ANALYSIS');
      console.info('─'.repeat(50));
      if(corr.error){
        console.info(corr.error);
        return corr;
      }
      if(corr.balanceRange){
        console.info(`Balance Range: ₦${corr.balanceRange.min} — ₦${corr.balanceRange.max}`);
      }
      console.info(corr.interpretation);
      console.info('\nStats by Balance Tier:');
      console.table(corr.statsByBalanceTier);
      return corr;
    };

    window.analyzeStakeA11yFriction = ()=>{
      const analysis = identifyStakeA11yFrictionPatterns();
      console.info('[stake-a11y] FRICTION PATTERN ANALYSIS');
      console.info('─'.repeat(50));
      if(analysis.error){
        console.info(analysis.error);
        return analysis;
      }
      console.info(analysis.summary);
      if(analysis.patterns.length){
        console.info(`\n${analysis.patterns.length} PATTERN(S) DETECTED:\n`);
        analysis.patterns.forEach((p, idx) => {
          const badge = p.severity === 'high' ? '⚠️ HIGH' : p.severity === 'medium' ? '⚡ MED' : 'ℹ️ LOW';
          console.group(`${badge} ${p.pattern}`);
          console.info(`Finding: ${p.finding}`);
          console.info(`Insight: ${p.insight}`);
          console.info(`Recommendation: ${p.recommendation}`);
          console.groupEnd();
        });
      }
      return analysis;
    };

    window.saveStakeA11yBaseline = ()=>{
      const result = storeStakeA11yBaseline();
      console.info('[stake-a11y] BASELINE CAPTURE');
      console.info('─'.repeat(50));
      if(result.error){
        console.error(result.error);
        return result;
      }
      console.info('✓ Baseline saved to session storage');
      console.info(`Captured: ${result.baseline.storedAt}`);
      console.info(`Bursts: ${result.baseline.stats.burstCount}`);
      console.info(`Avg Duration: ${result.baseline.stats.avgDuration}ms`);
      console.info(`Outliers: ${result.baseline.stats.outlierCount}`);
      console.info(`Friction Patterns: ${result.baseline.patterns.patterns?.length || 0}`);
      console.info('\nYou can now make code changes and run window.detectStakeA11yRegressions()');
      return result;
    };

    window.detectStakeA11yRegressions = ()=>{
      const analysis = detectStakeA11yRegressions();
      console.info('[stake-a11y] REGRESSION ANALYSIS');
      console.info('─'.repeat(50));
      if(analysis.error){
        console.error(analysis.error);
        if(analysis.recommendation) console.info(`Recommendation: ${analysis.recommendation}`);
        return analysis;
      }
      console.info(`Status: ${analysis.overallHealth.toUpperCase()}`);
      console.info(`Baseline: ${analysis.baselineTime}`);
      console.info(`Current: ${analysis.timestamp}`);
      console.info(`Regressions: ${analysis.regressionCount}`);
      console.info(analysis.summary);

      if(analysis.regressions.length){
        console.info(`\n${analysis.regressions.length} REGRESSION(S) DETECTED:\n`);
        analysis.regressions.forEach((reg, idx) => {
          const badge = reg.severity === 'high' ? '⚠️ HIGH' : reg.severity === 'medium' ? '⚡ MED' : 'ℹ️ LOW';
          console.group(`${badge} ${reg.type}`);
          console.info(`Metric: ${reg.metric}`);
          console.info(`Baseline: ${reg.baseline} | Current: ${reg.current}`);
          if(reg.delta !== undefined){
            console.info(`Delta: ${reg.delta}${reg.pctChange !== undefined ? ` (${reg.pctChange}%)` : ''}`);
          }
          console.info(`Impact: ${reg.interpretation}`);
          if(reg.newPatterns?.length){
            console.info(`New Patterns: ${reg.newPatterns.join(', ')}`);
          }
          console.groupEnd();
        });
      }
      console.info('─'.repeat(50));
      console.info('Next Steps: Review regressions above; update code if changes caused regression, or adjust baseline if changes are intentional.');
      return analysis;
    };

    window.clearStakeA11yBaseline = ()=>{
      try {
        sessionStorage.removeItem('stakeA11yBaseline');
        console.info('[stake-a11y] Baseline cleared. Run saveStakeA11yBaseline() to capture new baseline.');
      } catch(err){
        console.error('[stake-a11y] Failed to clear baseline:', err);
      }
    };

    window.captureStakeA11ySnapshot = ()=>{
      const snapshot = createStakeA11ySummarySnapshot();
      if(snapshot.error){
        console.error('[stake-a11y] Failed to create snapshot:', snapshot.error);
        return snapshot;
      }
      const result = storeStakeA11ySnapshots(snapshot);
      if(result.success){
        console.info('[stake-a11y] SNAPSHOT CAPTURED');
        console.info('─'.repeat(50));
        console.info(`Snapshot ${result.snapshotCount}: ${snapshot.timestamp}`);
        console.info(`Bursts: ${snapshot.metrics.burstCount}`);
        console.info(`Avg Duration: ${snapshot.metrics.avgDuration}ms`);
        console.info(`Avg Moves: ${snapshot.metrics.avgMoves}`);
        console.info(`Quality: short=${snapshot.metrics.qualityShort} medium=${snapshot.metrics.qualityMedium} long=${snapshot.metrics.qualityLong}`);
        console.info(`Health: ${snapshot.health}`);
        console.info('\nStore multiple snapshots then use window.trendStakeA11y() to analyze trends');
      } else {
        console.error('[stake-a11y] Failed to store snapshot:', result.error);
      }
      return result;
    };

    window.trendStakeA11y = ()=>{
      const trend = trendStakeA11yMetrics();
      console.info('[stake-a11y] PERFORMANCE TRENDING');
      console.info('─'.repeat(50));
      if(trend.error){
        console.info(trend.error);
        if(trend.recommendation) console.info(`Recommendation: ${trend.recommendation}`);
        return trend;
      }
      console.info(`Snapshots: ${trend.snapshotCount}`);
      if(trend.timeSpan){
        console.info(`Time Span: ${trend.timeSpan.start} → ${trend.timeSpan.end}`);
      }
      console.info('\nMetric Trends:');
      const trendTable = Object.entries(trend.metrics).map(([key, data]) => ({
        metric: key,
        min: data.min,
        max: data.max,
        avg: data.avg,
        current: data.current,
        direction: data.direction,
        trend: `${data.pctTrend > 0 ? '+' : ''}${data.pctTrend}%`
      }));
      console.table(trendTable);
      console.info('Directions: increasing (>5% growth) | decreasing (<-5% decline) | stable (±5%)');
      return trend;
    };

    window.compareStakeA11ySnapshots = (indexA=0, indexB=-1)=>{
      const comparison = compareStakeA11ySnapshots(indexA, indexB);
      console.info('[stake-a11y] SNAPSHOT COMPARISON');
      console.info('─'.repeat(50));
      if(comparison.error){
        console.info(comparison.error);
        return comparison;
      }
      const snap1 = comparison.snapshot1;
      const snap2 = comparison.snapshot2;
      console.info(`Snapshot ${snap1.index} (${snap1.timestamp})`);
      console.info(`  vs`);
      console.info(`Snapshot ${snap2.index} (${snap2.timestamp})`);
      console.info('');

      const deltas = Object.entries(comparison.deltas)
        .map(([key, d]) => ({
          metric: key,
          before: d.before,
          after: d.after,
          delta: d.delta,
          change: `${d.pctChange > 0 ? '+' : ''}${d.pctChange}%`
        }))
        .sort((a, b) => Math.abs(b.pctChange) - Math.abs(a.pctChange));

      console.table(deltas);
      return comparison;
    };

    window.listStakeA11ySnapshots = ()=>{
      const snapshots = loadStakeA11ySnapshots();
      console.info('[stake-a11y] SNAPSHOT HISTORY');
      console.info('─'.repeat(50));
      if(snapshots.length === 0){
        console.info('No snapshots stored. Run window.captureStakeA11ySnapshot() to record metrics.');
        return snapshots;
      }
      const snapshotList = snapshots.map((s, idx) => ({
        index: idx,
        timestamp: s.timestamp,
        bursts: s.metrics.burstCount,
        avgDuration: `${s.metrics.avgDuration}ms`,
        health: s.health
      }));
      console.table(snapshotList);
      console.info(`\nCompare snapshots: window.compareStakeA11ySnapshots(0, -1) for first vs last`);
      return snapshots;
    };

    window.clearStakeA11ySnapshots = ()=>{
      try {
        sessionStorage.removeItem('stakeA11ySnapshots');
        console.info('[stake-a11y] All snapshots cleared.');
      } catch(err){
        console.error('[stake-a11y] Failed to clear snapshots:', err);
      }
    };
  }
  registerStakeA11yDebugHelpers();
  function announceStakeA11y(message=''){
    const text = String(message || '').trim();
    if(!text) return;
    const region = ensureStakeA11yLiveRegion();
    if(!region) return;
    const now = Date.now();
    const elapsed = now - lastStakeA11yAnnounceAt;
    const isRepeat = text === lastStakeA11yMessage;
    const canAnnounceNow = !isRepeat || elapsed >= STAKE_A11Y_ANNOUNCE_MIN_INTERVAL_MS;

    if(!canAnnounceNow){
      if(stakeA11yAnnounceTimer) clearTimeout(stakeA11yAnnounceTimer);
      stakeA11yAnnounceTimer = setTimeout(()=>{
        region.textContent = '';
        setTimeout(()=>{ region.textContent = text; }, 0);
        lastStakeA11yAnnounceAt = Date.now();
        lastStakeA11yMessage = text;
      }, STAKE_A11Y_ANNOUNCE_MIN_INTERVAL_MS - elapsed);
      return;
    }

    if(stakeA11yAnnounceTimer) clearTimeout(stakeA11yAnnounceTimer);
    stakeA11yAnnounceTimer = null;
    region.textContent = '';
    setTimeout(()=>{ region.textContent = text; }, 0);
    lastStakeA11yAnnounceAt = now;
    lastStakeA11yMessage = text;
  }
  function isTransientStakeHelperMessage(message){
    const text = String(message || '').trim();
    return text.startsWith('Adjusted stake to ') || text.startsWith('Max stake applied: ');
  }
  function clearStakeTransientUiState(stakeInput){
    hideStakePresetKeyboardHint();
    const helperEl = document.getElementById('stakeHelper');
    if(!helperEl || !isTransientStakeHelperMessage(helperEl.textContent)) return;

    const raw = String(stakeInput?.value || '').trim();
    if(!raw){
      setStakeError('');
      setStakeHelper('Enter stake to see estimated payout at current odds.','neutral');
      return;
    }

    const value = Number(raw);
    if(!Number.isFinite(value) || value <= 0){
      setStakeError('');
      setStakeHelper('Enter stake to see estimated payout at current odds.','neutral');
      return;
    }
    validateStakeValue(value,{showError:false});
  }
  function setupStakePresetKeyboardNav(){
    const container = document.querySelector('.stake-presets');
    if(!container || container.dataset.arrowNavBound === '1') return;
    container.setAttribute('aria-label','Quick stake presets');
    container.setAttribute('role','group');
    let hint = container.parentElement?.querySelector('.stake-keyboard-hint');
    if(!hint){
      container.insertAdjacentHTML('afterend','<div class="stake-keyboard-hint" hidden>Tip: use arrow keys to move between preset chips.</div>');
      hint = container.parentElement?.querySelector('.stake-keyboard-hint');
    }
    let keyboardMode = false;
    const showHint = ()=>{ if(hint) hint.hidden = false; };
    const hideHint = ()=>{ if(hint) hint.hidden = true; };

    container.addEventListener('keydown',e=>{
      const target = e.target.closest('.stake-preset');
      if(!target) return;
      keyboardMode = true;

      if(e.key === 'Escape'){
        e.preventDefault();
        hideHint();
        flushStakeNavigationBurst('escape');
        document.getElementById('stake')?.focus();
        recordStakeA11yTelemetry('presetEscToInput',{ key:e.key, control:telemetryControlToken(target) });
        announceStakeA11y('Focus returned to stake input.');
        return;
      }

      if(['Tab','ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(e.key)) showHint();

      const allButtons = Array.from(container.querySelectorAll('.stake-preset'));
      const enabledButtons = allButtons.filter(btn=>!btn.disabled);
      if(enabledButtons.length < 2) return;

      const currentEnabledIndex = enabledButtons.indexOf(target);
      if(currentEnabledIndex < 0) return;

      const key = e.key;
      const columns = stakePresetColumnCount(container);
      let nextEnabledIndex = currentEnabledIndex;

      if(key === 'ArrowRight') nextEnabledIndex = (currentEnabledIndex + 1) % enabledButtons.length;
      else if(key === 'ArrowLeft') nextEnabledIndex = (currentEnabledIndex - 1 + enabledButtons.length) % enabledButtons.length;
      else if(key === 'ArrowDown') nextEnabledIndex = (currentEnabledIndex + columns) % enabledButtons.length;
      else if(key === 'ArrowUp') nextEnabledIndex = (currentEnabledIndex - columns + enabledButtons.length) % enabledButtons.length;
      else if(key === 'Home') nextEnabledIndex = 0;
      else if(key === 'End') nextEnabledIndex = enabledButtons.length - 1;
      else return;

      e.preventDefault();
      const nextButton = enabledButtons[nextEnabledIndex];
      nextButton?.focus();
      const control = telemetryControlToken(nextButton || target);
      trackStakeNavigationBurst({ key, control });
      recordStakeA11yTelemetry('presetArrowMoves',{ key, control });
      if(nextButton) announceStakeA11y(`Preset ${String(nextButton.textContent || '').trim()} focused.`);
    });
    container.addEventListener('focusin',e=>{
      if(!e.target.closest('.stake-preset')) return;
      if(keyboardMode) showHint();
    });
    container.addEventListener('focusout',e=>{
      const next = e.relatedTarget;
      if(next && container.contains(next)) return;
      flushStakeNavigationBurst('focusout');
      hideHint();
    });
    container.addEventListener('mousedown',()=>{ keyboardMode = false; flushStakeNavigationBurst('pointer'); hideHint(); });
    container.addEventListener('touchstart',()=>{ keyboardMode = false; flushStakeNavigationBurst('touch'); hideHint(); },{passive:true});
    container.dataset.arrowNavBound = '1';
  }
  const STAKE_MEMORY_SESSION_KEY = 'betSlipLastValidStake';
  const STAKE_STEP = 100;
  const STAKE_SMART_DEFAULT_MIN = 100;
  const STAKE_SMART_DEFAULT_CAP = 5000;
  function saveSessionStake(stakeValue){
    try { sessionStorage.setItem(STAKE_MEMORY_SESSION_KEY, String(stakeValue)); }
    catch { /* Ignore storage errors in restricted environments. */ }
  }
  function loadSessionStake(){
    try {
      const raw = sessionStorage.getItem(STAKE_MEMORY_SESSION_KEY);
      if(!raw) return '';
      const value = Number(raw);
      if(!Number.isFinite(value) || value <= 0) return '';
      return String(value);
    } catch {
      return '';
    }
  }
  function smartStakeSuggestionValue(){
    const balance = Number(state.balance) || 0;
    if(balance < STAKE_SMART_DEFAULT_MIN) return 0;
    const baseSuggestion = Math.floor((balance * 0.01) / STAKE_STEP) * STAKE_STEP;
    const boundedSuggestion = Math.min(
      Math.max(baseSuggestion, STAKE_SMART_DEFAULT_MIN),
      STAKE_SMART_DEFAULT_CAP,
      balance
    );
    return Number.isFinite(boundedSuggestion) && boundedSuggestion >= STAKE_SMART_DEFAULT_MIN ? boundedSuggestion : 0;
  }
  function stakeNeutralHelperText(){
    if(loadSessionStake()) return 'Enter stake to see estimated payout at current odds.';
    const balance = Number(state.balance) || 0;
    if(balance > 0 && balance < STAKE_SMART_DEFAULT_MIN){
      return `Minimum stake is ${money(STAKE_SMART_DEFAULT_MIN)}. Your balance is ${money(balance)}. Top up to continue.`;
    }
    const suggestion = smartStakeSuggestionValue();
    if(!suggestion) return 'Enter stake to see estimated payout at current odds.';
    return `Suggested stake: ${money(suggestion)} (about 1% of balance).`;
  }
  function maxAffordableStakeValue(){
    const balance = Number(state.balance) || 0;
    const stepped = Math.floor(balance / STAKE_STEP) * STAKE_STEP;
    return stepped >= STAKE_SMART_DEFAULT_MIN ? stepped : 0;
  }
  function refreshStakeMaxAction(stakeInput){
    const maxBtn = document.getElementById('applyMaxStake');
    if(!maxBtn) return;
    const maxStake = maxAffordableStakeValue();
    if(maxStake <= 0){
      maxBtn.disabled = true;
      maxBtn.textContent = 'MAX';
      maxBtn.removeAttribute('title');
      maxBtn.setAttribute('aria-label','Max stake unavailable');
      return;
    }
    maxBtn.disabled = false;
    maxBtn.textContent = 'MAX';
    maxBtn.title = `Use max stake ${money(maxStake)}`;
    maxBtn.setAttribute('aria-label',`Use max stake ${money(maxStake)}`);
    if(stakeInput) maxBtn.dataset.maxStake = String(maxStake);
  }
  function ensureStakeMaxAction(stakeInput){
    if(!stakeInput) return;
    const presets = stakeInput.closest('.field')?.querySelector('.stake-presets');
    if(!presets) return;
    let maxBtn = document.getElementById('applyMaxStake');
    if(!maxBtn){
      presets.insertAdjacentHTML('beforeend','<button type="button" class="stake-preset stake-preset-max" id="applyMaxStake">MAX</button>');
      maxBtn = document.getElementById('applyMaxStake');
    }
    if(maxBtn && maxBtn.dataset.maxBound !== '1'){
      maxBtn.addEventListener('click',()=>{
        const maxStake = Number(maxBtn.dataset.maxStake || maxAffordableStakeValue());
        if(!Number.isFinite(maxStake) || maxStake < STAKE_SMART_DEFAULT_MIN) return;
        applyStakePreset(maxStake);
        setStakeHelper(`Max stake applied: ${money(maxStake)}.`, 'neutral');
      });
      maxBtn.dataset.maxBound = '1';
    }
    refreshStakeMaxAction(stakeInput);
  }
  function normalizeStakeOnBlur(stakeInput){
    if(!stakeInput) return;
    const raw = String(stakeInput.value || '').trim();
    if(!raw) return;
    const value = Number(raw);
    if(!Number.isFinite(value) || value <= 0) return;
    const availableBalance = Number(state.balance) || 0;

    if(availableBalance > 0 && availableBalance < STAKE_SMART_DEFAULT_MIN && value > availableBalance){
      setStakeHelper(`Your balance is ${money(availableBalance)}. Minimum stake is ${money(STAKE_SMART_DEFAULT_MIN)}. Top up to continue.`,'neutral');
      return;
    }

    let normalized = Math.max(
      STAKE_SMART_DEFAULT_MIN,
      Math.round(value / STAKE_STEP) * STAKE_STEP
    );
    let helperMessage = `Adjusted stake to ${money(normalized)} to match NGN ${STAKE_STEP} steps.`;

    if(availableBalance >= STAKE_SMART_DEFAULT_MIN && normalized > availableBalance){
      const affordable = maxAffordableStakeValue();
      if(affordable >= STAKE_SMART_DEFAULT_MIN){
        normalized = affordable;
        helperMessage = `Adjusted stake to ${money(normalized)} to fit your available balance.`;
      }
    }

    if(normalized === value && raw === String(normalized)) return;

    stakeInput.value = String(normalized);
    stakeInput.dispatchEvent(new Event('input',{bubbles:true}));
    setStakeHelper(helperMessage,'neutral');
  }
  function setupStakeMemoryUx(){
    const stakeInput = document.getElementById('stake');
    if(!stakeInput || stakeInput.dataset.stakeMemoryBound === '1') return;

    const savedStake = loadSessionStake();
    if(savedStake && !String(stakeInput.value || '').trim()){
      stakeInput.value = savedStake;
      stakeInput.dispatchEvent(new Event('input',{bubbles:true}));
    }

    stakeInput.addEventListener('input',()=>{
      const raw = String(stakeInput.value || '').trim();
      if(!raw) return;
      const value = Number(raw);
      if(validateStakeValue(value,{showError:false})) saveSessionStake(value);
      refreshStakeMaxAction(stakeInput);
    });

    stakeInput.addEventListener('blur',()=>normalizeStakeOnBlur(stakeInput));
    stakeInput.addEventListener('keydown',e=>{
      if(e.key !== 'Escape') return;
      e.preventDefault();
      clearStakeTransientUiState(stakeInput);
      recordStakeA11yTelemetry('stakeEscClear',{ key:e.key, control:telemetryControlToken(stakeInput) });
      announceStakeA11y('Temporary stake hints cleared.');
    });
    ensureStakeMaxAction(stakeInput);

    stakeInput.dataset.stakeMemoryBound = '1';
  }
  function slipTotalOddsValue(){
    if(!state.bets.length) return 0;
    return state.bets.reduce((sum,b)=>{ const m=matches.find(x=>x.id===b.id); return sum*(m?.odds?.[b.pick]||1); },1);
  }
  function validateStakeValue(value,{showError=true}={}){
    if(!Number.isFinite(value) || value <= 0){
      if(showError) setStakeError('Enter a valid stake amount.');
      else setStakeError('');
      setStakeHelper('Stake is invalid. Enter a positive number to continue.','invalid');
      return false;
    }
    if(value < STAKE_SMART_DEFAULT_MIN){
      if(showError) setStakeError(`Minimum stake is NGN ${STAKE_SMART_DEFAULT_MIN}.`);
      else setStakeError('');
      setStakeHelper(`Stake is invalid. Minimum stake is NGN ${STAKE_SMART_DEFAULT_MIN}.`,'invalid');
      return false;
    }
    if(value > state.balance){
      if(showError) setStakeError('Insufficient balance for this stake.');
      else setStakeError('');
      setStakeHelper('Stake is invalid. Insufficient balance for this amount.','invalid');
      return false;
    }
    setStakeError('');
    setStakeHelper(`Your stake is valid. Estimated payout at current odds: ${money(value * slipTotalOddsValue())}.`,'valid');
    return true;
  }
  function validateBookStakeValue(rawValue,{showError=true}={}){
    const raw = String(rawValue ?? '').trim();
    if(!raw){
      setStakeError('');
      setStakeHelper('No booking stake entered. Add stake to preview estimated payout.','neutral');
      return { ok:true, value:0 };
    }
    const stake = Number(raw);
    if(!Number.isFinite(stake) || stake <= 0){
      if(showError) setStakeError('Enter a valid stake or leave it empty to book without stake.');
      else setStakeError('');
      setStakeHelper('Stake is invalid for booking. Enter a positive amount or leave empty.','invalid');
      return { ok:false, value:0 };
    }
    if(stake < STAKE_SMART_DEFAULT_MIN){
      if(showError) setStakeError(`Minimum optional booking stake is NGN ${STAKE_SMART_DEFAULT_MIN}.`);
      else setStakeError('');
      setStakeHelper(`Stake is invalid for booking. Minimum optional booking stake is NGN ${STAKE_SMART_DEFAULT_MIN}.`,'invalid');
      return { ok:false, value:0 };
    }
    setStakeError('');
    setStakeHelper(`Your stake is valid. Estimated payout at current odds: ${money(stake * slipTotalOddsValue())}.`,'valid');
    return { ok:true, value:stake };
  }
  function setBookCodeLookupResult(message='', type='neutral'){
    const result = document.getElementById('bookCodeResult');
    if(!result) return;
    result.textContent = message;
    result.classList.remove('is-error','is-success');
    if(type==='error') result.classList.add('is-error');
    if(type==='success') result.classList.add('is-success');
  }
  function bookBet(){ if(bookBetInFlight) return toast('Processing booking','Please wait while we create your booking code.'); if(placeBetInFlight) return toast('Bet submission in progress','Wait for Place Bet to finish before booking.'); setBookBetSubmitState(true); try { if(state.bets.length===0) return toast('Select at least one game'); const removedOddsChanges=removeChangedOddsSelections(); if(removedOddsChanges>0){ updateBetSlip(); return toast('Odds updated',`${removedOddsChanges} selection${removedOddsChanges===1?' was':'s were'} removed. Re-select with current odds to continue.`); } const removedDuplicates=sanitizeSlipSelections(); if(removedDuplicates>0){ updateBetSlip(); return toast('Duplicate game cleaned','We kept your latest pick per match. Review your slip and try again.'); } if(hasDuplicateMatchInSlip()) return toast('Duplicate game in slip','Remove one of the same-match picks or use Play it single.'); const bookStakeCheck=validateBookStakeValue(document.getElementById('stake')?.value,{showError:true}); if(!bookStakeCheck.ok) return; const stakeValue=bookStakeCheck.value; const totalOdds=state.bets.reduce((sum,b)=>{const m=matches.find(x=>x.id===b.id);return sum*m.odds[b.pick];},1); const gameCode=generateBookingCode(); const bookedBet={ id:'BK-'+Date.now().toString().slice(-6), gameCode, team:state.bets.length+' games', odd:totalOdds, stake:stakeValue, result:'Booked', date:new Date().toISOString() }; set('bookedBets',[bookedBet,...getList('bookedBets')]); const footer=document.getElementById('bookingCodeFooter'); if(footer) footer.innerHTML=bookingCodeFooter(); bindBookedCodeActions(); showGameCodeModal(gameCode,'Booked',stakeValue>=100?stakeValue*totalOdds:0); } finally { setBookBetSubmitState(false); } }
  function bindBetControls(){ const stake=document.getElementById('stake'), payout=document.getElementById('payout'); if(stake) stake.addEventListener('input',()=>{ const totalOdds=state.bets.reduce((sum,b)=>{const m=matches.find(x=>x.id===b.id);return sum*m.odds[b.pick];},1); const raw=String(stake.value||'').trim(); if(raw===''){ payout.textContent=money(0); setStakeError(''); setStakeHelper('Enter stake to see estimated payout at current odds.','neutral'); updateStakePresetState(''); return; } payout.textContent=money(Number(stake.value)*totalOdds); validateStakeValue(Number(stake.value),{showError:false}); updateStakePresetState(raw); }); document.querySelectorAll('[data-stake-preset]').forEach(btn=>btn.addEventListener('click',()=>applyStakePreset(btn.dataset.stakePreset))); document.getElementById('placeBet')?.addEventListener('click',placeBet); document.getElementById('bookBet')?.addEventListener('click',bookBet); const runCodeLookup=()=>{ const input=document.getElementById('bookCodeInput'); if(!input) return; const code=String(input.value||'').toUpperCase().trim(); if(!code){ setBookCodeLookupResult('Enter a valid booking code.','error'); return; } const bet=findBetByCode(code); if(!bet){ setBookCodeLookupResult('Code not found.','error'); return; } const payout=bet.result==='Won'?Number(bet.stake||0)*Number(bet.odd||0):bet.result==='Booked'?Number(bet.stake||0)*Number(bet.odd||0):0; setBookCodeLookupResult(`${bet.result} · ${bet.team} · Odds ${Number(bet.odd||0).toFixed(2)}`,'success'); showGameCodeModal(code,bet.result,payout); }; document.getElementById('findBookCode')?.addEventListener('click',runCodeLookup); document.getElementById('bookCodeInput')?.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); runCodeLookup(); } }); document.querySelectorAll('.remove-bet-item').forEach(btn=>btn.addEventListener('click',e=>{const betId=e.target.dataset.betId;state.bets=state.bets.filter(b=>b.id!==betId);updateBetSlip();})); document.getElementById('clearBet')?.addEventListener('click',()=>{state.bets=[];updateBetSlip();}); setPlaceBetSubmitState(placeBetInFlight); setBookBetSubmitState(bookBetInFlight); if(stake && String(stake.value||'').trim()===''){ setStakeHelper('Enter stake to see estimated payout at current odds.','neutral'); updateStakePresetState(''); } else if(stake){ updateStakePresetState(stake.value); } }
  function placeBet(){
    if(placeBetInFlight) return toast('Processing bet','Please wait while we submit your ticket.');
    if(bookBetInFlight) return toast('Booking in progress','Wait for Book Bet to finish before placing this bet.');
    const stake=Number(document.getElementById('stake')?.value);
    if(state.bets.length===0) return toast('Select at least one game');
    const removedOddsChanges=removeChangedOddsSelections();
    if(removedOddsChanges>0){
      updateBetSlip();
      return toast('Odds updated',`${removedOddsChanges} selection${removedOddsChanges===1?' was':'s were'} removed. Re-select with current odds before placing.`);
    }
    const removedDuplicates=sanitizeSlipSelections();
    if(removedDuplicates>0){
      updateBetSlip();
      return toast('Duplicate game cleaned','We kept your latest pick per match. Review your slip and place bet again.');
    }
    if(hasDuplicateMatchInSlip()) return toast('Cannot place with duplicate game','Remove one same-match pick or choose Play it single.');
    if(!validateStakeValue(stake,{showError:true})) return;
    setPlaceBetSubmitState(true);


  async function deposit(){
    const amount = Number(document.getElementById('depositAmount')?.value || 0);
    await walletAction('Deposit', 'Bank card', amount);
  }
  
  function deposit(){
    let balance = Number(localStorage.getItem("balance")) || 0;
    const amount = Number(document.getElementById("depositAmount").value);
    const transactions = JSON.parse(localStorage.getItem("transactions")) || [];

    transactions.push({
       type: "Deposit",
       amount: amount,
       date: new Date().toLocaleString()
    });

    localStorage.setItem("transactions", JSON.stringify(transactions));
    balance += amount;
    localStorage.setItem("balance", balance);
    if (typeof addNotification === 'function') {
      addNotification(
         "Deposit Successful"
      );
    }
    location.reload();
  }
  function withdrawMoney(){

    let balance =
    Number(
        localStorage.getItem("balance")
    ) || 0;

    const amount =
    Number(
        document.getElementById(
            "withdrawAmount"
        ).value
    );

    const transactions = JSON.parse(localStorage.getItem("transactions")) || [];

    if(amount > balance){
      alert(
        "Insufficient Balance"
      );
      return;
    }

    balance -= amount;

    transactions.push({
       type: "Withdrawal",
       amount: amount,
       date: new Date().toLocaleString()
    });

    localStorage.setItem("transactions", JSON.stringify(transactions));

    localStorage.setItem(
        "balance",
        balance
    );

    if (typeof addNotification === 'function') {
      addNotification(
         "Withdrawal Successful"
      );
    }

    location.reload();
  }
  }
    const totalOdds=state.bets.reduce((sum,b)=>{ const m=matches.find(x=>x.id===b.id); return sum*m.odds[b.pick]; },1);
    const date=new Date().toISOString();
    const ref='BP-'+Date.now().toString().slice(-6);
    const pendingSelections=state.bets.map(b=>({id:b.id,pick:b.pick}));
    const hasNotStarted=state.bets.some(b=>{ const m=matches.find(x=>x.id===b.id); return m && !m.live; });

    const tryApiPlaceBet = async () => {
      try {
        const response = await apiFetch('/bets/place', {
          method:'POST',
          auth:true,
          body:{ stake, totalOdds, selections: pendingSelections }
        });
        if(typeof response.balance==='number'){
          state.balance = response.balance;
          set('balance',state.balance);
        }
        await syncStateFromApi();
        state.bets=[];
        updateBetSlip();
        updateBalances();
        alert("Bet placed successfully");
        return true;
      } catch {
        return false;
      }
    };

    tryApiPlaceBet().then((placed)=>{
      if(placed) return;

    if(hasNotStarted){
      // Generate all results immediately for viewing
      const allResults = buildPickedGamesResultsFromSelections(pendingSelections);
      localStorage.setItem('liveTvSlipResults', JSON.stringify({
        createdAt: new Date().toISOString(),
        results: allResults
      }));
      
      let balance = state.balance;
      balance -= stake;
      state.balance = balance;
      const pendingBet={
        id:ref,
        team:state.bets.length+' games',
        match:'Waiting for kickoff...',
        home:'Parlay',
        away:'Multi-game',
        pick:0,
        settledPick:0,
        outcome:'Pending',
        score:'-',
        reason:'Bet placed and pending until match starts.',
        odd:totalOdds,
        stake,
        result:'Pending',
        date,
        pendingSelections
      };
      const history = JSON.parse(
        localStorage.getItem("betHistory")
      ) || [];

      history.push({
        selections: pendingSelections,
        stake,
        odds: totalOdds,
        payout: stake * totalOdds,
        status: "Pending",
        date: new Date().toLocaleString(),
        ...pendingBet
      });

      localStorage.setItem(
        "betHistory",
        JSON.stringify(history)
      );

      state.history = history;
      const transactions = getList('transactions');
      transactions.push({
         type: "Bet Stake",
         amount: stake,
         date: new Date().toLocaleString()
      });
      state.transactions=[{type:'Bet',amount:stake,date,status:'Pending',ref},...transactions];
      set('betHistory',history);
      set('transactions',state.transactions);
      localStorage.setItem(
        "transactions",
        JSON.stringify(state.transactions)
      );
      scheduleVirtualLiveWatch(pendingSelections);
      updateBalances();
      state.bets=[];
      updateBetSlip();
      
      // Show option to view live results
      setTimeout(()=>{
        showViewBetResultsModal(ref, allResults.length);
      },300);
      return;
    }

    let parlayWon=true;
    let matchDetails=[];

    state.bets.forEach(b=>{
      const m=matches.find(x=>x.id===b.id);
      const settledPick=Math.floor(Math.random()*m.odds.length);
      const won=b.pick===settledPick;
      const scorePool=m.sport==='Basketball' ? ['106-101','99-104','118-112','95-101','121-114'] : ['2-1','1-1','1-2'];
      const score=scorePool[Math.floor(Math.random()*scorePool.length)];
      const names=marketOutcomeNames(m);
      const selection=names[b.pick];
      const outcome=names[settledPick];
      matchDetails.push({match:`${m.home}-${m.away}`,selection,outcome,score,won});
      if(!won) parlayWon=false;
    });

    let balance = state.balance;
    balance -= stake;
    state.balance = balance;
    if(parlayWon) state.balance+=stake*totalOdds;

    const matchesText=matchDetails.map(m=>`${m.match}: ${m.selection} vs ${m.outcome} (${m.score})`).join(' | ');
    const bet={
      id:ref,
      team:state.bets.length+' games',
      match:matchesText.substring(0,60)+'...',
      home:'Parlay',
      away:'Multi-game',
      pick:0,
      settledPick:0,
      outcome:parlayWon?'Parlay won':'Parlay lost',
      score:state.bets.length+'G',
      reason:parlayWon?`All ${state.bets.length} games won!`:`At least one game lost.`,
      odd:totalOdds,
      stake,
      result:parlayWon?'Won':'Lost',
      date
    };

     state.history=[bet,...getList('betHistory')];
     const payout=parlayWon?stake*totalOdds:0;
     const transactions = getList('transactions');
     transactions.push({
       type: "Bet Stake",
       amount: stake,
       date: new Date().toLocaleString()
     });
     if(parlayWon){
       transactions.push({
          type: "Bet Won",
          amount: payout,
          date: new Date().toLocaleString()
       });
     }
     state.transactions=[{type:parlayWon?'Win':'Bet',amount:parlayWon?stake*totalOdds:stake,date,status:'Completed',ref},...transactions];
    set('betHistory',state.history);
    set('transactions',state.transactions);
     localStorage.setItem(
       "transactions",
       JSON.stringify(state.transactions)
     );
    scheduleVirtualLiveWatch(state.bets.map(b=>({id:b.id,pick:b.pick})));
    updateBalances();
    state.bets=[];
    updateBetSlip();

    const summary=parlayWon ? `Won ${money(payout)}` : 'Lost this bet';
    alert("Bet placed successfully");
    }).finally(()=>setPlaceBetSubmitState(false));
  }
  function showDepositMethodModal(amount){
    const modal=document.createElement('div');
    modal.className='modal-overlay';
    modal.id='depositMethodModal';
    modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card"><h2>Choose Payment Method</h2><p style="color:var(--muted);margin-bottom:18px;">Deposit ${money(amount)} using your preferred option.</p><div class="deposit-method-actions"><button class="button full" id="payWithCard">Pay with bank card</button><button class="button secondary full" id="payWithTransfer">Bank transfer (Opay 9042897831)</button></div></div></div>`;
    document.body.appendChild(modal);
    const close=()=>modal.remove();
    document.getElementById('payWithCard')?.addEventListener('click',()=>{ close(); showCardPaymentModal(amount); });
    document.getElementById('payWithTransfer')?.addEventListener('click',()=>{
      close();
      const ref='BP-'+Date.now().toString().slice(-6);
      location.href=`bank-transfer.html?amount=${encodeURIComponent(amount)}&ref=${encodeURIComponent(ref)}`;
    });
    modal.querySelector('.modal-close')?.addEventListener('click',close);
    modal.addEventListener('click',e=>{ if(e.target===modal) close(); });
  }

  function getCardVault(){
    const fallback=[
      { number:'4242424242424242', name:'LINDA USER', expiry:'12/28', cvv:'123', balance:300000 },
      { number:'5555555555554444', name:'TEST USER', expiry:'11/29', cvv:'456', balance:150000 }
    ];
    const vault=getList('cardVault',fallback);
    return Array.isArray(vault)&&vault.length?vault:fallback;
  }

  function setCardVault(vault){ set('cardVault',vault); }

  function chargeCard(details,amount){
    const vault=getCardVault();
    const normalizedNumber=String(details.number||'').replace(/\s/g,'');
    const normalizedName=String(details.name||'').trim().toUpperCase();
    const normalizedExpiry=String(details.expiry||'').trim();
    const normalizedCvv=String(details.cvv||'').trim();
    const idx=vault.findIndex(card=>
      String(card.number)===normalizedNumber &&
      String(card.name).trim().toUpperCase()===normalizedName &&
      String(card.expiry).trim()===normalizedExpiry &&
      String(card.cvv).trim()===normalizedCvv
    );
    if(idx===-1) return { ok:false, reason:'Card details are incorrect.' };
    if(Number(vault[idx].balance||0)<amount) return { ok:false, reason:'Insufficient money on this card.' };
    vault[idx].balance=Number(vault[idx].balance)-amount;
    setCardVault(vault);
    return { ok:true, card:vault[idx] };
  }

  function showCardPaymentModal(amount){
    const modal=document.createElement('div');
    modal.className='modal-overlay';
    modal.id='cardPaymentModal';
    modal.innerHTML=`<div class="modal-content"><div class="modal-close">&times;</div><div class="game-code-card"><h2>Add Bank Card</h2><p style="color:var(--muted);margin-bottom:18px;">Enter your card details to pay ${money(amount)}.</p><form id="cardPaymentForm" class="card-payment-form"><div class="field"><label>CARD NUMBER</label><input id="cardNumber" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="19" required></div><div class="field"><label>CARDHOLDER NAME</label><input id="cardName" autocomplete="cc-name" placeholder="Name on card" required></div><div class="card-pay-row"><div class="field"><label>EXPIRY</label><input id="cardExpiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5" required></div><div class="field"><label>CVV</label><input id="cardCvv" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" required></div></div><div id="cardPayError" class="card-pay-error"></div><button class="button full" type="submit">Pay now</button></form></div></div>`;
    document.body.appendChild(modal);
    const close=()=>modal.remove();
    const numberInput=modal.querySelector('#cardNumber');
    const expiryInput=modal.querySelector('#cardExpiry');
    const cvvInput=modal.querySelector('#cardCvv');
    const errorEl=modal.querySelector('#cardPayError');
    numberInput?.addEventListener('input',()=>{ numberInput.value=numberInput.value.replace(/\D/g,'').replace(/(.{4})/g,'$1 ').trim().slice(0,19); });
    expiryInput?.addEventListener('input',()=>{ const raw=expiryInput.value.replace(/\D/g,'').slice(0,4); expiryInput.value=raw.length>2?`${raw.slice(0,2)}/${raw.slice(2)}`:raw; });
    cvvInput?.addEventListener('input',()=>{ cvvInput.value=cvvInput.value.replace(/\D/g,'').slice(0,4); });
    modal.querySelector('#cardPaymentForm')?.addEventListener('submit',e=>{
      e.preventDefault();
      const number=(numberInput?.value||'').replace(/\s/g,'');
      const name=(modal.querySelector('#cardName')?.value||'').trim();
      const expiry=(expiryInput?.value||'').trim();
      const cvv=(cvvInput?.value||'').trim();
      const expiryOk=/^(0[1-9]|1[0-2])\/(\d{2})$/.test(expiry);
      if(number.length<16 || !name || !expiryOk || cvv.length<3){
        if(errorEl) errorEl.textContent='Please enter valid card details.';
        return;
      }
      const charge=chargeCard({number,name,expiry,cvv},amount);
      if(!charge.ok){
        if(errorEl) errorEl.textContent=charge.reason;
        return;
      }
      close();
      walletAction('Deposit','Bank card',amount);
    });
    modal.querySelector('.modal-close')?.addEventListener('click',close);
    modal.addEventListener('click',e=>{ if(e.target===modal) close(); });
  }

  function confirmPendingTransfer(ref,amount){
    const pending=getList('pendingTransfers');
    const idx=pending.findIndex(t=>t.ref===ref);
    if(idx===-1) return false;
    pending[idx].status='confirmed';
    set('pendingTransfers',pending);
    state.balance+=amount;
    state.transactions.unshift({type:'Deposit (Bank transfer)',amount,date:new Date().toISOString(),status:'Completed',ref});
    set('transactions',state.transactions);
    set('balance',state.balance);
    return true;
  }
  function rerenderPage(){
    const mount=document.getElementById('pageContent');
    if(!mount) return;
    mount.innerHTML=(renderers[page]||renderDashboard)();
    bind();
    updateBalances();
  }
  async function walletAction(type,depositMethod='',amountOverride=null){
    const input=document.getElementById('walletAmount');
    const amount=amountOverride===null?Number(input?.value):Number(amountOverride);
    if(amount<100) return toast('Enter a valid amount','Minimum transaction is ₦100.');
    if(type==='Deposit' && !depositMethod){ showDepositMethodModal(amount); return; }
    try {
      const endpoint = type==='Deposit' ? '/wallet/deposit' : '/wallet/withdraw';
      const result = await apiFetch(endpoint,{method:'POST',body:{amount},auth:true});
      if(typeof result.balance==='number') {
        state.balance = result.balance;
        set('balance',state.balance);
      }
      await syncStateFromApi();
      updateBalances();
      toast(`${type} successful`,`${money(amount)} ${type==='Deposit'?'added to':'removed from'} your balance.`);
      setTimeout(()=>rerenderPage(),300);
      return;
    } catch {
      // fallback to local demo mode
    }
    if(type==='Withdrawal'&&amount>state.balance) return toast('Insufficient balance');
    state.balance+=type==='Deposit'?amount:-amount;
    const txType = type==='Deposit' ? `${type} (${depositMethod})` : type;
    state.transactions.unshift({type:txType,amount,date:new Date().toISOString(),status:'Completed',ref:'BP-'+Date.now().toString().slice(-6)});
    set('transactions',state.transactions);
    updateBalances();
    toast(`${type} successful`,`${money(amount)} ${type==='Deposit'?'added to':'removed from'} your balance.`);
    setTimeout(()=>rerenderPage(),300);
  }
  function bind(){
    const sidebar = document.querySelector('.sidebar');
    if(sidebar){
      const accountLabel = sidebar.querySelector('.nav-label:nth-of-type(2)');
      const accountNav = sidebar.querySelector('nav[aria-label="Account navigation"]');
      const footer = sidebar.querySelector('.sidebar-foot');
      const supportCard = footer?.querySelector('.support-card');
      if(accountLabel && accountNav && footer){
        if(accountLabel.parentElement !== footer || accountNav.parentElement !== footer){
          footer.insertBefore(accountLabel, supportCard || null);
          footer.insertBefore(accountNav, supportCard || null);
        }
      }
    }
    document.querySelectorAll('a[href="bet-history.html"]').forEach(el=>el.addEventListener('click',e=>{
      // Keep bet-history navigation reliable across static and rendered layouts.
      e.preventDefault();
      location.href='bet-history.html';
    }));
    document.querySelectorAll('[data-toast]').forEach(el=>el.addEventListener('click',e=>{ if(el.getAttribute('href')==='#') e.preventDefault(); toast(el.dataset.toast); }));
    document.querySelectorAll('[data-sport]').forEach(el=>el.addEventListener('click',e=>{ if(el.dataset.sport==='Virtuals' && page!=='virtuals'){ e.preventDefault(); location.href='virtuals.html'; return; } document.querySelectorAll('.sport-pill').forEach(x=>x.classList.remove('active')); el.classList.add('active'); applyMarketSportFilter(el.dataset.sport); const searchValue=document.getElementById('matchSearch')?.value||''; const matchMount=matchesMount(); if(matchMount){ matchMount.innerHTML=page==='football'||page==='basketball'||page==='virtuals'?matchRowsByDate(searchValue):matchRows(searchValue); bind(); updateBetSlip(); } if(!['Popular','Football','Basketball','Virtuals'].includes(el.dataset.sport)) toast(`${el.dataset.sport} markets`,`This prototype currently includes football, basketball and virtual markets.`); }));
    document.querySelectorAll('[data-virtual-league]').forEach(el=>el.addEventListener('click',()=>{ const allowed=VIRTUAL_LEAGUES; state.virtualLeague=allowed.includes(el.dataset.virtualLeague)?el.dataset.virtualLeague:'All'; set('virtualLeague',state.virtualLeague); document.querySelectorAll('[data-virtual-league]').forEach(x=>x.classList.toggle('active',x.dataset.virtualLeague===state.virtualLeague)); rerenderVirtualBoard(); }));
    document.querySelectorAll('[data-virtual-market]').forEach(el=>el.addEventListener('click',()=>{ const allowed=['1X2','O2.5','U2.5','GG/NG','O3.5','U3.5','1X','12','X2']; state.virtualMarket=allowed.includes(el.dataset.virtualMarket)?el.dataset.virtualMarket:'1X2'; set('virtualMarket',state.virtualMarket); document.querySelectorAll('[data-virtual-market]').forEach(x=>x.classList.toggle('active',x.dataset.virtualMarket===state.virtualMarket)); rerenderVirtualBoard(); }));
    document.querySelectorAll('[data-football-market]').forEach(el=>el.addEventListener('click',()=>{ const allowed=['1X2','O2.5','GG/NG']; state.footballMarket=allowed.includes(el.dataset.footballMarket)?el.dataset.footballMarket:'1X2'; set('footballMarket',state.footballMarket); document.querySelectorAll('[data-football-market]').forEach(x=>x.classList.toggle('active',x.dataset.footballMarket===state.footballMarket)); const searchValue=document.getElementById('matchSearch')?.value||''; const matchMount=matchesMount(); if(matchMount){ matchMount.innerHTML=matchRowsByDate(searchValue); bind(); updateBetSlip(); } }));
    document.querySelectorAll('[data-virtual-refresh]').forEach(el=>el.addEventListener('click',()=>refreshVirtualRounds(false)));
    document.querySelectorAll('.league-head').forEach(el=>el.addEventListener('click',()=>{ const league=el.closest('.league'); if(!league) return; league.classList.toggle('collapsed'); el.setAttribute('aria-expanded', league.classList.contains('collapsed') ? 'false' : 'true'); }));
    document.querySelectorAll('.odd').forEach(el=>el.addEventListener('click',()=>{ const betId=el.dataset.bet, pick=Number(el.dataset.pick); const existing=state.bets.find(b=>b.id===betId&&b.pick===pick); if(existing) {state.bets=state.bets.filter(b=>!(b.id===betId&&b.pick===pick));} else { const sameMatchPick=state.bets.find(b=>b.id===betId); if(sameMatchPick){ showDuplicateSelectionModal({id:betId,pick}); return; } state.bets.push({id:betId,pick}); } updateBetSlip(); if(innerWidth<850) document.querySelector('.betslip')?.scrollIntoView({behavior:'smooth'}); }));
    document.getElementById('matchSearch')?.addEventListener('input',e=>{const matchMount=matchesMount(); if(!matchMount) return; matchMount.innerHTML=page==='football'||page==='basketball'||page==='virtuals'||page==='vfootball'?matchRowsByDate(e.target.value):matchRows(e.target.value);bind();updateBetSlip();});
    document.querySelectorAll('.quick-amount').forEach(el=>el.addEventListener('click',()=>document.getElementById('walletAmount').value=el.dataset.amount));
    document.getElementById('quickDeposit')?.addEventListener('click',()=>walletAction('Deposit'));
    document.getElementById('depositBtn')?.addEventListener('click',()=>walletAction('Deposit'));
    document.getElementById('withdrawBtn')?.addEventListener('click',()=>walletAction('Withdrawal'));
    document.querySelectorAll('[data-history-filter]').forEach(el=>el.addEventListener('click',()=>applyHistoryFilter(el.dataset.historyFilter)));
    document.querySelectorAll('[data-history-open]').forEach(el=>el.addEventListener('click',()=>showHistoryInsight(el.dataset.historyOpen)));
    document.querySelectorAll('[data-history-open]').forEach(el=>el.addEventListener('keydown',e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); showHistoryInsight(el.dataset.historyOpen); } }));
    document.getElementById('clearHistory')?.addEventListener('click',()=>{state.history=[];set('betHistory',[]);location.reload();});
    document.getElementById('profileForm')?.addEventListener('submit',e=>{e.preventDefault();toast('Profile updated','Your changes were saved locally.');});
    document.getElementById('logoutBtn')?.addEventListener('click',()=>{localStorage.removeItem('loggedIn');localStorage.removeItem('authToken');location.href='login.html';});
    document.getElementById('lookupCodeBtn')?.addEventListener('click',()=>showGameCodeLookup());
    document.querySelectorAll('[data-watch-match]').forEach(btn=>btn.addEventListener('click',e=>{
      const id=e.target.dataset.watchMatch;
      if(!id) return;
      const virtualFixtures = matches.filter(m=>m.sport==='Virtuals').map(m=>({ id:m.id, home:m.home, away:m.away, league:m.league }));
      localStorage.setItem('virtualFixtures', JSON.stringify(virtualFixtures));
      location.href=`watch-virtual.html?id=${encodeURIComponent(id)}`;
    }));
    bindBetControls();
    setupStakeMemoryUx();
    if(page==='history') renderHistoryCards();

    if(page==='history' && !getHistoryBetFromQuery() && filteredHistory().length) showHistoryInsight(filteredHistory()[0].id);
  }

  // Static pages keep their readable HTML. Other routes still use the shared
  // renderer until their markup is progressively moved into their HTML files.
  await Promise.all([syncStateFromApi(), fetchEnvInfo()]);

  if (!document.querySelector('.app-shell')) {
    const pageTemplate = document.getElementById('page-template');
    const visiblePageMarkup = pageTemplate ? pageTemplate.innerHTML : '';
    shell();
    document.getElementById('pageContent').innerHTML =
      visiblePageMarkup || (renderers[page] || renderDashboard)();

    const transactionMount = document.getElementById('transactionMount');
    if (transactionMount) transactionMount.innerHTML = transactionTable(state.transactions);
  } else {
    updateBalances();
  }
  bind();
  if (slipDraftRecovered && state.bets.length && document.querySelector('.betslip')) {
    toast('Slip restored', `Recovered ${state.bets.length} selection${state.bets.length===1?'':'s'} from your last session.`);
    const changedOddsCount = getSlipOddsChanges().length;
    if (changedOddsCount > 0) {
      toast('Odds changed', `${changedOddsCount} restored selection${changedOddsCount===1?' has':'s have'} updated odds. Re-select before placing.`);
    }
    slipDraftRecovered = false;
  }
  bindOddButtonSelection();
  initVirtualAutoRefresh();
  setInterval(checkVirtualLiveWatch, 1000);
  setInterval(updateVirtualLiveWatchBadge, 1000);
})();

window.toggleFootball = function () {
  const submenu = document.getElementById('footballSubmenu');
  if (!submenu) return;
  submenu.style.display = submenu.style.display === 'block' ? 'none' : 'block';
};

window.toggleOverview = function () {
  const submenu = document.getElementById('overviewSubmenu');
  if (!submenu) return;
  submenu.style.display = submenu.style.display === 'block' ? 'none' : 'block';
};












