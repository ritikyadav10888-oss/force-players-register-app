import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, Alert, RefreshControl } from 'react-native';
import { Title, Text, Card, Avatar, Surface, useTheme, Divider, Searchbar, Button, ActivityIndicator, List, IconButton, Chip } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../src/config/firebase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function TournamentPlayersScreen() {
    const { id } = useLocalSearchParams();
    const theme = useTheme();
    const router = useRouter();
    const [players, setPlayers] = useState([]);
    const [tournament, setTournament] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchData = async () => {
        try {
            // Fetch Tournament Info
            const tDoc = await getDoc(doc(db, 'tournaments', id));
            if (tDoc.exists()) setTournament(tDoc.data());

            // Fetch Players
            const q = query(collection(db, 'tournaments', id, 'players'));
            const querySnapshot = await getDocs(q);
            const list = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() });
            });

            // Sort by registration time
            list.sort((a, b) => new Date(b.registeredAt) - new Date(a.registeredAt));
            setPlayers(list);
        } catch (error) {
            console.error("Error fetching player list:", error);
            Alert.alert("Error", "Could not fetch player list.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchData();
    }, [id]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    }, []);

    const filteredPlayers = players.filter(p =>
        (p.playerName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.teamName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.registrationNumber || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleCall = (phone) => {
        Alert.alert('Contact Player', `Calling ${phone}... (Feature in progress)`);
    };

    const renderPlayer = ({ item: player }) => (
        <Card style={styles.playerCard} mode="outlined">
            <Card.Content style={styles.cardContent}>
                <View style={styles.playerInfo}>
                    <Avatar.Text
                        size={40}
                        label={player.playerName?.[0]?.toUpperCase() || 'P'}
                        style={{ backgroundColor: theme.colors.primaryContainer }}
                        labelStyle={{ color: theme.colors.primary }}
                    />
                    <View style={styles.nameContainer}>
                        <Text style={styles.playerName}>{player.playerName}</Text>
                        <Text style={styles.teamName}>Team: {player.teamName}</Text>
                    </View>
                    <IconButton
                        icon="phone"
                        mode="contained"
                        containerColor={theme.colors.primary}
                        iconColor="white"
                        onPress={() => handleCall(player.phone)}
                    />
                </View>
                <Divider style={styles.divider} />
                <View style={styles.bottomRow}>
                    <View>
                        <Text style={styles.label}>Reg ID</Text>
                        <Text style={styles.value}>{player.registrationNumber}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.label}>Phone</Text>
                        <Text style={styles.value}>{player.phone}</Text>
                    </View>
                </View>
            </Card.Content>
        </Card>
    );

    return (
        <SafeAreaView style={styles.container}>
            <Surface style={styles.header} elevation={1}>
                <View style={styles.headerTop}>
                    <IconButton icon="arrow-left" onPress={() => router.back()} />
                    <Title style={styles.title} numberOfLines={1}>
                        {tournament?.name || 'Loading...'}
                    </Title>
                    <View style={{ width: 40 }} />
                </View>
                <Searchbar
                    placeholder="Search players or teams"
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                    elevation={0}
                />
                <View style={styles.statsRow}>
                    <Chip icon="account-group" compact style={styles.chip}>{players.length} Total</Chip>
                    <Chip icon="check-decagram" compact style={styles.chip} selectedColor="#4CAF50">Verified</Chip>
                </View>
            </Surface>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" /></View>
            ) : (
                <FlatList
                    data={filteredPlayers}
                    renderItem={renderPlayer}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="account-search-outline" size={60} color="#ccc" />
                            <Text style={styles.emptyText}>No players found.</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA'
    },
    header: {
        backgroundColor: 'white',
        paddingBottom: 15,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 5
    },
    title: {
        flex: 1,
        textAlign: 'center',
        fontSize: 18,
        fontWeight: 'bold'
    },
    searchBar: {
        backgroundColor: '#F1F3F5',
        marginHorizontal: 15,
        borderRadius: 12,
        height: 45
    },
    statsRow: {
        flexDirection: 'row',
        paddingHorizontal: 15,
        marginTop: 10,
        gap: 10
    },
    chip: {
        backgroundColor: '#f0f0f0',
        height: 30
    },
    list: {
        padding: 15,
        paddingBottom: 50
    },
    playerCard: {
        marginBottom: 12,
        borderRadius: 15,
        backgroundColor: 'white',
        borderColor: '#eee'
    },
    cardContent: {
        padding: 12
    },
    playerInfo: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    nameContainer: {
        flex: 1,
        marginLeft: 12
    },
    playerName: {
        fontSize: 16,
        fontWeight: 'bold'
    },
    teamName: {
        fontSize: 13,
        color: '#666'
    },
    divider: {
        marginVertical: 10,
        backgroundColor: '#f5f5f5'
    },
    bottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between'
    },
    label: {
        fontSize: 10,
        color: '#999',
        textTransform: 'uppercase',
        letterSpacing: 1
    },
    value: {
        fontSize: 13,
        fontWeight: '500',
        color: '#333'
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100
    },
    emptyText: {
        marginTop: 10,
        color: '#999'
    }
});
