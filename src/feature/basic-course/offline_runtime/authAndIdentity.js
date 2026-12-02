// ============================================================================
// Student Academic Stage Auto-Inference & Admin Permission Gate
// Infers current academic stage from (now - registeredAt + gradeAtRegistration)
// ============================================================================

const GRADE_PROGRESSION = [
  "初一", "初二", "初三",
  "高一", "高二", "高三",
  "大一", "大二", "大三", "大四",
  "研一", "研二", "研三",
];

/**
 * 根据注册时间与注册时填写的年级/学段，自动推算当前时间的学段身份
 * @param {object|null} user - 主站传入的当前用户对象
 * @param {Date} [nowDate] - 当前日期（默认系统当前时间）
 * @returns {{ mode: 'beginner'|'undergrad', inferredGradeLabel: string, isAdmin: boolean }}
 */
export function inferUserAcademicIdentity(user, nowDate = new Date()) {
  if (!user) {
    return {
      mode: "undergrad",
      inferredGradeLabel: "未登录访客 · 默认本科版",
      isAdmin: false,
    };
  }

  const isAdmin = user.role === "admin" || user.role === "super_admin";

  // 计算跨过的学年数（以每年 9 月 1 日为学年进位基准）
  const academicYearIndex = (d) => d.getFullYear() + (d.getMonth() >= 8 ? 1 : 0);
  let elapsedAcademicYears = 0;
  if (user.registeredAt) {
    const regDate = new Date(user.registeredAt);
    if (!isNaN(regDate.getTime())) {
      elapsedAcademicYears = Math.max(0, academicYearIndex(nowDate) - academicYearIndex(regDate));
    }
  }

  const rawGrade = (user.gradeAtRegistration || "").trim();
  const startIdx = GRADE_PROGRESSION.indexOf(rawGrade);

  if (startIdx !== -1) {
    const currentIdx = Math.min(GRADE_PROGRESSION.length - 1, startIdx + elapsedAcademicYears);
    const currentGrade = GRADE_PROGRESSION[currentIdx];
    // 初一..高三 (idx 0..5) -> 中学版 (beginner)；大一及以上 (idx >= 6) -> 本科版 (undergrad)
    const mode = currentIdx <= 5 ? "beginner" : "undergrad";
    const hint =
      elapsedAcademicYears > 0
        ? `注册填「${rawGrade}」已过${elapsedAcademicYears}学年 → 推算当前「${currentGrade}」`
        : `按学籍「${currentGrade}」自动匹配`;
    return { mode, inferredGradeLabel: hint, isAdmin };
  }

  if (user.educationLevel === "middle" || user.educationLevel === "high") {
    const promotedToCollege = user.educationLevel === "high" && elapsedAcademicYears >= 3;
    return {
      mode: promotedToCollege ? "undergrad" : "beginner",
      inferredGradeLabel: promotedToCollege ? "原高中注册已升入大学 · 匹配本科版" : "按中学学籍自动匹配",
      isAdmin,
    };
  }

  return {
    mode: "undergrad",
    inferredGradeLabel: "按高校学籍匹配本科版",
    isAdmin,
  };
}
