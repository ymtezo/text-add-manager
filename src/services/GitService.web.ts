export interface GitConfig {
    repoUrl: string;
    username: string;
    token: string;
    authorName: string;
    authorEmail: string;
}

export interface GitStatus {
    isRepo: boolean;
    currentBranch: string | null;
    hasChanges: boolean;
    lastSync: Date | null;
}

export async function cloneRepository(
    config: GitConfig,
): Promise<{ success: boolean; error?: string }> {
    console.log('Mock Git: Clone repository', config);
    localStorage.setItem('git_is_repo', 'true');
    localStorage.setItem('git_repo_url', config.repoUrl);
    return { success: true };
}

export async function initRepository(): Promise<boolean> {
    console.log('Mock Git: Init repository');
    localStorage.setItem('git_is_repo', 'true');
    return true;
}

export async function pullWithMerge(
    config: GitConfig,
): Promise<{ success: boolean; conflicts?: string[]; error?: string }> {
    console.log('Mock Git: Pull with merge', config);
    return { success: true };
}

export async function commitAndPush(
    config: GitConfig,
    message?: string,
): Promise<{ success: boolean; error?: string }> {
    console.log('Mock Git: Commit and push', message);
    localStorage.setItem('git_last_sync', new Date().toISOString());
    return { success: true };
}

export async function getGitStatus(): Promise<GitStatus> {
    const isRepo = localStorage.getItem('git_is_repo') === 'true';
    const lastSyncStr = localStorage.getItem('git_last_sync');
    const lastSync = lastSyncStr ? new Date(lastSyncStr) : null;

    return {
        isRepo,
        currentBranch: isRepo ? 'main' : null,
        hasChanges: false,
        lastSync,
    };
}

export async function autoSync(
    config: GitConfig,
): Promise<{ success: boolean; message: string }> {
    console.log('Mock Git: Auto sync');
    localStorage.setItem('git_last_sync', new Date().toISOString());
    return { success: true, message: 'Synced (Mocked)' };
}
