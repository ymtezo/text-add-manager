/**
 * Home Screen - Main entry point of the app
 */
import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { listDailyNotes, appendToDaily } from '@services/FileService';
import { getToday, formatDateJapanese, parseDateString, isReviewTime } from '@utils/dateUtils';
import { MentionSuggest } from '../components/MentionSuggest';
import { getAllVariableTriggers } from '../services/VariableService';

type HomeScreenNavigationProp = NativeStackNavigationProp<
    RootStackParamList,
    'Home'
>;

interface Props {
    navigation: HomeScreenNavigationProp;
}

const HomeScreen: React.FC<Props> = ({ navigation }) => {
    const [dailyNotes, setDailyNotes] = useState<string[]>([]);
    const [quickInput, setQuickInput] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    // Mention Suggestion State
    const [mentionQuery, setMentionQuery] = useState<string>('');
    const variableOptions = getAllVariableTriggers();

    useEffect(() => {
        loadDailyNotes();
        checkReviewTime();
    }, []);

    const loadDailyNotes = async () => {
        const notes = await listDailyNotes();
        setDailyNotes(notes);
    };

    const checkReviewTime = () => {
        if (isReviewTime()) {
            // Navigate to review screen if within review window
            navigation.navigate('Review');
        }
    };

    const handleQuickAdd = async () => {
        if (!quickInput.trim()) return;

        setIsAdding(true);
        const today = new Date();
        const success = await appendToDaily(today, quickInput.trim());

        if (success) {
            setQuickInput('');
            setMentionQuery('');
            loadDailyNotes();
        }
        setIsAdding(false);
    };

    const handleTextChange = (text: string) => {
        const match = text.match(/\$([^\s\n]*)$/);
        if (match) {
            setMentionQuery(match[1]);
        } else {
            setMentionQuery('');
        }
        setQuickInput(text);
    };

    const handleMentionSelect = (value: string, replaceLength: number) => {
        if (replaceLength === 0) {
            // Append at the end if it's a direct toolbar tap
            setQuickInput(quickInput + value + ' ');
        } else {
            // Replace the last typed mention
            const lastDollarIndex = quickInput.lastIndexOf('$');
            if (lastDollarIndex !== -1) {
                const startText = quickInput.substring(0, lastDollarIndex);
                setQuickInput(startText + value + ' ');
            }
        }
        setMentionQuery('');
    };

    const renderNoteItem = ({ item }: { item: string }) => (
        <TouchableOpacity
            style={styles.noteItem}
            onPress={() => navigation.navigate('DailyNote', { date: item })}>
            <Text style={styles.noteDate}>
                {formatDateJapanese(parseDateString(item))}
            </Text>
            <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Quick Add Section */}
            <View style={styles.quickAddSection}>
                <Text style={styles.sectionTitle}>📝 クイック追加</Text>

                {/* Variable Toolbar / Mention Suggest */}
                <MentionSuggest
                    query={mentionQuery}
                    options={variableOptions}
                    onSelect={handleMentionSelect}
                />

                <View style={[styles.inputRow, { marginTop: 8 }]}>
                    <TextInput
                        style={styles.input}
                        placeholder="今日追加する内容..."
                        placeholderTextColor="#888"
                        value={quickInput}
                        onChangeText={handleTextChange}
                        onSubmitEditing={handleQuickAdd}
                        returnKeyType="send"
                    />
                    <TouchableOpacity
                        style={[styles.addButton, isAdding && styles.addButtonDisabled]}
                        onPress={handleQuickAdd}
                        disabled={isAdding}>
                        <Text style={styles.addButtonText}>+</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('Search', {})}>
                    <Text style={styles.actionIcon}>🔍</Text>
                    <Text style={styles.actionText}>検索</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('DailyNote', { date: getToday() })}>
                    <Text style={styles.actionIcon}>📅</Text>
                    <Text style={styles.actionText}>今日</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('Review')}>
                    <Text style={styles.actionIcon}>🌙</Text>
                    <Text style={styles.actionText}>振り返り</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('GitSettings')}>
                    <Text style={styles.actionIcon}>⚙️</Text>
                    <Text style={styles.actionText}>Git</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => navigation.navigate('DirectorySetup')}>
                    <Text style={styles.actionIcon}>🤖</Text>
                    <Text style={styles.actionText}>検出</Text>
                </TouchableOpacity>
            </View>

            {/* Daily Notes List */}
            <View style={styles.notesSection}>
                <Text style={styles.sectionTitle}>📚 デイリーノート</Text>
                <FlatList
                    data={dailyNotes}
                    keyExtractor={(item) => item}
                    renderItem={renderNoteItem}
                    ListEmptyComponent={
                        <Text style={styles.emptyText}>まだノートがありません</Text>
                    }
                />
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#16213e',
    },
    quickAddSection: {
        padding: 16,
        backgroundColor: '#1a1a2e',
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#e94560',
        marginBottom: 12,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: '#0f3460',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: '#fff',
    },
    addButton: {
        marginLeft: 12,
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#e94560',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addButtonDisabled: {
        backgroundColor: '#666',
    },
    addButtonText: {
        fontSize: 24,
        color: '#fff',
        fontWeight: 'bold',
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        padding: 16,
        backgroundColor: '#1a1a2e',
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    actionButton: {
        alignItems: 'center',
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#0f3460',
        minWidth: 80,
    },
    actionIcon: {
        fontSize: 24,
        marginBottom: 4,
    },
    actionText: {
        color: '#fff',
        fontSize: 12,
    },
    notesSection: {
        flex: 1,
        padding: 16,
    },
    noteItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1a1a2e',
        padding: 16,
        borderRadius: 12,
        marginBottom: 8,
    },
    noteDate: {
        fontSize: 16,
        color: '#fff',
    },
    arrow: {
        fontSize: 18,
        color: '#e94560',
    },
    emptyText: {
        color: '#888',
        textAlign: 'center',
        marginTop: 32,
    },
});

export default HomeScreen;
