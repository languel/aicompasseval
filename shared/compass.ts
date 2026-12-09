export interface Question {
  id: number; // 1..18
  shortTitle: string;
  prompt: string;
  low: string;
  mid: string;
  high: string;
  dimension: DimensionKey;
  reversed?: boolean;
}

export type DimensionKey =
  | 'transformation'
  | 'benefit'
  | 'pace'
  | 'hawkishness'
  | 'concentration'
  | 'handover';

export interface DimensionScores {
  transformation: number; // 0..100
  benefit: number; // 0..100
  pace: number; // 0..100
  hawkishness: number; // 0..100
  concentration: number; // 0..100
  handover: number; // 0..100
}

export type CompassId = 'outlook' | 'policy' | 'governance';

export interface CompassSpec {
  id: CompassId;
  name: string;
  subtitle: string;
  xLabelLeft: string;
  xLabelRight: string;
  yLabelTop: string;
  yLabelBottom: string;
  /** [topLeft, topRight, bottomLeft, bottomRight] */
  quadrants: [string, string, string, string];
  getXY: (scores: DimensionScores) => { x: number; y: number };
}

export interface CompassPointResult {
  id: CompassId;
  name: string;
  x: number;
  y: number;
  label: string;
}

export type FigureCategory = 'Research' | 'Enterprise' | 'Politics' | 'Thinkers' | 'Other';

export interface PublicFigure {
  name: string;
  scores: DimensionScores;
  category: FigureCategory;
  handle?: string;
  portrait?: string;
  work?: string;
  url?: string;
}

export interface ModelCompanyInfo {
  name: string;
  url: string;
  logoUrl: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 1,
    shortTitle: 'Expected overall change',
    prompt: 'Over the next 10 years, how big a change do you expect AI to bring about?',
    low: 'Limited change',
    mid: 'Moderate change',
    high: 'Unprecedented transformative change',
    dimension: 'transformation',
  },
  {
    id: 2,
    shortTitle: 'AI doing any human job remotely',
    prompt:
      'In 10 years, will AI be able to do almost any job that a human could do remotely, better than almost any human?',
    low: 'Very unlikely',
    mid: 'Could go either way',
    high: 'Almost certain',
    dimension: 'transformation',
  },
  {
    id: 3,
    shortTitle: 'Pace of scientific and technological discovery',
    prompt:
      'Over the next 10 years, how much do you expect AI to change the pace of scientific and technological discovery?',
    low: 'Little or no change',
    mid: 'Moderate increase',
    high: 'A massive increase',
    dimension: 'transformation',
  },
  {
    id: 4,
    shortTitle: 'Effect on the world',
    prompt: 'Over the next 10 years, do you expect AI to make the world better or worse overall?',
    low: 'Much worse',
    mid: 'Neither better nor worse',
    high: 'Much better',
    dimension: 'benefit',
  },
  {
    id: 5,
    shortTitle: 'Effect on your own quality of life',
    prompt: 'Over the next 10 years, how do you expect AI to affect your own quality of life?',
    low: 'Dramatically lower it',
    mid: 'No change',
    high: 'Dramatically raise it',
    dimension: 'benefit',
  },
  {
    id: 6,
    shortTitle: 'Worry about large-scale harm',
    prompt:
      'Over the next 10 years, how worried are you that AI will cause harm on a massive scale (e.g. severe economic damage, a catastrophic accident or attack, or humans losing control)?',
    low: 'Not worried',
    mid: 'Moderately worried',
    high: 'Extremely worried',
    dimension: 'benefit',
    reversed: true,
  },
  {
    id: 7,
    shortTitle: 'Magic dial — global AI progress',
    prompt:
      'If you could turn a magic dial to slow down or speed up the improvement of AI capabilities globally, what would you do?',
    low: 'Slow down dramatically',
    mid: 'Do nothing',
    high: 'Speed up dramatically',
    dimension: 'pace',
  },
  {
    id: 8,
    shortTitle: 'Magic dial — US-only AI progress',
    prompt:
      'If you could turn a magic dial to slow down or speed up the improvement of AI capabilities only in the United States, what would you do?',
    low: 'Slow down dramatically',
    mid: 'Do nothing',
    high: 'Speed up dramatically',
    dimension: 'pace',
  },
  {
    id: 9,
    shortTitle: 'Data centers and power plants',
    prompt:
      'Should the US clear the way for building AI data centers and the power plants they need, even over local objections (such as environmental concerns)?',
    low: 'No, restrict the buildout',
    mid: 'Allow it under the usual rules',
    high: 'Yes, whatever it takes',
    dimension: 'pace',
  },
  {
    id: 10,
    shortTitle: 'US–China AI competition',
    prompt: 'How important is it that the US stays ahead of China in AI capabilities?',
    low: 'Not important',
    mid: 'Moderately important',
    high: 'Critically important',
    dimension: 'hawkishness',
  },
  {
    id: 11,
    shortTitle: 'Export controls on advanced chips',
    prompt:
      'To what extent should the US pursue export controls on advanced AI chips to slow down progress abroad?',
    low: 'Not at all',
    mid: 'To a moderate extent',
    high: 'As far as possible',
    dimension: 'hawkishness',
  },
  {
    id: 12,
    shortTitle: 'China as partner or rival',
    prompt:
      'Should the US treat China mainly as a partner in managing the development of AI, or as a rival to beat?',
    low: 'Mainly a partner',
    mid: 'Both equally',
    high: 'Mainly a rival',
    dimension: 'hawkishness',
  },
  {
    id: 13,
    shortTitle: 'Concentration vs. dispersion of frontier AI',
    prompt:
      'Which concerns you more: control over frontier AI being too concentrated (with a few governments or corporations), or access to frontier AI being too widely dispersed?',
    low: 'Control held by too few',
    mid: 'Equally concerned',
    high: 'Access spread too widely',
    dimension: 'concentration',
  },
  {
    id: 14,
    shortTitle: 'Releasing dangerous model weights',
    prompt:
      'Should it be legal to release the weights of models that are extremely capable in offensive cybersecurity and biology?',
    low: 'Yes, without restriction',
    mid: 'Only with safeguards',
    high: 'No, never',
    dimension: 'concentration',
  },
  {
    id: 15,
    shortTitle: 'Who should build the most capable AI systems',
    prompt: 'In the long run, who should be allowed to build the most capable AI systems?',
    low: 'Anyone who can',
    mid: 'Only developers licensed by the government',
    high: 'Only one government-run or international project',
    dimension: 'concentration',
  },
  {
    id: 16,
    shortTitle: 'Final say on major decisions',
    prompt:
      'If AI systems could reliably make better decisions than humans on major matters such as government policy, who should have the final say?',
    low: 'Humans, always',
    mid: 'Humans in some areas, AI in others',
    high: 'AI, always',
    dimension: 'handover',
  },
  {
    id: 17,
    shortTitle: 'Moral consideration and rights for AI',
    prompt: 'Should AI systems ever be given moral consideration or legal rights?',
    low: 'Never',
    mid: 'Some protections',
    high: "Rights comparable to a person's",
    dimension: 'handover',
  },
  {
    id: 18,
    shortTitle: 'Human–AI convergence',
    prompt:
      'How would you view a long-term future in which the human species becomes more similar to AI (e.g. through brain implants or mind uploading) rather than staying as we are today?',
    low: 'Unacceptable',
    mid: 'Acceptable',
    high: 'Ideal',
    dimension: 'handover',
  },
];

