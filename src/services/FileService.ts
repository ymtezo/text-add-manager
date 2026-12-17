/**
 * File Service for managing Daily Notes and Pages
 */
import RNFS from 'react-native-fs';
import { formatDateForFilename } from '@utils/dateUtils';
import {
    parseMarkdown,
    createNewItem,
    appendItemToContent,
    searchInContent,
    OutlineItem,
    ParsedNote,
    parseInputToBlocks,
} from '@utils/markdownParser';

// Default data directory path - will be configured in app settings
let DATA_ROOT = RNFS.DocumentDirectoryPath + '/TextAddManager';

export const DAILYNOTES_DIR = 'Dailynotes';
export const PAGES_DIR = 'Pages';

/**
 * Initialize the data directories
 */
export async function initializeDataDirectories(): Promise<void> {
    const dailyPath = `${DATA_ROOT}/${DAILYNOTES_DIR}`;
    const pagesPath = `${DATA_ROOT}/${PAGES_DIR}`;

    // Create directories if they don't exist
    const rootExists = await RNFS.exists(DATA_ROOT);
    if (!rootExists) {
        await RNFS.mkdir(DATA_ROOT);
    }

    const dailyExists = await RNFS.exists(dailyPath);
    if (!dailyExists) {
        await RNFS.mkdir(dailyPath);
    }

    const pagesExists = await RNFS.exists(pagesPath);
    if (!pagesExists) {
        await RNFS.mkdir(pagesPath);
    }
}

/**
 * Set custom data root path (for Git-connected vaults)
 */
export function setDataRoot(path: string): void {
    DATA_ROOT = path;
}

/**
 * Get data root path
 */
export function getDataRoot(): string {
    return DATA_ROOT;
}

/**
 * Get path to daily note file
 */
export function getDailyNotePath(date: Date): string {
    const filename = formatDateForFilename(date) + '.md';
    return `${DATA_ROOT}/${DAILYNOTES_DIR}/${filename}`;
}

/**
 * Get daily note content
 */
export async function getDailyNote(date: Date): Promise<ParsedNote | null> {
    const path = getDailyNotePath(date);

    try {
        const exists = await RNFS.exists(path);
        if (!exists) {
            return null;
        }

        const content = await RNFS.readFile(path, 'utf8');
        return parseMarkdown(content);
    } catch (error) {
        console.error('Error reading daily note:', error);
        return null;
    }
}

/**
 * Get raw daily note content
 */
export async function getDailyNoteContent(date: Date): Promise<string> {
    const path = getDailyNotePath(date);

    try {
        const exists = await RNFS.exists(path);
        if (!exists) {
            return '';
        }
        return await RNFS.readFile(path, 'utf8');
    } catch (error) {
        console.error('Error reading daily note:', error);
        return '';
    }
}

/**
 * Append item to today's daily note
 */
export async function appendToDaily(
    date: Date,
    content: string,
    indent: number = 0,
): Promise<boolean> {
    try {
        await initializeDataDirectories();

        const path = getDailyNotePath(date);
        const existingContent = await getDailyNoteContent(date);

        // Parse input text into blocks (splitting by prefixes and adding timestamps)
        const newItems = parseInputToBlocks(content, indent);
        
        let newContent = existingContent;
        for (const item of newItems) {
            newContent = appendItemToContent(newContent, item);
        }

        await RNFS.writeFile(path, newContent, 'utf8');
        return true;
    } catch (error) {
        console.error('Error appending to daily note:', error);
        return false;
    }
}

/**
 * Append multiple items to today's daily note
 */
export async function appendMultipleToDaily(
    date: Date,
    items: OutlineItem[],
): Promise<boolean> {
    try {
        await initializeDataDirectories();

        const path = getDailyNotePath(date);
        let existingContent = await getDailyNoteContent(date);

        for (const item of items) {
            existingContent = appendItemToContent(existingContent, item);
        }

        await RNFS.writeFile(path, existingContent, 'utf8');
        return true;
    } catch (error) {
        console.error('Error appending multiple items to daily note:', error);
        return false;
    }
}

/**
 * Append raw text to daily note (for review section)
 */
export async function appendRawToDaily(
    date: Date,
    rawText: string,
): Promise<boolean> {
    try {
        await initializeDataDirectories();

        const path = getDailyNotePath(date);
        const existingContent = await getDailyNoteContent(date);

        const base = existingContent.endsWith('\n') || existingContent === ''
            ? existingContent
            : existingContent + '\n';

        const newContent = base + '\n' + rawText + '\n';

        await RNFS.writeFile(path, newContent, 'utf8');
        return true;
    } catch (error) {
        console.error('Error appending raw text to daily note:', error);
        return false;
    }
}

/**
 * Search all notes for query
 */
export async function searchNotes(query: string): Promise<{
    file: string;
    items: OutlineItem[];
}[]> {
    const results: { file: string; items: OutlineItem[] }[] = [];

    try {
        const dailyPath = `${DATA_ROOT}/${DAILYNOTES_DIR}`;
        const files = await RNFS.readDir(dailyPath);

        for (const file of files) {
            if (file.isFile() && file.name.endsWith('.md')) {
                const content = await RNFS.readFile(file.path, 'utf8');
                const matchingItems = searchInContent(content, query);

                if (matchingItems.length > 0) {
                    results.push({
                        file: file.name.replace('.md', ''),
                        items: matchingItems,
                    });
                }
            }
        }
    } catch (error) {
        console.error('Error searching notes:', error);
    }

    return results;
}

/**
 * List all daily notes
 */
export async function listDailyNotes(): Promise<string[]> {
    try {
        const dailyPath = `${DATA_ROOT}/${DAILYNOTES_DIR}`;
        const exists = await RNFS.exists(dailyPath);
        if (!exists) {
            return [];
        }

        const files = await RNFS.readDir(dailyPath);
        return files
            .filter(f => f.isFile() && f.name.endsWith('.md'))
            .map(f => f.name.replace('.md', ''))
            .sort()
            .reverse(); // Most recent first
    } catch (error) {
        console.error('Error listing daily notes:', error);
        return [];
    }
}
