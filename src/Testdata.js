// src/Testdata.js

export function makeRandomTestParticipants() {
  const kids = [
    { name: "Emil", age: 6 },
    { name: "Sofie", age: 6 },
    { name: "Noah", age: 7 },
    { name: "Maja", age: 7 },
    { name: "Iver", age: 8 },
    { name: "Ella", age: 8 },
    { name: "Oskar", age: 8 },
    { name: "Leah", age: 9 },
    { name: "Jakob", age: 9 },
    { name: "Ingrid", age: 9 },
    { name: "Lukas", age: 10 },
    { name: "Sara", age: 10 },
    { name: "Filip", age: 10 },
    { name: "Amalie", age: 10 },
    { name: "Henrik", age: 11 },
    { name: "Thea", age: 11 },
    { name: "Magnus", age: 11 },
    { name: "Live", age: 12 },
    { name: "Jonas", age: 12 },
    { name: "Mina", age: 12 },
  ];

  const adults = [
    { name: "Ola Nordmann", age: 13 },
    { name: "Kari Nordmann", age: 14 },
    { name: "Per Hansen", age: 15 },
    { name: "Anne Johansen", age: 16 },
    { name: "Lars Berg", age: 17 },
    { name: "Ida Nilsen", age: 18 },
    { name: "Pål Kristiansen", age: 19 },
    { name: "Marte Solberg", age: 20 },
    { name: "Erik Dahl", age: 21 },
    { name: "Nora Lie", age: 22 },
    { name: "Thomas Moen", age: 24 },
    { name: "Silje Eide", age: 25 },
    { name: "Morten Haug", age: 27 },
    { name: "Camilla Vik", age: 28 },
    { name: "Andreas Lunde", age: 29 },
    { name: "Kristine Røed", age: 30 },
    { name: "Joakim Foss", age: 31 },
    { name: "Helene Sæter", age: 32 },
    { name: "Bjørn Bakke", age: 34 },
    { name: "Ingvild Aas", age: 35 },
    { name: "Vegard Hagen", age: 37 },
    { name: "Ragnhild Myhre", age: 38 },
    { name: "Kjetil Strand", age: 40 },
    { name: "Monica Bjerke", age: 42 },
    { name: "Svein Holm", age: 45 },
    { name: "Hilde Mørk", age: 47 },
    { name: "Arne Tangen", age: 50 },
    { name: "Tone Brekke", age: 53 },
    { name: "Geir Rønning", age: 58 },
    { name: "Sissel Lund", age: 62 },
  ];

  const all = [...kids, ...adults];

  return all.map((p, index) => ({
    startNr: index + 1,
    name: p.name,
    age: p.age,
    startOffsetMs: null,
    lap1OffsetMs: null,
    finishOffsetMs: null,
  }));
}