export interface BrowserWindowClosingTracker {
  isWindowClosing(windowId: number): Promise<boolean>;
}