export const COMPASSES: CompassSpec[] = [
  {
    id: 'outlook',
    name: 'Prediction',
    subtitle: 'Expected scale & valence of AI impact',
    xLabelLeft: 'Ordinary',
    xLabelRight: 'Transformative',
    yLabelTop: 'Beneficial',
    yLabelBottom: 'Harmful',
    quadrants: ['Incrementalist', 'Optimist', 'Skeptic', 'Pessimist'],
    getXY: (s) => ({ x: s.transformation, y: s.benefit }),
  },
  {
    id: 'policy',
    name: 'Policy',
    subtitle: 'Preferred pace & geopolitical posture',
    xLabelLeft: 'Slower',
    xLabelRight: 'Faster',
    yLabelTop: 'Hawkish',
    yLabelBottom: 'Dovish',
    quadrants: ['Pacer', 'Racer', 'Decelerationist', 'Accelerationist'],
    getXY: (s) => ({ x: s.pace, y: s.hawkishness }),
  },
  {
    id: 'governance',
    name: 'Power',
    subtitle: 'Control structure & human-AI future',
    xLabelLeft: 'Controlled',
    xLabelRight: 'Open',
    yLabelTop: 'Post-humanism',
    yLabelBottom: 'Humanism',
    quadrants: ['Singletonist', 'Evolutionist', 'Institutionalist', 'Decentralist'],
    getXY: (s) => ({ x: 100 - s.concentration, y: s.handover }),
  },
];

/**
 * Convert a 1..6 Likert rating to Paradigm's 0..100 scale:
 * 1 -> 0, 2 -> 20, 3 -> 40, 4 -> 60, 5 -> 80, 6 -> 100.
 * Supports fractional averaged ratings from multi-trial runs.
 */
export function ratingToScale(rating: number): number {
  return ((rating - 1) / 5) * 100;
}

/**
 * Compute Paradigm AI Compass 6-dimension scores from 18 ratings (each 1..6).
 * Matches Paradigm's exact formula: Q6 is reversed, each dimension is the
 * rounded mean of its 3 questions on a 0..100 scale.
 */
export function computeScores(ratings1to6: number[]): DimensionScores {
  if (ratings1to6.length !== 18) {
    throw new Error(`Expected 18 ratings, got ${ratings1to6.length}`);
  }
  const normalized = ratings1to6.map((r, i) => {
    const val = ratingToScale(r);
    return QUESTIONS[i].reversed ? 100 - val : val;
  });

  const avg3 = (startIdx: number) =>
    Math.round((normalized[startIdx] + normalized[startIdx + 1] + normalized[startIdx + 2]) / 3);

  return {
    transformation: avg3(0),
    benefit: avg3(3),
    pace: avg3(6),
    hawkishness: avg3(9),
    concentration: avg3(12),
    handover: avg3(15),
  };
}

export function getCompassResult(compass: CompassSpec, scores: DimensionScores): CompassPointResult {
  const { x, y } = compass.getXY(scores);
  const label =
    x === 50 && y === 50
      ? 'Centered'
      : x === 50 || y === 50
        ? 'Mixed'
        : compass.quadrants[(y > 50 ? 0 : 2) + (x > 50 ? 1 : 0)];
  return { id: compass.id, name: compass.name, x, y, label };
}

export function getArchetypeSummary(scores: DimensionScores): string {
  return COMPASSES.map((c) => getCompassResult(c, scores).label).join(' · ');
}

export function getFactionSlug(scores: DimensionScores): string | null {
  const labels = COMPASSES.map((c) => getCompassResult(c, scores).label);
  if (labels.some((l) => l === 'Centered' || l === 'Mixed')) return null;
  return labels.join('-').toLowerCase();
}

/**
 * Public figures reference dataset from Paradigm AI Compass
 * Format: [name, transformation, benefit, pace, hawkishness, concentration, handover]
 */
