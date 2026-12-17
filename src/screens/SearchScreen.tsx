/**
 * Search Screen - Search across all daily notes
 */
import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    FlatList,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { searchNotes } from '@services/FileService';
import { OutlineItem } from '@utils/markdownParser';

type Props = NativeStackScreenProps<RootStackParamList, 'Search'>;

interface SearchResult {
    file: string;
    items: OutlineItem[];
}

const SearchScreen: React.FC<Props> = ({ navigation, route }) => {
    const [query, setQuery] = useState(route.params?.query || '');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const handleSearch = useCallback(async () => {
        if (!query.trim()) {
            setResults([]);
            return;
        }

        setIsSearching(true);
        setHasSearched(true);
        const searchResults = await searchNotes(query.trim());
        setResults(searchResults);
        setIsSearching(false);
    }, [query]);

    const handleResultPress = (date: string) => {
        navigation.navigate('DailyNote', { date });
    };

    const renderResultItem = ({ item }: { item: SearchResult }) => (
        <TouchableOpacity
            style={styles.resultCard}
            onPress={() => handleResultPress(item.file)}>
            <Text style={styles.resultDate}>{item.file}</Text>
            {item.items.slice(0, 3).map((outlineItem) => (
                <View key={outlineItem.id} style={styles.resultItemRow}>
                    <Text style={styles.resultBullet}>{outlineItem.bulletType}</Text>
                    <Text style={styles.resultContent} numberOfLines={1}>
                        {highlightQuery(outlineItem.content, query)}
                    </Text>
                </View>
            ))}
            {item.items.length > 3 && (
                <Text style={styles.moreItems}>
                    + {item.items.length - 3} 件
                </Text>
            )}
        </TouchableOpacity>
    );

    // Simple text highlighting (returns plain text for now)
    const highlightQuery = (text: string, searchQuery: string): string => {
        return text;
    };

    const totalResults = results.reduce((sum, r) => sum + r.items.length, 0);

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            {/* Search Input */}
            <View style={styles.searchSection}>
                <View style={styles.searchInputContainer}>
                    <Text style={styles.searchIcon}>🔍</Text>
                    <TextInput
                        style={styles.searchInput}
                        placeholder="ノートを検索..."
                        placeholderTextColor="#888"
                        value={query}
                        onChangeText={setQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                        autoFocus
                    />
                    {query.length > 0 && (
                        <TouchableOpacity
                            style={styles.clearButton}
                            onPress={() => {
                                setQuery('');
                                setResults([]);
                                setHasSearched(false);
                            }}>
                            <Text style={styles.clearButtonText}>✕</Text>
                        </TouchableOpacity>
                    )}
                </View>
                <TouchableOpacity
                    style={[styles.searchButton, isSearching && styles.searchButtonDisabled]}
                    onPress={handleSearch}
                    disabled={isSearching}>
                    <Text style={styles.searchButtonText}>
                        {isSearching ? '...' : '検索'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Results */}
            {hasSearched && (
                <Text style={styles.resultCount}>
                    {totalResults > 0
                        ? `${results.length}ファイル / ${totalResults}件`
                        : '結果なし'}
                </Text>
            )}

            <FlatList
                data={results}
                keyExtractor={(item) => item.file}
                renderItem={renderResultItem}
                contentContainerStyle={styles.resultsList}
                ListEmptyComponent={
                    hasSearched ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyIcon}>🔍</Text>
                            <Text style={styles.emptyText}>
                                「{query}」に一致する結果が見つかりませんでした
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyIcon}>💡</Text>
                            <Text style={styles.emptyText}>
                                キーワードを入力して検索
                            </Text>
                        </View>
                    )
                }
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#16213e',
    },
    searchSection: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#1a1a2e',
        borderBottomWidth: 1,
        borderBottomColor: '#0f3460',
    },
    searchInputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#0f3460',
        borderRadius: 12,
        paddingHorizontal: 12,
    },
    searchIcon: {
        fontSize: 18,
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
        color: '#fff',
    },
    clearButton: {
        padding: 8,
    },
    clearButtonText: {
        fontSize: 14,
        color: '#888',
    },
    searchButton: {
        marginLeft: 12,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#e94560',
        justifyContent: 'center',
    },
    searchButtonDisabled: {
        backgroundColor: '#666',
    },
    searchButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    resultCount: {
        padding: 16,
        fontSize: 14,
        color: '#888',
    },
    resultsList: {
        padding: 16,
        paddingTop: 0,
    },
    resultCard: {
        backgroundColor: '#1a1a2e',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
    },
    resultDate: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#e94560',
        marginBottom: 12,
    },
    resultItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    resultBullet: {
        fontSize: 14,
        color: '#888',
        marginRight: 8,
    },
    resultContent: {
        flex: 1,
        fontSize: 14,
        color: '#ccc',
    },
    moreItems: {
        fontSize: 12,
        color: '#666',
        marginTop: 8,
        textAlign: 'right',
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
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
        paddingHorizontal: 32,
    },
});

export default SearchScreen;
