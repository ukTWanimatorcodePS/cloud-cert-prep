import { describe, expect, it } from 'vitest';
import { findMisconceptions, MISCONCEPTIONS } from '../../src/content/misconceptions';

const WRONG: [string, string][] = [
  ['RPO 是最長可容忍的停機時間。', 'rpo-rto-swapped'],
  ['RTO 表示可接受的資料遺失量。', 'rpo-rto-swapped'],
  ['安全群組（Security Group）是無狀態的防火牆。', 'security-group-stateless'],
  ['網路 ACL 屬於有狀態的控制。', 'network-acl-stateful'],
  ['答錯會倒扣，所以不確定就不要猜。', 'guessing-penalty'],
  ['每個領域都要及格才能取得證照。', 'section-pass-required'],
];
const RIGHT = [
  'RPO 決定可容忍的資料遺失，RTO 是恢復服務的目標時間。',
  '安全群組是有狀態的，網路 ACL 是無狀態的。',
  '答錯不會倒扣，未作答以答錯計。',
  '只看總分，不要求每個領域都要及格。',
];

describe('已知錯誤說法（回歸檢查）', () => {
  it.each(WRONG)('攔下：%s', (text, id) => expect(findMisconceptions(text).map((m) => m.id)).toContain(id));
  it.each(RIGHT)('不誤攔：%s', (text) => expect(findMisconceptions(text)).toEqual([]));
  it('每一項都附官方來源', () => {
    for (const m of MISCONCEPTIONS) expect(m.source).toMatch(/^https:\/\/docs\.aws\.amazon\.com\//);
  });
});
