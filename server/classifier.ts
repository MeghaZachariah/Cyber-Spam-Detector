/**
 * Naive Bayes Spam Classifier
 * Trained on 10 fixed samples: 5 spam, 5 ham
 * Uses MultinomialNB-style log-probability calculations
 */

import { createHash } from "crypto";

// Fixed training data
const SPAM_SAMPLES = [
  "Win money now",
  "Free prize available",
  "Congratulations you won",
  "Claim your free gift",
  "Win a luxury prize",
];

const HAM_SAMPLES = [
  "Meeting at 3 PM",
  "Patient report attached",
  "Project discussion tomorrow",
  "Hello see you soon",
  "Can we meet today",
];

interface ClassifierState {
  vocabulary: Set<string>;
  spamWordCounts: Map<string, number>;
  hamWordCounts: Map<string, number>;
  totalSpamWords: number;
  totalHamWords: number;
  spamDocCount: number;
  hamDocCount: number;
  vocabularySize: number;
}

interface ClassificationResult {
  isSpam: boolean;
  spamProbability: number;
  hamProbability: number;
  perWordLogProbs: {
    word: string;
    spamLogProb: number;
    hamLogProb: number;
    isInVocab: boolean;
  }[];
  priorSpamLogProb: number;
  priorHamLogProb: number;
  calculationSteps: string[];
}

let classifierState: ClassifierState | null = null;

/**
 * Tokenize text into lowercase words, removing punctuation
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

/**
 * Initialize the classifier with fixed training data
 */
export function initializeClassifier(): void {
  const vocabulary = new Set<string>();
  const spamWordCounts = new Map<string, number>();
  const hamWordCounts = new Map<string, number>();

  // Process spam samples
  let totalSpamWords = 0;
  for (const sample of SPAM_SAMPLES) {
    const words = tokenize(sample);
    for (const word of words) {
      vocabulary.add(word);
      spamWordCounts.set(word, (spamWordCounts.get(word) || 0) + 1);
      totalSpamWords++;
    }
  }

  // Process ham samples
  let totalHamWords = 0;
  for (const sample of HAM_SAMPLES) {
    const words = tokenize(sample);
    for (const word of words) {
      vocabulary.add(word);
      hamWordCounts.set(word, (hamWordCounts.get(word) || 0) + 1);
      totalHamWords++;
    }
  }

  classifierState = {
    vocabulary,
    spamWordCounts,
    hamWordCounts,
    totalSpamWords,
    totalHamWords,
    spamDocCount: SPAM_SAMPLES.length,
    hamDocCount: HAM_SAMPLES.length,
    vocabularySize: vocabulary.size,
  };
}

/**
 * Get the current vocabulary (for frontend highlighting)
 */
export function getVocabulary(): string[] {
  if (!classifierState) {
    initializeClassifier();
  }
  return Array.from(classifierState!.vocabulary);
}

/**
 * Classify text using Naive Bayes with Laplace smoothing
 */
export function classify(text: string): ClassificationResult {
  if (!classifierState) {
    initializeClassifier();
  }

  const state = classifierState!;
  const words = tokenize(text);
  const calculationSteps: string[] = [];

  // Calculate prior probabilities (log scale)
  const totalDocs = state.spamDocCount + state.hamDocCount;
  const priorSpamLogProb = Math.log(state.spamDocCount / totalDocs);
  const priorHamLogProb = Math.log(state.hamDocCount / totalDocs);

  calculationSteps.push(`Prior P(Spam) = ${state.spamDocCount}/${totalDocs} = ${(state.spamDocCount / totalDocs).toFixed(4)}`);
  calculationSteps.push(`Prior P(Ham) = ${state.hamDocCount}/${totalDocs} = ${(state.hamDocCount / totalDocs).toFixed(4)}`);

  // Calculate likelihood for each word (log scale with Laplace smoothing)
  let spamLogLikelihood = priorSpamLogProb;
  let hamLogLikelihood = priorHamLogProb;

  const perWordLogProbs: ClassificationResult["perWordLogProbs"] = [];

  for (const word of words) {
    const spamCount = state.spamWordCounts.get(word) || 0;
    const hamCount = state.hamWordCounts.get(word) || 0;

    // Laplace smoothing: add 1 to numerator, add vocabulary size to denominator
    const spamProb = (spamCount + 1) / (state.totalSpamWords + state.vocabularySize);
    const hamProb = (hamCount + 1) / (state.totalHamWords + state.vocabularySize);

    const spamLogProb = Math.log(spamProb);
    const hamLogProb = Math.log(hamProb);

    spamLogLikelihood += spamLogProb;
    hamLogLikelihood += hamLogProb;

    perWordLogProbs.push({
      word,
      spamLogProb,
      hamLogProb,
      isInVocab: state.vocabulary.has(word),
    });
  }

  // Convert log probabilities back to probabilities using softmax
  const maxLogProb = Math.max(spamLogLikelihood, hamLogLikelihood);
  const spamExp = Math.exp(spamLogLikelihood - maxLogProb);
  const hamExp = Math.exp(hamLogLikelihood - maxLogProb);
  const total = spamExp + hamExp;

  const spamProbability = spamExp / total;
  const hamProbability = hamExp / total;

  calculationSteps.push(`\nFor input: "${text}"`);
  calculationSteps.push(`Tokens: ${words.join(", ")}`);
  calculationSteps.push(`\nLog P(Spam|text) = ${spamLogLikelihood.toFixed(6)}`);
  calculationSteps.push(`Log P(Ham|text) = ${hamLogLikelihood.toFixed(6)}`);
  calculationSteps.push(`\nP(Spam|text) = ${(spamProbability * 100).toFixed(2)}%`);
  calculationSteps.push(`P(Ham|text) = ${(hamProbability * 100).toFixed(2)}%`);

  return {
    isSpam: spamProbability > 0.5,
    spamProbability,
    hamProbability,
    perWordLogProbs,
    priorSpamLogProb,
    priorHamLogProb,
    calculationSteps,
  };
}

/**
 * Get training data statistics for display
 */
export function getTrainingStats() {
  if (!classifierState) {
    initializeClassifier();
  }

  const state = classifierState!;
  return {
    spamSamples: SPAM_SAMPLES,
    hamSamples: HAM_SAMPLES,
    vocabularySize: state.vocabularySize,
    totalSpamWords: state.totalSpamWords,
    totalHamWords: state.totalHamWords,
  };
}
