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

export type FigureCategory = 'Research' | 'Enterprise' | 'Politics' | 'Other';

export interface PublicFigure {
  name: string;
  scores: DimensionScores;
  category: FigureCategory;
  handle?: string;
  portrait?: string;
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

export const FIGURE_CATEGORY_LIST: FigureCategory[] = ['Research', 'Enterprise', 'Politics', 'Other'];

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

export const PUBLIC_FIGURES: PublicFigure[] = RAW_FIGURES.map(
  ([name, transformation, benefit, pace, hawkishness, concentration, handover]) => ({
    name,
    scores: { transformation, benefit, pace, hawkishness, concentration, handover },
    category: FIGURE_CATEGORIES[name] ?? 'Other',
    handle: FIGURE_HANDLES[name],
    portrait: FIGURE_PORTRAITS[name],
  }),
);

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
