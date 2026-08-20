import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BlurText from "../bits/BlurText";
import Magnet from "../bits/Magnet";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import Silk from "../bits/Silk";
import { submitScentQuiz } from "../api/quiz";
import { useCatalog } from "../context/CatalogContext";
import { ease } from "../lib/motion";
import { matchQuizProduct } from "../lib/products";
import SeoHead from "../components/SeoHead";

const questions = [
  {
    key: "moment",
    eyebrow: "01 · Your moment",
    question: "When does fragrance feel most like you?",
    options: [
      { label: "Slow mornings", value: "soft" },
      { label: "After dark", value: "deep" },
      { label: "Golden afternoons", value: "fresh" },
      { label: "Special occasions", value: "romantic" },
    ],
  },
  {
    key: "world",
    eyebrow: "02 · Your world",
    question: "Which atmosphere would you step into?",
    options: [
      { label: "A garden after rain", value: "fresh" },
      { label: "Candlelight and velvet", value: "deep" },
      { label: "Sunlight through linen", value: "soft" },
      { label: "Flowers at midnight", value: "romantic" },
    ],
  },
  {
    key: "signature",
    eyebrow: "03 · Your signature",
    question: "How should your fragrance stay behind?",
    options: [
      { label: "Close to the skin", value: "soft" },
      { label: "Warm and unforgettable", value: "deep" },
      { label: "Clean and luminous", value: "fresh" },
      { label: "Sensual and floral", value: "romantic" },
    ],
  },
  {
    key: "season",
    eyebrow: "04 · Your season",
    question: "Which air should it carry?",
    options: [
      { label: "Spring rain", value: "fresh" },
      { label: "Summer linen", value: "soft" },
      { label: "Autumn woods", value: "deep" },
      { label: "Winter flowers", value: "romantic" },
    ],
  },
  {
    key: "intensity",
    eyebrow: "05 · Your intensity",
    question: "How close should it stay?",
    options: [
      { label: "A private whisper", value: "soft" },
      { label: "A warm trail", value: "deep" },
      { label: "A clean light", value: "fresh" },
      { label: "A lasting bloom", value: "romantic" },
    ],
  },
];

const descriptions = {
  soft: "A tender floral signature that stays close, warm and luminous.",
  deep: "A quiet composition with lasting depth and a lingering warmth.",
  fresh: "A clean, gentle ritual — luminous and softly comforting.",
  romantic: "Velvety, mysterious and softly sensual — made to become a memory.",
};

