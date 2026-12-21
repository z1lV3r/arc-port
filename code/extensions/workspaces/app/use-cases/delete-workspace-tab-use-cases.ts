import type { WorkspaceTabRepository } from "../domain/interfaces/workspace-tab-repository";
import type { WorkspaceTabSessionRepository } from "../domain/interfaces/workspace-tab-session-repository";
import type { WorkspaceWindowRepository } from "../domain/interfaces/workspace-window-repository";
import { enqueueWorkspaceMutation } from "./workspace-mutation-queue";

export class DeleteWorkspaceTabUseCases {
    private workspaceTabRepository: WorkspaceTabRepository;
    private workspaceTabSessionRepository: WorkspaceTabSessionRepository;
    private workspaceWindowRepository: WorkspaceWindowRepository;

    constructor(
        workspaceTabRepository: WorkspaceTabRepository,
        workspaceTabSessionRepository: WorkspaceTabSessionRepository,
        workspaceWindowRepository: WorkspaceWindowRepository,
    ) {
        this.workspaceTabRepository = workspaceTabRepository;
        this.workspaceTabSessionRepository = workspaceTabSessionRepository;
        this.workspaceWindowRepository = workspaceWindowRepository;
    }

    async deleteWorkspaceTab(tabId: number): Promise<void> {
        await enqueueWorkspaceMutation(async () => {
            const workspaceTabId = await this.workspaceTabSessionRepository.getBySessionTabId(tabId);
            if (!workspaceTabId) {
                return;
            }

            await this.workspaceTabRepository.delete(workspaceTabId);

            const workspaceWindows = await this.workspaceWindowRepository.list();
            for (const workspaceWindow of workspaceWindows) {
                if (workspaceWindow.workspaceTabOrder.includes(workspaceTabId)) {
                    workspaceWindow.workspaceTabOrder = workspaceWindow.workspaceTabOrder.filter(
                        (id) => id !== workspaceTabId,
                    );
                    await this.workspaceWindowRepository.save(workspaceWindow);
                    break;
                }
            }
        });
    }
}
