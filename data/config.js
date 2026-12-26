/* 考试蓝图与基础配置 —— 数据来自用户提供的《题库抽题策略》截图 */
window.XG_CONFIG = {
  version: "1.0.0",
  title: "习近平新时代中国特色社会主义思想概论",
  subtitle: "智能模拟考试与章节研习",
  storageKey: "xigai-exam-studio-v1",
  paper: {
    name: "课程模拟考试",
    totalScore: 100,
    totalQuestions: 65,
    types: [
      { id: "single", name: "单项选择题", short: "单选", count: 25, perScore: 2, score: 50, rule: "每题只有一个正确选项。" },
      { id: "multi", name: "多项选择题", short: "多选", count: 5, perScore: 3, score: 15, rule: "每题有两个或两个以上正确选项；多选、少选、错选均不得分。" },
      { id: "judge", name: "判断题", short: "判断", count: 35, perScore: 1, score: 35, rule: "判断表述是否正确，选“正确”或“错误”。" }
    ]
  },
  // weight 为考试权重（%）；s/m/j 为该章抽取的单选、多选、判断数量
  blueprint: [
    { id: "intro", label: "导论", alias: "截图称“绪论”", title: "习近平新时代中国特色社会主义思想是完整的科学体系", weight: 3, s: 1, m: 0, j: 1 },
    { id: "ch1", label: "第一章", title: "新时代坚持和发展中国特色社会主义", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch2", label: "第二章", title: "以中国式现代化全面推进中华民族伟大复兴", weight: 7, s: 2, m: 1, j: 2 },
    { id: "ch3", label: "第三章", title: "坚持党的全面领导", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch4", label: "第四章", title: "坚持以人民为中心", weight: 7, s: 2, m: 1, j: 2 },
    { id: "ch5", label: "第五章", title: "全面深化改革开放", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch6", label: "第六章", title: "推动高质量发展", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch7", label: "第七章", title: "社会主义现代化建设的教育、科技、人才战略", weight: 7, s: 2, m: 1, j: 2 },
    { id: "ch8", label: "第八章", title: "发展全过程人民民主", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch9", label: "第九章", title: "全面依法治国", weight: 7, s: 2, m: 1, j: 2 },
    { id: "ch10", label: "第十章", title: "建设社会主义文化强国", weight: 6, s: 2, m: 0, j: 2 },
    { id: "ch11", label: "第十一章", title: "以保障和改善民生为重点加强社会建设", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch12", label: "第十二章", title: "建设社会主义生态文明", weight: 7, s: 2, m: 1, j: 2 },
    { id: "ch13", label: "第十三章", title: "维护和塑造国家安全", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch14", label: "第十四章", title: "建设巩固国防和强大人民军队", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch15", label: "第十五章", title: "坚持“一国两制”和推进祖国完全统一", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch16", label: "第十六章", title: "中国特色大国外交和推动构建人类命运共同体", weight: 5, s: 1, m: 0, j: 2 },
    { id: "ch17", label: "第十七章", title: "全面从严治党", weight: 6, s: 2, m: 0, j: 2 }
  ]
};
