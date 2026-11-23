// Co-opkaart instellingen. Pas dit bestand aan bij het overzetten naar een eigen website.
window.COOPKAART_CONFIG = {
  naam: "Co-opkaart",
  organisatie: "MeentCoop",
  // Mailadres voor vragen en correcties. Leeg = alleen het formulier tonen.
  email: "",
  // "vector": eigen kaart uit open data van de gemeente (werkt overal, ook zonder kaartdienst)
  // "tegels": straatkaart van een tegeldienst (OpenStreetMap of een betaalde aanbieder)
  ondergrond: "tegels",
  tegelUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tegelBron: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bijdragers',
  updateRitme: "maandelijks",
  centrum: [52.36, 4.90],
  zoom: 12
};

window.COOPKAART_CATS = {
  wonen:      { naam: "Wonen",                 kleur: "#b4644a", icoon: "huis" },
  energie:    { naam: "Energie",               kleur: "#b98f2e", icoon: "bliksem" },
  voedsel:    { naam: "Voedsel",               kleur: "#66804a", icoon: "blad" },
  hergebruik: { naam: "Repareren & hergebruik", kleur: "#3c7778", icoon: "moersleutel" },
  ontmoeten:  { naam: "Ontmoeten & zorg",      kleur: "#7a5577", icoon: "mensen" }
};
