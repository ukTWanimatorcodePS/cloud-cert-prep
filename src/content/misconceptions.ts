/**
 * 已知錯誤說法清單（回歸檢查）。
 *
 * 每一項都要附可查證的官方依據；複查時確認的錯誤也加在這裡。
 *
 * 這不是全面的內容審查，也不是語意驗證：只能攔下「已確認過的錯誤」的固定寫法與已測試過的常見改寫，
 * 換句話說的錯誤仍可能漏過。題目的錯誤選項（誘答）本來就是錯誤說法，掃描時不檢查。新增項目時請附上依據。
 */
export interface Misconception {
  id: string;
  pattern: RegExp;
  message: string;
  source: string;
}

export const MISCONCEPTIONS: Misconception[] = [
  {
    id: 'rpo-rto-swapped',
    pattern: /RPO[^。；\n|]{0,12}(最長|最大)?(可容忍)?(的)?(停機|中斷|復原|恢復)時間|RTO[^。；\n|]{0,12}(資料遺失|資料損失)/i,
    message: 'RPO 是可容忍的資料遺失（距離上一個復原點多久）；RTO 是可容忍的服務中斷時間。',
    source: 'https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/business-continuity-plan-bcp.html',
  },
  {
    id: 'security-group-stateless',
    pattern: /(安全群組|security groups?)\s*(\([^)]*\)|（[^）]*）)?\s*(是|屬於|為)\s*(無狀態|stateless)/i,
    message: '安全群組是有狀態的：允許的連線，回應流量會自動放行。',
    source: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html',
  },
  {
    id: 'network-acl-stateful',
    pattern: /(網路\s*ACL|network ACLs?|NACLs?)\s*(\([^)]*\)|（[^）]*）)?\s*(是|屬於|為)\s*(有狀態|stateful)/i,
    message: '網路 ACL 是無狀態的：回應流量要另外設定規則放行。',
    source: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html',
  },
  {
    id: 'guessing-penalty',
    pattern: /(答錯|猜錯)[^。；\n]{0,6}(會|要|將)(倒扣|扣分)/,
    message: 'AIF-C01 與 SAA-C03 答錯不倒扣，未作答以答錯計。',
    source: 'https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html',
  },
  {
    id: 'section-pass-required',
    pattern: /(每個|各)領域[^。；\n]{0,8}(都|皆)(要|須|必須|需要?)[^。；\n]{0,4}及格/,
    message: '兩張證照都只看總分，不要求各領域分別及格。',
    source: 'https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html',
  },
];

/** 命中片段若明確是否定或指出錯誤（例如「誤當成」「不會」「並非」「❌」），視為警告學習者的說明而非錯誤說法 */
// 注意：不可只用「誤」，否則「錯誤」本身就會被當成否定
const NEGATION = /誤當|誤以為|誤認|誤解|不會|不是|並非|不應|不能|❌|而非|不要求|不需/;

export function findMisconceptions(text: string): Misconception[] {
  return MISCONCEPTIONS.filter((m) => {
    const re = new RegExp(m.pattern.source, m.pattern.flags.includes('g') ? m.pattern.flags : m.pattern.flags + 'g');
    for (const hit of text.matchAll(re)) {
      const start = Math.max(0, (hit.index ?? 0) - 6);
      const context = text.slice(start, (hit.index ?? 0) + hit[0].length);
      if (!NEGATION.test(context)) return true;
    }
    return false;
  });
}
