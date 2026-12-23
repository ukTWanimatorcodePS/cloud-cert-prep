/** 公開部署前的必填項目檢查：npm run check:release */
import { REPO_URL } from '../src/config/project.ts';

const problems: string[] = [];
if (!REPO_URL || !/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(REPO_URL))
  problems.push('src/config/project.ts 的 REPO_URL 還沒填，或格式不是 https://github.com/<帳號>/<repo>。沒有它，網站就沒有聯絡與回報管道。');

for (const p of problems) console.error(`未完成  ${p}`);
if (problems.length) process.exit(1);
console.log('公開部署的必填項目都已填寫。');
