import { formatDateForFilename } from '@utils/dateUtils';
import {
    parseMarkdown,
    createNewItem,
    appendItemToContent,
    searchInContent,
    OutlineItem,
    ParsedNote,
} from '@utils/markdownParser';

let DATA_ROOT = 'web_local_storage';

export const DAILYNOTES_DIR = 'Dailynotes';
export const PAGES_DIR = 'Pages';

export async function initializeDataDirectories(): Promise<void> {
    // No-op on web
}

export function setDataRoot(path: string): void {
    DATA_ROOT = path;
}

export function getDataRoot(): string {
    return DATA_ROOT;
}

export function getDailyNotePath(date: Date): string {
    const filename = formatDateForFilename(date) + '.md';
    return `${DATA_ROOT}/${DAILYNOTES_DIR}/${filename}`;
}

export async function getDailyNote(date: Date): Promise<ParsedNote | null> {
    const content = await getDailyNoteContent(date);
    if (!content) {
        return null;
    }
    return parseMarkdown(content);
}

export async function getDailyNoteContent(date: Date): Promise<string> {
    const path = getDailyNotePath(date);
    return localStorage.getItem(path) || '';
}

export async function appendToDaily(
    date: Date,
    content: string,
    indent: number = 0,
): Promise<boolean> {
    try {
        const path = getDailyNotePath(date);
        const existingContent = await getDailyNoteContent(date);

        const newItem = createNewItem(content, indent);
        const newContent = appendItemToContent(existingContent, newItem);

        localStorage.setItem(path, newContent);
        // Dispatch custom event to notify components that storage changed
        window.dispatchEvent(new Event('storage'));
        return true;
    } catch (error) {
        console.error('Error appending to daily note:', error);
        return false;
    }
}

export async function appendMultipleToDaily(
    date: Date,
    items: OutlineItem[],
): Promise<boolean> {
    try {
        const path = getDailyNotePath(date);
        let existingContent = await getDailyNoteContent(date);

        for (const item of items) {
            existingContent = appendItemToContent(existingContent, item);
        }

        localStorage.setItem(path, existingContent);
        window.dispatchEvent(new Event('storage'));
        return true;
    } catch (error) {
        console.error('Error appending multiple items to daily note:', error);
        return false;
    }
}

export async function appendRawToDaily(
    date: Date,
    rawText: string,
): Promise<boolean> {
    try {
        const path = getDailyNotePath(date);
        const existingContent = await getDailyNoteContent(date);

        const base = existingContent.endsWith('\n') || existingContent === ''
            ? existingContent
            : existingContent + '\n';

        const newContent = base + '\n' + rawText + '\n';

        localStorage.setItem(path, newContent);
        window.dispatchEvent(new Event('storage'));
        return true;
    } catch (error) {
        console.error('Error appending raw text to daily note:', error);
        return false;
    }
}

export async function searchNotes(query: string): Promise<{
    file: string;
    items: OutlineItem[];
}[]> {
    const results: { file: string; items: OutlineItem[] }[] = [];

    try {
        const keys = Object.keys(localStorage);
        for (const key of keys) {
            if (key.startsWith(`${DATA_ROOT}/${DAILYNOTES_DIR}/`) && key.endsWith('.md')) {
                const content = localStorage.getItem(key) || '';
                const matchingItems = searchInContent(content, query);

                if (matchingItems.length > 0) {
                    const filename = key.substring(key.lastIndexOf('/') + 1);
                    results.push({
                        file: filename.replace('.md', ''),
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

export async function listDailyNotes(): Promise<string[]> {
    try {
        const keys = Object.keys(localStorage);
        const notes = keys
            .filter(key => key.startsWith(`${DATA_ROOT}/${DAILYNOTES_DIR}/`) && key.endsWith('.md'))
            .map(key => {
                const filename = key.substring(key.lastIndexOf('/') + 1);
                return filename.replace('.md', '');
            })
            .sort()
            .reverse();
        return notes;
    } catch (error) {
        console.error('Error listing daily notes:', error);
        return [];
    }
}
