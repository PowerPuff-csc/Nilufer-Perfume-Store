import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import BlurText from "../bits/BlurText";
import Magnet from "../bits/Magnet";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import Silk from "../bits/Silk";
import { sendContactMessage } from "../api/contact";
import { firstValidationMessage } from "../api/errors";
import { ease } from "../lib/motion";
import SeoHead from "../components/SeoHead";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const closeModal = () => setContactOpen(false);

  useEffect(() => {
    if (!contactOpen) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeModal();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [contactOpen]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await sendContactMessage(form);
      setSent(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (err) {
      setError(firstValidationMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="contact contact-page finder finder-page">
      <SeoHead
        title="Contact"
        description="Write to the NİLÜFER atelier in Beirut."
        path="/contact"
      />
      <section className="finder-hero">
        <img
          className="finder-hero-photo"
          src="/images/contact-hero.png"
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
            <ShinyText text="REACH THE ATELIER" />
          </p>

          <h1>
            <BlurText text="Write" />
            <BlurText text="to us." delay={160} />
          </h1>

          <p className="lead">
            Questions, gifting, collaborations or simply a note —
            we would love to hear from you.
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
            onClick={() => {
              setContactOpen(true);
              setSent(false);
              setError("");
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.45, ease }}
            aria-label="Open the contact form"
          >
            <span className="finder-bubble-label">
              <small>Write</small>
              <strong>to us</strong>
            </span>
          </motion.button>
        </Magnet>
      </section>

      {createPortal(
        <AnimatePresence>
          {contactOpen && (
            <motion.div
              className="finder-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
            >
              <motion.div
                className="finder-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="contact-modal-title"
                initial={{ opacity: 0, y: 35, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.45, ease }}
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  type="button"
                  className="finder-modal-close"
                  onClick={closeModal}
                  aria-label="Close contact form"
                >
                  ×
                </button>

                {!sent ? (
                  <>
                    <div className="contact-modal-heading">
                      <p className="eyebrow">GET IN TOUCH</p>
                      <h2 id="contact-modal-title">Contact the atelier.</h2>
                      <p>We would love to hear from you.</p>
                    </div>

                    <form
                      className="contact-modal-form"
                      onSubmit={handleSubmit}
                    >
                      <label>
                        <span>Your name</span>
                        <input
                          required
                          type="text"
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          placeholder="Your name"
                        />
                      </label>

                      <label>
                        <span>Email address</span>
                        <input
                          required
                          type="email"
                          name="email"
                          value={form.email}
                          onChange={handleChange}
                          placeholder="you@example.com"
                        />
                      </label>

                      <label>
                        <span>Phone number</span>
                        <input
                          type="tel"
                          name="phone"
                          value={form.phone}
                          onChange={handleChange}
                          placeholder="+961"
                        />
                      </label>

                      <label>
                        <span>Subject</span>
                        <select
                          name="subject"
                          value={form.subject}
                          onChange={handleChange}
                          required
                        >
                          <option value="" disabled>
                            Select a subject
                          </option>
                          <option>General question</option>
                          <option>Gifting</option>
                          <option>Wholesale</option>
                          <option>Press & collaborations</option>
                        </select>
                      </label>

                      <label>
                        <span>Your message</span>
                        <textarea
                          required
                          name="message"
                          rows="2"
                          value={form.message}
                          onChange={handleChange}
                          placeholder="Tell us what is on your mind..."
                        />
                      </label>

                      {error && <p className="form-error">{error}</p>}

                      <button
                        className="contact-modal-submit"
                        type="submit"
                        disabled={submitting}
                      >
                        <span>
                          {submitting ? "SENDING…" : "SEND MESSAGE"}
                        </span>
                        <ArrowUpRight size={15} />
                      </button>
                    </form>
                  </>
                ) : (
                  <motion.div
                    className="contact-success"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <p className="eyebrow">MESSAGE RECEIVED</p>
                    <h2>Thank you.</h2>
                    <p>
                      Your message has reached the atelier.
                      We will be in touch soon.
                    </p>
                    <button
                      type="button"
                      className="contact-success-link"
                      onClick={() => setSent(false)}
                    >
                      SEND ANOTHER MESSAGE
                    </button>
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
