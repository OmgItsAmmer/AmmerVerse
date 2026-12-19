import './HeroSection.css';
import HeroFace from './HeroFace.jsx';
import ParticleText from '../../../../components/particles/ParticleText.jsx';

/**
 * Hero: the name is gathered out of the surrounding stars over ~4s, then holds.
 *
 * The particle canvas fills the whole screen so the dust can arrive from beyond
 * the edges. The portrait animation fills the gap between the two words.
 */
export default function HeroSection() {
    return (
        <section className="hero-section">
            <div className="hero-glow hero-glow--top" aria-hidden="true" />
            <div className="hero-glow hero-glow--bottom" aria-hidden="true" />

            <ParticleText
                text="AMMER SAEED"
                as="h1"
                ariaLabel="Ammer Saeed, full-stack and AI developer"
                fill
                introMs={4000}
                size={150}
                minSize={40}
                maxSize={150}
                fontFamily="'Cormorant Garamond', 'Playfair Display', Georgia, serif"
                fontWeight={700}
                letterSpacing={0.07}
                wordGap={3.3}
                step={4}
                maxPoints={3400}
                brightness={1.7}
                className="hero-wordmark"
                holdVisible
            />

            {/* Portrait sits in the gap between "AMMER" and "SAEED". */}
            <HeroFace />

            <div className="hero-cue" aria-hidden="true">
                <span className="hero-cue__label">use the dock to explore</span>
                <span className="hero-cue__arrow" />
            </div>
        </section>
    );
}
