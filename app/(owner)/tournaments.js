import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Image, Dimensions } from 'react-native';
import { Title, Text, Card, Avatar, Surface, useTheme, Divider, List, Searchbar, Chip, FAB, Paragraph } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { collection, query, getDocs, orderBy, where } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function TournamentsScreen() {
    const theme = useTheme();
    const router = useRouter();
    const { user } = useAuth();
    const [tournaments, setTournaments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchTournaments = async () => {
        try {
            if (!user) return;
            const q = query(
                collection(db, 'tournaments'),
                where('createdBy', '==', user.uid)
            );
            const querySnapshot = await getDocs(q);

            const list = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() });
            });

            // Sort in memory to avoid needing a Firestore composite index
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

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Surface style={styles.header} elevation={2}>
                <Title style={styles.headerTitle}>Active Tournaments</Title>
                <Searchbar
                    placeholder="Search tournaments, games or organizers"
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
                ) : filteredTournaments.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Avatar.Icon size={80} icon="trophy-variant-outline" style={{ backgroundColor: '#f0f0f0' }} color="gray" />
                        <Text style={{ marginTop: 20, color: 'gray' }}>
                            {searchQuery ? "No matching tournaments found." : "No tournaments created yet."}
                        </Text>
                    </View>
                ) : (
                    filteredTournaments.map((tournament) => (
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
                                    <Chip icon="calendar" style={styles.dateChip} textStyle={{ fontSize: 10 }}>
                                        {tournament.startDate}
                                    </Chip>
                                </View>

                                {tournament.description ? (
                                    <Paragraph numberOfLines={2} style={styles.description}>
                                        {tournament.description}
                                    </Paragraph>
                                ) : null}

                                <Divider style={styles.divider} />

                                <View style={styles.detailsGrid}>
                                    <View style={styles.detailItem}>
                                        <MaterialCommunityIcons name="account-tie" size={16} color={theme.colors.primary} />
                                        <Text style={styles.detailText}>{tournament.organizerName || 'N/A'}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <MaterialCommunityIcons name="currency-inr" size={16} color="green" />
                                        <Text style={styles.detailText}>Fee: ₹{tournament.entryFee}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <MaterialCommunityIcons name="trophy-award" size={16} color="#FF9800" />
                                        <Text style={styles.detailText}>Prize: {tournament.winningPrize || 'N/A'}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <MaterialCommunityIcons name="account-group" size={16} color="#2196F3" />
                                        <Text style={styles.detailText}>{tournament.entryType} ({tournament.maxParticipants || '∞'})</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <MaterialCommunityIcons name="face-man" size={16} color="#9C27B0" />
                                        <Text style={styles.detailText}>Age: {tournament.ageGroup || 'Any'}</Text>
                                    </View>
                                </View>

                                <View style={styles.footerInfo}>
                                    <View style={styles.lastDateContainer}>
                                        <MaterialCommunityIcons name="clock-alert-outline" size={14} color="#F44336" />
                                        <Text style={styles.lastDateText}>Reg. Ends: {tournament.registrationLastDate || 'N/A'}</Text>
                                    </View>
                                    {tournament.address && (
                                        <View style={styles.addressRow}>
                                            <MaterialCommunityIcons name="map-marker" size={14} color="#666" />
                                            <Text style={styles.addressText} numberOfLines={3}>{tournament.address}</Text>
                                        </View>
                                    )}
                                </View>
                            </Card.Content>

                            <Divider />

                            <Card.Actions style={styles.cardActions}>
                                <Button
                                    mode="outlined"
                                    icon="share-variant"
                                    onPress={() => Alert.alert('Share Link', `Tournament Link: tournament/${tournament.id}`)}
                                >
                                    Share
                                </Button>
                                <Button
                                    mode="contained"
                                    icon="account-plus"
                                    onPress={() => {
                                        Alert.alert('Mock Action', 'Checking tournament status...', [{ text: 'Join', onPress: () => router.push(`/tournament/${tournament.id}`) }]);
                                    }}
                                >
                                    Join / Register
                                </Button>
                            </Card.Actions>
                        </Card>
                    ))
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
    card: {
        marginBottom: 20,
        borderRadius: 15,
        backgroundColor: 'white',
        overflow: 'hidden'
    },
    cardBanner: {
        height: 150,
    },
    bannerPlaceholder: {
        height: 120,
        backgroundColor: '#f9f9f9',
        justifyContent: 'center',
        alignItems: 'center'
    },
    cardContent: {
        paddingTop: 10
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 5
    },
    tournamentName: {
        fontSize: 18,
        fontWeight: 'bold',
        lineHeight: 22
    },
    gameName: {
        fontSize: 14,
        color: 'gray',
        marginTop: 2
    },
    description: {
        fontSize: 12,
        color: '#666',
        marginTop: 5
    },
    dateChip: {
        height: 28,
        backgroundColor: '#e8f0fe'
    },
    divider: {
        marginVertical: 12
    },
    detailsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '45%',
        marginBottom: 8
    },
    detailText: {
        marginLeft: 6,
        fontSize: 12,
        color: '#444',
        fontWeight: '500'
    },
    footerInfo: {
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 0.5,
        borderTopColor: '#eee',
    },
    lastDateContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 5
    },
    lastDateText: {
        fontSize: 11,
        color: '#F44336',
        marginLeft: 5,
        fontWeight: 'bold'
    },
    addressRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    addressText: {
        fontSize: 11,
        color: '#666',
        marginLeft: 5,
        flex: 1
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100
    },
    cardActions: {
        justifyContent: 'flex-end',
        paddingHorizontal: 15,
        paddingBottom: 10,
        gap: 8
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 85,
        backgroundColor: '#0D47A1',
    }
});
