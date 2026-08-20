import { lazy, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import {
  requestCustomFragrance,
  saveCompositionLocally,
} from "../api/customFragrances";
import Particles from "../magic/Particles";
import AtelierIntro from "../components/scent/AtelierIntro";
import ChoiceBoard from "../components/scent/ChoiceBoard";
import CompositionProgress from "../components/scent/CompositionProgress";
import CompositionStep from "../components/scent/CompositionStep";
import NoteSelector from "../components/scent/NoteSelector";
import ScentResult from "../components/scent/ScentResult";
import BottleLoader from "../components/three/BottleLoader";
import {
  accentTones,
  baseNotes,
  heartNotes,
  intensities,
  labelTones,
  liquidTones,
  moods,
  occasions,
  recipients,
  topNotes,
} from "../data/fragranceNotes";
import { fragranceFamilies } from "../data/scentArchive";
import usePrefersReducedMotion from "../hooks/usePrefersReducedMotion";
import SeoHead from "../components/SeoHead";
import {
  bottleVisual,
  emptyDraft,
  parseDraftParams,
  serializeDraft,
} from "../lib/composition";
import { firstValidationMessage } from "../api/errors";

const BottleCanvas = lazy(() => import("../components/three/BottleCanvas"));

const LAST_COMPOSE_STEP = 10;

export default function CreateYourScent() {
  const reduced = usePrefersReducedMotion();
  const [params, setParams] = useSearchParams();
  const parsed = useMemo(() => parseDraftParams(params), []);
  const [draft, setDraft] = useState(parsed.draft);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("");
  const visual = bottleVisual(draft);
  const inspiredBy = parsed.reference
    ? `${parsed.reference.house} ${parsed.reference.name}`
    : "";

  const patch = (partial) => setDraft((current) => ({ ...current, ...partial }));
  const next = () => setStep((current) => Math.min(current + 1, 11));
  const back = () => setStep((current) => Math.max(current - 1, 0));

  const begin = () => setStep(parsed.started ? 3 : 1);

  const restart = () => {
    setDraft(emptyDraft());
    setStep(0);
    setStatus("");
    setParams({});
  };

  const persistQuery = () => {
    setParams(serializeDraft(draft));
  };

  const requestPerfume = async () => {
    setStatus("Sending your request to the atelier…");
    persistQuery();
    try {
      await requestCustomFragrance({
        name: draft.name,
        recipient: draft.recipient,
        moods: draft.moods,
        families: draft.family ? [draft.family] : [],
        topNotes: draft.topNotes,
        heartNotes: draft.heartNotes,
        baseNotes: draft.baseNotes,
        intensity: draft.intensity,
        occasions: draft.occasions,
        memory: draft.memory,
        bottleOptions: {
          liquidTone: draft.liquidTone,
          labelTone: draft.labelTone,
          accentTone: draft.accentTone,
        },
      });
      setStatus("The atelier has received your composition request.");
    } catch (error) {
      saveCompositionLocally(draft);
      setStatus(
        firstValidationMessage(error) ||
          "The atelier could not be reached. Your composition is saved on this device, not on our servers.",
      );
    }
  };

  const saveLocal = () => {
    saveCompositionLocally(draft);
    persistQuery();
    setStatus("Saved on this device. It has not been sent to the atelier.");
  };

  const share = async () => {
    const url = `${window.location.origin}/create-your-scent?${serializeDraft(draft)}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("A link to this composition is on your clipboard.");
    } catch {
      setStatus(url);
    }
  };

  const familyChoices = fragranceFamilies.map((family) => ({
    id: family.id,
    label: family.name,
    description: family.description,
  }));

  return (
    <main
      className={`atelier-page ${step === 11 ? "is-reveal" : ""}`}
      style={{ "--atelier-glow": visual.atmosphere }}
    >
      <SeoHead
        title="Create your scent"
        description="Compose a custom NİLÜFER fragrance and bottle with the atelier."
        path="/create-your-scent"
      />
      <div className="atelier-glow" aria-hidden="true" />

      <section className="atelier-stage">
        <div className="atelier-bottle">
          {step === 11 && (
            <Particles
              quantity={36}
              color="#f3debf"
              size={0.8}
              staticity={64}
              ease={72}
              vy={-0.05}
            />
          )}
          <Suspense fallback={<BottleLoader />}>
            <BottleCanvas
              visual={visual}
              phase={step === 11 ? "reveal" : "compose"}
              reduced={reduced}
            />
          </Suspense>
        </div>

        <div className="atelier-panel">
          <AnimatePresence mode="wait">
            {step === 0 ? (
              <AtelierIntro
                key="intro"
                onBegin={begin}
                inspiredBy={inspiredBy}
              />
            ) : (
              <div key="flow" className="atelier-flow">
                {step < 11 && <CompositionProgress step={step} />}

                {step < 11 && (
                  <CompositionStep stepKey={step}>
                    {step === 1 && (
                      <>
                        <p className="eyebrow">01 · The wearer</p>
                        <h2>Who is it for?</h2>
                        <ChoiceBoard
                          items={recipients}
                          value={draft.recipient}
                          onChange={(recipient) => patch({ recipient })}
                        />
                      </>
                    )}

                    {step === 2 && (
                      <>
                        <p className="eyebrow">02 · Atmosphere</p>
                        <h2>What should it feel like?</h2>
                        <p className="lead">Choose up to three moods.</p>
                        <ChoiceBoard
                          items={moods}
                          value={draft.moods}
                          onChange={(nextMoods) => patch({ moods: nextMoods })}
                          multiple
                          max={3}
                        />
                      </>
                    )}

                    {step === 3 && (
                      <>
                        <p className="eyebrow">03 · Family</p>
                        <h2>Which fragrance family?</h2>
                        <ChoiceBoard
                          items={familyChoices}
                          value={draft.family}
                          onChange={(family) => patch({ family })}
                        />
                      </>
                    )}

                    {step === 4 && (
                      <>
                        <p className="eyebrow">04 · Top</p>
                        <h2>The opening.</h2>
                        <p className="lead">Select one to three top notes.</p>
                        <NoteSelector
                          notes={topNotes}
                          selected={draft.topNotes}
                          onChange={(nextNotes) => patch({ topNotes: nextNotes })}
                        />
                      </>
                    )}

                    {step === 5 && (
                      <>
                        <p className="eyebrow">05 · Heart</p>
                        <h2>The character.</h2>
                        <p className="lead">Select one to three heart notes.</p>
                        <NoteSelector
                          notes={heartNotes}
                          selected={draft.heartNotes}
                          onChange={(nextNotes) => patch({ heartNotes: nextNotes })}
                        />
                      </>
                    )}

                    {step === 6 && (
                      <>
                        <p className="eyebrow">06 · Base</p>
                        <h2>What remains.</h2>
                        <p className="lead">Select one to three base notes.</p>
                        <NoteSelector
                          notes={baseNotes}
                          selected={draft.baseNotes}
                          onChange={(nextNotes) => patch({ baseNotes: nextNotes })}
                        />
                      </>
                    )}

                    {step === 7 && (
                      <>
                        <p className="eyebrow">07 · Presence</p>
                        <h2>How close should it stay?</h2>
                        <div className="intensity-scale" role="radiogroup" aria-label="Intensity">
                          {intensities.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className={draft.intensity === item.id ? "is-active" : ""}
                              onClick={() => patch({ intensity: item.id })}
                              aria-pressed={draft.intensity === item.id}
                            >
                              <strong>{item.label}</strong>
                              <span>{item.description}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {step === 8 && (
                      <>
                        <p className="eyebrow">08 · Occasion</p>
                        <h2>When will you wear it?</h2>
                        <ChoiceBoard
                          items={occasions}
                          value={draft.occasions}
                          onChange={(nextOccasions) => patch({ occasions: nextOccasions })}
                          multiple
                          max={4}
                        />
                      </>
                    )}

                    {step === 9 && (
                      <>
                        <p className="eyebrow">09 · Memory</p>
                        <h2>Give your fragrance a memory.</h2>
                        <label className="atelier-memory">
                          <span>Optional</span>
                          <textarea
                            rows="5"
                            value={draft.memory}
                            onChange={(event) => patch({ memory: event.target.value })}
                            placeholder="White flowers at sunset, warm air, clean linen and the sea in the distance..."
                          />
                        </label>
                      </>
                    )}

                    {step === 10 && (
                      <>
                        <p className="eyebrow">10 · Make it yours</p>
                        <h2>Name your fragrance.</h2>
                        <div className="bottle-config">
                          <fieldset>
                            <legend>Liquid tone</legend>
                            {liquidTones.map((tone) => (
                              <button
                                key={tone.id}
                                type="button"
                                className={draft.liquidTone === tone.id ? "is-active" : ""}
                                onClick={() => patch({ liquidTone: tone.id })}
                                style={{ "--swatch": tone.color }}
                              >
                                {tone.label}
                              </button>
                            ))}
                          </fieldset>
                          <fieldset>
                            <legend>Label tone</legend>
                            {labelTones.map((tone) => (
                              <button
                                key={tone.id}
                                type="button"
                                className={draft.labelTone === tone.id ? "is-active" : ""}
                                onClick={() => patch({ labelTone: tone.id })}
                              >
                                {tone.label}
                              </button>
                            ))}
                          </fieldset>
                          <fieldset>
                            <legend>Accent</legend>
                            {accentTones.map((tone) => (
                              <button
                                key={tone.id}
                                type="button"
                                className={draft.accentTone === tone.id ? "is-active" : ""}
                                onClick={() => patch({ accentTone: tone.id })}
                                style={{ "--swatch": tone.color }}
                              >
                                {tone.label}
                              </button>
                            ))}
                          </fieldset>
                          <label className="atelier-name">
                            <span>Fragrance name</span>
                            <input
                              type="text"
                              value={draft.name}
                              onChange={(event) => patch({ name: event.target.value })}
                              placeholder="e.g. After the Garden"
                            />
                          </label>
                        </div>
                      </>
                    )}
                  </CompositionStep>
                )}

                {step === 11 && (
                  <ScentResult
                    draft={draft}
                    revealed
                    onBack={back}
                    onRequest={requestPerfume}
                    onSave={saveLocal}
                    onShare={share}
                    onRestart={restart}
                    status={status}
                  />
                )}

                {step > 0 && step < 11 && (
                  <div className="atelier-nav">
                    <button
                      type="button"
                      className="atelier-btn atelier-btn-ghost"
                      onClick={back}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="atelier-btn"
                      onClick={next}
                      disabled={
                        (step === 1 && !draft.recipient) ||
                        (step === 3 && !draft.family) ||
                        (step === 4 && !draft.topNotes.length) ||
                        (step === 5 && !draft.heartNotes.length) ||
                        (step === 6 && !draft.baseNotes.length)
                      }
                    >
                      {step === LAST_COMPOSE_STEP ? "Reveal" : "Continue"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
