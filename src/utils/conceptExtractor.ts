/**
 * Generic Input-Aware Concept Extractor
 * Extracts keywords, domain nouns, actor personas, and system verbs
 * from ANY arbitrary software development problem statement without hardcoded if/else branching!
 * Incorporates comprehensive English pluralization/singularization morphology rules.
 */

export interface ExtractedConcepts {
  projectName: string;
  projectAcronym: string;
  cleanStatement: string;
  entities: string[];
  primaryEntity: string;
  secondaryEntity: string;
  tertiaryEntity: string;
  actors: string[];
  primaryActor: string;
  secondaryActor: string;
  actions: string[];
  keyFeatures: string[];
  domainTerm: string;
}

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren\'t', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'can\'t', 'cannot',
  'could', 'couldn\'t', 'did', 'didn\'t', 'do', 'does', 'doesn\'t', 'doing', 'don\'t', 'down', 'during', 'each',
  'few', 'for', 'from', 'further', 'had', 'hadn\'t', 'has', 'hasn\'t', 'have', 'haven\'t', 'having', 'he', 'he\'d',
  'he\'ll', 'he\'s', 'her', 'here', 'here\'s', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'how\'s', 'i',
  'i\'d', 'i\'ll', 'i\'m', 'i\'ve', 'if', 'in', 'into', 'is', 'isn\'t', 'it', 'it\'s', 'its', 'itself', 'let\'s',
  'me', 'more', 'most', 'mustn\'t', 'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or',
  'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'shan\'t', 'she', 'she\'d', 'she\'ll',
  'she\'s', 'should', 'shouldn\'t', 'so', 'some', 'such', 'than', 'that', 'that\'s', 'the', 'their', 'theirs',
  'them', 'themselves', 'then', 'there', 'there\'s', 'these', 'they', 'they\'d', 'they\'ll', 'they\'re', 'they\'ve',
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'wasn\'t', 'we', 'we\'d', 'we\'ll',
  'we\'re', 'we\'ve', 'were', 'weren\'t', 'what', 'what\'s', 'when', 'when\'s', 'where', 'where\'s', 'which', 'while',
  'who', 'who\'s', 'whom', 'why', 'why\'s', 'with', 'won\'t', 'would', 'wouldn\'t', 'you', 'you\'d', 'you\'ll',
  'you\'re', 'you\'ve', 'your', 'yours', 'yourself', 'yourselves', 'build', 'create', 'develop', 'want', 'need',
  'needs', 'system', 'platform', 'application', 'app', 'tool', 'software', 'management', 'service', 'allow', 'allows', 'users',
  'web', 'based', 'online', 'provide', 'provides', 'support', 'supports'
]);

const KNOWN_ACTOR_KEYWORDS = [
  'student', 'students', 'candidate', 'candidates', 'recruiter', 'recruiters', 'company', 'companies',
  'patient', 'patients', 'doctor', 'doctors', 'specialist', 'specialists', 'nurse', 'nurses',
  'pilot', 'pilots', 'operator', 'operators', 'customer', 'customers', 'administrator', 'administrators',
  'officer', 'officers', 'coordinator', 'coordinators', 'manager', 'managers', 'driver', 'drivers',
  'client', 'clients', 'faculty', 'faculties', 'advisor', 'advisors', 'user', 'users'
];

const IRREGULAR_PLURALS: Record<string, string> = {
  person: 'people',
  child: 'children',
  mouse: 'mice',
  man: 'men',
  woman: 'women',
  tooth: 'teeth',
  foot: 'feet',
  goose: 'geese',
  ox: 'oxen',
  datum: 'data',
  medium: 'media',
  analysis: 'analyses',
  basis: 'bases',
  diagnosis: 'diagnoses',
  crisis: 'crises',
  criterion: 'criteria',
  phenomenon: 'phenomena',
  quiz: 'quizzes',
  campus: 'campuses',
  status: 'statuses',
  bus: 'buses'
};

const REVERSE_IRREGULAR_PLURALS: Record<string, string> = Object.entries(IRREGULAR_PLURALS).reduce(
  (acc, [sing, plur]) => {
    acc[plur] = sing;
    return acc;
  },
  {} as Record<string, string>
);

const CONSONANTS = new Set([
  'b', 'c', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'w', 'x', 'z'
]);

