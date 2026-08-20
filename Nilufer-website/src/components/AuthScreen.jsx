import { motion } from "framer-motion";
import BlurText from "../bits/BlurText";
import FadeContent from "../bits/FadeContent";
import GlassSurface from "../bits/GlassSurface";
import Noise from "../bits/Noise";
import ShinyText from "../bits/ShinyText";
import Waves from "../bits/Waves";
import { ease } from "../lib/motion";

export default function AuthScreen({
  eyebrow,
  title,
  lead,
  children,
  footer,
  className = "",
}) {
  return (
    <main className={`auth-screen ${className}`.trim()}>
      <div className="auth-bg" aria-hidden="true">
        <div className="auth-bg-photo" />
        <div className="auth-bg-shade" />
        <Waves
          lineColor="rgba(232, 196, 168, 0.16)"
          backgroundColor="transparent"
          waveSpeedX={0.011}
          waveSpeedY={0.0045}
          waveAmpX={28}
          waveAmpY={14}
          xGap={14}
          yGap={38}
        />
        <Noise patternAlpha={11} patternRefreshInterval={4} />
      </div>

      <motion.div
        className="auth-card-wrap"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.99 }}
        transition={{ duration: 0.7, ease }}
      >
        <GlassSurface
          className="auth-glass"
          width="100%"
          height="auto"
          borderRadius={0}
          brightness={42}
          opacity={0.28}
          blur={6}
          backgroundOpacity={0.04}
          saturation={1.1}
          displace={0.2}
        >
          <section className="auth-card">
            <p className="eyebrow">
              <ShinyText text={eyebrow} />
            </p>

            <h1>
              {title.map((line, index) => (
                <BlurText
                  key={line}
                  text={line}
                  delay={80 + index * 30}
                />
              ))}
            </h1>

            <FadeContent blur duration={0.7} delay={0.12}>
              <p className="lead">{lead}</p>
            </FadeContent>

            {children}
            {footer}
          </section>
        </GlassSurface>
      </motion.div>
    </main>
  );
}
