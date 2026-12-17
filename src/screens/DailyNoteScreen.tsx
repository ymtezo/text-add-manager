/**
 * Daily Note Screen - View and add items to a specific day's note
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { getDailyNote, appendToDaily } from '@services/FileService';
import { parseDateString, formatDateJapanese } from '@utils/dateUtils';
import { OutlineItem } from '@utils/markdownParser';
import { MentionSuggest } from '../components/MentionSuggest';
import { getAllVariableTriggers } from '../services/VariableService';

type Props = NativeStackScreenProps<RootStackParamList, 'DailyNote'>;

const DailyNoteScreen: React.FC<Props> = ({ route }) => {
    const { date } = route.params;
    const [items, setItems] = useState<OutlineItem[]>([]);
    const [newContent, setNewContent] = useState('');
    const [indentLevel, setIndentLevel] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const [isAdding, setIsAdding] = useState(false);

    // Mention Suggestion State
    const [mentionQuery, setMentionQuery] = useState<string | null>(null);
    const [selection, setSelection] = useState({ start: 0, end: 0 });
    const variableOptions = getAllVariableTriggers();

    const loadNote = useCallback(async () => {
        const parsedDate = parseDateString(date);
        const note = await getDailyNote(parsedDate);
        if (note) {
            setItems(note.items);
        } else {
            setItems([]);
        }
    }, [date]);

    useEffect(() => {
        loadNote();
    }, [loadNote]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadNote();
        setRefreshing(false);
    };

    const handleAddItem = async () => {
        if (!newContent.trim()) return;

        setIsAdding(true);
        const parsedDate = parseDateString(date);

        // 後検出（複数アイテムへの自動分割）は行わず、そのまま1つのアイテムとして追加する
        const success = await appendToDaily(parsedDate, newContent.trim(), indentLevel);

        if (success) {
            setNewContent('');
            setIndentLevel(0);
            await loadNote();
        }
        setIsAdding(false);
    };

    const handleSelectionChange = (event: any) => {
        // Keep selection state for general text editing if needed,
        // but don't rely on it for mention detection which is flaky with IME on Web
        const { start, end } = event.nativeEvent.selection;
        setSelection({ start, end });
    };

    const handleMentionSelect = (value: string, replaceLength: number) => {
        // Simple and robust replacement: replace the last typed mention
        const lastDollarIndex = newContent.lastIndexOf('$');
        if (lastDollarIndex !== -1) {
            // Also add a trailing space after the inserted value for convenience
            const startText = newContent.substring(0, lastDollarIndex);
            setNewContent(startText + value + ' ');
        }
        setMentionQuery(null);
    };

    const handleTextChange = (text: string) => {
        // 1. Detect mentions first (robust method for IME/Web)
        const match = text.match(/\$([^\s\n]*)$/);
        if (match) {
            setMentionQuery(match[1]);
        } else {
            setMentionQuery(null);
        }

        // 2. Automatically inherit indent and bullet on new line
        if (text.length > newContent.length && text.endsWith('\n')) {
            const lines = text.split('\n');
            if (lines.length >= 2) {
                const prevLine = lines[lines.length - 2];

                // Match leading spaces and optional bullet
                const bulletMatch = prevLine.match(/^(\s*[-*+]\s*)/);
                if (bulletMatch) {
                    let prefix = bulletMatch[1];
                    if (!prefix.endsWith(' ')) prefix += ' ';
                    setNewContent(text + prefix);
                    return;
                } else {
                    // Just match leading spaces if no bullet
                    const spaceMatch = prevLine.match(/^(\s+)/);
                    if (spaceMatch) {
                        setNewContent(text + spaceMatch[1]);
                        return;
                    }
                }
            }
        }
        setNewContent(text);
    };

    const renderItem = ({ item }: { item: OutlineItem }) => (
        <View style={[styles.itemRow, { marginLeft: item.indent * 20 }]}>
            <Text style={styles.bullet}>{item.bulletType}</Text>
            <Text style={styles.itemContent}>{item.content}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.dateTitle}>
                    {formatDateJapanese(parseDateString(date))}
                </Text>
            </View>

            {/* Items List */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#e94560"
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyIcon}>📝</Text>
                        <Text style={styles.emptyText}>まだ項目がありません</Text>
                        <Text style={styles.emptyHint}>下の入力欄から追加しましょう</Text>
                    </View>
                }
                contentContainerStyle={styles.listContent}
            />

            {/* Add Item Section */}
            <View style={styles.addSection}>
                {/* Indent Controls */}
                <View style={styles.indentControls}>
                    <TouchableOpacity
                        style={[styles.indentButton, indentLevel === 0 && styles.indentButtonDisabled]}
                        onPress={() => setIndentLevel(Math.max(0, indentLevel - 1))}
                        disabled={indentLevel === 0}>
                        <Text style={styles.indentButtonText}>←</Text>
                    </TouchableOpacity>
                    <Text style={styles.indentLabel}>深さ: {indentLevel}</Text>
                    <TouchableOpacity
                        style={styles.indentButton}
                        onPress={() => setIndentLevel(indentLevel + 1)}>
                        <Text style={styles.indentButtonText}>→</Text>
                    </TouchableOpacity>
                </View>

                {/* Add Section */}
                {mentionQuery !== null && (
                    <MentionSuggest
                        query={mentionQuery}
                        options={variableOptions}
                        onSelect={handleMentionSelect}
                    />
                )}

                {/* Input Row */}
                <View style={styles.inputRow}>
                    <TextInput
                        style={styles.input}
                        placeholder="- 新しい項目を追加..."
                        placeholderTextColor="#888"
                        value={newContent}
                        onChangeText={handleTextChange}
                        onSelectionChange={handleSelectionChange}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.addButton, isAdding && styles.addButtonDisabled]}
                        onPress={handleAddItem}
                        disabled={isAdding}>
                        <Text style={styles.addButtonText}>追加</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#16213e',
    },
    header: {
        padding: 16,
        backgroundColor: '#1a1a2e',
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    dateTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    listContent: {
        flexGrow: 1,
        padding: 16,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: '#1a1a2e',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    bullet: {
        fontSize: 16,
        color: '#e94560',
        marginRight: 8,
        fontWeight: 'bold',
    },
    itemContent: {
        flex: 1,
        fontSize: 16,
        color: '#fff',
        lineHeight: 22,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 18,
        color: '#888',
        marginBottom: 8,
    },
    emptyHint: {
        fontSize: 14,
        color: '#666',
    },
    addSection: {
        padding: 16,
        backgroundColor: '#1a1a2e',
        borderTopWidth: 1,
        borderTopColor: '#0f3460',
    },
    indentControls: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    indentButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#0f3460',
        justifyContent: 'center',
        alignItems: 'center',
    },
    indentButtonDisabled: {
        backgroundColor: '#333',
    },
    indentButtonText: {
        fontSize: 18,
        color: '#fff',
    },
    indentLabel: {
        marginHorizontal: 16,
        fontSize: 14,
        color: '#888',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    input: {
        flex: 1,
        backgroundColor: '#0f3460',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: '#fff',
        maxHeight: 100,
    },
    addButton: {
        marginLeft: 12,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#e94560',
    },
    addButtonDisabled: {
        backgroundColor: '#666',
    },
    addButtonText: {
        fontSize: 16,
        color: '#fff',
        fontWeight: 'bold',
    },
});

export default DailyNoteScreen;
