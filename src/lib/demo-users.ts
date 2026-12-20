import type { User } from "./types";
import { SEED_USERS } from "./seed";

export const SESSION_KEY = "baubl:session";
export const USERS_KEY = "baubl:users";

export function loadUsers(): User[] {
  try {
    const extra = JSON.parse(window.localStorage.getItem(USERS_KEY) ?? "[]") as User[];
    return [...SEED_USERS, ...extra];
  } catch {
    return SEED_USERS;
  }
}

export function demoUser() {
  const id = window.localStorage.getItem(SESSION_KEY);
  return loadUsers().find(user => user.id === id);
}
