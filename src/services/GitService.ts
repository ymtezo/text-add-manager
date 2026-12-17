/**
 * Git Service for version control integration
 * 
 * Features:
 * - Clone repository (初回登録時)
 * - Pull with conflict resolution (両方適用)
 * - Commit & Push (即時実行)
 */
import git from 'isomorphic-git';
import http from 'isomorphic-git/http/web';
import RNFS from 'react-native-fs';
import { getDataRoot } from './FileService';

export interface GitConfig {
    repoUrl: string;
    username: string;
    token: string; // Personal Access Token
    authorName: string;
    authorEmail: string;
}

export interface GitStatus {
    isRepo: boolean;
    currentBranch: string | null;
    hasChanges: boolean;
    lastSync: Date | null;
}

// Storage key for git config
const GIT_CONFIG_KEY = 'git_config';

// File system adapter for isomorphic-git
const fs = {
    promises: {
        readFile: async (path: string) => {
            return await RNFS.readFile(path, 'utf8');
        },
        writeFile: async (path: string, data: string | Uint8Array) => {
            const content = typeof data === 'string' ? data : Buffer.from(data).toString('utf8');
            await RNFS.writeFile(path, content, 'utf8');
        },
        unlink: async (path: string) => {
            await RNFS.unlink(path);
        },
        readdir: async (path: string) => {
            const items = await RNFS.readDir(path);
            return items.map(item => item.name);
        },
        mkdir: async (path: string) => {
            await RNFS.mkdir(path);
        },
        rmdir: async (path: string) => {
            await RNFS.unlink(path);
        },
        stat: async (path: string) => {
            const stat = await RNFS.stat(path);
            return {
                isFile: () => stat.isFile(),
                isDirectory: () => stat.isDirectory(),
                isSymbolicLink: () => false,
                size: Number(stat.size) || 0,
                mtimeMs: new Date(stat.mtime).getTime(),
            };
        },
        lstat: async (path: string) => {
            const stat = await RNFS.stat(path);
            return {
                isFile: () => stat.isFile(),
                isDirectory: () => stat.isDirectory(),
                isSymbolicLink: () => false,
                size: Number(stat.size) || 0,
                mtimeMs: new Date(stat.mtime).getTime(),
            };
        },
        readlink: async () => {
            throw new Error('readlink not supported');
        },
        symlink: async () => {
            throw new Error('symlink not supported');
        },
        chmod: async () => {
            // No-op on mobile
        },
    },
};

/**
 * Initialize/clone a git repository
 */