/**
 * Standard English Pluralization based on morphological grammar rules.
 */
export function pluralize(word: string): string {
  if (!word) return '';
  const lower = word.toLowerCase().trim();

  // 1. Check irregular lookup
  if (IRREGULAR_PLURALS[lower]) {
    return preserveCase(word, IRREGULAR_PLURALS[lower]);
  }
  // If already recognized plural irregular
  if (REVERSE_IRREGULAR_PLURALS[lower]) {
    return word;
  }

  // 2. Already plural checks for common patterns
  if (lower.endsWith('ies') && lower.length > 4) {
    return word;
  }

  // 3. Consonant + y -> ies (e.g. delivery -> deliveries, company -> companies, category -> categories, city -> cities)
  if (lower.endsWith('y') && lower.length > 2) {
    const secondToLast = lower[lower.length - 2];
    if (CONSONANTS.has(secondToLast)) {
      const base = word.slice(0, -1);
      return `${base}ies`;
    }
  }

  // 4. Sibilant sounds: -s, -ss, -sh, -ch, -x, -z -> add -es (e.g. process -> processes, match -> matches, box -> boxes)
  if (
    lower.endsWith('ss') ||
    lower.endsWith('sh') ||
    lower.endsWith('ch') ||
    lower.endsWith('x') ||
    lower.endsWith('z')
  ) {
    return `${word}es`;
  }

  // 5. Single 's' at end (status, bus, etc. handled by irregulars; words ending in s often get -es if root ends in s)
  if (lower.endsWith('s') && !lower.endsWith('ss')) {
    // If already plural standard like 'students', return as is
    return word;
  }

  // 6. -fe or -f -> -ves (e.g. knife -> knives, leaf -> leaves)
  if (lower.endsWith('fe') && lower.length > 3) {
    return `${word.slice(0, -2)}ves`;
  }
  if (lower.endsWith('f') && !lower.endsWith('ff') && lower.length > 3) {
    return `${word.slice(0, -1)}ves`;
  }

  // 7. Default standard suffix: -s
  return `${word}s`;
}

/**
 * Standard English Singularization.
 */
export function singularize(word: string): string {
  if (!word) return '';
  const lower = word.toLowerCase().trim();

  // 1. Check reverse irregular lookup
  if (REVERSE_IRREGULAR_PLURALS[lower]) {
    return preserveCase(word, REVERSE_IRREGULAR_PLURALS[lower]);
  }
  if (IRREGULAR_PLURALS[lower]) {
    return word;
  }

  // 2. -ies -> -y (e.g. deliveries -> delivery, companies -> company, categories -> category)
  if (lower.endsWith('ies') && lower.length > 4) {
    return `${word.slice(0, -3)}y`;
  }

  // 3. -sses, -shes, -ches, -xes, -zes
  if (
    lower.endsWith('sses') ||
    lower.endsWith('shes') ||
    lower.endsWith('ches') ||
    lower.endsWith('xes') ||
    lower.endsWith('zes')
  ) {
    return word.slice(0, -2);
  }

  // 4. -ves -> -f or -fe (e.g. knives -> knife, leaves -> leaf), or -ve (drives -> drive)
  if (lower.endsWith('ves') && lower.length > 4) {
    if (['knives', 'wives', 'lives'].includes(lower)) {
      return `${word.slice(0, -3)}fe`;
    }
    if (['leaves', 'thieves', 'halves', 'calves', 'shelves', 'wolves'].includes(lower)) {
      return `${word.slice(0, -3)}f`;
    }
    // drives -> drive, arrives -> arrive, saves -> save
    return word.slice(0, -1);
  }

  // 5. Standard -s removal
  if (lower.endsWith('s') && !lower.endsWith('ss') && !lower.endsWith('us') && !lower.endsWith('is') && lower.length > 3) {
    return word.slice(0, -1);
  }

  return word;
}

function preserveCase(original: string, modified: string): string {
  if (!original || !modified) return modified;
  if (original === original.toUpperCase()) return modified.toUpperCase();
  if (original[0] === original[0].toUpperCase()) {
    return modified.charAt(0).toUpperCase() + modified.slice(1);
  }
  return modified.toLowerCase();
}

