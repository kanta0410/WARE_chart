// frontend/lib/api.ts

import { Condition, ConditionCreate, Complaint, ComplaintCreate } from "../types";

const API_BASE_URL = "http://localhost:8000";

export async function createCondition(data: ConditionCreate): Promise<Condition[]> {
  const response = await fetch(`${API_BASE_URL}/conditions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "調子の登録に失敗しました。");
  }

  return response.json();
}

export async function getConditions(): Promise<Condition[]> {
  const response = await fetch(`${API_BASE_URL}/conditions`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("調子データの取得に失敗しました。");
  }

  return response.json();
}

export async function createComplaint(data: ComplaintCreate): Promise<Complaint[]> {
  const response = await fetch(`${API_BASE_URL}/complaints`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "愚痴の登録に失敗しました。");
  }

  return response.json();
}