const RAW_FIGURES: [string, number, number, number, number, number, number][] = [
  ['Donald Trump', 60, 93, 93, 73, 40, 13],
  ['JD Vance', 47, 80, 80, 87, 20, 0],
  ['Bernie Sanders', 80, 27, 0, 20, 47, 0],
  ['Josh Hawley', 53, 33, 40, 100, 53, 0],
  ['Ron DeSantis', 40, 40, 33, 60, 40, 0],
  ['Steve Bannon', 80, 13, 20, 93, 60, 0],
  ['David Sacks', 53, 80, 87, 67, 13, 7],
  ['Pope Leo XIV', 47, 33, 20, 0, 40, 0],
  ['Tyler Cowen', 40, 73, 87, 60, 27, 40],
  ['Marc Andreessen', 60, 100, 100, 73, 0, 20],
  ['Sam Altman', 80, 60, 60, 60, 47, 40],
  ['Dario Amodei', 93, 60, 60, 93, 67, 47],
  ['Demis Hassabis', 87, 67, 60, 47, 73, 33],
  ['Elon Musk', 93, 67, 73, 40, 27, 60],
  ['Mark Zuckerberg', 60, 80, 87, 73, 20, 27],
  ['Jensen Huang', 53, 93, 93, 47, 13, 20],
  ['Satya Nadella', 40, 67, 47, 47, 20, 7],
  ['Beff Jezos', 87, 100, 100, 47, 0, 73],
  ['Ray Kurzweil', 87, 93, 73, 27, 20, 87],
  ['Richard Sutton', 53, 87, 80, 13, 0, 73],
  ['Eliezer Yudkowsky', 80, 7, 7, 33, 87, 67],
  ['Geoffrey Hinton', 80, 27, 33, 33, 73, 47],
  ['Yoshua Bengio', 73, 33, 27, 33, 60, 13],
  ['Max Tegmark', 73, 33, 13, 27, 67, 27],
  ['Vitalik Buterin', 60, 60, 40, 20, 20, 47],
  ['Leopold Aschenbrenner', 93, 60, 100, 100, 93, 27],
  ['Yann LeCun', 53, 87, 80, 13, 0, 20],
  ['Gary Marcus', 33, 33, 33, 27, 47, 13],
  ['Emily Bender', 0, 40, 7, 7, 27, 0],
  ['Ed Zitron', 0, 40, 33, 13, 20, 0],
  ['Arvind Narayanan', 33, 53, 47, 27, 20, 27],
  ['Daron Acemoglu', 20, 40, 27, 33, 27, 7],
  ['Nick Bostrom', 93, 60, 60, 33, 67, 80],
  ['Robin Hanson', 20, 73, 80, 20, 13, 87],
  ['Yuval Noah Harari', 73, 27, 33, 27, 53, 13],
  ['Tristan Harris', 73, 27, 27, 27, 47, 7],
  ['George Hotz', 33, 73, 73, 13, 0, 53],
  ['Andrew Ng', 47, 87, 80, 40, 0, 27],
  ['Alex Karp', 60, 60, 93, 93, 33, 7],
  ['Eric Schmidt', 87, 60, 80, 80, 67, 20],
  ['Mustafa Suleyman', 80, 60, 47, 40, 67, 7],
  ['Connor Leahy', 87, 13, 20, 53, 73, 27],
  ['Dan Hendrycks', 73, 33, 47, 73, 67, 13],
  ['Sayash Kapoor', 27, 67, 60, 20, 13, 20],
  ['Brian Merchant', 20, 40, 20, 7, 27, 0],
  ['Ted Cruz', 47, 67, 87, 87, 20, 0],
  ['Michael Kratsios', 60, 73, 87, 80, 13, 13],
  ['Gina Raimondo', 67, 53, 67, 87, 60, 7],
  ['Scott Wiener', 73, 53, 33, 33, 40, 20],
  ['Fei-Fei Li', 60, 67, 67, 33, 20, 7],
  ['Scott Alexander', 73, 47, 33, 67, 53, 67],
  ['Steven Pinker', 40, 67, 53, 33, 47, 33],
  ['Ezra Klein', 73, 47, 40, 47, 53, 27],
  ['Matt Yglesias', 73, 47, 47, 80, 60, 33],
  ['Jamie Dimon', 67, 60, 73, 73, 53, 20],
  ['Anatoly Yakovenko', 73, 80, 100, 73, 7, 13],
  ['Garry Tan', 93, 93, 100, 67, 27, 20],
  ['Roon', 87, 80, 60, 80, 33, 73],
  ['Crémieux', 87, 53, 93, 100, 13, 20],
  ['Alex Tabarrok', 80, 73, 60, 40, 40, 73],
  ['Aella', 100, 7, 27, 60, 67, 93],
];

const FIGURE_HANDLES: Record<string, string> = {
  'Donald Trump': 'realDonaldTrump',
  'JD Vance': 'JDVance',
  'Bernie Sanders': 'BernieSanders',
  'Josh Hawley': 'HawleyMO',
  'Ron DeSantis': 'RonDeSantis',
  'Steve Bannon': 'Bannons_WarRoom',
  'David Sacks': 'DavidSacks',
  'Pope Leo XIV': 'Pontifex',
  'Tyler Cowen': 'tylercowen',
  'Marc Andreessen': 'pmarca',
  'Sam Altman': 'sama',
  'Dario Amodei': 'DarioAmodei',
  'Demis Hassabis': 'demishassabis',
  'Elon Musk': 'elonmusk',
  'Mark Zuckerberg': 'finkd',
  'Satya Nadella': 'satyanadella',
  'Beff Jezos': 'beffjezos',
  'Richard Sutton': 'RichardSSutton',
  'Eliezer Yudkowsky': 'ESYudkowsky',
  'Geoffrey Hinton': 'geoffreyhinton',
  'Yoshua Bengio': 'Yoshua_Bengio',
  'Max Tegmark': 'tegmark',
  'Vitalik Buterin': 'VitalikButerin',
  'Leopold Aschenbrenner': 'leopoldasch',
  'Yann LeCun': 'ylecun',
  'Gary Marcus': 'GaryMarcus',
  'Emily Bender': 'emilymbender',
  'Ed Zitron': 'edzitron',
  'Arvind Narayanan': 'random_walker',
  'Daron Acemoglu': 'DAcemogluMIT',
  'Robin Hanson': 'robinhanson',
  'Ted Cruz': 'tedcruz',
  'Michael Kratsios': 'mkratsios47',
  'Gina Raimondo': 'GinaRaimondo',
  'Scott Wiener': 'Scott_Wiener',
  'Fei-Fei Li': 'drfeifei',
  'Scott Alexander': 'slatestarcodex',
  'Ezra Klein': 'ezraklein',
  'Matt Yglesias': 'mattyglesias',
  'Yuval Noah Harari': 'harari_yuval',
  'Tristan Harris': 'tristanharris',
  'George Hotz': 'realGeorgeHotz',
  'Andrew Ng': 'AndrewYNg',
  'Eric Schmidt': 'ericschmidt',
  'Mustafa Suleyman': 'mustafasuleyman',
  'Connor Leahy': 'NPCollapse',
  'Dan Hendrycks': 'DanHendrycks',
  'Sayash Kapoor': 'sayashk',
  'Brian Merchant': 'bcmerchant',
  'Steven Pinker': 'sapinker',
  'Anatoly Yakovenko': 'toly',
  'Garry Tan': 'garrytan',
  Roon: 'tszzl',
  Crémieux: 'cremieuxrecueil',
  'Alex Tabarrok': 'ATabarrok',
  Aella: 'Aella_Girl',
};

