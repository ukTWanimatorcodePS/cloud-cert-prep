import type { Exam } from '../content/schema';

/**
 * 考試規則的說明文字。題數、時間、及格分數一律讀 curriculum.json 的 rules，不在程式裡寫死；
 * AWS 更新考試指南時，整合者改 curriculum.json 即可。
 */

/** 本站自己的算法，不是 AWS 的規定 */
export const MULTI_SCORING_NOTE = '複選題要全部選對才算答對。這是本站的算法，官方考試指南沒有說明複選題是否部分給分。';

export const UNOFFICIAL_NOTE = '題目為本站自編，難度與正式考試不一定相同，結果不能用來預測正式成績。';

export function scaledScoreNote({ rules }: Pick<Exam, 'rules'>): string {
  return `正式考試的成績是 ${rules.scaledScoreMin}～${rules.scaledScoreMax.toLocaleString('en-US')} 的量尺分數，${rules.passingScaledScore} 分及格。官方考試指南沒有提供換算方式，所以本站只顯示答對率與各領域表現，不換算成量尺分數。`;
}

export function unscoredNote({ rules }: Pick<Exam, 'rules'>): string {
  return `正式考試 ${rules.totalQuestions} 題中有 ${rules.unscoredQuestions} 題不計分，考試時不會標示是哪幾題。本站模擬考的每一題都算進答對率。`;
}
