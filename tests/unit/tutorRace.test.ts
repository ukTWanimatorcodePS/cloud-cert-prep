/** 交叉稽核 B1 的競態回歸測試：移植自 Codex 的 docs/audit-8892cb5-race.test.ts（複查 8892cb5）。 */
import {it,expect,vi} from 'vitest';
import {createElement} from 'react';
import {MemoryRouter} from 'react-router';
import {render,fireEvent,act,cleanup} from '@testing-library/react';
import {questionsFor} from '../../src/content';
const state=vi.hoisted(()=>({teach:vi.fn(),record:vi.fn()}));
vi.mock('../../src/app/AppContext',()=>({useApp:()=>({exam:'aif'})}));
vi.mock('../../src/ai/reteach',async(load)=>({...(await load<typeof import('../../src/ai/reteach')>()),reteach:state.teach}));
// v1.1.0：補強題的選項順序改由 repo.nextOptionOrder 產生，假模組一併提供
vi.mock('../../src/data/repo',()=>({recordTutorAttempt:state.record,logTutor:vi.fn(async()=>{}),nextOptionOrder:vi.fn(async()=>undefined)}));
import {TutorPanel} from '../../src/components/TutorPanel';
it.each(['簡單解釋','再出一題'])('B1 old submission must not grade new reinforcement after %s',async(tab)=>{
 const [q,a,b]=questionsFor({task:'F11'}).filter(x=>x.type==='single-choice');let calls=0;let finish:(r:{correct:boolean})=>void=()=>{};
 state.teach.mockImplementation(async()=>({sections:[],reinforcementQuestionId:++calls===1?a.id:b.id}));
 state.record.mockImplementation(()=>new Promise(resolve=>{finish=resolve;}));
 const view=render(createElement(MemoryRouter,null,createElement(TutorPanel,{q,selected:[]})));
 try{
  fireEvent.click(view.getByText('重新教我這個觀念'));await view.findByText(a.stem);
  fireEvent.click(view.getByTestId('tutor-reinforcement').querySelector('label')!);fireEvent.click(view.getByTestId('tutor-submit'));
  fireEvent.click(view.getByRole('tab',{name:tab}));await view.findByText(b.stem);
  await act(async()=>{finish({correct:false});});
  expect(view.queryByText('補強題答錯。')).toBeNull();
 }finally{cleanup();}
});
it('補強題是複選時，選滿指定個數才能提交',async()=>{
 const pool=questionsFor({task:'F11'});const q=pool[0];const multi=pool.find(x=>x.options.length===5)!;
 state.teach.mockImplementation(async()=>({sections:[],reinforcementQuestionId:multi.id}));
 state.record.mockImplementation(async()=>({correct:true}));
 const view=render(createElement(MemoryRouter,null,createElement(TutorPanel,{q,selected:[]})));
 try{
  fireEvent.click(view.getByText('重新教我這個觀念'));await view.findByText(multi.stem);
  const boxes=view.getAllByRole('checkbox');expect(boxes).toHaveLength(5);
  const send=view.getByTestId('tutor-submit') as HTMLButtonElement;
  fireEvent.click(boxes[0]);expect(send.disabled).toBe(true);
  fireEvent.click(boxes[1]);expect(send.disabled).toBe(false);
  fireEvent.click(boxes[2]);expect(send.disabled).toBe(true);expect(view.getByTestId('pick-count').textContent).toContain('選太多');
  fireEvent.click(boxes[2]);await act(async()=>{fireEvent.click(send);});
  expect(state.record.mock.lastCall![0].selected).toHaveLength(2);
 }finally{cleanup();}
});
