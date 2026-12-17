/**
 * Variable Service for providing mention ($) completions
 */
import { getCurrentLocation } from './LocationService';

export interface VariableOption {
    id: string;
    trigger: string;
    label: string;
    type: 'static' | 'async' | 'list';
    getValue: () => string | Promise<string>;
    getSubOptions?: () => Promise<{id: string, label: string}[]>;
}

export const VARIABLE_OPTIONS: VariableOption[] = [
    {
        id: 'tomorrow',
        trigger: '明日',
        label: '📅 明日の日付',
        type: 'static',
        getValue: () => {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
        }
    },
    {
        id: 'today',
        trigger: '今日',
        label: '📅 今日の日付',
        type: 'static',
        getValue: () => {
            const d = new Date();
            return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
        }
    },
    {
        id: 'time',
        trigger: '時間',
        label: '🕒 現在時刻',
        type: 'static',
        getValue: () => {
            const d = new Date();
            return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
    },
    {
        id: 'location',
        trigger: '現在地',
        label: '📍 現在地',
        type: 'async',
        getValue: async () => {
            const loc = await getCurrentLocation();
            if (loc && loc.displayName) {
                return loc.displayName;
            }
            return '位置情報取得失敗';
        }
    },
    {
        id: 'people',
        trigger: '人',
        label: '👤 人リスト',
        type: 'list',
        getValue: () => '',
        getSubOptions: async () => {
            // Mock data: will connect to Notion API later
            return [
                { id: 'p1', label: 'さやか' },
                { id: 'p2', label: '山田さん' },
                { id: 'p3', label: '先輩' },
                { id: 'p4', label: '家族' },
            ];
        }
    },
    {
        id: 'type',
        trigger: 'タイプ',
        label: '🏷️ タイプ',
        type: 'list',
        getValue: () => '',
        getSubOptions: async () => {
            return [
                { id: 't1', label: '食事' },
                { id: 't2', label: '仕事' },
                { id: 't3', label: '買い物' },
                { id: 't4', label: '趣味' },
                { id: 't5', label: '睡眠' },
            ];
        }
    }
];

export const getAllVariableTriggers = (): VariableOption[] => {
    const locOption = VARIABLE_OPTIONS.find(o => o.id === 'location');
    if (!locOption) return VARIABLE_OPTIONS;

    return [
        ...VARIABLE_OPTIONS,
        {
            ...locOption,
            trigger: 'この場所',
            label: '📍 この場所 (現在地)'
        }
    ];
};
