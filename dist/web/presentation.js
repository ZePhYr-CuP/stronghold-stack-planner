// Changes here affect presentation only; the deployment and scoring model stays independent.
const Presentation = (() => {
 const collator = new Intl.Collator('zh-Hans-CN', { sensitivity: 'base' });

 function sortOperators(operators, mode) {
  const copy = operators.slice();
  if (mode === 'name') return copy.sort((a,b) => collator.compare(a.name,b.name));
  if (mode === 'job') return copy.sort((a,b) => collator.compare(a.job,b.job) || collator.compare(a.name,b.name));
  return copy;
 }

 // Count records, not layers: each settlement phase retains its own scope.
 function contributionCounts(details) {
  return details.reduce((counts,row) => {
   const phase = counts[row.scope] ??= {records:0, positive:0};
   phase.records += row.contributions.length;
   phase.positive += row.contributions.filter(c => c.hi > 0).length;
   return counts;
  }, {});
 }

 function validateName(raw) {
  const name = raw.trim();
  if (!name) return { name, errors:['名称不能为空，可清空后沿用未命名方案。'] };
  const errors = [];
  if ([...name].length > 24) errors.push('名称最多 24 个字符。');
  if (!/^[\p{Script=Han}A-Za-z0-9][\p{Script=Han}A-Za-z0-9 _·-]*$/u.test(name)) {
   errors.push('请用中文、英文字母或数字开头；其余可用空格、下划线、短横线和间隔号。');
  }
  return { name, errors };
 }

 function PlanPreview(plan,operators) {
  this.plan = plan;
  this.operators = operators;
 }
 PlanPreview.prototype.getSummary = function () {
  const entries = Object.entries(this.plan);
  const directions = [0,0,0,0];
  const cells = new Set();
  for (const [,placement] of entries) {
   cells.add(placement.x+','+placement.y);
   directions[placement.dir]++;
  }
  return { count:entries.length, cells:cells.size, directions,
   names:entries.map(([id]) => this.operators[id].name) };
 };

 return { sortOperators, contributionCounts, validateName, PlanPreview };
})();
if (typeof module !== 'undefined') module.exports = Presentation;
