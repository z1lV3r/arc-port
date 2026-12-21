import { DeleteWorkspaceTabGroupUseCases } from "@/app/use-cases/delete-workspace-tab-group-use-cases";
import type { TabGroupEventListener } from "@repo/shared/domain/models/tab-group-event-listener";

export class OnTabGroupRemovedNotByWindowClosingDeleteFromWorkspace implements TabGroupEventListener {
    private readonly deleteWorkspaceTabGroupUseCases: DeleteWorkspaceTabGroupUseCases;

    constructor(deleteWorkspaceTabGroupUseCases: DeleteWorkspaceTabGroupUseCases) {
        this.deleteWorkspaceTabGroupUseCases = deleteWorkspaceTabGroupUseCases;
    }

    name = "on-tab-group-removed-not-by-window-closing-delete-from-workspace";
    description = t(
        "browser_events.on_tab_group_removed_not_by_window_closing_delete_from_workspace",
    );
    command = async (tabGroupId: number, windowId?: number) => {
        await this.deleteWorkspaceTabGroupUseCases.deleteWorkspaceTabGroup(tabGroupId, windowId);
    };
}
