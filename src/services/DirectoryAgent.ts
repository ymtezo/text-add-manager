/**
 * Directory Agent - Auto-detect Dailynotes and Pages directories
 * 
 * Detection Rule:
 * - Scan all subdirectories in root
 * - Count files matching daily note pattern (YYYY-MM-DD.md)
 * - The folder with most daily note files = Dailynotes
 * - Other folders = Pages candidates
 */
import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const DETECTED_CONFIG_KEY = '@detected_directory_config';

// Daily note filename pattern: YYYY-MM-DD.md
const DAILY_NOTE_PATTERN = /^\d{4}-\d{2}-\d{2}\.md$/;

export interface DirectoryConfig {
    rootPath: string;
    dailynotesPath: string;
    pagesPath: string;
    detectedAt: string;
    confidence: number; // 0-100, based on how many daily notes found
}

export interface DirectoryScanResult {
    path: string;
    name: string;
    dailyNoteCount: number;
    totalFileCount: number;
    score: number; // Percentage of daily notes
}

/**
 * Check if a filename matches daily note pattern (YYYY-MM-DD.md)
 */
export function isDailyNoteFilename(filename: string): boolean {
    return DAILY_NOTE_PATTERN.test(filename);
}

/**
 * Scan a directory and count daily note files
 */
async function scanDirectory(dirPath: string): Promise<DirectoryScanResult> {
    try {
        const items = await RNFS.readDir(dirPath);
        const files = items.filter(item => item.isFile() && item.name.endsWith('.md'));

        let dailyNoteCount = 0;
        for (const file of files) {
            if (isDailyNoteFilename(file.name)) {
                dailyNoteCount++;
            }
        }

        const totalFileCount = files.length;
        const score = totalFileCount > 0 ? (dailyNoteCount / totalFileCount) * 100 : 0;

        return {
            path: dirPath,
            name: dirPath.split('/').pop() || '',
            dailyNoteCount,
            totalFileCount,
            score,
        };
    } catch (error) {
        console.error(`Error scanning directory ${dirPath}:`, error);
        return {
            path: dirPath,
            name: dirPath.split('/').pop() || '',
            dailyNoteCount: 0,
            totalFileCount: 0,
            score: 0,
        };
    }
}

/**
 * Auto-detect Dailynotes and Pages directories from a root path
 * 
 * Strategy:
 * 1. Scan all immediate subdirectories
 * 2. Count daily note pattern files in each
 * 3. Directory with highest daily note count = Dailynotes
 * 4. Other directories = Pages candidates
 */
