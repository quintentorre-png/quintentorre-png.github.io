window.ART_MANIFEST = {
  "scene": {
    "width": 480,
    "height": 270,
    "note": "Pixel art: render met image-rendering: pixelated / Phaser pixelArt:true. Sint staat 'om de hoek' rechts (x ~380-460, voeten op y ~234). huis.png = hun echte rijtjeshuis (Gozewijnstraat 46, Kudelstaart); familie als silhouetten achter het verlichte raam. Losse familie-sprites (vooraanzicht) voor finale/eindscherm."
  },
  "layers": [
    {
      "name": "huis",
      "file": "huis.png",
      "depth": 0.4
    },
    {
      "name": "voorgrond",
      "file": "voorgrond.png",
      "depth": 1.0
    }
  ],
  "sprites": {
    "sint_loop": {
      "file": "sint_loop.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 8,
      "fps": 8,
      "facing": "rechts",
      "note": "spiegel (flipX) voor naar links lopen"
    },
    "sint_praat": {
      "file": "sint_praat.png",
      "frameW": 92,
      "frameH": 92,
      "frames": 8,
      "fps": 6,
      "facing": "voor"
    },
    "sint_juich": {
      "file": "sint_juich.png",
      "frameW": 92,
      "frameH": 92,
      "frames": 8,
      "fps": 8,
      "facing": "voor",
      "note": "subtiel; combineer met een sprongetje in code"
    },
    "sint_staand": {
      "file": "sint_staand.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "piet_loop": {
      "file": "piet_loop.png",
      "frameW": 48,
      "frameH": 48,
      "frames": 8,
      "fps": 10,
      "facing": "rechts",
      "note": "spiegel (flipX) voor naar links"
    },
    "piet_staand": {
      "file": "piet_staand.png",
      "frameW": 48,
      "frameH": 48,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "jopie": {
      "file": "jopie.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "mark": {
      "file": "mark.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "storm": {
      "file": "storm.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "bobby": {
      "file": "bobby.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "vera": {
      "file": "vera.png",
      "frameW": 64,
      "frameH": 64,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "macho": {
      "file": "macho.png",
      "frameW": 68,
      "frameH": 68,
      "frames": 1,
      "fps": 1,
      "facing": "voor"
    },
    "macho_ren": {
      "file": "macho_ren.png",
      "frameW": 68,
      "frameH": 68,
      "frames": 8,
      "fps": 12,
      "facing": "rechts",
      "note": "hond Macho rent voorbij; flipX voor links"
    }
  },
  "todo": [
    "kledingstukken (5x, met waslabel-datum) - wacht op Q",
    "eindlocatie Bakboordstraat 10"
  ],
  "familie": {
    "jopie": "Tante Jopie",
    "mark": "Ome Mark (man)",
    "storm": "zoon, 20",
    "bobby": "dochter, 16",
    "vera": "Oma Vera, 74",
    "macho": "de hond"
  }
};
