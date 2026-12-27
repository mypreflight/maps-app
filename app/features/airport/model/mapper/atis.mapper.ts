const PHONETIC_LETTERS: Record<string, string> = {
  ALFA: "A",
  ALPHA: "A",
  BRAVO: "B",
  CHARLIE: "C",
  DELTA: "D",
  ECHO: "E",
  FOXTROT: "F",
  GOLF: "G",
  HOTEL: "H",
  INDIA: "I",
  JULIET: "J",
  JULIETT: "J",
  KILO: "K",
  LIMA: "L",
  MIKE: "M",
  NOVEMBER: "N",
  OSCAR: "O",
  PAPA: "P",
  QUEBEC: "Q",
  ROMEO: "R",
  SIERRA: "S",
  TANGO: "T",
  UNIFORM: "U",
  VICTOR: "V",
  WHISKEY: "W",
  WHISKY: "W",
  XRAY: "X",
  YANKEE: "Y",
  ZULU: "Z",
};

const SPOKEN_LETTER = new RegExp(`\\b(?:INFO(?:RMATION)?|ATIS)\\s+(${Object.keys(PHONETIC_LETTERS).join("|")})\\b`);

const CODED_LETTER = [/\bINFO(?:RMATION)?\s+([A-Z])\b/, /\bATIS\s+(?:[A-Z]{4}\s+)?([A-Z])\b/];

export function atisLetter(content: string): string | null {
  const text = content.toUpperCase();
  const spoken = text.match(SPOKEN_LETTER);

  if (spoken) {
    return PHONETIC_LETTERS[spoken[1]];
  }

  for (const pattern of CODED_LETTER) {
    const coded = text.match(pattern);

    if (coded) {
      return coded[1];
    }
  }

  return null;
}

const LETTER_WORDS: Record<string, string> = {
  A: "Alfa",
  B: "Bravo",
  C: "Charlie",
  D: "Delta",
  E: "Echo",
  F: "Foxtrot",
  G: "Golf",
  H: "Hotel",
  I: "India",
  J: "Juliett",
  K: "Kilo",
  L: "Lima",
  M: "Mike",
  N: "November",
  O: "Oscar",
  P: "Papa",
  Q: "Quebec",
  R: "Romeo",
  S: "Sierra",
  T: "Tango",
  U: "Uniform",
  V: "Victor",
  W: "Whiskey",
  X: "X-ray",
  Y: "Yankee",
  Z: "Zulu",
};

export function phoneticWord(letter: string): string {
  return LETTER_WORDS[letter] ?? letter;
}