export async function detectDirectories(
    rootPath: string,
): Promise<{
    success: boolean;
    config?: DirectoryConfig;
    scanResults?: DirectoryScanResult[];
    error?: string;
}> {
    try {
        // Check if root exists
        const exists = await RNFS.exists(rootPath);
        if (!exists) {
            return { success: false, error: 'Root path does not exist' };
        }

        // Get all subdirectories
        const items = await RNFS.readDir(rootPath);
        const directories = items.filter(item => item.isDirectory());

        if (directories.length === 0) {
            return { success: false, error: 'No subdirectories found in root' };
        }

        // Scan each directory
        const scanResults: DirectoryScanResult[] = [];
        for (const dir of directories) {
            // Skip hidden directories (like .git)
            if (dir.name.startsWith('.')) {
                continue;
            }
            const result = await scanDirectory(dir.path);
            scanResults.push(result);
        }

        if (scanResults.length === 0) {
            return { success: false, error: 'No valid directories to scan' };
        }

        // Sort by daily note count (descending)
        scanResults.sort((a, b) => b.dailyNoteCount - a.dailyNoteCount);

        // Best match = Dailynotes directory
        const dailyNotesDir = scanResults[0];

        // Find Pages directory (second highest or one with "page" in name)
        let pagesDir: DirectoryScanResult | undefined;

        // First try to find a directory with "page" in the name
        const pageCandidates = scanResults.filter(
            r => r.path !== dailyNotesDir.path &&
                r.name.toLowerCase().includes('page')
        );

        if (pageCandidates.length > 0) {
            pagesDir = pageCandidates[0];
        } else if (scanResults.length > 1) {
            // Otherwise use the directory with least daily notes
            pagesDir = scanResults[scanResults.length - 1];
        }

        // Calculate confidence based on daily note count
        const confidence = Math.min(100, dailyNotesDir.dailyNoteCount * 10);

        const config: DirectoryConfig = {
            rootPath,
            dailynotesPath: dailyNotesDir.path,
            pagesPath: pagesDir?.path || `${rootPath}/Pages`,
            detectedAt: new Date().toISOString(),
            confidence,
        };

        // Save configuration
        await saveDirectoryConfig(config);

        return {
            success: true,
            config,
            scanResults,
        };
    } catch (error: any) {
        console.error('Directory detection failed:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Smart detection with multiple strategies
 */
export async function smartDetectDirectories(
    rootPath: string,
): Promise<DirectoryConfig | null> {
    // Strategy 1: Look for common Obsidian/Logseq patterns
    const commonDailyNames = ['Daily Notes', 'Dailynotes', 'daily', 'journals', 'Journal'];
    const commonPageNames = ['Pages', 'pages', 'notes', 'Notes'];

    try {
        const items = await RNFS.readDir(rootPath);
        const directories = items.filter(item => item.isDirectory() && !item.name.startsWith('.'));

        // Check for known directory names first
        let dailyDir: string | null = null;
        let pagesDir: string | null = null;

        for (const dir of directories) {
            if (commonDailyNames.some(name =>
                dir.name.toLowerCase() === name.toLowerCase()
            )) {
                dailyDir = dir.path;
            }
            if (commonPageNames.some(name =>
                dir.name.toLowerCase() === name.toLowerCase()
            )) {
                pagesDir = dir.path;
            }
        }

        // If found by name, verify with file scan
        if (dailyDir) {
            const scanResult = await scanDirectory(dailyDir);
            if (scanResult.dailyNoteCount > 0) {
                const config: DirectoryConfig = {
                    rootPath,
                    dailynotesPath: dailyDir,
                    pagesPath: pagesDir || `${rootPath}/Pages`,
                    detectedAt: new Date().toISOString(),
                    confidence: Math.min(100, scanResult.dailyNoteCount * 10 + 50), // Bonus for known name
                };
                await saveDirectoryConfig(config);
                return config;
            }
        }

        // Strategy 2: Full scan
        const result = await detectDirectories(rootPath);
        return result.config || null;
    } catch (error) {
        console.error('Smart detection failed:', error);
        return null;
    }
}

/**
 * Save directory configuration
 */
export async function saveDirectoryConfig(config: DirectoryConfig): Promise<void> {
    try {
        await AsyncStorage.setItem(DETECTED_CONFIG_KEY, JSON.stringify(config));
        console.log('Directory config saved:', config);
    } catch (error) {
        console.error('Failed to save directory config:', error);
    }
}

/**
 * Load saved directory configuration
 */
export async function loadDirectoryConfig(): Promise<DirectoryConfig | null> {
    try {
        const saved = await AsyncStorage.getItem(DETECTED_CONFIG_KEY);
        if (saved) {
            return JSON.parse(saved);
        }
        return null;
    } catch (error) {
        console.error('Failed to load directory config:', error);
        return null;
    }
}

/**
 * Clear saved configuration
 */
export async function clearDirectoryConfig(): Promise<void> {
    try {
        await AsyncStorage.removeItem(DETECTED_CONFIG_KEY);
    } catch (error) {
        console.error('Failed to clear directory config:', error);
    }
}

/**
 * Validate that configured directories still exist
 */
export async function validateDirectoryConfig(
    config: DirectoryConfig,
): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = [];

    const rootExists = await RNFS.exists(config.rootPath);
    if (!rootExists) {
        issues.push('Root directory does not exist');
    }

    const dailyExists = await RNFS.exists(config.dailynotesPath);
    if (!dailyExists) {
        issues.push('Dailynotes directory does not exist');
    }

    const pagesExists = await RNFS.exists(config.pagesPath);
    if (!pagesExists) {
        issues.push('Pages directory does not exist (will be created on first use)');
    }

    return {
        valid: issues.filter(i => !i.includes('will be created')).length === 0,
        issues,
    };
}

/**
 * Get or detect directory configuration
 * Returns saved config if valid, otherwise runs detection
 */
export async function getOrDetectConfig(
    rootPath: string,
): Promise<DirectoryConfig | null> {
    // Try to load existing config
    const saved = await loadDirectoryConfig();

    if (saved && saved.rootPath === rootPath) {
        // Validate existing config
        const validation = await validateDirectoryConfig(saved);
        if (validation.valid) {
            return saved;
        }
    }

    // Run smart detection
    return await smartDetectDirectories(rootPath);
}

/**
 * Analyze a directory and return detailed statistics
 */
export async function analyzeDirectory(dirPath: string): Promise<{
    totalFiles: number;
    mdFiles: number;
    dailyNotes: number;
    recentFiles: string[];
    oldestDate: string | null;
    newestDate: string | null;
}> {
    try {
        const items = await RNFS.readDir(dirPath);
        const mdFiles = items.filter(i => i.isFile() && i.name.endsWith('.md'));

        const dailyNotes: string[] = [];
        const dates: Date[] = [];

        for (const file of mdFiles) {
            if (isDailyNoteFilename(file.name)) {
                dailyNotes.push(file.name);
                // Parse date from filename
                const dateStr = file.name.replace('.md', '');
                const [year, month, day] = dateStr.split('-').map(Number);
                dates.push(new Date(year, month - 1, day));
            }
        }

        dates.sort((a, b) => a.getTime() - b.getTime());

        // Get recent files (last 5)
        const recentItems = [...mdFiles].sort((a, b) => {
            const aTime = a.mtime ? new Date(a.mtime).getTime() : 0;
            const bTime = b.mtime ? new Date(b.mtime).getTime() : 0;
            return bTime - aTime;
        });

        return {
            totalFiles: items.filter(i => i.isFile()).length,
            mdFiles: mdFiles.length,
            dailyNotes: dailyNotes.length,
            recentFiles: recentItems.slice(0, 5).map(f => f.name),
            oldestDate: dates.length > 0 ? dates[0].toISOString().split('T')[0] : null,
            newestDate: dates.length > 0 ? dates[dates.length - 1].toISOString().split('T')[0] : null,
        };
    } catch (error) {
        console.error('Directory analysis failed:', error);
        return {
            totalFiles: 0,
            mdFiles: 0,
            dailyNotes: 0,
            recentFiles: [],
            oldestDate: null,
            newestDate: null,
        };
    }
}
