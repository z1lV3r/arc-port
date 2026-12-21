let queue: Promise<void> = Promise.resolve();

export function enqueueWorkspaceMutation<T>(operation: () => Promise<T>): Promise<T> {
    const next = queue.then(operation, operation);
    queue = next.then(
        () => undefined,
        () => undefined,
    );
    return next;
}
