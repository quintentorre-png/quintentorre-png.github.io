#!/bin/sh
# Bouwt ../index.html opnieuw uit de losse bronbestanden.
cd "$(dirname "$0")" && { cat head.html; cat housedata.js; cat rooster.js; cat furn.js; cat game.js; printf '</script>\n</body>\n</html>\n'; } > ../index.html
