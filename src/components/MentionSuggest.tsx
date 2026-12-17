import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { VariableOption } from '../services/VariableService';

interface MentionSuggestProps {
    query: string;
    options: VariableOption[];
    onSelect: (value: string, replaceLength: number) => void;
}

export const MentionSuggest: React.FC<MentionSuggestProps> = ({ query, options, onSelect }) => {
    const [subOptions, setSubOptions] = useState<{id: string, label: string}[] | null>(null);
    const [loading, setLoading] = useState(false);

    const filtered = options.filter(o => o.trigger.startsWith(query) || query === '');

    const handleSelect = async (option: VariableOption) => {
        if (option.type === 'list' && option.getSubOptions) {
            setLoading(true);
            const subs = await option.getSubOptions();
            setSubOptions(subs);
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            const val = await option.getValue();
            // If query is empty, it's a direct insertion from the toolbar, so replaceLength is 0.
            // Otherwise, it replaces the '$' plus the query string.
            const replaceLen = query === '' ? 0 : query.length + 1;
            onSelect(val, replaceLen);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    const handleSubSelect = (subLabel: string) => {
        const replaceLen = query === '' ? 0 : query.length + 1;
        onSelect(subLabel, replaceLen);
        setSubOptions(null);
    };

    if (filtered.length === 0 && !subOptions) {
        return null;
    }

    return (
        <View style={styles.container}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always">
                {loading ? (
                    <View style={styles.loading}>
                        <ActivityIndicator size="small" color="#007AFF" />
                        <Text style={styles.loadingText}>取得中...</Text>
                    </View>
                ) : subOptions ? (
                    subOptions.map(sub => (
                        <TouchableOpacity key={sub.id} style={styles.pill} onPress={() => handleSubSelect(sub.label)}>
                            <Text style={styles.pillText}>{sub.label}</Text>
                        </TouchableOpacity>
                    ))
                ) : (
                    filtered.map(opt => (
                        <TouchableOpacity key={opt.id} style={styles.pill} onPress={() => handleSelect(opt)}>
                            <Text style={styles.pillText}>{opt.label}</Text>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 10,
        backgroundColor: '#f5f5f5',
        borderTopWidth: 1,
        borderColor: '#eee',
    },
    pill: {
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#ddd',
    },
    pillText: {
        fontSize: 14,
        color: '#333',
    },
    loading: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    loadingText: {
        marginLeft: 8,
        color: '#666',
    }
});