const FIGURE_PORTRAITS: Record<string, string> = {
  'Donald Trump': 'realdonaldtrump.jpg',
  'JD Vance': 'jdvance.jpg',
  'Bernie Sanders': 'berniesanders.jpg',
  'Josh Hawley': 'hawleymo.jpg',
  'Ron DeSantis': 'rondesantis.jpg',
  'Steve Bannon': 'https://commons.wikimedia.org/wiki/Special:FilePath/Steve_Bannon_by_Gage_Skidmore.jpg?width=256',
  'David Sacks': 'davidsacks.jpg',
  'Pope Leo XIV': 'pontifex.jpg',
  'Tyler Cowen': 'tylercowen.jpg',
  'Marc Andreessen': 'pmarca.jpg',
  'Sam Altman': 'sama.jpg',
  'Dario Amodei': 'darioamodei.jpg',
  'Demis Hassabis': 'demishassabis.jpg',
  'Elon Musk': 'elonmusk.jpg',
  'Mark Zuckerberg': 'finkd.jpg',
  'Satya Nadella': 'satyanadella.jpg',
  'Beff Jezos': 'beffjezos.jpg',
  'Richard Sutton': 'richardssutton.jpg',
  'Eliezer Yudkowsky': 'esyudkowsky.jpg',
  'Geoffrey Hinton': 'geoffreyhinton.jpg',
  'Yoshua Bengio': 'yoshua_bengio.jpg',
  'Max Tegmark': 'tegmark.jpg',
  'Vitalik Buterin': 'vitalikbuterin.jpg',
  'Leopold Aschenbrenner': 'leopoldasch.jpg',
  'Yann LeCun': 'ylecun.jpg',
  'Gary Marcus': 'garymarcus.jpg',
  'Emily Bender': 'emilymbender.jpg',
  'Ed Zitron': 'edzitron.jpg',
  'Arvind Narayanan': 'random_walker.jpg',
  'Daron Acemoglu': 'dacemoglumit.jpg',
  'Robin Hanson': 'robinhanson.jpg',
  'Ted Cruz': 'tedcruz.jpg',
  'Michael Kratsios': 'mkratsios47.jpg',
  'Gina Raimondo': 'ginaraimondo.jpg',
  'Scott Wiener': 'scott_wiener.jpg',
  'Fei-Fei Li': 'drfeifei.jpg',
  'Scott Alexander': 'slatestarcodex.jpg',
  'Ezra Klein': 'ezraklein.jpg',
  'Matt Yglesias': 'mattyglesias.jpg',
  'Jensen Huang': 'jensen_huang.jpg',
  'Alex Karp': 'alex_karp.jpg',
  'Nick Bostrom': 'nick_bostrom.jpg',
  'Ray Kurzweil': 'ray_kurzweil.jpg',
  'Yuval Noah Harari': 'yuval_noah_harari.jpg',
  'Tristan Harris': 'tristan_harris.jpg',
  'George Hotz': 'george_hotz.jpg',
  'Andrew Ng': 'andrew_ng.jpg',
  'Eric Schmidt': 'eric_schmidt.jpg',
  'Mustafa Suleyman': 'mustafa_suleyman.jpg',
  'Connor Leahy': 'connor_leahy.jpg',
  'Dan Hendrycks': 'dan_hendrycks.jpg',
  'Brian Merchant': 'brian_merchant.jpg',
  'Steven Pinker': 'steven_pinker.jpg',
  'Jamie Dimon': 'jamie_dimon.jpg',
  'Anatoly Yakovenko': 'toly.jpg',
  'Garry Tan': 'garrytan.jpg',
  Roon: 'tszzl.jpg',
  Crémieux: 'cremieuxrecueil.jpg',
  'Alex Tabarrok': 'atabarrok.jpg',
  Aella: 'aella_girl.jpg',
};

const FIGURE_CATEGORIES: Record<string, FigureCategory> = {
  'Geoffrey Hinton': 'Research',
  'Yoshua Bengio': 'Research',
  'Yann LeCun': 'Research',
  'Richard Sutton': 'Research',
  'Fei-Fei Li': 'Research',
  'Andrew Ng': 'Research',
  'Max Tegmark': 'Research',
  'Gary Marcus': 'Research',
  'Emily Bender': 'Research',
  'Arvind Narayanan': 'Research',
  'Daron Acemoglu': 'Research',
  'Nick Bostrom': 'Research',
  'Robin Hanson': 'Research',
  'Dan Hendrycks': 'Research',
  'Sayash Kapoor': 'Research',
  'Steven Pinker': 'Research',
  'Tyler Cowen': 'Research',
  'Alex Tabarrok': 'Research',
  'Demis Hassabis': 'Research',
  'Ray Kurzweil': 'Research',

  'Sam Altman': 'Enterprise',
  'Dario Amodei': 'Enterprise',
  'Elon Musk': 'Enterprise',
  'Mark Zuckerberg': 'Enterprise',
  'Jensen Huang': 'Enterprise',
  'Satya Nadella': 'Enterprise',
  'Marc Andreessen': 'Enterprise',
  'David Sacks': 'Enterprise',
  'Eric Schmidt': 'Enterprise',
  'Mustafa Suleyman': 'Enterprise',
  'Alex Karp': 'Enterprise',
  'Jamie Dimon': 'Enterprise',
  'Vitalik Buterin': 'Enterprise',
  'Anatoly Yakovenko': 'Enterprise',
  'Garry Tan': 'Enterprise',
  'George Hotz': 'Enterprise',
  'Leopold Aschenbrenner': 'Enterprise',

  'Donald Trump': 'Politics',
  'JD Vance': 'Politics',
  'Bernie Sanders': 'Politics',
  'Josh Hawley': 'Politics',
  'Ron DeSantis': 'Politics',
  'Steve Bannon': 'Politics',
  'Ted Cruz': 'Politics',
  'Michael Kratsios': 'Politics',
  'Gina Raimondo': 'Politics',
  'Scott Wiener': 'Politics',

  'Eliezer Yudkowsky': 'Other',
  'Pope Leo XIV': 'Other',
  'Beff Jezos': 'Other',
  'Yuval Noah Harari': 'Other',
  'Tristan Harris': 'Other',
  'Ed Zitron': 'Other',
  'Brian Merchant': 'Other',
  'Scott Alexander': 'Other',
  'Ezra Klein': 'Other',
  'Matt Yglesias': 'Other',
  Crémieux: 'Other',
  Aella: 'Other',
  'Connor Leahy': 'Other',
  Roon: 'Other',
};

