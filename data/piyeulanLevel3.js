// Daftar 10 pernyataan Piyeulan (Piwulang Luhur) Level 3 beserta kunci jawaban
// Koordinat centerY diukur presisi dari gambar public/assets/level3/screen_piyeulan.jpg (766 x 576)

export const PIYEULAN_BOX_X = {
  benerCenterPct: 64.35,
  salahCenterPct: 71.05,
};

export const PIYEULAN_ITEMS = [
  {
    id: '1',
    no: 1,
    statement: 'Nglalekake pitutur saka wong tuwa.',
    correct: 'salah',
    centerY: 38.6,
  },
  {
    id: '2',
    no: 2,
    statement: 'Tekad sing kuwat.',
    correct: 'bener',
    centerY: 42.6,
  },
  {
    id: '3',
    no: 3,
    statement: 'Mung mikirake awake dhewe.',
    correct: 'salah',
    centerY: 46.6,
  },
  {
    id: '4',
    no: 4,
    statement: 'Ngurmati alam.',
    correct: 'bener',
    centerY: 50.7,
  },
  {
    id: '5',
    no: 5,
    statement: 'Kula gelem ngrusak alas kanggo kepentingan dhewe.',
    correct: 'salah',
    centerY: 55.6,
  },
  {
    id: '6',
    no: 6,
    statement: 'Ngurmati tradhisi leluhur.',
    correct: 'bener',
    centerY: 60.2,
  },
  {
    id: '7',
    no: 7,
    statement: 'Sabar lan ikhlas nampa pacoban.',
    correct: 'bener',
    centerY: 64.3,
  },
  {
    id: '8',
    no: 8,
    statement: 'Ngadhepi pasulayan kanthi nesu lan duka.',
    correct: 'salah',
    centerY: 68.2,
  },
  {
    id: '9',
    no: 9,
    statement: 'Ora gampang nglokro.',
    correct: 'bener',
    centerY: 72.2,
  },
  {
    id: '10',
    no: 10,
    statement: 'Ora perlu njaga sesambungan karo sesami.',
    correct: 'salah',
    centerY: 76.2,
  },
];

export function scorePiyeulanAnswers(answersMap = {}) {
  let score = 0;
  PIYEULAN_ITEMS.forEach((item) => {
    if (answersMap[item.id] === item.correct) {
      score += 1;
    }
  });
  return score;
}
