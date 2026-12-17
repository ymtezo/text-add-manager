/**
 * Review Screen - Daily reflection with mood, notes, and log confirmation
 * Triggered between 17:00-18:30
 */
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { getDailyNoteContent, appendRawToDaily } from '@services/FileService';
import { getCurrentLocation, requestLocationPermission, LocationInfo } from '@services/LocationService';
import { formatTime, formatDateJapanese } from '@utils/dateUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'Review'>;

type MoodType = '😊' | '🤔' | '😔';

interface MoodOption {
    emoji: MoodType;
    label: string;
}

const MOOD_OPTIONS: MoodOption[] = [
    { emoji: '😊', label: '良い' },
    { emoji: '🤔', label: '普通' },
    { emoji: '😔', label: '改善' },
];

const ReviewScreen: React.FC<Props> = ({ navigation }) => {
    const [step, setStep] = useState<1 | 2>(1);
    const [selectedMood, setSelectedMood] = useState<MoodType | null>(null);
    const [notes, setNotes] = useState('');
    const [location, setLocation] = useState<LocationInfo | null>(null);
    const [todayContent, setTodayContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentTime] = useState(new Date());

    useEffect(() => {
        initializeReview();
    }, []);

    const initializeReview = async () => {
        // Request location permission and get location
        const hasPermission = await requestLocationPermission();
        if (hasPermission) {
            const loc = await getCurrentLocation();
            setLocation(loc);
        }

        // Load today's content for step 2
        const content = await getDailyNoteContent(new Date());
        setTodayContent(content);
    };

    const handleMoodSelect = (mood: MoodType) => {
        setSelectedMood(mood);
    };

    const handleNextStep = () => {
        if (!selectedMood) {
            Alert.alert('選択してください', '今日の気分を選択してください');
            return;
        }
        setStep(2);
    };

    const handleSubmit = async () => {
        if (!selectedMood) return;

        setIsSubmitting(true);

        const timeStr = formatTime(currentTime);
        const locationStr = location?.displayName || '場所不明';
        const moodLabel = MOOD_OPTIONS.find(m => m.emoji === selectedMood)?.label || '';

        // Build review content
        let reviewContent = `# 振り返り ${timeStr} ${locationStr}\n\n`;
        reviewContent += `- ${selectedMood} ${moodLabel}\n`;
        if (notes.trim()) {
            reviewContent += `- 言い残し: ${notes.trim()}\n`;
        }

        const success = await appendRawToDaily(new Date(), reviewContent);

        if (success) {
            Alert.alert('完了', '振り返りを保存しました', [
                { text: 'OK', onPress: () => navigation.goBack() },
            ]);
        } else {
            Alert.alert('エラー', '保存に失敗しました');
        }

        setIsSubmitting(false);
    };

    const handleClose = () => {
        Alert.alert(
            'キャンセル',
            '振り返りをキャンセルしますか？',
            [
                { text: 'いいえ', style: 'cancel' },
                { text: 'はい', onPress: () => navigation.goBack() },
            ],
        );
    };

    // Step 1: Mood selection and notes
    if (step === 1) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                        <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>
                    <Text style={styles.title}>🌙 今日の振り返り</Text>
                    <Text style={styles.subtitle}>
                        {formatTime(currentTime)} • {location?.displayName || '位置取得中...'}
                    </Text>
                </View>

                <ScrollView style={styles.content}>
                    {/* Mood Selection */}
                    <Text style={styles.sectionTitle}>今日はどうでしたか？</Text>
                    <View style={styles.moodContainer}>
                        {MOOD_OPTIONS.map((option) => (
                            <TouchableOpacity
                                key={option.emoji}
                                style={[
                                    styles.moodButton,
                                    selectedMood === option.emoji && styles.moodButtonSelected,
                                ]}
                                onPress={() => handleMoodSelect(option.emoji)}>
                                <Text style={styles.moodEmoji}>{option.emoji}</Text>
                                <Text style={styles.moodLabel}>{option.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Notes Input */}
                    <Text style={styles.sectionTitle}>言い残したこと</Text>
                    <TextInput
                        style={styles.notesInput}
                        placeholder="今日のことを書き留めましょう..."
                        placeholderTextColor="#888"
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </ScrollView>

                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.nextButton, !selectedMood && styles.buttonDisabled]}
                        onPress={handleNextStep}
                        disabled={!selectedMood}>
                        <Text style={styles.nextButtonText}>次へ →</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // Step 2: Log confirmation
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => setStep(1)} style={styles.closeButton}>
                    <Text style={styles.closeButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.title}>📋 今日のログ確認</Text>
                <Text style={styles.subtitle}>
                    {formatDateJapanese(new Date())}
                </Text>
            </View>

            <ScrollView style={styles.content}>
                {/* Today's Log */}
                <View style={styles.logContainer}>
                    {todayContent ? (
                        <Text style={styles.logContent}>{todayContent}</Text>
                    ) : (
                        <Text style={styles.emptyLog}>今日のログはまだありません</Text>
                    )}
                </View>

                {/* Future Integrations Placeholder */}
                <View style={styles.futureSection}>
                    <Text style={styles.futureSectionTitle}>今後の連携予定</Text>
                    <View style={styles.futureItem}>
                        <Text style={styles.futureIcon}>📍</Text>
                        <Text style={styles.futureText}>Google Maps Timeline</Text>
                    </View>
                    <View style={styles.futureItem}>
                        <Text style={styles.futureIcon}>🍽️</Text>
                        <Text style={styles.futureText}>Swarm チェックイン</Text>
                    </View>
                    <View style={styles.futureItem}>
                        <Text style={styles.futureIcon}>💰</Text>
                        <Text style={styles.futureText}>財布記録</Text>
                    </View>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
                    onPress={handleSubmit}
                    disabled={isSubmitting}>
                    <Text style={styles.submitButtonText}>
                        {isSubmitting ? '保存中...' : '送信して終了'}
                    </Text>
                </TouchableOpacity>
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
        padding: 20,
        alignItems: 'center',
        backgroundColor: '#1a1a2e',
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    closeButton: {
        position: 'absolute',
        top: 20,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#0f3460',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: 18,
        color: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 10,
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
        marginTop: 8,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#e94560',
        marginBottom: 16,
    },
    moodContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginBottom: 32,
    },
    moodButton: {
        width: 90,
        height: 100,
        borderRadius: 16,
        backgroundColor: '#1a1a2e',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    moodButtonSelected: {
        borderColor: '#e94560',
        backgroundColor: '#0f3460',
    },
    moodEmoji: {
        fontSize: 36,
        marginBottom: 8,
    },
    moodLabel: {
        fontSize: 14,
        color: '#fff',
    },
    notesInput: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        fontSize: 16,
        color: '#fff',
        minHeight: 120,
    },
    footer: {
        padding: 20,
        backgroundColor: '#1a1a2e',
        borderTopWidth: 1,
        borderTopColor: '#0f3460',
    },
    nextButton: {
        backgroundColor: '#0f3460',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    nextButtonText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    submitButton: {
        backgroundColor: '#e94560',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    buttonDisabled: {
        backgroundColor: '#666',
    },
    logContainer: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    logContent: {
        fontSize: 14,
        color: '#ccc',
        lineHeight: 22,
        fontFamily: 'monospace',
    },
    emptyLog: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        paddingVertical: 20,
    },
    futureSection: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        opacity: 0.6,
    },
    futureSectionTitle: {
        fontSize: 14,
        color: '#888',
        marginBottom: 12,
    },
    futureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
    },
    futureIcon: {
        fontSize: 20,
        marginRight: 12,
    },
    futureText: {
        fontSize: 14,
        color: '#666',
    },
});

export default ReviewScreen;