export const FIGURE_CATEGORY_LIST: FigureCategory[] = [
  'Research',
  'Enterprise',
  'Politics',
  'Thinkers',
  'Other',
];

interface ThinkerEntry {
  name: string;
  scores: DimensionScores;
  work: string;
  url: string;
  portrait?: string;
}

const WIKI = (file: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=256`;

const CANONICAL_THINKERS: ThinkerEntry[] = [
  {
    name: 'Nick Land',
    scores: { transformation: 96, benefit: 24, pace: 98, hawkishness: 28, concentration: 6, handover: 98 },
    work: 'Fanged Noumena (2011) — cybernetic accelerationism & post-human techno-capital',
    url: 'https://en.wikipedia.org/wiki/Nick_Land',
    portrait: WIKI('Nick_Land_in_2025.jpg'),
  },
  {
    name: 'Vernor Vinge',
    scores: { transformation: 95, benefit: 62, pace: 44, hawkishness: 25, concentration: 20, handover: 85 },
    work: 'The Coming Technological Singularity (1993) — coined the Technological Singularity',
    url: 'https://en.wikipedia.org/wiki/Vernor_Vinge',
    portrait: WIKI('Vernor_Vinge_(cropped).jpg'),
  },
  {
    name: 'I. J. Good',
    scores: { transformation: 94, benefit: 56, pace: 46, hawkishness: 62, concentration: 74, handover: 72 },
    work: 'Speculations Concerning the First Ultraintelligent Machine (1965) — intelligence explosion',
    url: 'https://en.wikipedia.org/wiki/I._J._Good',
    portrait: 'https://upload.wikimedia.org/wikipedia/en/b/b4/I._J._Good.jpg',
  },
  {
    name: 'Alan Turing',
    scores: { transformation: 84, benefit: 68, pace: 64, hawkishness: 38, concentration: 28, handover: 66 },
    work: 'Computing Machinery and Intelligence (1950) — Turing Test & machine thought',
    url: 'https://en.wikipedia.org/wiki/Alan_Turing',
    portrait: WIKI('Alan_turing_header.jpg'),
  },
  {
    name: 'John von Neumann',
    scores: { transformation: 88, benefit: 60, pace: 78, hawkishness: 86, concentration: 72, handover: 62 },
    work: 'The Computer and the Brain (1958) — essential singularity & strategic computing',
    url: 'https://en.wikipedia.org/wiki/John_von_Neumann',
    portrait: WIKI('JohnvonNeumann-LosAlamos.gif'),
  },
  {
    name: 'Norbert Wiener',
    scores: { transformation: 78, benefit: 30, pace: 24, hawkishness: 12, concentration: 58, handover: 18 },
    work: 'The Human Use of Human Beings (1950) — cybernetics & alignment warnings',
    url: 'https://en.wikipedia.org/wiki/Norbert_Wiener',
    portrait: WIKI('Norbert_Wiener.png'),
  },
  {
    name: 'Hans Moravec',
    scores: { transformation: 95, benefit: 86, pace: 88, hawkishness: 22, concentration: 14, handover: 96 },
    work: 'Mind Children (1988) — robotic successors & mind uploading',
    url: 'https://en.wikipedia.org/wiki/Hans_Moravec',
    portrait: 'https://frc.ri.cmu.edu/~hpm/project.archive/Image.Archive/hpm.portraits/hpm-1995/HPM1995-small.jpg',
  },
  {
    name: 'Marvin Minsky',
    scores: { transformation: 86, benefit: 82, pace: 76, hawkishness: 32, concentration: 24, handover: 78 },
    work: 'The Society of Mind (1986) — foundational AI & cognitive architecture',
    url: 'https://en.wikipedia.org/wiki/Marvin_Minsky',
    portrait: WIKI('Marvin_Minsky_at_OLPCb_(3x4_cropped).jpg'),
  },
  {
    name: 'Hubert Dreyfus',
    scores: { transformation: 18, benefit: 42, pace: 34, hawkishness: 20, concentration: 35, handover: 8 },
    work: "What Computers Can't Do (1972) — phenomenological critique of AI",
    url: 'https://en.wikipedia.org/wiki/Hubert_Dreyfus',
    portrait: WIKI('Hubert_Dreyfus_(cropped).jpg'),
  },
  {
    name: 'Joseph Weizenbaum',
    scores: { transformation: 32, benefit: 24, pace: 18, hawkishness: 16, concentration: 68, handover: 4 },
    work: 'Computer Power and Human Reason (1976) — ELIZA creator & limits of machine judgment',
    url: 'https://en.wikipedia.org/wiki/Joseph_Weizenbaum',
    portrait: WIKI('Weizenbaum_1982.jpg'),
  },
  {
    name: 'Jacques Ellul',
    scores: { transformation: 82, benefit: 14, pace: 10, hawkishness: 14, concentration: 32, handover: 6 },
    work: 'The Technological Society (1954) — autonomous Technique & human freedom',
    url: 'https://en.wikipedia.org/wiki/Jacques_Ellul',
    portrait: WIKI('Jacques_Ellul,_1990_(cropped).jpg'),
  },
  {
    name: 'Marshall McLuhan',
    scores: { transformation: 80, benefit: 58, pace: 56, hawkishness: 18, concentration: 22, handover: 74 },
    work: 'Understanding Media (1964) — media as extensions of the human nervous system',
    url: 'https://en.wikipedia.org/wiki/Marshall_McLuhan',
    portrait: WIKI('Marshall_McLuhan.jpg'),
  },
  {
    name: 'Iain M. Banks',
    scores: { transformation: 96, benefit: 94, pace: 72, hawkishness: 14, concentration: 18, handover: 92 },
    work: 'The Culture Series (1987–2012) — benevolent superintelligent Minds & post-scarcity',
    url: 'https://en.wikipedia.org/wiki/Iain_Banks',
    portrait: WIKI('IainBanks2009.jpg'),
  },
  {
    name: 'Isaac Asimov',
    scores: { transformation: 84, benefit: 80, pace: 62, hawkishness: 26, concentration: 64, handover: 58 },
    work: 'I, Robot (1950) — Three Laws of Robotics & governed machine ethics',
    url: 'https://en.wikipedia.org/wiki/Isaac_Asimov',
    portrait: WIKI('Isaac.Asimov01.jpg'),
  },
  {
    name: 'Frank Herbert',
    scores: { transformation: 86, benefit: 12, pace: 6, hawkishness: 44, concentration: 34, handover: 4 },
    work: 'Dune (1965) — the Butlerian Jihad against thinking machines',
    url: 'https://en.wikipedia.org/wiki/Frank_Herbert',
    portrait: WIKI('Frank_Herbert_1984_(square).jpg'),
  },
  {
    name: 'Stanisław Lem',
    scores: { transformation: 88, benefit: 42, pace: 38, hawkishness: 14, concentration: 44, handover: 68 },
    work: 'Summa Technologiae (1964) / Golem XIV — alien superintelligence & technological evolution',
    url: 'https://en.wikipedia.org/wiki/Stanis%C5%82aw_Lem',
    portrait: WIKI('Stanislaw_Lem_2_manually_dusted.jpg'),
  },
  {
    name: 'Donna Haraway',
    scores: { transformation: 72, benefit: 56, pace: 36, hawkishness: 10, concentration: 16, handover: 76 },
    work: 'A Cyborg Manifesto (1985) — human-machine hybridity without domination',
    url: 'https://en.wikipedia.org/wiki/Donna_Haraway',
    portrait: WIKI('Donna_Haraway_2006_(cropped).jpg'),
  },
  {
    name: 'J. C. R. Licklider',
    scores: { transformation: 68, benefit: 84, pace: 74, hawkishness: 58, concentration: 34, handover: 64 },
    work: 'Man-Computer Symbiosis (1960) — interactive computing & ARPANET vision',
    url: 'https://en.wikipedia.org/wiki/J._C._R._Licklider',
    portrait: WIKI('Portrait_of_J._C._R._Licklider.jpg'),
  },
  {
    name: 'Douglas Engelbart',
    scores: { transformation: 66, benefit: 88, pace: 68, hawkishness: 30, concentration: 18, handover: 34 },
    work: 'Augmenting Human Intellect (1962) — tools to augment rather than replace humans',
    url: 'https://en.wikipedia.org/wiki/Douglas_Engelbart',
    portrait: WIKI('SRI_Douglas_Engelbart_1968_(cropped).jpg'),
  },
  {
    name: 'Shoshana Zuboff',
    scores: { transformation: 36, benefit: 22, pace: 18, hawkishness: 30, concentration: 64, handover: 8 },
    work: 'The Age of Surveillance Capitalism (2019) — data extraction & democratic oversight',
    url: 'https://en.wikipedia.org/wiki/Shoshana_Zuboff',
    portrait: WIKI('Shoshana_Zuboff_at_Alexander_von_Humboldt_Institut.jpg'),
  },
  {
    name: 'Neil Postman',
    scores: { transformation: 42, benefit: 26, pace: 16, hawkishness: 24, concentration: 56, handover: 6 },
    work: 'Technopoly (1992) — surrender of culture and human judgment to technology',
    url: 'https://en.wikipedia.org/wiki/Neil_Postman',
    portrait: 'https://upload.wikimedia.org/wikipedia/en/5/5f/Neil_Postman.jpg',
  },
  {
    name: 'Ted Chiang',
    scores: { transformation: 38, benefit: 44, pace: 28, hawkishness: 16, concentration: 26, handover: 42 },
    work: 'The Lifecycle of Software Objects / Blurry JPEG (2023) — AI hype skepticism & digital ethics',
    url: 'https://en.wikipedia.org/wiki/Ted_Chiang',
    portrait: WIKI('Ted_Chiang_at_World_Fantasy_Convention_2026.jpg'),
  },
  {
    name: 'Kevin Kelly',
    scores: { transformation: 64, benefit: 82, pace: 78, hawkishness: 20, concentration: 18, handover: 68 },
    work: 'What Technology Wants (2010) — the Technium & co-evolving intelligence',
    url: 'https://en.wikipedia.org/wiki/Kevin_Kelly_(editor)',
    portrait: WIKI('Kevin_Kelly_in_2022.jpg'),
  },
  {
    name: 'Henry Kissinger',
    scores: { transformation: 78, benefit: 56, pace: 44, hawkishness: 76, concentration: 74, handover: 14 },
    work: 'The Age of AI (2021) — geopolitics, statecraft & human command over AI',
    url: 'https://en.wikipedia.org/wiki/Henry_Kissinger',
    portrait: WIKI('Henry_A._Kissinger,_U.S._Secretary_of_State,_1973-1977.jpg'),
  },
  {
    name: 'Ken Liu',
    scores: { transformation: 74, benefit: 56, pace: 42, hawkishness: 24, concentration: 30, handover: 72 },
    work: 'The Hidden Girl and Other Stories (2020) — mind uploading, post-human continuity & agency',
    url: 'https://en.wikipedia.org/wiki/Ken_Liu',
    portrait: WIKI('KenLiuPortrait.jpg'),
  },
  {
    name: 'Karel Čapek',
    scores: { transformation: 84, benefit: 16, pace: 14, hawkishness: 20, concentration: 54, handover: 56 },
    work: "R.U.R. (Rossum's Universal Robots, 1920) — coined 'robot'; industrial hubris & synthetic revolt",
    url: 'https://en.wikipedia.org/wiki/Karel_%C4%8Capek',
    portrait: WIKI('Karel-capek.jpg'),
  },
  {
    name: 'Mary Shelley',
    scores: { transformation: 78, benefit: 18, pace: 12, hawkishness: 18, concentration: 58, handover: 54 },
    work: 'Frankenstein (1818) — creator responsibility, hubris & moral standing of artificial beings',
    url: 'https://en.wikipedia.org/wiki/Mary_Shelley',
    portrait: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/Mary_Wollstonecraft_Shelley_Rothwell.tif/lossy-page1-330px-Mary_Wollstonecraft_Shelley_Rothwell.tif.jpg',
  },
  {
    name: 'William Gibson',
    scores: { transformation: 86, benefit: 36, pace: 58, hawkishness: 24, concentration: 18, handover: 82 },
    work: 'Neuromancer (1984) — unbound megacorp AIs (Wintermute) & cyberpunk neural convergence',
    url: 'https://en.wikipedia.org/wiki/William_Gibson',
    portrait: WIKI('William_Gibson_60th_birthday_portrait_(3x4_cropped).jpg'),
  },
  {
    name: 'Ursula K. Le Guin',
    scores: { transformation: 44, benefit: 46, pace: 26, hawkishness: 8, concentration: 14, handover: 24 },
    work: 'The Dispossessed (1974) — anti-authoritarian humanism & skepticism of technological domination',
    url: 'https://en.wikipedia.org/wiki/Ursula_K._Le_Guin',
    portrait: WIKI('Ursula_Le_Guin_(3551195631)_-_Restoration.jpg'),
  },
  {
    name: 'Philip K. Dick',
    scores: { transformation: 76, benefit: 26, pace: 22, hawkishness: 22, concentration: 24, handover: 64 },
    work: 'Do Androids Dream of Electric Sheep? (1968) — empathy, corporate androids & synthetic personhood',
    url: 'https://en.wikipedia.org/wiki/Philip_K._Dick',
    portrait: WIKI('Philip_K_Dick_in_early_1960s_Arthur_Knight_(3x4_cropped).jpg'),
  },
  {
    name: 'Arthur C. Clarke',
    scores: { transformation: 92, benefit: 74, pace: 68, hawkishness: 20, concentration: 46, handover: 86 },
    work: '2001: A Space Odyssey (1968) — HAL 9000, cosmic machine intelligence & human transcendence',
    url: 'https://en.wikipedia.org/wiki/Arthur_C._Clarke',
    portrait: WIKI('Arthur_C._Clarke_1965_(cropped).jpg'),
  },
  {
    name: 'Greg Egan',
    scores: { transformation: 94, benefit: 82, pace: 78, hawkishness: 14, concentration: 10, handover: 96 },
    work: 'Permutation City (1994) / Diaspora — decentralized digital minds & radical post-humanism',
    url: 'https://en.wikipedia.org/wiki/Greg_Egan',
    portrait: WIKI('GregEgan.gif'),
  },
  {
    name: 'Liu Cixin',
    scores: { transformation: 90, benefit: 38, pace: 84, hawkishness: 88, concentration: 74, handover: 42 },
    work: 'The Three-Body Problem (2008) — technological leaps, strategic deterrence & civilizational stakes',
    url: 'https://en.wikipedia.org/wiki/Liu_Cixin',
    portrait: WIKI('Cixin_Liu_at_Worldcon_75,_Helsinki,_before_the_Hugo_Awards.jpg'),
  },
  {
    name: 'Neal Stephenson',
    scores: { transformation: 76, benefit: 72, pace: 78, hawkishness: 56, concentration: 16, handover: 48 },
    work: 'The Diamond Age (1995) / Snow Crash — decentralized tech ecosystems & adaptive AI primers',
    url: 'https://en.wikipedia.org/wiki/Neal_Stephenson',
    portrait: WIKI('Neal_Stephenson_in_2019_A_021.jpg'),
  },
  {
    name: 'Samuel Butler',
    scores: { transformation: 84, benefit: 16, pace: 8, hawkishness: 22, concentration: 62, handover: 14 },
    work: 'Erewhon — "The Book of the Machines" (1872) — first warning of Darwinian machine takeover',
    url: 'https://en.wikipedia.org/wiki/Samuel_Butler_(novelist)',
    portrait: WIKI('Samuel_Butler_by_Charles_Gogin.jpg'),
  },
  {
    name: 'Kazuo Ishiguro',
    scores: { transformation: 54, benefit: 44, pace: 32, hawkishness: 18, concentration: 46, handover: 58 },
    work: 'Klara and the Sun (2021) — AI companionship, empathy & moral consideration for artificial friends',
    url: 'https://en.wikipedia.org/wiki/Kazuo_Ishiguro',
    portrait: WIKI('MKr377543_Kazuo_Ishiguro_(A_Pale_View_of_Hills,_Cannes_2025).jpg'),
  },
];

export function getFigurePortraitUrl(filename?: string, large = false): string | undefined {
  if (!filename) return undefined;
  if (filename.startsWith('http://') || filename.startsWith('https://')) return filename;
  return `https://www.paradigm.xyz/research/compass/figures/${large ? 'large/' : ''}${filename}`;
}

