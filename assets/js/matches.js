const fallbackMatches = [

    {
    "id": 1,
    "league": "Premier League",
    "home": "Liverpool",
    "away": "Chelsea",
    "time": "20:00",
    "homeOdd": 1.92,
    "drawOdd": 3.45,
    "awayOdd": 4.10
    },

    {
    "id": 2,
    "league": "Premier League",
    "home": "Arsenal",
    "away": "Manchester United",
    "time": "17:30",
    "homeOdd": 1.80,
    "drawOdd": 3.60,
    "awayOdd": 4.20
    }

];

async function loadMatches(){

    const container =
    document.getElementById("matchesContainer");

    if(!container) return;

    container.innerHTML = `
        <div class="loading">
            Loading matches...
        </div>
    `;

    try{

        const response = await fetch(
            "http://127.0.0.1:3000/api/matches"
        );

        if (!response.ok) throw new Error('Server returned ' + response.status);
        const data = await response.json();
        const matches = Array.isArray(data.matches) ? data.matches : [];

        container.innerHTML = "";

        matches.forEach(match=>{

            container.innerHTML += `

            <div class="match-card">

                <h4>${match.league}</h4>

                <h3>${match.home} vs ${match.away}</h3>

                <p>${match.time}</p>

                <div class="featured-odds">

                    <button class="odd-btn live-odd">

                        ${match.homeOdd}

                    </button>

                    <button class="odd-btn live-odd">

                        ${match.drawOdd}

                    </button>

                    <button class="odd-btn live-odd">

                        ${match.awayOdd}

                    </button>

                </div>

            </div>

            `;

        });

    }catch(error){

        container.innerHTML = `

        <div class="error">

            Unable to load matches.

        </div>

        `;

    }

}

document.addEventListener(
"DOMContentLoaded",
loadMatches);
