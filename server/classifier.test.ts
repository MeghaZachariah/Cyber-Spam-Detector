import { describe, expect, it, beforeEach } from "vitest";
import { initializeClassifier, classify, getVocabulary, getTrainingStats } from "./classifier";

describe("Naive Bayes Classifier", () => {
  beforeEach(() => {
    initializeClassifier();
  });

  describe("initialization", () => {
    it("initializes with correct training data", () => {
      const stats = getTrainingStats();
      expect(stats.spamSamples).toHaveLength(5);
      expect(stats.hamSamples).toHaveLength(5);
      expect(stats.vocabularySize).toBeGreaterThan(0);
    });

    it("builds vocabulary from training data", () => {
      const vocab = getVocabulary();
      expect(vocab).toContain("win");
      expect(vocab).toContain("meeting");
      expect(vocab).toContain("free");
      expect(vocab.length).toBeGreaterThan(0);
    });
  });

  describe("classification", () => {
    it("classifies known spam text with high spam probability", () => {
      const result = classify("Win money now");
      expect(result.isSpam).toBe(true);
      expect(result.spamProbability).toBeGreaterThan(0.5);
    });

    it("classifies known ham text with low spam probability", () => {
      const result = classify("Meeting at 3 PM");
      expect(result.isSpam).toBe(false);
      expect(result.spamProbability).toBeLessThan(0.5);
    });

    it("returns valid probability values between 0 and 1", () => {
      const result = classify("Hello world");
      expect(result.spamProbability).toBeGreaterThanOrEqual(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
      expect(result.hamProbability).toBeGreaterThanOrEqual(0);
      expect(result.hamProbability).toBeLessThanOrEqual(1);
      expect(Math.abs(result.spamProbability + result.hamProbability - 1)).toBeLessThan(0.01);
    });

    it("includes per-word log probabilities", () => {
      const result = classify("Win money");
      expect(result.perWordLogProbs).toHaveLength(2);
      expect(result.perWordLogProbs[0]).toHaveProperty("word");
      expect(result.perWordLogProbs[0]).toHaveProperty("spamLogProb");
      expect(result.perWordLogProbs[0]).toHaveProperty("hamLogProb");
      expect(result.perWordLogProbs[0]).toHaveProperty("isInVocab");
    });

    it("includes calculation steps for transparency", () => {
      const result = classify("Test message");
      expect(result.calculationSteps.length).toBeGreaterThan(0);
      expect(result.calculationSteps[0]).toContain("Prior");
    });

    it("handles empty input gracefully", () => {
      const result = classify("");
      expect(result.spamProbability).toBeGreaterThanOrEqual(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
    });

    it("handles unknown words with Laplace smoothing", () => {
      const result = classify("xyzabc qwerty");
      expect(result.spamProbability).toBeGreaterThanOrEqual(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
      expect(result.perWordLogProbs.every((p) => !p.isInVocab)).toBe(true);
    });

    it("is case-insensitive", () => {
      const result1 = classify("WIN MONEY NOW");
      const result2 = classify("win money now");
      expect(result1.spamProbability).toBeCloseTo(result2.spamProbability, 5);
    });

    it("ignores punctuation", () => {
      const result1 = classify("Win money now!");
      const result2 = classify("Win money now");
      expect(result1.spamProbability).toBeCloseTo(result2.spamProbability, 5);
    });
  });

  describe("prior probabilities", () => {
    it("calculates correct prior log probabilities", () => {
      const result = classify("test");
      // With 5 spam and 5 ham samples, priors should be equal
      expect(result.priorSpamLogProb).toBeCloseTo(Math.log(0.5), 5);
      expect(result.priorHamLogProb).toBeCloseTo(Math.log(0.5), 5);
    });
  });
});
