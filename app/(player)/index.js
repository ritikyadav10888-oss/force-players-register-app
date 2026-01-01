import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Image, Dimensions, FlatList } from 'react-native';
import { Title, Text, Card, Avatar, Surface, useTheme, Divider, Searchbar, Chip, Button } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function PlayerDashboard() {
    const theme = useTheme();
    const router = useRouter();
    const { logout, userData } = useAuth();
    const [tournaments, setTournaments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchTournaments = async () => {
        try {
            // Players see ALL tournaments
            const q = query(collection(db, 'tournaments'));
            const querySnapshot = await getDocs(q);

            const list = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() });
            });

            // Sort by latest
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setTournaments(list);
        } catch (error) {
            console.error("Error fetching tournaments:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTournaments();
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchTournaments();
        setRefreshing(false);
    }, []);

    const filteredTournaments = tournaments.filter(t =>
        (t.name || t.gameName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.organizerName || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const renderTournamentItem = useCallback(({ item: tournament }) => (
        <Card key={tournament.id} style={styles.card} mode="elevated">
            {tournament.banner ? (
                <Card.Cover source={{ uri: tournament.banner }} style={styles.cardBanner} />
            ) : (
                <View style={styles.bannerPlaceholder}>
                    <MaterialCommunityIcons name="trophy" size={50} color="#ddd" />
                </View>
            )}

            <Card.Content style={styles.cardContent}>
                <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                        <Title style={styles.tournamentName}>{tournament.name}</Title>
                        <Text style={styles.gameName}>{tournament.gameName}</Text>
                    </View>
                    <View style={styles.feeContainer}>
                        <Text style={styles.feeLabel}>Entry Fee</Text>
                        <Text style={styles.feeValue}>₹{tournament.entryFee}</Text>
                    </View>
                </View>

                <View style={styles.detailsGrid}>
                    <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="calendar" size={16} color={theme.colors.primary} />
                        <Text style={styles.detailText}>{tournament.startDate}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="account-group" size={16} color="#2196F3" />
                        <Text style={styles.detailText}>{tournament.entryType}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="trophy-award" size={16} color="#FF9800" />
                        <Text style={styles.detailText}>Prize: {tournament.winningPrize || 'N/A'}</Text>
                    </View>
                    <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="map-marker" size={16} color="#F44336" />
                        <Text style={styles.detailText} numberOfLines={1}>{tournament.address || 'Online'}</Text>
                    </View>
                </View>

                <Divider style={styles.divider} />

                <View style={styles.footer}>
                    <View style={styles.organizerInfo}>
                        <Avatar.Text size={24} label={tournament.organizerName?.[0] || 'O'} style={{ backgroundColor: '#E3F2FD' }} labelStyle={{ fontSize: 10, color: theme.colors.primary }} />
                        <Text style={styles.organizerName}>{tournament.organizerName}</Text>
                    </View>
                    <Button
                        mode="contained"
                        onPress={() => router.push(`/tournament/${tournament.id}`)}
                        style={styles.joinButton}
                        labelStyle={{ fontWeight: 'bold' }}
                    >
                        Join Now
                    </Button>
                </View>
            </Card.Content>
        </Card>
    ), [theme.colors.primary, router]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: '#F8F9FA' }]}>
            <Surface style={styles.header} elevation={2}>
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.welcomeText}>Hello, Player 👋</Text>
                        <Title style={styles.headerTitle}>Find Tournaments</Title>
                    </View>
                    <Button
                        icon="logout"
                        mode="text"
                        onPress={logout}
                        textColor="#666"
                    >
                        Logout
                    </Button>
                </View>
                <Searchbar
                    placeholder="Search by game, name or organizer"
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                    elevation={0}
                />
            </Surface>

            <FlatList
                data={filteredTournaments}
                renderItem={renderTournamentItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
                }
                initialNumToRender={5}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews={true}
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 50 }} />
                    ) : (
                        <View style={styles.emptyState}>
                            <Avatar.Icon size={80} icon="trophy-outline" style={{ backgroundColor: '#f0f0f0' }} color="gray" />
                            <Text style={{ marginTop: 20, color: 'gray' }}>
                                {searchQuery ? "No matching tournaments found." : "No active tournaments available."}
                            </Text>
                        </View>
                    )
                }
                ListFooterComponent={<View style={{ height: 50 }} />}
            />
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
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
        paddingBottom: 25
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20
    },
    welcomeText: {
        fontSize: 14,
        color: 'gray'
    },
    headerTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        marginTop: -5
    },
    searchBar: {
        backgroundColor: '#F1F3F5',
        borderRadius: 12,
        height: 50
    },
    content: {
        padding: 15
    },
    card: {
        marginBottom: 20,
        borderRadius: 20,
        backgroundColor: 'white',
        overflow: 'hidden',
        elevation: 3
    },
    cardBanner: {
        height: 160,
    },
    bannerPlaceholder: {
        height: 120,
        backgroundColor: '#f9f9f9',
        justifyContent: 'center',
        alignItems: 'center'
    },
    cardContent: {
        padding: 15
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 15
    },
    tournamentName: {
        fontSize: 20,
        fontWeight: 'bold',
        lineHeight: 24
    },
    gameName: {
        fontSize: 14,
        color: '#6c757d',
        marginTop: 2
    },
    feeContainer: {
        alignItems: 'flex-end'
    },
    feeLabel: {
        fontSize: 10,
        color: 'gray',
        textTransform: 'uppercase'
    },
    feeValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#2E7D32'
    },
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 15
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '50%',
        marginBottom: 10
    },
    detailText: {
        marginLeft: 8,
        fontSize: 13,
        color: '#495057'
    },
    divider: {
        marginBottom: 15
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    organizerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1
    },
    organizerName: {
        marginLeft: 8,
        fontSize: 12,
        color: '#6c757d',
        fontWeight: '500'
    },
    joinButton: {
        borderRadius: 10,
        paddingHorizontal: 10
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100
    }
});