export default function Finder() {
  const { products, loading } = useCatalog();
  const [quizOpen, setQuizOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  const closeQuiz = () => setQuizOpen(false);

  const resetQuiz = () => {
    setStep(0);
    setAnswers([]);
    setResult(null);
  };

  useEffect(() => {
    if (!quizOpen) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeQuiz();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [quizOpen]);

  const chooseAnswer = async (value) => {
    const nextAnswers = [...answers, value];
    setAnswers(nextAnswers);

    if (step + 1 < questions.length) {
      setStep(step + 1);
      return;
    }

    const counts = nextAnswers.reduce((total, answer) => {
      total[answer] = (total[answer] || 0) + 1;
      return total;
    }, {});

    const resultType =
      Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
      "romantic";

    const product = matchQuizProduct(products, resultType);

    setResult({
      type: resultType,
      product,
      description: descriptions[resultType],
    });
    setStep(questions.length);

    try {
      await submitScentQuiz({
        answers: {
          moment: nextAnswers[0],
          world: nextAnswers[1],
          signature: nextAnswers[2],
          season: nextAnswers[3],
          intensity: nextAnswers[4],
        },
      });
    } catch {
      // Quiz matching still works if the lead capture fails.
    }
  };

  const question = questions[step];
  const showResult = step >= questions.length && result;

  return (
    <main className="finder finder-page">
      <SeoHead
        title="Find your scent"
        description="Five questions. One NİLÜFER fragrance that feels like you."
        path="/find-your-scent"
      />
      <section className="finder-hero">
        <img
          className="finder-hero-photo"
          src="/images/quiz-hero.png"
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
        />
        <div className="finder-hero-overlay" />
        <div className="finder-hero-silk" aria-hidden="true">
          <Silk
            speed={3.2}
            scale={1.12}
            color="#d4b4a0"
            noiseIntensity={1.15}
            rotation={0.12}
          />
        </div>
        <Noise patternAlpha={14} patternRefreshInterval={4} />

        <motion.div
          className="finder-hero-content"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease }}
        >
          <p className="eyebrow">
            <ShinyText text="The NİLÜFER scent finder" />
          </p>

          <h1>
            <BlurText text="Find the scent" />
            <BlurText text="that feels like you." delay={140} />
          </h1>

          <p className="lead">
            Three questions.
            <br />
            One fragrance that feels quietly yours.
          </p>
        </motion.div>

        <Magnet
          padding={48}
          magnetStrength={3.2}
          movement="position"
          activeTransition="margin 0.3s ease-out"
          inactiveTransition="margin 0.5s ease-in-out"
          wrapperClassName="finder-bubble-magnet"
        >
          <motion.button
            type="button"
            className="finder-bubble"
            onClick={() => setQuizOpen(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.45, ease }}
            aria-label="Open the scent quiz"
          >
            <span className="finder-bubble-label">
              <small>Begin</small>
              <strong>the quiz</strong>
            </span>
          </motion.button>
        </Magnet>
      </section>

      {createPortal(
        <AnimatePresence>
          {quizOpen && (
            <motion.div
              className="finder-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeQuiz}
            >
              <motion.div
                className="finder-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="finder-modal-title"
                initial={{ opacity: 0, y: 35, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.45, ease }}
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  className="finder-modal-close"
                  onClick={closeQuiz}
                  aria-label="Close scent quiz"
                >
                  ×
                </button>

                {showResult ? (
                  result.product ? (
                    <motion.div
                      className="finder-result-inner"
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.7, ease }}
                    >
                      <p className="eyebrow">Your NİLÜFER match</p>

                      <div className="finder-result-image">
                        <img
                          src={result.product.image}
                          alt={result.product.name}
                        />
                      </div>

                      <p className="eyebrow">{result.product.line}</p>

                      <h2 id="finder-modal-title">{result.product.name}.</h2>

                      <p className="lead">{result.description}</p>

                      <Link
                        className="button"
                        to={`/product/${result.product.slug}`}
                      >
                        Discover your scent
                        <ArrowUpRight size={15} />
                      </Link>

                      <button className="finder-reset" onClick={resetQuiz}>
                        Take the quiz again
                      </button>
                    </motion.div>
                  ) : (
                    <p className="status-message">
                      The collection is still being prepared.
                    </p>
                  )
                ) : (
                  <motion.div
                    className="quiz"
                    key={step}
                    initial={{ opacity: 0, x: 28 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.55, ease }}
                  >
                    <div className="quiz-progress">
                      <span>{String(step + 1).padStart(2, "0")}</span>

                      <div>
                        <span
                          style={{
                            width: `${((step + 1) / questions.length) * 100}%`,
                          }}
                        />
                      </div>

                      <span>{String(questions.length).padStart(2, "0")}</span>
                    </div>

                    <p className="eyebrow">{question.eyebrow}</p>

                    <h2 id="finder-modal-title">
                      <BlurText text={question.question} delay={80} />
                    </h2>

                    {loading && (
                      <p className="status-message">
                        Preparing the collection…
                      </p>
                    )}

                    <div className="quiz-options">
                      {question.options.map((option, index) => (
                        <motion.button
                          key={option.label}
                          type="button"
                          onClick={() => chooseAnswer(option.value)}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: index * 0.08,
                            duration: 0.5,
                            ease,
                          }}
                          whileHover={{ x: 8 }}
                          whileTap={{ scale: 0.985 }}
                        >
                          <span>
                            <small>{String(index + 1).padStart(2, "0")}</small>
                            {option.label}
                          </span>

                          <ArrowUpRight size={18} />
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </main>
  );
}
