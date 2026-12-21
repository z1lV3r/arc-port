import type { BrowserWindowClosingTracker } from "@repo/shared/domain/interfaces/browser-window-closing-tracker";
import type { ListenersStore } from "@repo/shared/domain/models/listeners-store";
import type { TabGroupEventListener } from "@repo/shared/domain/models/tab-group-event-listener";

import type { BrowserTabGroupsEventService } from "../domain/interfaces/browser-tab-groups-event-service";

export default class ChromeTabGroupsEventService implements BrowserTabGroupsEventService {
  private readonly windowClosingTracker: BrowserWindowClosingTracker;

  constructor(windowClosingTracker: BrowserWindowClosingTracker) {
    this.windowClosingTracker = windowClosingTracker;
  }

  async registerOnTabGroupChangedEventListeners(listenersStore: ListenersStore) {
    chrome.tabGroups.onUpdated.addListener(async (tabGroup) => {
      for (const [_, tabGroupsEventListener] of listenersStore.getAllListeners()) {
        await tabGroupsEventListener.command(tabGroup.id.toString());
      }
    });
  }

  async registerOnTabGroupCreatedEventListeners(listenersStore: ListenersStore) {
    chrome.tabGroups.onCreated.addListener(async (tabGroup) => {
      for (const [_, tabGroupsEventListener] of listenersStore.getAllListeners()) {
        await tabGroupsEventListener.command(tabGroup.id.toString());
      }
    });
  }

  async registerOnTabGroupMovedEventListeners(listenersStore: ListenersStore) {
    chrome.tabGroups.onMoved.addListener(async (tabGroup) => {
      for (const [_, tabGroupsEventListener] of listenersStore.getAllListeners()) {
        await tabGroupsEventListener.command(tabGroup.id.toString());
      }
    });
  }

  async registerOnTabGroupRemovedEventListeners(listenersStore: ListenersStore) {
    const onTabGroupRemovedEventListeners: TabGroupEventListener[] = [];
    const onTabGroupRemovedByWindowClosingEventListeners: TabGroupEventListener[] = [];
    const onTabGroupRemovedNotByWindowClosingEventListeners: TabGroupEventListener[] = [];

    for (const [name, tabGroupsEventListener] of listenersStore.getAllListeners()) {
      if (name.startsWith("on-tab-group-removed-by-window-closing")) {
        onTabGroupRemovedByWindowClosingEventListeners.push(tabGroupsEventListener);
      } else if (name.startsWith("on-tab-group-removed-not-by-window-closing")) {
        onTabGroupRemovedNotByWindowClosingEventListeners.push(tabGroupsEventListener);
      } else {
        onTabGroupRemovedEventListeners.push(tabGroupsEventListener);
      }
    }

    chrome.tabGroups.onRemoved.addListener(async (tabGroup) => {
      const isWindowClosing = await this.windowClosingTracker.isWindowClosing(
        tabGroup.windowId,
      );

      if (isWindowClosing) {
        for (const tabGroupsEventListener of onTabGroupRemovedByWindowClosingEventListeners) {
          await tabGroupsEventListener.command(tabGroup.id.toString(), tabGroup.windowId);
        }
      }
      if (!isWindowClosing) {
        for (const tabGroupsEventListener of onTabGroupRemovedNotByWindowClosingEventListeners) {
          await tabGroupsEventListener.command(tabGroup.id.toString(), tabGroup.windowId);
        }
      }
      for (const tabGroupsEventListener of onTabGroupRemovedEventListeners) {
        await tabGroupsEventListener.command(tabGroup.id.toString(), tabGroup.windowId);
      }
    });
  }
}
