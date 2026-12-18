import { OnTabRemovedUnloadWorkspaceTab } from "@/app/presentation/browser-events/tab-event-listeners/on-tab-removed-unload-workspace-tab";
import { OnTabRemovedNotByWindowClosingDeleteFromWorkspace } from "@/app/presentation/browser-events/tab-event-listeners/on-tab-removed-not-by-window-closing-delete-from-workspace";
import type { TabEventListener } from "@repo/shared/domain/models/tab-event-listener";
import { UseCasesDependencyProvider } from "../use-cases-dependency-provider";

export class TabEventListenersDependencyProvider {
  private static onTabActivatedEventListeners: TabEventListener[];
  static getOnTabActivatedEventListeners(): TabEventListener[] {
    if (this.onTabActivatedEventListeners) {
      return this.onTabActivatedEventListeners;
    }

    this.onTabActivatedEventListeners = [
    ];

    return this.onTabActivatedEventListeners;
  }

  private static onCloseTabEventListeners: TabEventListener[];
  static getOnCloseTabEventListeners(): TabEventListener[] {
    if (this.onCloseTabEventListeners) {
      return this.onCloseTabEventListeners;
    }

    this.onCloseTabEventListeners = [
      new OnTabRemovedUnloadWorkspaceTab(UseCasesDependencyProvider.getLoadWorkspaceTabUseCases()),
      new OnTabRemovedNotByWindowClosingDeleteFromWorkspace(UseCasesDependencyProvider.getDeleteWorkspaceTabUseCases()),
    ];

    return this.onCloseTabEventListeners;
  }

  private static onUpdateTabEventListeners: TabEventListener[];
  static getOnUpdateTabEventListeners(): TabEventListener[] {
    if (this.onUpdateTabEventListeners) {
      return this.onUpdateTabEventListeners;
    }

    this.onUpdateTabEventListeners = [
    ];

    return this.onUpdateTabEventListeners;
  }

  private static onCreateTabEventListeners: TabEventListener[];
  static getOnCreateTabEventListeners(): TabEventListener[] {
    if (this.onCreateTabEventListeners) {
      return this.onCreateTabEventListeners;
    }

    this.onCreateTabEventListeners = [
    ];

    return this.onCreateTabEventListeners;
  }
}