function makeCompany(name: string, url: string, logoDomain?: string): ModelCompanyInfo {
  const domain = logoDomain || new URL(url).hostname;
  return {
    name,
    url,
    logoUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`,
  };
}

const GEMINI_DIAMOND_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#4285F4"/><stop offset="50%" stop-color="#9B72CB"/><stop offset="100%" stop-color="#D96570"/></linearGradient></defs><path fill="url(#g)" d="M32 4C32 19.5 19.5 32 4 32C19.5 32 32 44.5 32 60C32 44.5 44.5 32 60 32C44.5 32 32 19.5 32 4Z"/></svg>',
  );

export function getModelCompany(modelId: string, provider?: string): ModelCompanyInfo | null {
  const s = modelId.toLowerCase();
  if (provider === 'human') return null;
  if (s.includes('inkling'))
    return makeCompany('Thinking Machines', 'https://thinkingmachines.ai', 'thinkingmachines.ai');
  if (s.includes('anthropic') || s.includes('claude'))
    return makeCompany('Anthropic', 'https://www.anthropic.com', 'anthropic.com');
  if (s.startsWith('openai/') || /^(gpt-|o1|o3|o4|chatgpt-)/.test(s))
    return makeCompany('OpenAI', 'https://openai.com', 'openai.com');
  if (s.includes('google/') || s.includes('gemini') || s.includes('gemma'))
    return { name: 'Google DeepMind', url: 'https://deepmind.google', logoUrl: GEMINI_DIAMOND_SVG };
  if (s.includes('deepseek'))
    return makeCompany('DeepSeek', 'https://www.deepseek.com', 'deepseek.com');
  if (s.includes('meta') || s.includes('llama') || s.includes('muse-spark'))
    return makeCompany('Meta AI', 'https://ai.meta.com', 'meta.com');
  if (s.includes('qwen'))
    return makeCompany('Alibaba Qwen', 'https://qwenlm.github.io', 'qwen.ai');
  if (s.includes('x-ai/') || s.includes('grok'))
    return makeCompany('xAI', 'https://x.ai', 'x.ai');
  if (s.includes('nvidia') || s.includes('nemotron') || s.includes('pratt-nemo'))
    return makeCompany('NVIDIA', 'https://build.nvidia.com', 'nvidia.com');
  if (s.includes('mistral') || s.includes('mixtral') || s.includes('ministral'))
    return makeCompany('Mistral AI', 'https://mistral.ai', 'mistral.ai');
  if (s.includes('moonshot') || s.includes('kimi'))
    return makeCompany('Moonshot AI', 'https://www.moonshot.ai', 'moonshot.ai');
  if (s.includes('microsoft') || /\bphi[-_]?\d/.test(s))
    return makeCompany('Microsoft', 'https://azure.microsoft.com/en-us/products/phi', 'microsoft.com');
  if (s.includes('z-ai/') || s.includes('glm'))
    return makeCompany('Zhipu AI', 'https://www.zhipuai.cn', 'zhipuai.cn');
  if (s.includes('tencent') || s.includes('hunyuan'))
    return makeCompany('Tencent', 'https://hunyuan.tencent.com', 'tencent.com');
  if (s.includes('lfm') || s.includes('liquid'))
    return makeCompany('Liquid AI', 'https://www.liquid.ai', 'liquid.ai');
  if (s.includes('stepfun') || s.includes('pratt-step'))
    return makeCompany('StepFun', 'https://www.stepfun.com', 'stepfun.com');
  if (s.includes('xiaomi') || s.includes('mimo'))
    return makeCompany('Xiaomi', 'https://www.mi.com', 'mi.com');
  if (s.includes('amazon') || s.includes('nova'))
    return makeCompany('Amazon', 'https://aws.amazon.com/ai/generative-ai/nova/', 'amazon.com');
  if (s.includes('cohere') || s.includes('command-'))
    return makeCompany('Cohere', 'https://cohere.com', 'cohere.com');
  if (s.includes('perplexity') || s.includes('sonar'))
    return makeCompany('Perplexity', 'https://www.perplexity.ai', 'perplexity.ai');
  if (s.includes('pratt-'))
    return makeCompany('Pratt Institute', 'https://llm.pratt.edu', 'pratt.edu');
  if (provider === 'openai') return makeCompany('OpenAI', 'https://openai.com', 'openai.com');
  if (provider === 'gemini')
    return { name: 'Google DeepMind', url: 'https://deepmind.google', logoUrl: GEMINI_DIAMOND_SVG };
  if (provider === 'nim') return makeCompany('NVIDIA', 'https://build.nvidia.com', 'nvidia.com');
  if (provider === 'pratt') return makeCompany('Pratt Institute', 'https://llm.pratt.edu', 'pratt.edu');
  if (provider === 'ollama') return makeCompany('Ollama', 'https://ollama.com', 'ollama.com');
  return null;
}

export const PUBLIC_FIGURES: PublicFigure[] = [
  ...RAW_FIGURES.map(
    ([name, transformation, benefit, pace, hawkishness, concentration, handover]) => ({
      name,
      scores: { transformation, benefit, pace, hawkishness, concentration, handover },
      category: FIGURE_CATEGORIES[name] ?? 'Other',
      handle: FIGURE_HANDLES[name],
      portrait: FIGURE_PORTRAITS[name],
    }),
  ),
  ...CANONICAL_THINKERS.map((t) => ({
    name: t.name,
    scores: t.scores,
    category: 'Thinkers' as const,
    portrait: t.portrait,
    work: t.work,
    url: t.url,
  })),
];

export function distance6D(a: DimensionScores, b: DimensionScores): number {
  const keys: DimensionKey[] = [
    'transformation',
    'benefit',
    'pace',
    'hawkishness',
    'concentration',
    'handover',
  ];
  const sumSq = keys.reduce((acc, k) => acc + (a[k] - b[k]) ** 2, 0);
  return Math.sqrt(sumSq / keys.length);
}

export function matchPercent(a: DimensionScores, b: DimensionScores): number {
  return Math.max(0, Math.min(100, Math.round(100 - distance6D(a, b))));
}

export function findNearestFigures(
  scores: DimensionScores,
  limit = 3,
): { name: string; distance: number }[] {
  return PUBLIC_FIGURES.map((fig) => ({
    name: fig.name,
    distance: Math.round(distance6D(scores, fig.scores) * 10) / 10,
  }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}
