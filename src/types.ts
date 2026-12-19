export interface SessionUser {
  id: string;
  phone: string;
  name: string;
  employeeNo: string;
  department: string;
  isAdmin: boolean;
}

export interface Stage {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  badge: string;
  bgColor: string;
  textColor: string;
  sortOrder: number;
}

export interface Article {
  id: string;
  stageId: string;
  title: string;
  summary: string;
  content: string;
  tags: string;
  isHot: number;
  readMinutes: number;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  role: string;
  department: string;
  phone: string;
  wecom: string;
  scope: string;
  color: string;
}

export interface ChecklistItem {
  id: string;
  phase: string;
  title: string;
  tip: string;
  articleId: string;
  sortOrder: number;
}

export interface QuestionRecord {
  id: string;
  userPhone: string;
  userName: string;
  category: string;
  question: string;
  status: 'pending' | 'answered';
  reply: string;
  createdAt: string;
  repliedAt: string;
}

export interface BootstrapPayload {
  stages: Stage[];
  articles: Article[];
  contacts: Contact[];
  checklist: ChecklistItem[];
  completedChecklistIds: string[];
  myQuestions: QuestionRecord[];
}

export interface CitedArticle {
  id: string;
  stageId: string;
  title: string;
  summary: string;
  stageTitle: string;
  bgColor: string;
}
