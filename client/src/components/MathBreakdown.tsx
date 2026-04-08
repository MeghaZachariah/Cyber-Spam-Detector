import { motion } from "framer-motion";
import { InlineMath, BlockMath } from "react-katex";
import "katex/dist/katex.min.css";

interface MathBreakdownProps {
  spamProbability: number;
  hamProbability: number;
  priorSpamLogProb: number;
  priorHamLogProb: number;
  perWordLogProbs: Array<{
    word: string;
    spamLogProb: number;
    hamLogProb: number;
    isInVocab: boolean;
  }>;
  calculationSteps: string[];
  inputText: string;
}

export function MathBreakdown({
  spamProbability,
  hamProbability,
  priorSpamLogProb,
  priorHamLogProb,
  perWordLogProbs,
  calculationSteps,
  inputText,
}: MathBreakdownProps) {
  const spamPercent = (spamProbability * 100).toFixed(2);
  const hamPercent = (hamProbability * 100).toFixed(2);

  // Extract tokens from input
  const tokens = inputText
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <motion.h3
        className="text-lg font-semibold text-cyan-400"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Bayesian Classification Mathematics
      </motion.h3>

      {/* Prior Probabilities Section */}
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h4 className="text-sm font-semibold text-blue-300">
          1. Prior Probabilities
        </h4>
        <div className="bg-black/40 p-4 rounded border border-white/5 space-y-3">
          <div className="text-sm text-gray-300">
            <p className="mb-2">
              With equal training samples (5 spam, 5 ham):
            </p>
            <div className="space-y-2 font-mono text-xs">
              <BlockMath>
                {"P(\\text{Spam}) = \\frac{5}{10} = 0.5"}
              </BlockMath>
              <BlockMath>
                {"P(\\text{Ham}) = \\frac{5}{10} = 0.5"}
              </BlockMath>
              <BlockMath>
                {
                  "\\log P(\\text{Spam}) = \\log(0.5) \\approx " +
                  priorSpamLogProb.toFixed(4)
                }
              </BlockMath>
              <BlockMath>
                {
                  "\\log P(\\text{Ham}) = \\log(0.5) \\approx " +
                  priorHamLogProb.toFixed(4)
                }
              </BlockMath>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Likelihood Section */}
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h4 className="text-sm font-semibold text-blue-300">
          2. Word Likelihoods (with Laplace Smoothing)
        </h4>
        <div className="bg-black/40 p-4 rounded border border-white/5 space-y-3">
          <div className="text-xs text-gray-300 space-y-2">
            <p>
              For each word, we calculate: <br />
              <InlineMath>
                {
                  "P(w|\\text{Spam}) = \\frac{\\text{count}(w, \\text{Spam}) + 1}{\\text{total words in Spam} + |V|}"
                }
              </InlineMath>
            </p>
            <p>
              where <InlineMath>{"V"}</InlineMath> is the vocabulary size
            </p>
          </div>

          {/* Per-word breakdown */}
          {perWordLogProbs.length > 0 && (
            <div className="mt-4 space-y-2 max-h-40 overflow-y-auto">
              <p className="text-xs font-semibold text-cyan-300">
                Input tokens: {tokens.join(", ")}
              </p>
              {perWordLogProbs.map((wordProb, idx) => (
                <motion.div
                  key={idx}
                  className="bg-black/60 p-2 rounded text-xs border border-white/5"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + idx * 0.05 }}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span
                      className={
                        wordProb.isInVocab
                          ? "text-cyan-300 font-semibold"
                          : "text-gray-400"
                      }
                    >
                      "{wordProb.word}"
                    </span>
                    <span className="text-gray-500">
                      {wordProb.isInVocab ? "in vocab" : "unknown"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-500">Spam:</span>{" "}
                      <span className="text-red-400 font-mono">
                        {wordProb.spamLogProb.toFixed(4)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Ham:</span>{" "}
                      <span className="text-green-400 font-mono">
                        {wordProb.hamLogProb.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Posterior Calculation */}
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h4 className="text-sm font-semibold text-blue-300">
          3. Posterior Probability (Softmax)
        </h4>
        <div className="bg-black/40 p-4 rounded border border-white/5 space-y-3">
          <div className="text-xs text-gray-300 space-y-2">
            <p>
              We compute log-probabilities and apply softmax to normalize:
            </p>
            <BlockMath>
              {
                "P(\\text{Spam}|\\text{text}) = \\frac{e^{\\log P(\\text{Spam}|\\text{text})}}{e^{\\log P(\\text{Spam}|\\text{text})} + e^{\\log P(\\text{Ham}|\\text{text})}}"
              }
            </BlockMath>
          </div>
        </div>
      </motion.div>

      {/* Final Result */}
      <motion.div
        className="space-y-3"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h4 className="text-sm font-semibold text-blue-300">4. Final Result</h4>
        <div className="bg-black/40 p-4 rounded border border-white/5 space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-gray-500">P(Spam | text)</p>
              <p className="text-2xl font-bold text-red-400">{spamPercent}%</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-500">P(Ham | text)</p>
              <p className="text-2xl font-bold text-green-400">{hamPercent}%</p>
            </div>
          </div>
          <div className="text-xs text-gray-400 pt-2 border-t border-white/5">
            <p>
              Classification:{" "}
              <span
                className={
                  spamProbability > 0.5
                    ? "text-red-400 font-semibold"
                    : "text-green-400 font-semibold"
                }
              >
                {spamProbability > 0.5 ? "SPAM" : "HAM"}
              </span>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Calculation steps (raw) */}
      {calculationSteps.length > 0 && (
        <motion.div
          className="space-y-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h4 className="text-sm font-semibold text-blue-300">
            Detailed Steps
          </h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {calculationSteps.map((step, idx) => (
              <motion.div
                key={idx}
                className="bg-black/60 p-2 rounded text-xs border border-white/5 text-gray-300 font-mono"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + idx * 0.02 }}
              >
                {step}
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
