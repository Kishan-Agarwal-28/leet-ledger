// ─── Shared types across popup, content, and background ──────────────────────

export interface Problem {
  number: string;
  title:  string;
  url:    string;
}

export interface SavedProblem {
  rowIndex:   number;
  number:     string;
  title:      string;
  url:        string;
  dateAdded:  string;
  dateSolved: string;
  status:     'Unsolved' | 'Solved' | 'Removed';
}

// ─── Message bus ─────────────────────────────────────────────────────────────

export type MessageAction =
  | 'init'
  | 'bookmark'
  | 'markSolved'
  | 'removeProblem'
  | 'listProblems'
  | 'checkProblem';

export interface Message {
  action:      MessageAction;
  sheetId?:    string;
  problem?:    Problem;
  problemUrl?: string;
}

export interface MessageResponse<T = unknown> {
  success: boolean;
  data?:   T;
  error?:  string;
}