export function capitalize(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Converts a domain entity name to a clean, grammatically correct database table name in snake_case (e.g. Delivery -> deliveries, Company -> companies)
 */
export function toTableName(entityName: string): string {
  if (!entityName) return 'records';
  const clean = entityName.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  return pluralize(clean);
}

/**
 * Converts a domain entity name to a clean, grammatically correct RESTful resource path segment in kebab-case (e.g. Delivery -> deliveries, Company -> companies)
 */
export function toResourceName(entityName: string): string {
  if (!entityName) return 'resources';
  const clean = entityName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
  return pluralize(clean);
}

export function extractConceptsFromText(projectNameInput: string, textInput: string): ExtractedConcepts {
  const combined = `${projectNameInput} ${textInput}`.trim();
  const cleanStatement = textInput.trim() || 'Enterprise intelligent software engineering platform.';
  
  // Extract words and filter
  const rawWords = combined
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  // Count frequencies of normalized singular forms
  const freqMap: Record<string, number> = {};
  for (const w of rawWords) {
    const sing = singularize(w);
    if (sing.length > 2 && !STOP_WORDS.has(sing)) {
      freqMap[sing] = (freqMap[sing] || 0) + 1;
    }
  }

  // Sort unique words by frequency
  const sortedWords = Object.keys(freqMap).sort((a, b) => freqMap[b] - freqMap[a]);

  // Generic fallback words if text was very short
  const fallbackEntities = ['Record', 'Transaction', 'Profile', 'Activity', 'Notification', 'Audit', 'Resource'];
  
  // Form entities by capitalizing singularized words
  const extractedEntities: string[] = [];
  for (const w of sortedWords) {
    const cap = capitalize(w);
    if (!extractedEntities.includes(cap) && cap.length > 2) {
      extractedEntities.push(cap);
    }
  }

  // Ensure at least 6 distinct entities
  for (const fb of fallbackEntities) {
    if (!extractedEntities.includes(fb)) {
      extractedEntities.push(fb);
    }
    if (extractedEntities.length >= 8) break;
  }

  const primaryEntity = extractedEntities[0] || 'Resource';
  const secondaryEntity = extractedEntities[1] || 'Item';
  const tertiaryEntity = extractedEntities[2] || 'Operation';

  // Extract actors / personas found in the input text
  const detectedActors: string[] = [];
  for (const w of rawWords) {
    const sing = singularize(w);
    if (KNOWN_ACTOR_KEYWORDS.includes(w) || KNOWN_ACTOR_KEYWORDS.includes(sing)) {
      const cap = capitalize(sing);
      if (!detectedActors.includes(cap)) {
        detectedActors.push(cap);
      }
    }
  }

  const actorCandidates = [
    ...(detectedActors.length > 0 ? detectedActors : [`${primaryEntity} Operator`, `${secondaryEntity} User`]),
    'System Administrator'
  ];

  const primaryActor = actorCandidates[0] || `${primaryEntity} Specialist`;
  const secondaryActor = actorCandidates[1] || 'Standard User';

  // Extract actions
  const actions = [
    `Authenticate & Authorize ${primaryActor}`,
    `Register & Provision ${primaryEntity}`,
    `Search & Inspect ${secondaryEntity}`,
    `Execute ${tertiaryEntity} Workflow`,
    `Audit & Telemetry Logging`
  ];

  // Key features
  const keyFeatures = [
    `Real-time ${primaryEntity} state synchronization & atomic locking`,
    `Sub-200ms ${secondaryEntity} lookup and full-text faceted filtering`,
    `End-to-end encrypted ${tertiaryEntity} dispatch with audit logging`,
    `Automated role-based access control (RBAC) and OAuth2 security`,
    `High-throughput event-driven messaging with idempotent retry queues`
  ];

  // Create acronym
  const nameToAcronym = projectNameInput
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('');
  const projectAcronym = (nameToAcronym.length >= 2 ? nameToAcronym : 'SDLC').substring(0, 6);

  return {
    projectName: projectNameInput.trim() || `${primaryEntity} Management Platform`,
    projectAcronym,
    cleanStatement,
    entities: extractedEntities,
    primaryEntity,
    secondaryEntity,
    tertiaryEntity,
    actors: actorCandidates,
    primaryActor,
    secondaryActor,
    actions,
    keyFeatures,
    domainTerm: primaryEntity
  };
}
