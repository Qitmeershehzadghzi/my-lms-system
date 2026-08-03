// Computes percentage and a letter grade from marks/maxMarks — used to enrich
// result rows with `percentage` and `grade` fields the frontend expects.
const gradeFromPercentage = (pct) => {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
};

const enrichResult = (result, exam) => {
  const obj = result.toJSON ? result.toJSON() : result;
  const percentage = obj.maxMarks > 0 ? Math.round((obj.marks / obj.maxMarks) * 100) : 0;
  return {
    ...obj,
    examName: exam?.name,
    examTerm: exam?.term,
    percentage,
    grade: gradeFromPercentage(percentage),
  };
};

// Builds a ranked merit list from a set of result rows for one exam/class
const buildMeritList = (resultsByStudent) => {
  // resultsByStudent: [{ studentId, studentName, totalMarks, totalMaxMarks }]
  const ranked = resultsByStudent
    .map((r) => ({ ...r, percentage: r.totalMaxMarks > 0 ? Math.round((r.totalMarks / r.totalMaxMarks) * 100) : 0 }))
    .sort((a, b) => b.percentage - a.percentage)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  return ranked;
};

module.exports = { gradeFromPercentage, enrichResult, buildMeritList };
