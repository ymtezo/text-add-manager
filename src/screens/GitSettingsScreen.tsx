/**
 * Git Settings Screen - Configure and manage git repository connection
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    GitConfig,
    cloneRepository,
    getGitStatus,
    commitAndPush,
    autoSync,
    GitStatus,
} from '@services/GitService';

// Add this to RootStackParamList in App.tsx
type Props = NativeStackScreenProps<any, 'GitSettings'>;

const GIT_CONFIG_STORAGE_KEY = '@git_config';

const GitSettingsScreen: React.FC<Props> = ({ navigation }) => {
    const [config, setConfig] = useState<GitConfig>({
        repoUrl: '',
        username: '',
        token: '',
        authorName: '',
        authorEmail: '',
    });
    const [status, setStatus] = useState<GitStatus | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);

    useEffect(() => {
        loadConfig();
        checkStatus();
    }, []);

    const loadConfig = async () => {
        try {
            const saved = await AsyncStorage.getItem(GIT_CONFIG_STORAGE_KEY);
            if (saved) {
                setConfig(JSON.parse(saved));
            }
        } catch (error) {
            console.error('Failed to load git config:', error);
        }
    };

    const saveConfig = async () => {
        try {
            await AsyncStorage.setItem(GIT_CONFIG_STORAGE_KEY, JSON.stringify(config));
            Alert.alert('保存完了', '設定を保存しました');
        } catch (error) {
            Alert.alert('エラー', '設定の保存に失敗しました');
        }
    };

    const checkStatus = async () => {
        const gitStatus = await getGitStatus();
        setStatus(gitStatus);
    };

    const handleClone = async () => {
        if (!config.repoUrl || !config.username || !config.token) {
            Alert.alert('エラー', 'リポジトリURL、ユーザー名、トークンは必須です');
            return;
        }

        setIsLoading(true);
        const result = await cloneRepository(config);
        setIsLoading(false);

        if (result.success) {
            Alert.alert('成功', 'リポジトリをクローンしました');
            await saveConfig();
            await checkStatus();
        } else {
            Alert.alert('エラー', result.error || 'クローンに失敗しました');
        }
    };

    const handleSync = async () => {
        if (!config.username || !config.token) {
            Alert.alert('エラー', 'ユーザー名とトークンが必要です');
            return;
        }

        setIsSyncing(true);
        const result = await autoSync(config);
        setIsSyncing(false);

        if (result.success) {
            Alert.alert('同期完了', result.message);
            await checkStatus();
        } else {
            Alert.alert('同期失敗', result.message);
        }
    };

    const handlePush = async () => {
        setIsSyncing(true);
        const result = await commitAndPush(config, 'Manual sync');
        setIsSyncing(false);

        if (result.success) {
            Alert.alert('完了', '変更をプッシュしました');
            await checkStatus();
        } else {
            Alert.alert('エラー', result.error || 'プッシュに失敗しました');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView style={styles.content}>
                {/* Status Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📊 ステータス</Text>
                    <View style={styles.statusCard}>
                        <View style={styles.statusRow}>
                            <Text style={styles.statusLabel}>リポジトリ</Text>
                            <Text style={[
                                styles.statusValue,
                                { color: status?.isRepo ? '#4ade80' : '#f87171' }
                            ]}>
                                {status?.isRepo ? '接続済み' : '未接続'}
                            </Text>
                        </View>
                        {status?.isRepo && (
                            <>
                                <View style={styles.statusRow}>
                                    <Text style={styles.statusLabel}>ブランチ</Text>
                                    <Text style={styles.statusValue}>{status.currentBranch}</Text>
                                </View>
                                <View style={styles.statusRow}>
                                    <Text style={styles.statusLabel}>未保存の変更</Text>
                                    <Text style={[
                                        styles.statusValue,
                                        { color: status.hasChanges ? '#fbbf24' : '#4ade80' }
                                    ]}>
                                        {status.hasChanges ? 'あり' : 'なし'}
                                    </Text>
                                </View>
                                <View style={styles.statusRow}>
                                    <Text style={styles.statusLabel}>最終同期</Text>
                                    <Text style={styles.statusValue}>
                                        {status.lastSync
                                            ? status.lastSync.toLocaleString('ja-JP')
                                            : '-'}
                                    </Text>
                                </View>
                            </>
                        )}
                    </View>
                </View>

                {/* Config Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>⚙️ 設定</Text>

                    <Text style={styles.inputLabel}>リポジトリURL</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="https://github.com/user/repo.git"
                        placeholderTextColor="#666"
                        value={config.repoUrl}
                        onChangeText={(text) => setConfig({ ...config, repoUrl: text })}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    <Text style={styles.inputLabel}>ユーザー名</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="GitHubユーザー名"
                        placeholderTextColor="#666"
                        value={config.username}
                        onChangeText={(text) => setConfig({ ...config, username: text })}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    <Text style={styles.inputLabel}>Personal Access Token</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="ghp_xxxxxxxxxxxx"
                        placeholderTextColor="#666"
                        value={config.token}
                        onChangeText={(text) => setConfig({ ...config, token: text })}
                        secureTextEntry
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    <Text style={styles.inputLabel}>コミット者名</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Your Name"
                        placeholderTextColor="#666"
                        value={config.authorName}
                        onChangeText={(text) => setConfig({ ...config, authorName: text })}
                    />

                    <Text style={styles.inputLabel}>コミットメールアドレス</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="your@email.com"
                        placeholderTextColor="#666"
                        value={config.authorEmail}
                        onChangeText={(text) => setConfig({ ...config, authorEmail: text })}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                </View>

                {/* Actions */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>🚀 アクション</Text>

                    {!status?.isRepo ? (
                        <TouchableOpacity
                            style={[styles.button, styles.primaryButton]}
                            onPress={handleClone}
                            disabled={isLoading}>
                            {isLoading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.buttonText}>リポジトリをクローン</Text>
                            )}
                        </TouchableOpacity>
                    ) : (
                        <>
                            <TouchableOpacity
                                style={[styles.button, styles.primaryButton]}
                                onPress={handleSync}
                                disabled={isSyncing}>
                                {isSyncing ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.buttonText}>🔄 同期（Pull + Push）</Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.button, styles.secondaryButton]}
                                onPress={handlePush}
                                disabled={isSyncing}>
                                <Text style={styles.buttonText}>⬆️ プッシュのみ</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    <TouchableOpacity
                        style={[styles.button, styles.outlineButton]}
                        onPress={saveConfig}>
                        <Text style={styles.outlineButtonText}>設定を保存</Text>
                    </TouchableOpacity>
                </View>

                {/* Help Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>💡 ヘルプ</Text>
                    <Text style={styles.helpText}>
                        • Personal Access Tokenは GitHub → Settings → Developer settings → Personal access tokens で生成できます{'\n'}
                        • repo スコープの権限が必要です{'\n'}
                        • 競合が発生した場合、両方の変更が保持されます
                    </Text>
                </View>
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
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#e94560',
        marginBottom: 12,
    },
    statusCard: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    statusLabel: {
        fontSize: 14,
        color: '#888',
    },
    statusValue: {
        fontSize: 14,
        color: '#fff',
        fontWeight: '500',
    },
    inputLabel: {
        fontSize: 14,
        color: '#888',
        marginBottom: 8,
        marginTop: 12,
    },
    input: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        color: '#fff',
        borderWidth: 1,
        borderColor: '#0f3460',
    },
    button: {
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 12,
    },
    primaryButton: {
        backgroundColor: '#e94560',
    },
    secondaryButton: {
        backgroundColor: '#0f3460',
    },
    outlineButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#0f3460',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    outlineButtonText: {
        fontSize: 16,
        color: '#888',
    },
    helpText: {
        fontSize: 13,
        color: '#888',
        lineHeight: 22,
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
    },
});

export default GitSettingsScreen;