export async function cloneRepository(
    config: GitConfig,
): Promise<{ success: boolean; error?: string }> {
    const dir = getDataRoot();

    try {
        // Check if already a git repo
        const gitDir = `${dir}/.git`;
        const exists = await RNFS.exists(gitDir);

        if (exists) {
            return { success: true }; // Already initialized
        }

        // Clone the repository
        await git.clone({
            fs,
            http,
            dir,
            url: config.repoUrl,
            singleBranch: true,
            depth: 10, // Shallow clone for faster initial sync
            onAuth: () => ({
                username: config.username,
                password: config.token,
            }),
        });

        console.log('Repository cloned successfully');
        return { success: true };
    } catch (error: any) {
        console.error('Clone failed:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Initialize a new git repository (if no remote exists)
 */
export async function initRepository(): Promise<boolean> {
    const dir = getDataRoot();

    try {
        await git.init({ fs, dir, defaultBranch: 'main' });
        console.log('Git repository initialized');
        return true;
    } catch (error) {
        console.error('Init failed:', error);
        return false;
    }
}

/**
 * Ensure we are on a safe sync branch (android-sync) to avoid directly messing with main
 */
export async function ensureSafeBranch(): Promise<void> {
    const dir = getDataRoot();
    try {
        const currentBranch = await git.currentBranch({ fs, dir }) || 'main';
        const safeBranch = 'android-sync';

        if (currentBranch !== safeBranch) {
            // Check if safeBranch exists
            const branches = await git.listBranches({ fs, dir });
            if (!branches.includes(safeBranch)) {
                console.log(`Creating safe branch '${safeBranch}' from '${currentBranch}'...`);
                await git.branch({ fs, dir, ref: safeBranch });
            }
            console.log(`Checking out '${safeBranch}'...`);
            await git.checkout({ fs, dir, ref: safeBranch });
        }
    } catch (error) {
        console.error('Failed to ensure safe branch:', error);
        // Continue anyway, but this might be risky
    }
}

/**
 * Pull changes from remote with conflict resolution
 * Strategy: Keep both versions when conflicts occur
 */
export async function pullWithMerge(
    config: GitConfig,
): Promise<{ success: boolean; conflicts?: string[]; error?: string }> {
    const dir = getDataRoot();

    try {
        // Fetch latest changes
        await git.fetch({
            fs,
            http,
            dir,
            singleBranch: true,
            onAuth: () => ({
                username: config.username,
                password: config.token,
            }),
        });

        // Ensure we are on the safe branch before merging
        await ensureSafeBranch();

        // Get current and remote refs
        const currentBranch = await git.currentBranch({ fs, dir }) || 'android-sync';

        // Try to merge
        try {
            await git.merge({
                fs,
                dir,
                ours: currentBranch,
                theirs: `origin/${currentBranch}`,
                author: {
                    name: config.authorName,
                    email: config.authorEmail,
                },
            });

            return { success: true };
        } catch (mergeError: any) {
            // Handle merge conflicts by keeping both versions
            if (mergeError.code === 'MergeConflictError') {
                const conflicts = await resolveConflictsKeepBoth(dir, currentBranch, config);
                return { success: true, conflicts };
            }
            throw mergeError;
        }
    } catch (error: any) {
        console.error('Pull failed:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Resolve conflicts by keeping both local and remote versions
 */
async function resolveConflictsKeepBoth(
    dir: string,
    branch: string,
    config: GitConfig,
): Promise<string[]> {
    const conflicts: string[] = [];

    try {
        // Get list of conflicted files
        const status = await git.statusMatrix({ fs, dir });

        for (const [filepath, head, workdir, stage] of status) {
            // Conflict detection: different states
            if (head !== workdir || head !== stage) {
                conflicts.push(filepath);

                // Read both versions
                const localPath = `${dir}/${filepath}`;
                let localContent = '';
                let remoteContent = '';

                try {
                    localContent = await RNFS.readFile(localPath, 'utf8');
                } catch {
                    localContent = '';
                }

                try {
                    // Get remote version
                    const remoteBlob = await git.readBlob({
                        fs,
                        dir,
                        oid: await git.resolveRef({ fs, dir, ref: `origin/${branch}` }),
                        filepath,
                    });
                    remoteContent = Buffer.from(remoteBlob.blob).toString('utf8');
                } catch {
                    remoteContent = '';
                }

                // Merge: Keep both with separator
                const timestamp = new Date().toISOString();
                const mergedContent =
                    `${localContent}\n\n` +
                    `<!-- ===== MERGED FROM REMOTE (${timestamp}) ===== -->\n\n` +
                    `${remoteContent}`;

                await RNFS.writeFile(localPath, mergedContent, 'utf8');

                // Stage the resolved file
                await git.add({ fs, dir, filepath });
            }
        }

        // Create merge commit if there were conflicts
        if (conflicts.length > 0) {
            await git.commit({
                fs,
                dir,
                message: `Merge: resolved ${conflicts.length} conflict(s) by keeping both versions`,
                author: {
                    name: config.authorName,
                    email: config.authorEmail,
                },
            });
        }
    } catch (error) {
        console.error('Conflict resolution failed:', error);
    }

    return conflicts;
}

/**
 * Stage all changes, commit, and push immediately
 */
export async function commitAndPush(
    config: GitConfig,
    message?: string,
): Promise<{ success: boolean; error?: string }> {
    const dir = getDataRoot();

    try {
        // First, pull to ensure we have latest (this will also switch to safe branch)
        const pullResult = await pullWithMerge(config);
        if (!pullResult.success) {
            console.warn('Pull failed, continuing with push anyway:', pullResult.error);
        }

        // Just in case, ensure safe branch again
        await ensureSafeBranch();

        // Stage all changes
        const status = await git.statusMatrix({ fs, dir });

        for (const [filepath, head, workdir, stage] of status) {
            // If file changed or is new
            if (head !== workdir || stage !== workdir) {
                if (await fileExists(`${dir}/${filepath}`)) {
                    await git.add({ fs, dir, filepath });
                } else {
                    await git.remove({ fs, dir, filepath });
                }
            }
        }

        // Check if there are changes to commit
        const statusAfterAdd = await git.statusMatrix({ fs, dir });
        const hasChanges = statusAfterAdd.some(
            ([, head, workdir, stage]) => head !== stage || workdir !== stage
        );

        if (!hasChanges) {
            console.log('No changes to commit');
            return { success: true };
        }

        // Commit
        const commitMessage = message || `Auto-sync: ${new Date().toISOString()}`;
        await git.commit({
            fs,
            dir,
            message: commitMessage,
            author: {
                name: config.authorName,
                email: config.authorEmail,
            },
        });

        // Push
        await git.push({
            fs,
            http,
            dir,
            onAuth: () => ({
                username: config.username,
                password: config.token,
            }),
        });

        console.log('Changes committed and pushed successfully');
        return { success: true };
    } catch (error: any) {
        console.error('Commit/push failed:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Get current git status
 */
export async function getGitStatus(): Promise<GitStatus> {
    const dir = getDataRoot();

    try {
        const gitDir = `${dir}/.git`;
        const isRepo = await RNFS.exists(gitDir);

        if (!isRepo) {
            return {
                isRepo: false,
                currentBranch: null,
                hasChanges: false,
                lastSync: null,
            };
        }

        const currentBranch = await git.currentBranch({ fs, dir });

        // Check for changes
        const status = await git.statusMatrix({ fs, dir });
        const hasChanges = status.some(
            ([, head, workdir, stage]) => head !== workdir || head !== stage
        );

        // Get last commit date
        const log = await git.log({ fs, dir, depth: 1 });
        const lastSync = log.length > 0
            ? new Date(log[0].commit.author.timestamp * 1000)
            : null;

        return {
            isRepo: true,
            currentBranch: currentBranch || 'main',
            hasChanges,
            lastSync,
        };
    } catch (error) {
        console.error('Status check failed:', error);
        return {
            isRepo: false,
            currentBranch: null,
            hasChanges: false,
            lastSync: null,
        };
    }
}

/**
 * Helper: Check if file exists
 */
async function fileExists(path: string): Promise<boolean> {
    try {
        await RNFS.stat(path);
        return true;
    } catch {
        return false;
    }
}

/**
 * Auto-sync: Pull, then commit and push if there are changes
 * Call this after any file modification
 */
export async function autoSync(
    config: GitConfig,
): Promise<{ success: boolean; message: string }> {
    try {
        const status = await getGitStatus();

        if (!status.isRepo) {
            return { success: false, message: 'Not a git repository' };
        }

        // Pull first
        const pullResult = await pullWithMerge(config);

        // Then commit and push
        const pushResult = await commitAndPush(config);

        if (pushResult.success) {
            const conflictMsg = pullResult.conflicts?.length
                ? ` (${pullResult.conflicts.length} conflicts resolved)`
                : '';
            return { success: true, message: `Synced${conflictMsg}` };
        } else {
            return { success: false, message: pushResult.error || 'Push failed' };
        }
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}
