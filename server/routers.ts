import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { classify, getVocabulary, getTrainingStats, initializeClassifier } from "./classifier";

// Initialize classifier on startup
initializeClassifier();

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  classifier: router({
    classify: publicProcedure
      .input(z.object({ text: z.string() }))
      .query(({ input }) => {
        const result = classify(input.text);
        return {
          isSpam: result.isSpam,
          spamProbability: result.spamProbability,
          hamProbability: result.hamProbability,
          perWordLogProbs: result.perWordLogProbs,
          priorSpamLogProb: result.priorSpamLogProb,
          priorHamLogProb: result.priorHamLogProb,
          calculationSteps: result.calculationSteps,
        };
      }),

    vocabulary: publicProcedure.query(() => {
      return { words: getVocabulary() };
    }),

    trainingStats: publicProcedure.query(() => {
      const stats = getTrainingStats();
      return {
        spamSamples: stats.spamSamples,
        hamSamples: stats.hamSamples,
        vocabularySize: stats.vocabularySize,
        totalSpamWords: stats.totalSpamWords,
        totalHamWords: stats.totalHamWords,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
