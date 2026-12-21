import type { BrowserWindowClosingTracker } from "../domain/interfaces/browser-window-closing-tracker";

export class ChromeWindowClosingTracker implements BrowserWindowClosingTracker {
  private readonly closingWindowIds = new Set<number>();

  constructor() {
    chrome.tabs.onRemoved.addListener((_, removeInfo) => {
      if (removeInfo.isWindowClosing) {
        this.closingWindowIds.add(removeInfo.windowId);
      }
    });

    chrome.windows.onRemoved.addListener((windowId) => {
      setTimeout(() => {
        this.closingWindowIds.delete(windowId);
      }, 5000);
    });
  }

  async isWindowClosing(windowId: number): Promise<boolean> {
    if (this.closingWindowIds.has(windowId)) {
      return true;
    }

    try {
      await chrome.windows.get(windowId);
    } catch {
      return true;
    }

    return this.closingWindowIds.has(windowId);
  }
}
