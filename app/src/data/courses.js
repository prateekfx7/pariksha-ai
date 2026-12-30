import list from './courses.json';

// Which skill a course builds. iGOT does not tag its courses with our six skills, so a person picks these.
const SKILL_BY_COURSE = {
  do_1136364937253437441916: 'Data Science & Analytics', // Microsoft Excel for Beginners
  do_1143570598469713921396: 'Data Science & Analytics', // The Hunt for Benami Property
  do_1144583000458608641115: 'Data Science & Analytics', // PARAM Shavak
  do_113922002581708800184: 'Statistical Methods', // Six Sigma Fundamentals
  do_1142019979548753921305: 'Statistical Methods', // Energy demand forecasting
  do_113923174474121216195: 'AI & Machine Learning', // Google Bard and ChatGPT
  do_114715927584055296111: 'AI & Machine Learning', // Elephant tracking
  do_1141999845030133761185: 'AI & Machine Learning', // ASTR
  do_1147186489902776321526: 'AI & Machine Learning', // Intify
  do_11458561018401587211046: 'Survey Design', // Extreme Poverty Identification Process
  do_1142005387372052481206: 'GIS & Spatial Analysis', // Digitalization of Land Information
  do_1142020481816084481286: 'GIS & Spatial Analysis', // Land Resource Inventory
  do_1142020065397473281309: 'GIS & Spatial Analysis', // Vehicle tracking
  do_1138142586907115521102: 'Data Governance', // Digital safety essentials
  do_1146698169495552001272: 'Data Governance', // Blockchain-based land records
  do_1144624647188807681250: 'Data Governance', // The EPFO case
  do_1147243102051123201104: 'Data Governance', // QR codes in MGNREGA
  do_1143959552195543041116: 'Data Governance', // DigiYatra
};

export const coursesFetchedOn = list.fetchedOn;
export const courses = list.courses.map((c) => ({
  ...c,
  skill: SKILL_BY_COURSE[c.id] || null,
  url: `https://portal.igotkarmayogi.gov.in/public/toc/${c.id}/overview`,
}));

export const formatMinutes = (m) => {
  if (!m) return null;
  const h = Math.floor(m / 60);
  return [h && `${h} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ');
};
