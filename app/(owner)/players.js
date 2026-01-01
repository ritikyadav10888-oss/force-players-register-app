import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { Title, Text, Card, Avatar, Surface, useTheme, Divider, List, Searchbar } from 'react-native-paper';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PlayersScreen() {
    const theme = useTheme();
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchAllPlayers = async () => {
        try {
            // Fetch from master_players collection for deduplicated view
            const playersQuery = query(collection(db, 'master_players'));
            const querySnapshot = await getDocs(playersQuery);

            const list = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() });
            });

            // Sort by latest activity (most recent first)
            list.sort((a, b) => new Date(b.lastActiveAt || 0) - new Date(a.lastActiveAt || 0));
            setPlayers(list);
        } catch (error) {
            console.error("Error fetching players:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllPlayers();
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchAllPlayers();
        setRefreshing(false);
    }, []);

    const filteredPlayers = players.filter(player =>
        (player.playerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (player.latestTeamName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (player.phoneNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Surface style={styles.header} elevation={2}>
                <Title style={styles.headerTitle}>Master Player Database</Title>
                <Text style={{ fontSize: 12, color: 'gray', marginBottom: 10 }}>
                    Unique players across all tournaments
                </Text>
                <Searchbar
                    placeholder="Search name, team, or phone"
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                />
            </Surface>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
                }
            >
                {loading ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
                ) : filteredPlayers.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Avatar.Icon size={80} icon="account-search" style={{ backgroundColor: '#f0f0f0' }} color="gray" />
                        <Text style={{ marginTop: 20, color: 'gray' }}>
                            {searchQuery ? "No matching players found." : "No players registered yet."}
                        </Text>
                    </View>
                ) : (
                    <Surface style={styles.listContainer} elevation={1}>
                        {filteredPlayers.map((player, index) => (
                            <React.Fragment key={player.id}>
                                <List.Item
                                    title={player.playerName}
                                    description={`Team: ${player.latestTeamName || 'Solo'} • ${player.phoneNumber}`}
                                    left={props => (
                                        <Avatar.Text
                                            size={44}
                                            label={player.playerName?.charAt(0) || 'P'}
                                            style={{ alignSelf: 'center', backgroundColor: theme.colors.primaryContainer }}
                                            labelStyle={{ color: theme.colors.primary }}
                                        />
                                    )}
                                    right={props => (
                                        <View style={styles.rightContent}>
                                            <Text style={styles.dateText}>
                                                {player.lastActiveAt ? new Date(player.lastActiveAt).toLocaleDateString() : 'N/A'}
                                            </Text>
                                            <Text style={[styles.statusText, { color: 'green' }]}>
                                                ACTIVE
                                            </Text>
                                        </View>
                                    )}
                                    titleStyle={{ fontWeight: 'bold' }}
                                />
                                {index < filteredPlayers.length - 1 && <Divider />}
                            </React.Fragment>
                        ))}
                    </Surface>
                )}
                <View style={{ height: 100 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        padding: 20,
        backgroundColor: 'white',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        marginBottom: 10
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 15
    },
    searchBar: {
        elevation: 0,
        backgroundColor: '#f5f5f5',
        borderRadius: 10
    },
    content: {
        padding: 15
    },
    listContainer: {
        backgroundColor: 'white',
        borderRadius: 15,
        overflow: 'hidden'
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100
    },
    rightContent: {
        justifyContent: 'center',
        alignItems: 'flex-end'
    },
    dateText: {
        fontSize: 10,
        color: 'gray'
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
        marginTop: 2
    }
});
