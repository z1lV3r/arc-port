import { DeleteWorkspaceTabUseCases } from "@/app/use-cases/delete-workspace-tab-use-cases";
import type { TabEventListener } from "@repo/shared/domain/models/tab-event-listener";

export class OnTabRemovedNotByWindowClosingDeleteFromWorkspace implements TabEventListener {
    private readonly deleteWorkspaceTabUseCases: DeleteWorkspaceTabUseCases;

    constructor(deleteWorkspaceTabUseCases: DeleteWorkspaceTabUseCases) {
        this.deleteWorkspaceTabUseCases = deleteWorkspaceTabUseCases;
    }

    name = "on-tab-removed-not-by-window-closing-delete-from-workspace";
    description = t(
        "browser_events.on_tab_removed_not_by_window_closing_delete_from_workspace",
    );
    command = async (tabId: number) => {
        await this.deleteWorkspaceTabUseCases.deleteWorkspaceTab(tabId);
    };
}
