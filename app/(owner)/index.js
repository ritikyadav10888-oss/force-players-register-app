import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Image } from 'react-native';
import { Button, Title, Text, Card, Avatar, Surface, useTheme, Divider, List, Modal, Portal, Searchbar, FAB } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { collection, query, where, getDocs, getCountFromServer } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function OwnerDashboard() {
    const router = useRouter();
    const { logout, userData } = useAuth();
    const theme = useTheme();

    const [organizers, setOrganizers] = useState([]);
    const [tournamentCount, setTournamentCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Modal state
    const [selectedOrganizer, setSelectedOrganizer] = useState(null);
    const [modalVisible, setModalVisible] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    }, []);

    const fetchData = async () => {
        try {
            // Speed up count with getCountFromServer
            const tourneyColl = collection(db, 'tournaments');
            const countSnapshot = await getCountFromServer(tourneyColl);
            setTournamentCount(countSnapshot.data().count);

            // Fetch Organizers
            const organizersQuery = query(collection(db, 'users'), where('role', '==', 'organizer'));
            const organizersSnapshot = await getDocs(organizersQuery);

            const list = [];
            for (const doc of organizersSnapshot.docs) {
                const orgData = doc.data();

                // Get count for this specific organizer efficiently
                const assignedQuery = query(tourneyColl, where('organizerId', '==', doc.id));
                const assignedCountSnapshot = await getCountFromServer(assignedQuery);
                const assignedCount = assignedCountSnapshot.data().count;

                list.push({
                    id: doc.id,
                    ...orgData,
                    assignedTournaments: assignedCount,
                    isActive: assignedCount > 0
                });
            }
            // Sort by name
            list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            setOrganizers(list);

        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    const showDetails = (organizer) => {
        setSelectedOrganizer(organizer);
        setModalVisible(true);
    };

    const hideModal = () => {
        setModalVisible(false);
        setSelectedOrganizer(null);
    };

    const filteredOrganizers = organizers.filter(org =>
        (org.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (org.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (org.phone || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Portal>
                <Modal visible={modalVisible} onDismiss={hideModal} contentContainerStyle={styles.modalContent}>
                    {selectedOrganizer && (
                        <ScrollView>
                            <View style={styles.modalHeader}>
                                {selectedOrganizer.profilePic ? (
                                    <Avatar.Image size={80} source={{ uri: selectedOrganizer.profilePic }} />
                                ) : (
                                    <Avatar.Icon size={80} icon="account" />
                                )}
                                <Title style={styles.modalTitle}>{selectedOrganizer.name}</Title>
                                <Text style={styles.modalSubtitle}>Verified Organizer</Text>
                            </View>

                            <Divider style={styles.modalDivider} />

                            <List.Item
                                title="Email"
                                description={selectedOrganizer.email}
                                left={props => <List.Icon {...props} icon="email" />}
                            />
                            <List.Item
                                title="Phone"
                                description={selectedOrganizer.phone || 'N/A'}
                                left={props => <List.Icon {...props} icon="phone" />}
                            />
                            <List.Item
                                title="Address"
                                description={selectedOrganizer.address || 'N/A'}
                                left={props => <List.Icon {...props} icon="map-marker" />}
                                descriptionNumberOfLines={4}
                            />
                            <List.Item
                                title="ID Card / Aadhar"
                                description={selectedOrganizer.idCardNumber || 'N/A'}
                                left={props => <List.Icon {...props} icon="card-account-details" />}
                            />

                            {selectedOrganizer.aadharPhoto && (
                                <View style={styles.idPhotoContainer}>
                                    <Text style={styles.idPhotoLabel}>ID Document Photo:</Text>
                                    <Image
                                        source={{ uri: selectedOrganizer.aadharPhoto }}
                                        style={styles.idPhotoImage}
                                        resizeMode="contain"
                                    />
                                </View>
                            )}

                            <View style={styles.modalActions}>
                                <Button
                                    mode="outlined"
                                    onPress={() => {
                                        hideModal();
                                        router.push({
                                            pathname: '/(owner)/edit-organizer',
                                            params: { organizerId: selectedOrganizer.id }
                                        });
                                    }}
                                    style={styles.modalActionButton}
                                    icon="account-edit"
                                >
                                    Edit Details
                                </Button>
                                <Button mode="contained" onPress={hideModal} style={styles.modalActionButton}>
                                    Close
                                </Button>
                            </View>
                        </ScrollView>
                    )}
                </Modal>
            </Portal>

            {/* Header Section */}
            <Surface style={styles.header} elevation={2}>
                <View style={styles.headerContent}>
                    <View>
                        <Text style={{ color: 'gray' }}>Welcome back,</Text>
                        <Title style={{ marginTop: -4 }}>{userData?.name}</Title>
                    </View>
                    <Button icon="logout" mode="text" onPress={() => logout()} compact>
                        Logout
                    </Button>
                </View>
            </Surface>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
                }
            >
                {/* Status Section */}
                <View style={styles.statusSection}>
                    <Surface style={styles.statusCard} elevation={1}>
                        <MaterialCommunityIcons name="account-group" size={24} color="#0D47A1" />
                        <Title style={styles.statusValue}>{organizers.length}</Title>
                        <Text style={styles.statusLabel}>Total Organizers</Text>
                    </Surface>

                    <Surface style={styles.statusCard} elevation={1}>
                        <MaterialCommunityIcons name="trophy" size={24} color="#FFC107" />
                        <Title style={styles.statusValue}>{tournamentCount}</Title>
                        <Text style={styles.statusLabel}>Active Events</Text>
                    </Surface>

                    <Surface style={styles.statusCard} elevation={1}>
                        <MaterialCommunityIcons name="check-decagram" size={24} color="#4CAF50" />
                        <Title style={[styles.statusValue, { color: '#4CAF50', fontSize: 14, marginTop: 12 }]}>LIVE</Title>
                        <Text style={styles.statusLabel}>System Status</Text>
                    </Surface>
                </View>

                <Title style={[styles.sectionTitle, { marginTop: 10 }]}>Organizers List</Title>

                <Searchbar
                    placeholder="Search Organizers"
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                />

                {loading ? (
                    <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 20 }} />
                ) : filteredOrganizers.length === 0 ? (
                    <Surface style={styles.emptyState} elevation={1}>
                        <Text style={{ color: 'gray' }}>{searchQuery ? "No matching organizers found." : "No organizers found."}</Text>
                    </Surface>
                ) : (
                    <Surface style={styles.listSection} elevation={1}>
                        {filteredOrganizers.map((organizer, index) => (
                            <React.Fragment key={organizer.id}>
                                <List.Item
                                    title={
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Text style={{ fontWeight: 'bold', fontSize: 16 }}>{organizer.name}</Text>
                                            <View style={[styles.statusBadge, { backgroundColor: organizer.isActive ? '#E8F5E9' : '#F5F5F5' }]}>
                                                <Text style={[styles.statusBadgeText, { color: organizer.isActive ? '#2E7D32' : '#757575' }]}>
                                                    {organizer.isActive ? 'Active' : 'Inactive'}
                                                </Text>
                                            </View>
                                        </View>
                                    }
                                    description={
                                        <View>
                                            <Text style={{ color: 'gray', fontSize: 13 }}>{organizer.email}{organizer.phone ? ` - ${organizer.phone}` : ''}</Text>
                                            <Text style={{ color: theme.colors.primary, fontSize: 12, marginTop: 4, fontWeight: '500' }}>
                                                <MaterialCommunityIcons name="trophy-outline" size={12} /> {organizer.assignedTournaments || 0} Tournaments Assigned
                                            </Text>
                                        </View>
                                    }
                                    left={props => (
                                        organizer.profilePic ? (
                                            <Avatar.Image size={44} source={{ uri: organizer.profilePic }} style={{ alignSelf: 'center', marginRight: 10 }} />
                                        ) : (
                                            <Avatar.Icon size={44} icon="account" {...props} />
                                        )
                                    )}
                                    right={props => (
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Button
                                                mode="text"
                                                compact
                                                onPress={() => router.push({
                                                    pathname: '/(owner)/create',
                                                    params: { organizerId: organizer.id, organizerName: organizer.name }
                                                })}
                                            >
                                                Create
                                            </Button>
                                            <List.Icon {...props} icon="chevron-right" />
                                        </View>
                                    )}
                                    onPress={() => showDetails(organizer)}
                                    titleStyle={{ fontWeight: 'bold' }}
                                />
                                {index < filteredOrganizers.length - 1 && <Divider />}
                            </React.Fragment>
                        ))}
                    </Surface>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            <FAB
                icon="account-plus"
                style={styles.fab}
                onPress={() => router.push('/(owner)/create-organizer')}
                label="Add Organizer"
                color="white"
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
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        marginBottom: 10
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    statusSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
        gap: 10
    },
    statusCard: {
        flex: 1,
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 15,
        alignItems: 'center',
        justifyContent: 'center'
    },
    statusValue: {
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 5,
        color: '#333'
    },
    statusLabel: {
        fontSize: 10,
        color: 'gray',
        marginTop: 2,
        textAlign: 'center'
    },
    content: {
        padding: 20
    },
    searchBar: {
        marginBottom: 15,
        elevation: 0,
        backgroundColor: '#f5f5f5',
        borderRadius: 10
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
        marginLeft: 5
    },
    listSection: {
        backgroundColor: 'white',
        borderRadius: 15,
        overflow: 'hidden',
        marginBottom: 10
    },
    fab: {
        position: 'absolute',
        margin: 16,
        right: 0,
        bottom: 85, // Increased from 70
        backgroundColor: '#0D47A1',
    },
    emptyState: {
        padding: 30,
        alignItems: 'center',
        backgroundColor: 'white',
        borderRadius: 15
    },
    activitySection: {
        padding: 20,
        backgroundColor: 'white',
        borderRadius: 15
    },
    statRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 5
    },
    modalContent: {
        backgroundColor: 'white',
        padding: 20,
        margin: 20,
        borderRadius: 15,
        maxHeight: '80%'
    },
    modalHeader: {
        alignItems: 'center',
        marginBottom: 10
    },
    modalTitle: {
        marginTop: 10,
        fontSize: 22
    },
    modalSubtitle: {
        color: 'gray',
        fontSize: 12,
        textTransform: 'uppercase'
    },
    modalDivider: {
        marginVertical: 10
    },
    idPhotoContainer: {
        padding: 10,
        marginTop: 10
    },
    idPhotoLabel: {
        fontWeight: 'bold',
        marginBottom: 10
    },
    idPhotoImage: {
        width: '100%',
        height: 200,
        backgroundColor: '#f0f0f0',
        borderRadius: 10
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        gap: 10,
        marginBottom: 10
    },
    modalActionButton: {
        flex: 1
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        marginLeft: 10
    },
    statusBadgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        textTransform: 'uppercase'
    },
    closeButton: {
        marginTop: 20,
        marginBottom: 10
    }
});
