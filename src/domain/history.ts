import type {HistoryState, Project} from './types';

export type HistoryAction =
  | {type:'commit'; project:Project}
  | {type:'replace'; project:Project}
  | {type:'undo'}
  | {type:'redo'}
  | {type:'reset'; project:Project};

const MAX_HISTORY = 80;

export const historyReducer = (state: HistoryState, action: HistoryAction): HistoryState => {
  if (action.type === 'reset') return {past:[],present:action.project,future:[]};
  if (action.type === 'replace') return {...state,present:action.project};
  if (action.type === 'commit') {
    if (JSON.stringify(state.present) === JSON.stringify(action.project)) return state;
    return {past:[...state.past.slice(-(MAX_HISTORY - 1)),state.present],present:action.project,future:[]};
  }
  if (action.type === 'undo') {
    const previous = state.past.at(-1);
    return previous ? {past:state.past.slice(0,-1),present:previous,future:[state.present,...state.future]} : state;
  }
  const next = state.future[0];
  return next ? {past:[...state.past,state.present],present:next,future:state.future.slice(1)} : state;
};

