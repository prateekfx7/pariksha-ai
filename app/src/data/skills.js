export const skills = [
  "Survey Design",
  "GIS & Spatial Analysis",
  "Data Science & Analytics",
  "AI & Machine Learning",
  "Statistical Methods",
  "Data Governance"
];

// Target level per role. These are this app's working targets, not official MoSPI norms.
export const requiredLevels = {
  "Deputy Director General": { "Survey Design": 95, "GIS & Spatial Analysis": 85, "Data Science & Analytics": 90, "AI & Machine Learning": 80, "Statistical Methods": 95, "Data Governance": 95 },
  "Director": { "Survey Design": 90, "GIS & Spatial Analysis": 75, "Data Science & Analytics": 85, "AI & Machine Learning": 70, "Statistical Methods": 95, "Data Governance": 90 },
  "Joint Director": { "Survey Design": 85, "GIS & Spatial Analysis": 72, "Data Science & Analytics": 80, "AI & Machine Learning": 65, "Statistical Methods": 90, "Data Governance": 85 },
  "Deputy Director": { "Survey Design": 80, "GIS & Spatial Analysis": 70, "Data Science & Analytics": 75, "AI & Machine Learning": 60, "Statistical Methods": 85, "Data Governance": 80 },
  "Assistant Director": { "Survey Design": 75, "GIS & Spatial Analysis": 65, "Data Science & Analytics": 70, "AI & Machine Learning": 55, "Statistical Methods": 80, "Data Governance": 72 },
  "Senior Statistical Officer": { "Survey Design": 70, "GIS & Spatial Analysis": 60, "Data Science & Analytics": 65, "AI & Machine Learning": 50, "Statistical Methods": 75, "Data Governance": 65 },
  "Junior Statistical Officer": { "Survey Design": 55, "GIS & Spatial Analysis": 45, "Data Science & Analytics": 50, "AI & Machine Learning": 35, "Statistical Methods": 60, "Data Governance": 50 },
  "Statistical Officer": { "Survey Design": 65, "GIS & Spatial Analysis": 55, "Data Science & Analytics": 60, "AI & Machine Learning": 45, "Statistical Methods": 70, "Data Governance": 60 },
  "Statistical Investigator": { "Survey Design": 50, "GIS & Spatial Analysis": 40, "Data Science & Analytics": 45, "AI & Machine Learning": 30, "Statistical Methods": 55, "Data Governance": 45 },
};

export const departments = [
  "Census Operations",
  "National Sample Survey",
  "Economic Statistics",
  "Agricultural Statistics",
  "Industrial Statistics",
  "Social Statistics",
  "Health Statistics",
  "Price Statistics",
  "Trade Statistics",
  "Labour Statistics"
];

export function calculateGaps(levels, role) {
  const required = requiredLevels[role] || requiredLevels['Statistical Officer'];
  const list = skills.map((skill) => {
    const current = levels[skill] || 0;
    const target = required[skill];
    return { skill, current, target, gap: Math.max(0, target - current) };
  }).sort((a, b) => b.gap - a.gap);
  const readiness = Math.round(list.reduce((sum, g) => sum + Math.min(1, g.current / g.target), 0) / list.length * 100);
  return { list, readiness };
}
