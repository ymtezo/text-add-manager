/**
 * Markdown Parser for Outliner Format
 * 
 * インデント認識ルール:
 * - タブ = 3スペース
 * - 行頭が "- " "* " "+ " + 複数スペース → インデントとみなす
 */
import { formatTime } from './dateUtils';

export interface OutlineItem {
    id: string;
    content: string;
    indent: number;
    bulletType: '-' | '*' | '+';
    rawLine: string;
}

export interface ParsedNote {
    items: OutlineItem[];
    rawContent: string;
}

const INDENT_SPACES = 3;

/**
 * Calculate indent level from leading whitespace
 */
function calculateIndent(line: string): number {
    // Replace tabs with 3 spaces
    const normalized = line.replace(/\t/g, '   ');
    const match = normalized.match(/^(\s*)/);
    if (!match) return 0;
    return Math.floor(match[1].length / INDENT_SPACES);
}

/**
 * Extract bullet type from line
 */
function getBulletType(line: string): '-' | '*' | '+' | null {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('- ')) return '-';
    if (trimmed.startsWith('* ')) return '*';
    if (trimmed.startsWith('+ ')) return '+';
    return null;
}

/**
 * Extract content after bullet
 */
function extractContent(line: string): string {
    const trimmed = line.trimStart();
    // Remove bullet and following space
    return trimmed.replace(/^[-*+]\s+/, '');
}

/**
 * Generate unique ID for outline item
 */
function generateId(): string {
    return `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Parse markdown content into outline items
 */
export function parseMarkdown(content: string): ParsedNote {
    const lines = content.split('\n');
    const items: OutlineItem[] = [];

    for (const line of lines) {
        // Skip empty lines and headings
        if (!line.trim() || line.trimStart().startsWith('#')) {
            continue;
        }

        const bulletType = getBulletType(line);
        if (!bulletType) {
            // Not an outline item, skip
            continue;
        }

        items.push({
            id: generateId(),
            content: extractContent(line),
            indent: calculateIndent(line),
            bulletType,
            rawLine: line,
        });
    }

    return {
        items,
        rawContent: content,
    };
}

/**
 * Convert outline item to markdown line
 */
export function itemToMarkdown(item: OutlineItem): string {
    const indent = '   '.repeat(item.indent);
    return `${indent}${item.bulletType} ${item.content}`;
}

/**
 * Add new item at specific indent level
 */
export function createNewItem(
    content: string,
    indent: number = 0,
    bulletType: '-' | '*' | '+' = '-',
): OutlineItem {
    return {
        id: generateId(),
        content,
        indent,
        bulletType,
        rawLine: itemToMarkdown({ id: '', content, indent, bulletType, rawLine: '' }),
    };
}

/**
 * Append item to markdown content
 */
export function appendItemToContent(
    existingContent: string,
    newItem: OutlineItem,
): string {
    const newLine = itemToMarkdown(newItem);
    if (!existingContent.trim()) {
        return newLine + '\n';
    }
    // Ensure there's a newline before appending
    const base = existingContent.endsWith('\n')
        ? existingContent
        : existingContent + '\n';
    return base + newLine + '\n';
}

/**
 * Search content for matching items
 */
export function searchInContent(
    content: string,
    query: string,
): OutlineItem[] {
    const parsed = parseMarkdown(content);
    const lowerQuery = query.toLowerCase();
    return parsed.items.filter(item =>
        item.content.toLowerCase().includes(lowerQuery),
    );
}

/**
 * Parse raw input text (which might not have bullet points) into outline items
 */
export function parseInputToItems(
    content: string,
    baseIndent: number = 0,
    defaultBullet: '-' | '*' | '+' = '-'
): OutlineItem[] {
    const lines = content.split('\n');
    const items: OutlineItem[] = [];

    for (const line of lines) {
        if (!line.trim()) continue;

        let itemIndent = baseIndent;
        let bullet = defaultBullet;
        let itemContent = line;

        const bulletMatch = getBulletType(line);
        if (bulletMatch) {
            itemIndent = baseIndent + calculateIndent(line);
            bullet = bulletMatch;
            itemContent = extractContent(line);
        } else {
            // Calculate extra indent from leading spaces for plain text
            const extraIndent = calculateIndent(line);
            itemIndent = baseIndent + extraIndent;
            itemContent = line.trimStart();
        }

        items.push(createNewItem(itemContent, itemIndent, bullet));
    }

    return items;
}

export interface InputBlock {
    prefix: string; // '！', '[ ]', '？', ''
    content: string;
}

/**
 * Split raw input text into separate blocks by '！', '[ ]', '？'
 */
export function splitInputIntoBlocks(text: string): InputBlock[] {
    const regex = /(！|!|\[\s*\]|？|\?)/g;
    const tokens = text.split(regex);
    
    const blocks: InputBlock[] = [];
    let currentPrefix = '';
    
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token === undefined) continue;
        
        if (token === '！' || token === '!') {
            currentPrefix = '！';
        } else if (token.match(/^\[\s*\]$/)) {
            currentPrefix = '[ ]';
        } else if (token === '？' || token === '?') {
            currentPrefix = '？';
        } else {
            const cleanContent = token.trim();
            if (cleanContent) {
                blocks.push({
                    prefix: currentPrefix,
                    content: cleanContent
                });
            }
            currentPrefix = '';
        }
    }
    
    if (blocks.length === 0 && text.trim()) {
        blocks.push({
            prefix: '',
            content: text.trim()
        });
    }
    
    return blocks;
}

/**
 * Parse raw input string and convert to OutlineItems with timestamps
 */
export function parseInputToBlocks(
    text: string,
    baseIndent: number = 0,
    bulletType: '-' | '*' | '+' = '-'
): OutlineItem[] {
    const blocks = splitInputIntoBlocks(text);
    const timeStr = formatTime(new Date());
    const timestamp = `[${timeStr}]`;
    
    return blocks.map(block => {
        let contentWithTime = '';
        if (block.prefix) {
            contentWithTime = `${block.prefix} ${timestamp} ${block.content}`;
        } else {
            contentWithTime = `${timestamp} ${block.content}`;
        }
        return createNewItem(contentWithTime, baseIndent, bulletType);
    });
}
