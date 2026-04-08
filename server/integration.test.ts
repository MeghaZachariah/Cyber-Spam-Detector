import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Spam Detector Integration Tests", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    const ctx = createContext();
    caller = appRouter.createCaller(ctx);
  });

  describe("classifier endpoints", () => {
    it("returns vocabulary from backend", async () => {
      const result = await caller.classifier.vocabulary();
      expect(result.words).toBeInstanceOf(Array);
      expect(result.words.length).toBeGreaterThan(0);
      expect(result.words).toContain("win");
      expect(result.words).toContain("meeting");
    });

    it("returns training stats", async () => {
      const result = await caller.classifier.trainingStats();
      expect(result.spamSamples).toHaveLength(5);
      expect(result.hamSamples).toHaveLength(5);
      expect(result.vocabularySize).toBeGreaterThan(0);
      expect(result.totalSpamWords).toBeGreaterThan(0);
      expect(result.totalHamWords).toBeGreaterThan(0);
    });

    it("classifies spam text correctly", async () => {
      const result = await caller.classifier.classify({
        text: "Win money now",
      });

      expect(result.isSpam).toBe(true);
      expect(result.spamProbability).toBeGreaterThan(0.5);
      expect(result.perWordLogProbs.length).toBeGreaterThan(0);
      expect(result.calculationSteps.length).toBeGreaterThan(0);
    });

    it("classifies ham text correctly", async () => {
      const result = await caller.classifier.classify({
        text: "Meeting at 3 PM",
      });

      expect(result.isSpam).toBe(false);
      expect(result.spamProbability).toBeLessThan(0.5);
      expect(result.hamProbability).toBeGreaterThan(0.5);
    });

    it("handles mixed text with vocabulary words", async () => {
      const result = await caller.classifier.classify({
        text: "Win free prize",
      });

      expect(result.spamProbability).toBeGreaterThan(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
      expect(result.perWordLogProbs.length).toBe(3);
      expect(result.perWordLogProbs.some((p) => p.isInVocab)).toBe(true);
    });

    it("returns per-word log probabilities", async () => {
      const result = await caller.classifier.classify({
        text: "Win money",
      });

      expect(result.perWordLogProbs).toHaveLength(2);
      result.perWordLogProbs.forEach((wordProb) => {
        expect(wordProb).toHaveProperty("word");
        expect(wordProb).toHaveProperty("spamLogProb");
        expect(wordProb).toHaveProperty("hamLogProb");
        expect(wordProb).toHaveProperty("isInVocab");
        expect(typeof wordProb.spamLogProb).toBe("number");
        expect(typeof wordProb.hamLogProb).toBe("number");
      });
    });

    it("includes calculation steps for transparency", async () => {
      const result = await caller.classifier.classify({
        text: "Test message",
      });

      expect(result.calculationSteps).toBeInstanceOf(Array);
      expect(result.calculationSteps.length).toBeGreaterThan(0);
      expect(result.calculationSteps.some((s) => s.includes("Prior"))).toBe(
        true
      );
      expect(result.calculationSteps.some((s) => s.includes("P("))).toBe(true);
    });

    it("returns valid prior log probabilities", async () => {
      const result = await caller.classifier.classify({ text: "test" });

      expect(result.priorSpamLogProb).toBeLessThan(0);
      expect(result.priorHamLogProb).toBeLessThan(0);
      expect(result.priorSpamLogProb).toBeCloseTo(Math.log(0.5), 5);
      expect(result.priorHamLogProb).toBeCloseTo(Math.log(0.5), 5);
    });

    it("handles empty input gracefully", async () => {
      const result = await caller.classifier.classify({ text: "" });

      expect(result.spamProbability).toBeGreaterThanOrEqual(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
      expect(result.hamProbability).toBeGreaterThanOrEqual(0);
      expect(result.hamProbability).toBeLessThanOrEqual(1);
    });

    it("handles unknown words with Laplace smoothing", async () => {
      const result = await caller.classifier.classify({
        text: "xyzabc qwerty",
      });

      expect(result.spamProbability).toBeGreaterThanOrEqual(0);
      expect(result.spamProbability).toBeLessThanOrEqual(1);
      expect(result.perWordLogProbs.every((p) => !p.isInVocab)).toBe(true);
    });

    it("is case-insensitive", async () => {
      const result1 = await caller.classifier.classify({
        text: "WIN MONEY NOW",
      });
      const result2 = await caller.classifier.classify({
        text: "win money now",
      });

      expect(result1.spamProbability).toBeCloseTo(result2.spamProbability, 5);
      expect(result1.isSpam).toBe(result2.isSpam);
    });

    it("ignores punctuation", async () => {
      const result1 = await caller.classifier.classify({
        text: "Win money now!",
      });
      const result2 = await caller.classifier.classify({
        text: "Win money now",
      });

      expect(result1.spamProbability).toBeCloseTo(result2.spamProbability, 5);
    });

    it("probabilities sum to approximately 1", async () => {
      const result = await caller.classifier.classify({
        text: "Test message here",
      });

      const sum = result.spamProbability + result.hamProbability;
      expect(sum).toBeCloseTo(1, 2);
    });
  });

  describe("end-to-end workflow", () => {
    it("completes full classification workflow", async () => {
      // Get vocabulary
      const vocabResult = await caller.classifier.vocabulary();
      expect(vocabResult.words.length).toBeGreaterThan(0);

      // Get training stats
      const statsResult = await caller.classifier.trainingStats();
      expect(statsResult.spamSamples.length).toBe(5);

      // Classify text
      const classifyResult = await caller.classifier.classify({
        text: "Win a free prize now",
      });

      expect(classifyResult.isSpam).toBe(true);
      expect(classifyResult.spamProbability).toBeGreaterThan(0.5);

      // Verify all required fields are present
      expect(classifyResult).toHaveProperty("isSpam");
      expect(classifyResult).toHaveProperty("spamProbability");
      expect(classifyResult).toHaveProperty("hamProbability");
      expect(classifyResult).toHaveProperty("perWordLogProbs");
      expect(classifyResult).toHaveProperty("priorSpamLogProb");
      expect(classifyResult).toHaveProperty("priorHamLogProb");
      expect(classifyResult).toHaveProperty("calculationSteps");
    });

    it("provides consistent results across multiple calls", async () => {
      const text = "Free money available";
      const result1 = await caller.classifier.classify({ text });
      const result2 = await caller.classifier.classify({ text });

      expect(result1.spamProbability).toBe(result2.spamProbability);
      expect(result1.isSpam).toBe(result2.isSpam);
      expect(result1.perWordLogProbs.length).toBe(result2.perWordLogProbs.length);
    });
  });
});
