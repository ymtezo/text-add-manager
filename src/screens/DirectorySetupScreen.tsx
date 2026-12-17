/**
 * Directory Setup Screen - Auto-detect and configure directories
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
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
    detectDirectories,
    smartDetectDirectories,
    loadDirectoryConfig,
    saveDirectoryConfig,
    analyzeDirectory,
    DirectoryConfig,
    DirectoryScanResult,
} from '@services/DirectoryAgent';
import { setDataRoot } from '@services/FileService';

type Props = NativeStackScreenProps<any, 'DirectorySetup'>;

const DirectorySetupScreen: React.FC<Props> = ({ navigation }) => {
    const [rootPath, setRootPath] = useState('');
    const [config, setConfig] = useState<DirectoryConfig | null>(null);
    const [scanResults, setScanResults] = useState<DirectoryScanResult[]>([]);
    const [isScanning, setIsScanning] = useState(false);
    const [dailyStats, setDailyStats] = useState<any>(null);

    useEffect(() => {
        loadExistingConfig();
    }, []);

    const loadExistingConfig = async () => {
        const saved = await loadDirectoryConfig();
        if (saved) {
            setConfig(saved);
            setRootPath(saved.rootPath);
            loadDirectoryStats(saved.dailynotesPath);
        }
    };

    const loadDirectoryStats = async (path: string) => {
        const stats = await analyzeDirectory(path);
        setDailyStats(stats);
    };

    const handleScan = async () => {
        if (!rootPath.trim()) {
            Alert.alert('エラー', 'ルートパスを入力してください');
            return;
        }

        setIsScanning(true);
        setScanResults([]);

        const result = await detectDirectories(rootPath.trim());

        setIsScanning(false);

        if (result.success && result.config) {
            setConfig(result.config);
            setScanResults(result.scanResults || []);
            loadDirectoryStats(result.config.dailynotesPath);

            // Apply configuration to FileService
            setDataRoot(result.config.rootPath);

            Alert.alert(
                '検出完了',
                `Dailynotes: ${result.config.dailynotesPath.split('/').pop()}\n` +
                `Pages: ${result.config.pagesPath.split('/').pop()}\n` +
                `信頼度: ${result.config.confidence}%`,
            );
        } else {
            Alert.alert('検出失敗', result.error || 'ディレクトリを検出できませんでした');
        }
    };

    const handleSmartDetect = async () => {
        if (!rootPath.trim()) {
            Alert.alert('エラー', 'ルートパスを入力してください');
            return;
        }

        setIsScanning(true);
        const detected = await smartDetectDirectories(rootPath.trim());
        setIsScanning(false);

        if (detected) {
            setConfig(detected);
            setDataRoot(detected.rootPath);
            loadDirectoryStats(detected.dailynotesPath);

            Alert.alert('検出完了', 'ディレクトリ構成を自動検出しました');
        } else {
            Alert.alert('検出失敗', '自動検出できませんでした');
        }
    };

    const handleApply = async () => {
        if (!config) {
            Alert.alert('エラー', '先にスキャンを実行してください');
            return;
        }

        await saveDirectoryConfig(config);
        setDataRoot(config.rootPath);

        Alert.alert('適用完了', '設定を適用しました', [
            { text: 'OK', onPress: () => navigation.goBack() },
        ]);
    };

    const renderScanResult = (result: DirectoryScanResult, index: number) => {
        const isDaily = config?.dailynotesPath === result.path;
        const isPages = config?.pagesPath === result.path;

        return (
            <View
                key={index}
                style={[
                    styles.resultCard,
                    isDaily && styles.resultCardDaily,
                    isPages && styles.resultCardPages,
                ]}>
                <View style={styles.resultHeader}>
                    <Text style={styles.resultName}>{result.name}</Text>
                    {isDaily && <Text style={styles.badge}>📅 Dailynotes</Text>}
                    {isPages && <Text style={styles.badge}>📄 Pages</Text>}
                </View>
                <View style={styles.resultStats}>
                    <Text style={styles.statItem}>
                        📝 {result.totalFileCount} ファイル
                    </Text>
                    <Text style={styles.statItem}>
                        📆 {result.dailyNoteCount} デイリーノート
                    </Text>
                    <Text style={styles.statItem}>
                        📊 スコア: {result.score.toFixed(1)}%
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView style={styles.content}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>🤖 ディレクトリ自動検出</Text>
                    <Text style={styles.subtitle}>
                        デイリーノート形式のファイルが多いフォルダを自動で検出します
                    </Text>
                </View>

                {/* Root Path Input */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📁 ルートパス</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="/storage/emulated/0/Documents/Obsidian"
                        placeholderTextColor="#666"
                        value={rootPath}
                        onChangeText={setRootPath}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    <Text style={styles.hint}>
                        ObsidianやLogseqのVaultフォルダを指定してください
                    </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.buttonRow}>
                    <TouchableOpacity
                        style={[styles.button, styles.primaryButton]}
                        onPress={handleSmartDetect}
                        disabled={isScanning}>
                        {isScanning ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>🧠 スマート検出</Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.secondaryButton]}
                        onPress={handleScan}
                        disabled={isScanning}>
                        <Text style={styles.buttonText}>📊 詳細スキャン</Text>
                    </TouchableOpacity>
                </View>

                {/* Current Config */}
                {config && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>✅ 検出結果</Text>
                        <View style={styles.configCard}>
                            <View style={styles.configRow}>
                                <Text style={styles.configLabel}>Dailynotes</Text>
                                <Text style={styles.configValue}>
                                    {config.dailynotesPath.split('/').pop()}
                                </Text>
                            </View>
                            <View style={styles.configRow}>
                                <Text style={styles.configLabel}>Pages</Text>
                                <Text style={styles.configValue}>
                                    {config.pagesPath.split('/').pop()}
                                </Text>
                            </View>
                            <View style={styles.configRow}>
                                <Text style={styles.configLabel}>信頼度</Text>
                                <Text style={[
                                    styles.configValue,
                                    { color: config.confidence >= 70 ? '#4ade80' : '#fbbf24' }
                                ]}>
                                    {config.confidence}%
                                </Text>
                            </View>
                        </View>

                        {/* Daily Stats */}
                        {dailyStats && (
                            <View style={styles.statsCard}>
                                <Text style={styles.statsTitle}>📊 Dailynotes統計</Text>
                                <Text style={styles.statsItem}>
                                    デイリーノート数: {dailyStats.dailyNotes}
                                </Text>
                                {dailyStats.oldestDate && (
                                    <Text style={styles.statsItem}>
                                        期間: {dailyStats.oldestDate} 〜 {dailyStats.newestDate}
                                    </Text>
                                )}
                                {dailyStats.recentFiles.length > 0 && (
                                    <Text style={styles.statsItem}>
                                        最近のファイル: {dailyStats.recentFiles[0]}
                                    </Text>
                                )}
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.button, styles.applyButton]}
                            onPress={handleApply}>
                            <Text style={styles.buttonText}>✓ この設定を適用</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Scan Results */}
                {scanResults.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>🔍 スキャン結果</Text>
                        {scanResults.map(renderScanResult)}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#16213e',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    header: {
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#888',
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#e94560',
        marginBottom: 12,
    },
    input: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 14,
        color: '#fff',
        borderWidth: 1,
        borderColor: '#0f3460',
    },
    hint: {
        fontSize: 12,
        color: '#666',
        marginTop: 8,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 24,
    },
    button: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    primaryButton: {
        backgroundColor: '#e94560',
    },
    secondaryButton: {
        backgroundColor: '#0f3460',
    },
    applyButton: {
        backgroundColor: '#4ade80',
        marginTop: 16,
    },
    buttonText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#fff',
    },
    configCard: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
    },
    configRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    configLabel: {
        fontSize: 14,
        color: '#888',
    },
    configValue: {
        fontSize: 14,
        color: '#fff',
        fontWeight: '500',
    },
    statsCard: {
        backgroundColor: '#0f3460',
        borderRadius: 12,
        padding: 16,
        marginTop: 12,
    },
    statsTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    statsItem: {
        fontSize: 13,
        color: '#ccc',
        marginBottom: 4,
    },
    resultCard: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    resultCardDaily: {
        borderColor: '#4ade80',
    },
    resultCardPages: {
        borderColor: '#60a5fa',
    },
    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    resultName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    badge: {
        fontSize: 12,
        color: '#4ade80',
    },
    resultStats: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    statItem: {
        fontSize: 13,
        color: '#888',
    },
});

export default DirectorySetupScreen;
