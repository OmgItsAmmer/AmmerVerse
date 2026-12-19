/**
 * What falls out of the jelly on the home screen: a few photos and a few
 * plain facts. Order and colours live in data/roles.js (MOMENT_IDS,
 * MOMENT_PIECES). To add a photo: drop a webp in ../assets, import it here,
 * give the moment `photo` and `alt`, and add its id to MOMENT_IDS.
 */
import pfp from '../assets/ammer-portrait.webp';
import rapids from '../assets/rapids-start.webp';
import islamabad from '../assets/islamabad.webp';
import event from '../assets/event.webp';
import offclock from '../assets/offclock.webp';
import gym from '../assets/gym.webp';

export const MOMENTS = {
  islamabad: {
    photo: islamabad,
    alt: 'Ammer meditating cross-legged in the snow at Toli Pir, with mountains and pine trees behind',
    title: 'Based in Islamabad.',
    line: 'The world’s second most beautiful capital. Exhibit A: Toli Pir, one of the best views in Pakistan.',
  },
  rapids: {
    photo: rapids,
    alt: 'Ammer at the Rapids AI office, holding a RapidsAI gift bag with a colleague',
    title: 'Intern → engineer.',
    line: 'Walked into Rapids AI as an intern. Stayed on as a Full Stack AI Engineer. The gift bag was a nice touch.',
    links: [{ href: 'https://www.linkedin.com/company/rapidsai/posts/', label: 'Rapids AI on LinkedIn' }],
  },
  // Jelly #1: my profile picture. Shown bigger than the rest.
  pfp: {
    photo: pfp,
    big: true,
    alt: 'Ammer smiling in round glasses and a cream, green and brown sweater, chin resting on one hand',
    title: 'Hi, I’m Ammer.',
    line: 'Full Stack AI Engineer. I build the model, the API and the button you press. Usually in that order.',
  },
  student: {
    title: 'Still a student.',
    line: 'BS Software Engineering at NUST, Islamabad. Class of 2027.',
  },
  event: {
    photo: event,
    alt: 'Ammer in a maroon three-piece suit at an evening event',
    title: 'Dressed up, for once.',
  },
  founder: {
    title: 'Started DukaanDar.',
    line: 'Learning a lot, mostly by getting things wrong first.',
  },
  'rust-summer': {
    title: 'Summer 2024 was busy.',
    line: 'Rust at BlueDiamondAI, and an ML internship at Murrabi Lab. Two teams that taught me a lot.',
  },
  offclock: {
    photo: offclock,
    alt: 'Ammer sitting in a black polo in front of a red welcome banner',
    title: 'Off the clock.',
  },
  hustle: {
    title: 'The Hustle Hour.',
    line: 'Led a team of 12 at SEECS. They brought founders from Markaz, Vector, Inlights and Search O Pal. The credit is theirs.',
  },
  gym: {
    photo: gym,
    alt: 'Ammer taking a mirror selfie at the gym',
    title: 'Show up, add a little.',
    line: 'Works for the gym. Works for code.',
  },
};
