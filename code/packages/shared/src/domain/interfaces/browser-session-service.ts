import type { Session } from "../models/session";

export interface BrowserSessionService {
  getRecentlyClosed(): Promise<Session[]>;
}