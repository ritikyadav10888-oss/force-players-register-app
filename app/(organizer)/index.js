import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Share, Alert, Image } from 'react-native';
import { Button, Title, Text, Card, Paragraph, ActivityIndicator, Surface, Chip, Avatar, useTheme, Modal, Portal, Divider, List, IconButton } from 'react-native-paper';
import { ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { collection, query, where, getDocs, getCountFromServer } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { useAuth } from '../../src/context/AuthContext';
import * as Linking from 'expo-linking';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function OrganizerDashboard() {
    const router = useRouter();
    const [tournaments, setTournaments] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user, logout } = useAuth();
    const theme = useTheme();
    const [selectedTournament, setSelectedTournament] = useState(null);
    const [detailsVisible, setDetailsVisible] = useState(false);

    useEffect(() => {
        if (user) fetchTournaments();
    }, [user]);

    const fetchTournaments = async () => {
        try {
            const q = query(collection(db, 'tournaments'), where('organizerId', '==', user.uid));
            const querySnapshot = await getDocs(q);

            // Fetch all data and counts in parallel
            const tournamentPromises = querySnapshot.docs.map(async (docSnapshot) => {
                const tData = docSnapshot.data();
                const playersColl = collection(db, 'tournaments', docSnapshot.id, 'players');
                const snapshot = await getCountFromServer(playersColl);
                const count = snapshot.data().count;

                return {
                    id: docSnapshot.id,
                    ...tData,
                    playerCount: count,
                    totalCollected: count * (tData.entryFee || 0)
                };
            });

            const list = await Promise.all(tournamentPromises);

            // Sort by latest
            list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setTournaments(list);
        } catch (error) {
            console.error("Error fetching tournaments:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCopyLink = async (id) => {
        const url = Linking.createURL(`tournament/${id}`);
        try {
            await Share.share({
                message: `🏆 Join our tournament! Register here: ${url}`,
                url: url,
                title: 'Tournament Registration'
            });
        } catch (error) {
            Alert.alert('Link', url);
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
                setSelectedTournament(item);
                setDetailsVisible(true);
            }}
            style={styles.cardContainer}
        >
            <Surface style={styles.premiumCard} elevation={4}>
                {/* Banner Section with Gradient Overlay */}
                <View style={styles.bannerContainer}>
                    {item.banner ? (
                        <Image source={{ uri: item.banner }} style={styles.premiumBanner} />
                    ) : (
                        <LinearGradient
                            colors={[theme.colors.primary, '#001946']}
                            style={styles.bannerPlaceholderPremium}
                        >
                            <MaterialCommunityIcons name="trophy-variant" size={50} color="rgba(255,255,255,0.4)" />
                        </LinearGradient>
                    )}
                    <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.8)']}
                        style={styles.bannerShadow}
                    />
                    <View style={styles.floatingTag}>
                        <Text style={styles.floatingTagText}>{item.gameName}</Text>
                    </View>
                    <View style={styles.bannerTextContainer}>
                        <Title style={styles.premiumTournamentName}>{item.name}</Title>
                        <View style={styles.entryFeeBadge}>
                            <Text style={styles.entryFeeText}>₹{item.entryFee}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.cardInfoBody}>
                    <View style={styles.quickInfoGrid}>
                        <View style={styles.quickInfoItem}>
                            <MaterialCommunityIcons name="clock-outline" size={16} color={theme.colors.primary} />
                            <Text style={styles.quickInfoText}>{item.startDate || 'TBA'}</Text>
                        </View>
                        <View style={styles.quickInfoItem}>
                            <MaterialCommunityIcons name="map-marker-outline" size={16} color="#FF5252" />
                            <Text style={styles.quickInfoText} numberOfLines={1}>{item.address || 'Online'}</Text>
                        </View>
                    </View>

                    <View style={styles.modernStatsGrid}>
                        <View style={styles.modernStatBox}>
                            <Text style={styles.modernStatValue}>{item.playerCount}</Text>
                            <Text style={styles.modernStatLabel}>PLAYERS</Text>
                        </View>
                        <View style={[styles.modernStatBox, { backgroundColor: '#E8F5E9' }]}>
                            <Text style={[styles.modernStatValue, { color: '#2E7D32' }]}>₹{item.totalCollected}</Text>
                            <Text style={styles.modernStatLabel}>EARNINGS</Text>
                        </View>
                        <View style={styles.modernStatBox}>
                            <Text style={styles.modernStatValue}>{item.maxParticipants || '∞'}</Text>
                            <Text style={styles.modernStatLabel}>SLOTS</Text>
                        </View>
                    </View>

                    <View style={styles.actionButtonsRow}>
                        <Button
                            mode="contained"
                            icon="account-group"
                            onPress={() => router.push(`/(organizer)/players/${item.id}`)}
                            style={styles.mainActionBtn}
                            labelStyle={styles.actionBtnLabel}
                        >
                            Players
                        </Button>
                        <View style={styles.secondaryActions}>
                            <IconButton
                                icon="share-variant"
                                mode="contained-tonal"
                                onPress={() => handleCopyLink(item.id)}
                                size={20}
                            />
                            <IconButton
                                icon="account-plus"
                                mode="contained-tonal"
                                onPress={() => router.push(`/tournament/${item.id}`)}
                                size={20}
                            />
                        </View>
                    </View>
                </View>
            </Surface>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Surface style={styles.header} elevation={2}>
                <View style={styles.headerContent}>
                    <View>
                        <Title>My Tournaments</Title>
                        <Text style={{ color: 'gray' }}>Manage your events</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Button icon="account" mode="text" onPress={() => router.push('/(organizer)/profile')} compact>Profile</Button>
                        <Button icon="logout" mode="text" onPress={() => logout()} compact>Logout</Button>
                    </View>
                </View>
            </Surface>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" /></View>
            ) : (
                <FlatList
                    data={tournaments}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={{ padding: 20, paddingBottom: 50 }}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Avatar.Icon size={80} icon="clipboard-text-off-outline" style={{ backgroundColor: '#eee' }} color="gray" />
                            <Text style={{ marginTop: 20, color: 'gray' }}>No tournaments assigned yet.</Text>
                        </View>
                    }
                />
            )}

            <Portal>
                <Modal
                    visible={detailsVisible}
                    onDismiss={() => setDetailsVisible(false)}
                    contentContainerStyle={styles.modalContainer}
                >
                    {selectedTournament && (
                        <View style={{ flex: 1 }}>
                            {/* Sticky Header with Immersive Banner */}
                            <View style={styles.modalHeaderContainer}>
                                {selectedTournament.banner ? (
                                    <Image source={{ uri: selectedTournament.banner }} style={styles.modalBannerPremium} />
                                ) : (
                                    <LinearGradient
                                        colors={[theme.colors.primary, '#010b1c']}
                                        style={styles.modalBannerPremium}
                                    >
                                        <MaterialCommunityIcons name="trophy-variant" size={80} color="rgba(255,255,255,0.2)" />
                                    </LinearGradient>
                                )}
                                <LinearGradient
                                    colors={['rgba(0,0,0,0.6)', 'transparent', 'rgba(0,0,0,0.8)']}
                                    style={StyleSheet.absoluteFill}
                                />
                                <View style={styles.modalHeaderTop}>
                                    <IconButton
                                        icon="close-circle"
                                        iconColor="white"
                                        size={30}
                                        onPress={() => setDetailsVisible(false)}
                                    />
                                </View>
                                <View style={styles.modalHeaderBottom}>
                                    <Title style={styles.modalTitlePremium}>{selectedTournament.name}</Title>
                                    <View style={styles.modalSubHeaderRow}>
                                        <Chip icon="gamepad-variant" style={styles.modalHeaderChip} textStyle={{ fontSize: 10 }}>{selectedTournament.gameName}</Chip>
                                        <Chip icon="currency-inr" style={[styles.modalHeaderChip, { backgroundColor: '#4CAF50' }]} textStyle={{ color: 'white', fontSize: 10 }}>₹{selectedTournament.entryFee}</Chip>
                                    </View>
                                </View>
                            </View>

                            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
                                {/* Quick Stats Section */}
                                <View style={styles.modalStatsSection}>
                                    <View style={styles.modalStatItem}>
                                        <MaterialCommunityIcons name="trophy-award" size={24} color="#FFD700" />
                                        <Text style={styles.modalStatLabel}>PRIZE POOL</Text>
                                        <Text style={styles.modalStatValue}>₹{selectedTournament.winningPrize}</Text>
                                    </View>
                                    <View style={styles.modalStatItem}>
                                        <MaterialCommunityIcons name="account-group" size={24} color="#2196F3" />
                                        <Text style={styles.modalStatLabel}>SLOTS</Text>
                                        <Text style={styles.modalStatValue}>{selectedTournament.maxParticipants || '∞'}</Text>
                                    </View>
                                    <View style={styles.modalStatItem}>
                                        <MaterialCommunityIcons name="calendar-check" size={24} color="#4CAF50" />
                                        <Text style={styles.modalStatLabel}>STARTING</Text>
                                        <Text style={styles.modalStatValue}>{selectedTournament.startDate}</Text>
                                    </View>
                                </View>

                                {/* Description Section */}
                                <View style={styles.modalSectionCard}>
                                    <View style={styles.sectionHeader}>
                                        <MaterialCommunityIcons name="text-subject" size={20} color={theme.colors.primary} />
                                        <Text style={styles.sectionTitle}>About Tournament</Text>
                                    </View>
                                    <Paragraph style={styles.modalDescriptionText}>
                                        {selectedTournament.description || "Join us for an epic gaming challenge. Compete with the best and win big!"}
                                    </Paragraph>
                                </View>

                                {/* Rules Section */}
                                <View style={styles.modalSectionCard}>
                                    <View style={styles.sectionHeader}>
                                        <MaterialCommunityIcons name="gavel" size={20} color="#FF9800" />
                                        <Text style={styles.sectionTitle}>Rules & Regulations</Text>
                                    </View>
                                    <Paragraph style={styles.modalDescriptionText}>
                                        {selectedTournament.rules || "Standard fair play rules apply. All decisions by organizers are final."}
                                    </Paragraph>
                                </View>

                                {/* Fine Details */}
                                <View style={styles.modalSectionCard}>
                                    <View style={styles.sectionHeader}>
                                        <MaterialCommunityIcons name="information-outline" size={20} color="#607D8B" />
                                        <Text style={styles.sectionTitle}>Venue & Registration</Text>
                                    </View>
                                    <List.Item
                                        title="Location"
                                        description={selectedTournament.address || "Online Event"}
                                        left={props => <List.Icon {...props} icon="map-marker" color="#F44336" />}
                                    />
                                    <List.Item
                                        title="Registration Deadline"
                                        description={selectedTournament.registrationLastDate}
                                        left={props => <List.Icon {...props} icon="clock-alert" color="#FF5722" />}
                                    />
                                </View>

                                <View style={{ height: 40 }} />
                            </ScrollView>

                            {/* Action Footer */}
                            <Surface elevation={4} style={styles.modalFooter}>
                                <Button
                                    mode="contained"
                                    onPress={() => setDetailsVisible(false)}
                                    style={styles.modalCloseBtnPremium}
                                    labelStyle={{ fontWeight: 'bold' }}
                                >
                                    BACK TO DASHBOARD
                                </Button>
                            </Surface>
                        </View>
                    )}
                </Modal>
            </Portal>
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
        // borderBottomLeftRadius: 20,
        // borderBottomRightRadius: 20
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    card: {
        marginBottom: 20,
        borderRadius: 15,
        overflow: 'hidden',
        backgroundColor: 'white'
    },
    bannerPlaceholder: {
        height: 120,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center'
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
    feeChip: {
        height: 28,
        backgroundColor: '#E8F5E9'
    },
    detailsRow: {
        flexDirection: 'row',
        marginTop: 10,
        flexWrap: 'wrap'
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 15,
        marginBottom: 5
    },
    detailText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 4,
        maxWidth: 150
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 10,
        gap: 6
    },
    miniChip: {
        height: 24,
        backgroundColor: '#E3F2FD',
        borderRadius: 6
    },
    miniChipText: {
        fontSize: 10,
        marginVertical: 0,
        marginHorizontal: 0
    },
    statsRow: {
        flexDirection: 'row',
        marginTop: 15,
        marginBottom: 5,
        justifyContent: 'space-between',
        backgroundColor: '#F8F9FA',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#f0f0f0'
    },
    stat: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center'
    },
    statValue: {
        fontWeight: 'bold',
        fontSize: 16
    },
    statLabel: {
        fontSize: 10,
        color: 'gray',
        textTransform: 'uppercase',
        marginTop: 2
    },
    cardActions: {
        paddingHorizontal: 15,
        paddingBottom: 15,
        gap: 10
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 50
    },
    // WOW STYLES
    cardContainer: {
        marginBottom: 25,
        marginHorizontal: 4
    },
    premiumCard: {
        borderRadius: 24,
        backgroundColor: 'white',
        overflow: 'hidden'
    },
    bannerContainer: {
        height: 180,
        position: 'relative',
        overflow: 'hidden'
    },
    premiumBanner: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover'
    },
    bannerPlaceholderPremium: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center'
    },
    bannerShadow: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '60%'
    },
    floatingTag: {
        position: 'absolute',
        top: 15,
        left: 15,
        backgroundColor: 'rgba(255,255,255,0.9)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20
    },
    floatingTagText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#333',
        textTransform: 'uppercase'
    },
    bannerTextContainer: {
        position: 'absolute',
        bottom: 15,
        left: 15,
        right: 15,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end'
    },
    premiumTournamentName: {
        color: 'white',
        fontSize: 22,
        fontWeight: 'bold',
        flex: 1,
        marginRight: 10,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10
    },
    entryFeeBadge: {
        backgroundColor: '#4CAF50',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12
    },
    entryFeeText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 14
    },
    cardInfoBody: {
        padding: 20
    },
    quickInfoGrid: {
        flexDirection: 'row',
        marginBottom: 20
    },
    quickInfoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 20
    },
    quickInfoText: {
        fontSize: 13,
        color: '#666',
        marginLeft: 6,
        fontWeight: '500'
    },
    modernStatsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 25
    },
    modernStatBox: {
        flex: 1,
        backgroundColor: '#F3F4F6',
        padding: 12,
        borderRadius: 16,
        alignItems: 'center',
        marginHorizontal: 4
    },
    modernStatValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111827'
    },
    modernStatLabel: {
        fontSize: 9,
        color: '#6B7280',
        fontWeight: 'bold',
        marginTop: 4,
        letterSpacing: 0.5
    },
    actionButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    mainActionBtn: {
        flex: 1,
        borderRadius: 14,
        height: 48,
        justifyContent: 'center'
    },
    actionBtnLabel: {
        fontWeight: 'bold',
        fontSize: 16
    },
    secondaryActions: {
        flexDirection: 'row',
        marginLeft: 10
    },
    modalContainer: {
        backgroundColor: '#F8F9FA',
        margin: 0,
        borderRadius: 0,
        height: '100%',
        width: '100%',
    },
    modalHeaderContainer: {
        height: 250,
        position: 'relative',
    },
    modalBannerPremium: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover'
    },
    modalHeaderTop: {
        position: 'absolute',
        top: 40,
        right: 15,
        zIndex: 10
    },
    modalHeaderBottom: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20
    },
    modalTitlePremium: {
        color: 'white',
        fontSize: 28,
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10
    },
    modalSubHeaderRow: {
        flexDirection: 'row',
        marginTop: 10,
        gap: 10
    },
    modalHeaderChip: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        height: 28,
        borderRadius: 8
    },
    modalBody: {
        flex: 1,
        padding: 20,
    },
    modalStatsSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginTop: -40,
        elevation: 6,
        marginBottom: 20
    },
    modalStatItem: {
        alignItems: 'center',
        flex: 1
    },
    modalStatLabel: {
        fontSize: 9,
        color: '#666',
        fontWeight: 'bold',
        marginTop: 8,
        letterSpacing: 1
    },
    modalStatValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 2
    },
    modalSectionCard: {
        backgroundColor: 'white',
        borderRadius: 20,
        padding: 20,
        marginBottom: 15,
        elevation: 1
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333'
    },
    modalDescriptionText: {
        fontSize: 14,
        lineHeight: 22,
        color: '#555',
    },
    modalFooter: {
        padding: 20,
        backgroundColor: 'white',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        elevation: 10
    },
    modalCloseBtnPremium: {
        height: 50,
        justifyContent: 'center',
        borderRadius: 15
    }
});
