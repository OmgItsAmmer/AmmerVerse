import { motion } from 'framer-motion';
import Starfield from '../Starfield/Starfield.jsx';
import ParticleText from '../../../../components/particles/ParticleText.jsx';
import ParticleTunnel from '../../../../components/particles/ParticleTunnel.jsx';
import './ContactSection.css';

const fadeUp = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 0.61, 0.36, 1] } },
};

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.08 } },
};

const CHANNELS = [
    {
        label: 'Email',
        value: 'ammersaeed21@gmail.com',
        href: 'mailto:ammersaeed21@gmail.com',
    },
    {
        label: 'GitHub',
        value: 'OmgItsAmmer',
        href: 'https://github.com/OmgItsAmmer',
    },
    {
        label: 'LinkedIn',
        value: 'ammersaeed21',
        href: 'https://linkedin.com/in/ammersaeed21',
    },
];

export default function ContactSection({ onContactClick }) {
    return (
        <section className="contact-section">
            <Starfield variant="scoped" />
            {/* Rushing motes hug the edges; the centre corridor stays clear so the
                copy and channels remain readable. */}
            <ParticleTunnel />
            <div className="contact-glow" aria-hidden="true" />

            <div className="contact-inner">
                <ParticleText
                    text="CONTACT"
                    as="h2"
                    size={78}
                    minSize={34}
                    maxSize={104}
                    fontWeight={700}
                    letterSpacing={0.08}
                    className="contact-particle-title"
                    ariaLabel="Contact"
                />

                <motion.div
                    className="contact-body"
                    variants={stagger}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: '-80px' }}
                >
                    <motion.p className="contact-lede" variants={fadeUp}>
                        Have a project, an opportunity, or an idea in mind?{' '}
                        <em>Let&apos;s talk.</em>
                    </motion.p>

                    <motion.p className="contact-availability" variants={fadeUp}>
                        <span className="contact-availability-dot" aria-hidden="true" />
                        Open to freelance work and full-time roles
                    </motion.p>

                    {/* Channels as a plain labelled list on hairlines rather than
                        buttons in a row: quieter, and it shows the actual address
                        instead of hiding it behind a word. */}
                    <motion.ul className="contact-channels" variants={stagger}>
                        {CHANNELS.map(({ label, value, href }) => (
                            <motion.li
                                key={label}
                                className="contact-channel"
                                variants={fadeUp}
                            >
                                <a
                                    className="contact-channel-link"
                                    href={href}
                                    target={href.startsWith('mailto:') ? undefined : '_blank'}
                                    rel={href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
                                >
                                    <span className="contact-channel-label">{label}</span>
                                    <span className="contact-channel-value">{value}</span>
                                    <span className="contact-channel-arrow" aria-hidden="true">
                                        &rarr;
                                    </span>
                                </a>
                            </motion.li>
                        ))}
                    </motion.ul>

                    <motion.div variants={fadeUp}>
                        <button
                            type="button"
                            className="contact-send"
                            onClick={onContactClick}
                        >
                            Send a message
                        </button>
                    </motion.div>
                </motion.div>
            </div>

            <footer className="site-footer">
                <p>
                    &copy; {new Date().getFullYear()} Ammer Saeed{' '}
                    <span className="footer-sep" aria-hidden="true">
                        &middot;
                    </span>{' '}
                    <span className="footer-brand">AmmerVerse</span>
                </p>
            </footer>
        </section>
    );
}
