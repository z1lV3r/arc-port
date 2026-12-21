import type { BrowserTabsService } from "@repo/shared/domain/interfaces/browser-tabs-service";
import { Tab } from "@repo/shared/domain/models/tab";
import type { WorkspaceTabGroupRepository } from "../domain/interfaces/workspace-tab-group-repository";
import type { WorkspaceTabGroupSessionRepository } from "../domain/interfaces/workspace-tab-group-session-repository";
import type { WorkspaceTabRepository } from "../domain/interfaces/workspace-tab-repository";
import type { WorkspaceTabSessionRepository } from "../domain/interfaces/workspace-tab-session-repository";
import type { WorkspaceWindowRepository } from "../domain/interfaces/workspace-window-repository";
import type { WorkspaceWindowSessionRepository } from "../domain/interfaces/workspace-window-session-repository";
import { WorkspaceTab } from "../domain/models/workspace-tab";
import { WorkspaceTabGroup } from "../domain/models/workspace-tab-group";
import type { LoadWorkspaceTabGroupUseCases } from "./load-workspace-tab-group-use-cases";
import { enqueueWorkspaceMutation } from "./workspace-mutation-queue";

export class DeleteWorkspaceTabGroupUseCases {
    private workspaceTabGroupRepository: WorkspaceTabGroupRepository;
    private workspaceTabGroupSessionRepository: WorkspaceTabGroupSessionRepository;
    private workspaceTabRepository: WorkspaceTabRepository;
    private workspaceTabSessionRepository: WorkspaceTabSessionRepository;
    private workspaceWindowRepository: WorkspaceWindowRepository;
    private workspaceWindowSessionRepository: WorkspaceWindowSessionRepository;
    private browserTabsService: BrowserTabsService;
    private loadWorkspaceTabGroupUseCases: LoadWorkspaceTabGroupUseCases;

    constructor(
        workspaceTabGroupRepository: WorkspaceTabGroupRepository,
        workspaceTabGroupSessionRepository: WorkspaceTabGroupSessionRepository,
        workspaceTabRepository: WorkspaceTabRepository,
        workspaceTabSessionRepository: WorkspaceTabSessionRepository,
        workspaceWindowRepository: WorkspaceWindowRepository,
        workspaceWindowSessionRepository: WorkspaceWindowSessionRepository,
        browserTabsService: BrowserTabsService,
        loadWorkspaceTabGroupUseCases: LoadWorkspaceTabGroupUseCases,
    ) {
        this.workspaceTabGroupRepository = workspaceTabGroupRepository;
        this.workspaceTabGroupSessionRepository = workspaceTabGroupSessionRepository;
        this.workspaceTabRepository = workspaceTabRepository;
        this.workspaceTabSessionRepository = workspaceTabSessionRepository;
        this.workspaceWindowRepository = workspaceWindowRepository;
        this.workspaceWindowSessionRepository = workspaceWindowSessionRepository;
        this.browserTabsService = browserTabsService;
        this.loadWorkspaceTabGroupUseCases = loadWorkspaceTabGroupUseCases;
    }

    async deleteWorkspaceTabGroup(tabGroupId: number, windowId?: number): Promise<void> {
        await enqueueWorkspaceMutation(async () => {
            const workspaceTabGroupId =
                await this.workspaceTabGroupSessionRepository.getBySessionTabGroupId(tabGroupId);
            if (!workspaceTabGroupId) {
                return;
            }

            let workspaceTabGroup: WorkspaceTabGroup;
            try {
                workspaceTabGroup = await this.workspaceTabGroupRepository.get(workspaceTabGroupId);
            } catch {
                return;
            }

            let fallbackWorkspaceId: string | undefined;
            const workspaceTabs = await this.workspaceTabRepository.list();
            const affectedTabIds = new Set<string>();
            for (const tab of workspaceTabs) {
                if (tab.tabGroupId === workspaceTabGroupId) {
                    affectedTabIds.add(tab.id);
                    tab.tabGroupId = undefined;
                    await this.workspaceTabRepository.save(tab);
                }
            }

            if (affectedTabIds.size > 0) {
                const workspaceWindows = await this.workspaceWindowRepository.list();
                for (const workspaceWindow of workspaceWindows) {
                    if (workspaceWindow.workspaceTabOrder.some((id) => affectedTabIds.has(id))) {
                        fallbackWorkspaceId = workspaceWindow.id;
                        break;
                    }
                }
            }

            await this.workspaceTabGroupRepository.delete(workspaceTabGroupId);

            if (workspaceTabGroup.type === "ws") {
                const workspaceId =
                    (windowId !== undefined
                        ? await this.workspaceWindowSessionRepository.getByWindowId(windowId)
                        : undefined) ?? fallbackWorkspaceId;

                if (!workspaceId) {
                    return;
                }

                await this.recreateDefaultWorkspaceTabGroup(
                    workspaceId,
                    workspaceTabGroup.title,
                    workspaceTabGroup.color,
                    windowId,
                );
            }
        });
    }

    private async recreateDefaultWorkspaceTabGroup(
        workspaceId: string,
        title: string,
        color: string,
        windowId?: number,
    ): Promise<void> {
        const workspaceWindow = await this.workspaceWindowRepository.get(workspaceId);

        let insertIndex = workspaceWindow.workspaceTabOrder.length;
        for (let i = 0; i < workspaceWindow.workspaceTabOrder.length; i++) {
            const tab = await this.workspaceTabRepository.get(workspaceWindow.workspaceTabOrder[i]);
            if (tab.type !== "ws" && tab.type !== "pin") {
                insertIndex = i;
                break;
            }
        }

        const newTabGroupId = generateId();
        await this.workspaceTabGroupRepository.save(
            new WorkspaceTabGroup(newTabGroupId, title, color, "ws"),
        );

        const emptyTabId = generateId();
        await this.workspaceTabRepository.save(
            new WorkspaceTab(emptyTabId, "", "std", undefined, newTabGroupId),
        );

        workspaceWindow.workspaceTabOrder.splice(insertIndex, 0, emptyTabId);
        await this.workspaceWindowRepository.save(workspaceWindow);

        const targetWindowId =
            windowId ?? (await this.workspaceWindowSessionRepository.get(workspaceId));

        if (targetWindowId !== undefined) {
            const createdTab = await this.browserTabsService.createTab(
                new Tab(
                    "",
                    undefined,
                    insertIndex,
                    undefined,
                    false,
                    undefined,
                    undefined,
                    targetWindowId,
                ),
            );

            if (createdTab.id) {
                await this.workspaceTabSessionRepository.save(
                    emptyTabId,
                    parseInt(createdTab.id),
                );
                await this.loadWorkspaceTabGroupUseCases.loadWorkspaceTabGroup(
                    targetWindowId,
                    [createdTab.id],
                    newTabGroupId,
                );
            }
        }
    }
}
