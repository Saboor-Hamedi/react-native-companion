import React, { useState, useEffect } from 'react';
import { View, TextInput, StyleSheet, Pressable, Text, FlatList, Keyboard, ActivityIndicator } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useAuth } from '@/services/AuthContext';
import { getApiBase } from '@/utils/apiBase';
import { shadows } from '@/constants/Theme';


interface SearchComponentProps {
  onSearch: (query: string) => void;
}

export default function SearchComponent({ onSearch }: SearchComponentProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const { user } = useAuth();
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (isFocused && user?.id) {
      loadHistory();
    }
  }, [isFocused, user]);

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await fetch(`${getApiBase()}/api/search/history?userId=${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data.map((d: any) => d.query));
      }
    } catch(e) {} finally {
      setLoadingHistory(false);
    }
  };

  const removeHistory = async (q: string) => {
    try {
      setHistory(prev => prev.filter(h => h !== q));
      await fetch(`${getApiBase()}/api/search/history?userId=${user?.id}&query=${encodeURIComponent(q)}`, { method: 'DELETE' });
    } catch(e) {}
  };

  const clearAllHistory = async () => {
    try {
      setHistory([]);
      await fetch(`${getApiBase()}/api/search/history?userId=${user?.id}`, { method: 'DELETE' });
    } catch(e) {}
  };

  const handleSearch = (text: string) => {
    setQuery(text);
    onSearch(text);
    Keyboard.dismiss();
    setIsFocused(false);
  };

  const handleClear = () => {
    setQuery('');
    onSearch('');
  };

  return (
    <View style={styles.container}>
      <View style={[styles.searchBar, isFocused && styles.searchBarFocused]}>
        <Feather name="search" size={20} color={isFocused ? "#0F172A" : "#94A3B8"} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search for study notes..."
          placeholderTextColor="#94A3B8"
          value={query}
          onChangeText={setQuery}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          onSubmitEditing={(e) => handleSearch(e.nativeEvent.text)}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <Pressable onPress={handleClear} style={{ padding: 4 }}>
            <Feather name="x-circle" size={18} color="#94A3B8" />
          </Pressable>
        )}
      </View>

      {isFocused && (
        <View style={[styles.dropdown, shadows.md]}>
          <View style={styles.dropdownHeader}>
            <Text style={styles.recentText}>Recent Searches</Text>
            {history.length > 0 && (
              <Pressable onPress={clearAllHistory}>
                <Text style={styles.clearText}>Clear All</Text>
              </Pressable>
            )}
          </View>
          
          {loadingHistory ? (
            <ActivityIndicator style={{ padding: 20 }} />
          ) : history.length === 0 ? (
            <Text style={styles.emptyText}>No recent searches</Text>
          ) : (
            <FlatList
              data={history}
              keyExtractor={item => item}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <View style={styles.historyItem}>
                  <Pressable style={styles.historyRow} onPress={() => handleSearch(item)}>
                    <Feather name="clock" size={16} color="#94A3B8" />
                    <Text style={styles.historyItemText}>{item}</Text>
                  </Pressable>
                  <Pressable onPress={() => removeHistory(item)} style={{ padding: 8 }}>
                    <Feather name="x" size={16} color="#CBD5E1" />
                  </Pressable>
                </View>
              )}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 9999,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  searchBarFocused: {
    backgroundColor: '#FFFFFF',
    borderColor: '#0F172A',
    shadowOpacity: 0.1,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    marginLeft: 10,
    fontSize: 16,
    color: '#0F172A',
  },
  dropdown: {
    position: 'absolute',
    top: 56,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxHeight: 320,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recentText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  clearText: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '500',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingVertical: 14,
  },
  historyItemText: {
    marginLeft: 12,
    fontSize: 15,
    color: '#334155',
  },
  emptyText: {
    padding: 20,
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 14,
  }
});
