// frontend/types/index.ts

export interface Condition {
  id: string;
  score: number;
  notes: string | null;
  created_at: string;
}

export interface ConditionCreate {
  score: number;
  notes?: string;
}

export interface Complaint {
  id: string;
  content: string;
  condition_id: string;
  created_at: string;
}

export interface ComplaintCreate {
  content: string;
  condition_id: string;
}
