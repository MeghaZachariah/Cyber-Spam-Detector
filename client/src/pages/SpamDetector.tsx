import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { ChevronDown } from "lucide-react";
import { MathBreakdown } from "@/components/MathBreakdown";

interface HighlightedWord {
  text: string;
  isHighlighted: boolean;
}

// Color interpolation function for Bayesian Pulse ring: Green -> Yellow -> Red
function getStrokeColor(probability: number): string {
  if (probability < 0.5) {
    // Green (0%) to Yellow (50%)
    const ratio = probability * 2;
    const r = Math.round(34 + (255 - 34) * ratio);
    const g = 211;
    const b = Math.round(238 - 238 * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    // Yellow (50%) to Red (100%)
    const ratio = (probability - 0.5) * 2;
    const r = 255;
    const g = Math.round(211 - 211 * ratio);
    const b = 0;
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export default function SpamDetector() {
  const [inputText, setInputText] = useState("");
  const [highlightedWords, setHighlightedWords] = useState<HighlightedWord[]>([]);
  const [showMath, setShowMath] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fetch vocabulary and classification
  const vocabularyQuery = trpc.classifier.vocabulary.useQuery();
  const classifyQuery = trpc.classifier.classify.useQuery(
    { text: inputText },
    { enabled: inputText.length > 0 }
  );

  // Update highlighted words when input or vocabulary changes
  useEffect(() => {
    if (!vocabularyQuery.data?.words) return;

    const vocab = new Set(vocabularyQuery.data.words);
    const tokens = inputText
      .toLowerCase()
      .replace(/[^\w\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 0);

    const highlighted: HighlightedWord[] = tokens.map((token) => ({
      text: token,
      isHighlighted: vocab.has(token),
    }));

    setHighlightedWords(highlighted);
  }, [inputText, vocabularyQuery.data?.words]);

  const result = classifyQuery.data;
  const spamProbability = result?.spamProbability ?? 0;
  const isSpam = result?.isSpam ?? false;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 overflow-hidden" style={{ backgroundColor: "#0a0a0a" }}>
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-glow-pulse" />
        <div className="absolute bottom-20 right-10 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl animate-glow-pulse" style={{ animationDelay: "1s" }} />
      </div>

      {/* Main container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-2xl"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.h1
            className="text-5xl font-bold mb-2 neon-text"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Spam Detector AI
          </motion.h1>
          <motion.p
            className="text-gray-400 text-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            Powered by Naive Bayes Classification
          </motion.p>
        </div>

        {/* Main glassmorphism card */}
        <motion.div
          className="glass p-8 space-y-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {/* Input section */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-gray-200">
              Enter text to classify
            </label>
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type a message to analyze..."
              className="w-full h-32 bg-white/5 border border-white/10 rounded-lg p-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 resize-none transition-all"
            />
          </div>

          {/* Highlighted words display */}
          {highlightedWords.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-2"
            >
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Vocabulary Matches
              </p>
              <div className="flex flex-wrap gap-2">
                {highlightedWords.map((word, idx) =>
                  word.isHighlighted ? (
                    <motion.span
                      key={idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="highlight-word text-cyan-300"
                    >
                      {word.text}
                    </motion.span>
                  ) : null
                )}
              </div>
            </motion.div>
          )}

          {/* Classification result */}
          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* Verdict with Bayesian Pulse */}
                <div className="flex items-center justify-center">
                  <motion.div
                    className="relative w-48 h-48 flex items-center justify-center"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                  >
                    {/* SVG Circular ring (Bayesian Pulse) */}
                    <svg
                      className="absolute inset-0 w-full h-full"
                      viewBox="0 0 200 200"
                    >
                      {/* Background ring */}
                      <circle
                        cx="100"
                        cy="100"
                        r="90"
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.1)"
                        strokeWidth="3"
                      />
                      {/* Animated fill ring */}
                      <motion.circle
                        cx="100"
                        cy="100"
                        r="90"
                        fill="none"
                        strokeWidth="3"
                        strokeDasharray={`${2 * Math.PI * 90}`}
                        strokeDashoffset={`${2 * Math.PI * 90 * (1 - spamProbability)}`}
                        stroke={getStrokeColor(spamProbability)}
                        strokeLinecap="round"
                        initial={{
                          strokeDashoffset: 2 * Math.PI * 90,
                        }}
                        animate={{
                          strokeDashoffset:
                            2 * Math.PI * 90 * (1 - spamProbability),
                        }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                      />
                      {/* Gradient definitions */}
                      <defs>
                        <linearGradient
                          id="gradientRed"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="0%" stopColor="#ff4444" />
                          <stop offset="100%" stopColor="#ff0000" />
                        </linearGradient>
                        <linearGradient
                          id="gradientGreen"
                          x1="0%"
                          y1="0%"
                          x2="100%"
                          y2="100%"
                        >
                          <stop offset="0%" stopColor="#22c55e" />
                          <stop offset="100%" stopColor="#16a34a" />
                        </linearGradient>
                      </defs>
                    </svg>

                    {/* Center content */}
                    <div className="relative z-10 text-center">
                      <motion.div
                        className={`text-4xl font-bold mb-2 ${
                          isSpam ? "neon-text-red" : "neon-text-green"
                        }`}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                      >
                        {isSpam ? "SPAM" : "HAM"}
                      </motion.div>
                      <motion.div
                        className="text-2xl font-semibold text-gray-300"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                      >
                        {(spamProbability * 100).toFixed(1)}%
                      </motion.div>
                    </div>
                  </motion.div>
                </div>

                {/* Show Math toggle */}
                <motion.button
                  onClick={() => setShowMath(!showMath)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 hover:text-white transition-all group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="font-semibold">Show Math</span>
                  <motion.div
                    animate={{ rotate: showMath ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.div>
                </motion.button>

                {/* Math breakdown panel */}
                <AnimatePresence>
                  {showMath && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="glass-dark p-6 space-y-4 max-h-96 overflow-y-auto">
                        <MathBreakdown
                          spamProbability={result.spamProbability}
                          hamProbability={result.hamProbability}
                          priorSpamLogProb={result.priorSpamLogProb}
                          priorHamLogProb={result.priorHamLogProb}
                          perWordLogProbs={result.perWordLogProbs}
                          calculationSteps={result.calculationSteps}
                          inputText={inputText}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Loading state */}
          {inputText.length > 0 && classifyQuery.isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center py-8"
            >
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 bg-cyan-500 rounded-full"
                    animate={{ y: [0, -8, 0] }}
                    transition={{
                      duration: 0.6,
                      delay: i * 0.1,
                      repeat: Infinity,
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Footer info */}
        <motion.div
          className="mt-8 text-center text-xs text-gray-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          <p>Trained on 10 fixed samples (5 spam, 5 ham)</p>
          <p>Using Naive Bayes with Laplace smoothing</p>
        </motion.div>
      </motion.div>
    </div>
  );
}
