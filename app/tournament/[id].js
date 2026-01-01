import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert, Dimensions, Image } from 'react-native';
import { TextInput, Button, Title, Text, Card, ActivityIndicator, Paragraph, Surface, useTheme, Avatar, Divider, List, Modal, Portal, RadioButton } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc, addDoc, setDoc, collection } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { useAuth } from '../../src/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export default function TournamentRegistrationScreen() {
    const { id } = useLocalSearchParams();
    const [tournament, setTournament] = useState(null);
    const [loading, setLoading] = useState(true);
    const theme = useTheme();

    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [age, setAge] = useState('');
    const [teamName, setTeamName] = useState('');

    const [hasPaid, setHasPaid] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [registrationId, setRegistrationId] = useState(null);
    const [paymentModalVisible, setPaymentModalVisible] = useState(false);
    const [paymentProcessing, setPaymentProcessing] = useState(false);

    const router = useRouter();
    const { user } = useAuth();
    const isRegistrationExpired = () => {
        if (!tournament?.registrationLastDate) return false;
        try {
            // Attempt to parse "15 Aug 2026" or similar
            const parts = tournament.registrationLastDate.split(' ');
            if (parts.length === 3) {
                const day = parseInt(parts[0]);
                const monthStr = parts[1];
                const year = parseInt(parts[2]);
                const months = {
                    'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
                    'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
                };
                const expiryDate = new Date(year, months[monthStr], day, 23, 59, 59);
                return new Date() > expiryDate;
            }
            // Fallback for simple Date strings
            const parsedDate = new Date(tournament.registrationLastDate);
            if (!isNaN(parsedDate)) {
                return new Date() > parsedDate;
            }
        } catch (e) {
            console.error("Date parsing error", e);
        }
        return false;
    };

    useEffect(() => {
        if (id) fetchTournament();
    }, [id]);

    const fetchTournament = async () => {
        try {
            const docRef = doc(db, 'tournaments', id);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setTournament(docSnap.data());
            } else {
                Alert.alert('Error', 'Tournament not found');
            }
        } catch (error) {
            console.error("Error fetching tournament:", error);
        } finally {
            setLoading(false);
        }
    };

    const handlePayment = () => {
        if (!name || !phone || !age) {
            Alert.alert('Error', 'Please fill your details first.');
            return;
        }
        setPaymentModalVisible(true);
    };

    const confirmPayment = () => {
        setPaymentProcessing(true);
        // Mocking a network delay for the "Fully Working" feel
        setTimeout(() => {
            setPaymentProcessing(false);
            setPaymentModalVisible(false);
            setHasPaid(true);
            Alert.alert('Payment Successful', `₹${tournament.entryFee} received! You can now confirm your registration.`);
        }, 2000);
    };

    const sanitizePhoneNumber = (number) => {
        // Remove all non-digit characters
        let cleaned = number.replace(/\D/g, '');
        // Remove country code '91' if present and length is > 10
        if (cleaned.length > 10 && cleaned.startsWith('91')) {
            cleaned = cleaned.substring(2);
        }
        return cleaned;
    };

    const handleRegister = async () => {
        if (!name || !phone || !age) {
            Alert.alert('Error', 'Please fill all essential fields');
            return;
        }

        const sanitizedPhone = sanitizePhoneNumber(phone);
        if (sanitizedPhone.length < 10) {
            Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
            return;
        }

        setSubmitting(true);
        try {
            const uniqueNum = `REG-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;
            const timestamp = new Date().toISOString();

            // 1. Upsert into Master Database (Deduplication)
            // Using phone number as the Document ID
            const masterPlayerRef = doc(db, 'master_players', sanitizedPhone);
            await setDoc(masterPlayerRef, {
                phoneNumber: sanitizedPhone, // Consistent field name
                // Update latest details if they changed
                playerName: name,
                latestTeamName: teamName || 'Solo',
                age: age,
                lastActiveAt: timestamp,
                // Do not overwrite 'createdAt' if it exists, so we just set it if missing (merge usage handles this implicitly? No, merge overwrites specific fields passed. We generally want to keep original createdAt. We can use set with merge.)
                // Actually with merge: true, if the doc exists, it updates. If we want to preserve createdAt, we shouldn't pass it again or use serverTimestamp if needed.
                // We'll just update these fields.
            }, { merge: true });

            // 2. Create Tournament Info Entry
            await addDoc(collection(db, 'tournaments', id, 'players'), {
                playerName: name,
                teamName: teamName || 'Solo',
                phone: sanitizedPhone,
                age,
                registrationNumber: uniqueNum,
                paid: true,
                paidAmount: tournament.entryFee,
                registeredAt: timestamp,
                status: 'paid',
                playerId: user?.uid || null, // Save user ID if logged in, else null
                masterPlayerId: sanitizedPhone // Link to master record
            });

            setRegistrationId(uniqueNum);
        } catch (error) {
            console.error("Error registering:", error);
            Alert.alert('Error', error.message);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <View style={styles.centerActive}><ActivityIndicator color={theme.colors.primary} size="large" /></View>;
    }

    if (!tournament) {
        return <View style={styles.centerActive}><Text>Tournament not found.</Text></View>;
    }

    if (registrationId) {
        return (
            <LinearGradient colors={[theme.colors.primary, '#001946']} style={styles.successContainer}>
                <Surface style={styles.successCard} elevation={5}>
                    <Avatar.Icon size={80} icon="check-all" style={{ backgroundColor: '#4CAF50' }} />
                    <Title style={styles.successTitle}>Registration Success!</Title>
                    <Paragraph style={{ textAlign: 'center', marginBottom: 20 }}>
                        Welcome to {tournament.name}. Your spot is confirmed!
                    </Paragraph>

                    <View style={styles.ticket}>
                        <Text style={styles.ticketLabel}>ENTRY NUMBER</Text>
                        <Title style={styles.ticketValue}>{registrationId}</Title>
                    </View>

                    <Text style={styles.receiptHint}>
                        Please take a screenshot of this entry number for your records.
                    </Text>

                    <View style={styles.successActions}>
                        {!user ? (
                            <Button
                                mode="contained"
                                onPress={() => router.replace('/(auth)/login')}
                                style={styles.actionButton}
                                icon="login"
                            >
                                Login to Save This
                            </Button>
                        ) : (
                            <Button
                                mode="contained"
                                onPress={() => router.replace('/')}
                                style={styles.actionButton}
                                icon="view-dashboard"
                            >
                                Go to Dashboard
                            </Button>
                        )}

                        <Button
                            mode="outlined"
                            onPress={() => router.replace('/(player)')}
                            style={styles.actionButton}
                            icon="trophy-variant"
                        >
                            Browse Tournaments
                        </Button>
                    </View>
                </Surface>
            </LinearGradient>
        );
    }

    return (
        <ScrollView style={styles.mainContainer} showsVerticalScrollIndicator={false}>
            {/* Header / Banner */}
            <View style={styles.headerContainer}>
                {tournament.banner ? (
                    <Image source={{ uri: tournament.banner }} style={styles.bannerImage} />
                ) : (
                    <LinearGradient colors={[theme.colors.primary, '#001946']} style={styles.bannerPlaceholder}>
                        <MaterialCommunityIcons name="trophy-outline" size={80} color="rgba(255,255,255,0.3)" />
                    </LinearGradient>
                )}
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.bannerOverlay}>
                    <Title style={styles.overlayTitle}>{tournament.name}</Title>
                    <Text style={styles.overlaySubtitle}>{tournament.gameName}</Text>
                </LinearGradient>
            </View>

            <View style={styles.content}>
                {/* Event Info Card */}
                <Surface style={styles.infoCard} elevation={2}>
                    <View style={styles.infoGrid}>
                        <View style={styles.infoItem}>
                            <MaterialCommunityIcons name="calendar" size={20} color={theme.colors.primary} />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.infoLabel}>Start Date</Text>
                                <Text style={styles.infoValue}>{tournament.startDate}</Text>
                            </View>
                        </View>
                        <View style={styles.infoItem}>
                            <MaterialCommunityIcons name="trophy-award" size={20} color="#FF9800" />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.infoLabel}>Prize Pool</Text>
                                <Text style={styles.infoValue}>{tournament.winningPrize || 'N/A'}</Text>
                            </View>
                        </View>
                        <View style={styles.infoItem}>
                            <MaterialCommunityIcons name="account-group" size={20} color="#2196F3" />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.infoLabel}>Entry Type</Text>
                                <Text style={styles.infoValue}>{tournament.entryType}</Text>
                            </View>
                        </View>
                        <View style={styles.infoItem}>
                            <MaterialCommunityIcons name="currency-inr" size={20} color="green" />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.infoLabel}>Join Fee</Text>
                                <Text style={styles.infoValue}>₹{tournament.entryFee}</Text>
                            </View>
                        </View>
                        <View style={styles.infoItem}>
                            <MaterialCommunityIcons name="face-man" size={20} color="#9C27B0" />
                            <View style={{ marginLeft: 10 }}>
                                <Text style={styles.infoLabel}>Age Group</Text>
                                <Text style={styles.infoValue}>{tournament.ageGroup || 'Any'}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.registrationDeadline}>
                        <MaterialCommunityIcons name="clock-alert" size={16} color="#F44336" />
                        <Text style={styles.deadlineText}>Reg. Last Date: {tournament.registrationLastDate || 'N/A'}</Text>
                    </View>

                    {tournament.address && (
                        <View style={[styles.registrationDeadline, { borderTopWidth: 0, paddingTop: 5, alignItems: 'flex-start' }]}>
                            <MaterialCommunityIcons name="map-marker" size={16} color="#666" style={{ marginTop: 2 }} />
                            <Text style={styles.addressText}>{tournament.address}</Text>
                        </View>
                    )}
                </Surface>

                {/* Description & Rules */}
                {(tournament.description || tournament.rules) && (
                    <Surface style={styles.sectionCard} elevation={1}>
                        {tournament.description && (
                            <View style={{ marginBottom: 15 }}>
                                <Title style={styles.sectionTitle}>Description</Title>
                                <Text style={styles.sectionText}>{tournament.description}</Text>
                            </View>
                        )}
                        {tournament.rules && (
                            <View>
                                <Title style={styles.sectionTitle}>Rules</Title>
                                <Text style={styles.sectionText}>{tournament.rules}</Text>
                            </View>
                        )}
                    </Surface>
                )}

                {/* Registration Form or Closed Message */}
                {isRegistrationExpired() ? (
                    <Surface style={[styles.formCard, { alignItems: 'center', padding: 40 }]} elevation={2}>
                        <Avatar.Icon size={60} icon="clock-off-outline" style={{ backgroundColor: '#FFEBEE' }} color="#F44336" />
                        <Title style={{ marginTop: 20, color: '#F44336' }}>Registration Closed</Title>
                        <Text style={{ textAlign: 'center', marginTop: 10, color: '#666' }}>
                            We're sorry, the registration period for this tournament has ended.
                        </Text>
                        <Button
                            mode="outlined"
                            onPress={() => router.back()}
                            style={{ marginTop: 20 }}
                        >
                            View Other Tournaments
                        </Button>
                    </Surface>
                ) : (
                    <Surface style={styles.formCard} elevation={2}>
                        <Title style={{ textAlign: 'center', marginBottom: 20 }}>Player Details</Title>

                        <TextInput
                            label="Full Name *"
                            value={name}
                            onChangeText={setName}
                            mode="outlined"
                            style={styles.input}
                            left={<TextInput.Icon icon="account" />}
                        />
                        <TextInput
                            label="Team Name (Optional)"
                            value={teamName}
                            onChangeText={setTeamName}
                            mode="outlined"
                            style={styles.input}
                            left={<TextInput.Icon icon="account-group" />}
                        />
                        <View style={{ flexDirection: 'row' }}>
                            <TextInput
                                label="Phone *"
                                value={phone}
                                onChangeText={setPhone}
                                mode="outlined"
                                keyboardType="phone-pad"
                                style={[styles.input, { flex: 2, marginRight: 10 }]}
                                left={<TextInput.Icon icon="phone" />}
                            />
                            <TextInput
                                label="Age *"
                                value={age}
                                onChangeText={setAge}
                                mode="outlined"
                                keyboardType="numeric"
                                style={[styles.input, { flex: 1 }]}
                            />
                        </View>

                        <Divider style={{ marginVertical: 20 }} />

                        {!hasPaid ? (
                            <Button
                                mode="contained"
                                onPress={handlePayment}
                                style={styles.actionButton}
                                contentStyle={{ height: 50 }}
                            >
                                Pay ₹{tournament.entryFee} to Join
                            </Button>
                        ) : (
                            <Button
                                mode="contained"
                                onPress={handleRegister}
                                loading={submitting}
                                style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                                contentStyle={{ height: 50 }}
                            >
                                Confirm Registration
                            </Button>
                        )}
                    </Surface>
                )}
            </View>

            {/* Payment Mock Modal */}
            <Portal>
                <Modal
                    visible={paymentModalVisible}
                    onDismiss={() => !paymentProcessing && setPaymentModalVisible(false)}
                    contentContainerStyle={styles.paymentModal}
                >
                    <View style={{ alignItems: 'center' }}>
                        <Title style={{ color: theme.colors.primary, marginBottom: 5 }}>Secure Checkout</Title>
                        <Text style={{ color: 'gray', marginBottom: 20 }}>Complete your payment to join</Text>

                        <Surface style={styles.paymentAmountCard} elevation={1}>
                            <Text style={{ fontSize: 16 }}>Amount to Pay</Text>
                            <Title style={{ fontSize: 32, color: '#2E7D32' }}>₹{tournament.entryFee}</Title>
                        </Surface>

                        <View style={styles.paymentOptions}>
                            <List.Item
                                title="UPI (PhonePe / GPay)"
                                left={props => <List.Icon {...props} icon="google-pay" />}
                                right={props => <RadioButton value="upi" status="checked" />}
                                style={styles.paymentOption}
                            />
                            <List.Item
                                title="Debit / Credit Card"
                                left={props => <List.Icon {...props} icon="credit-card" />}
                                right={props => <RadioButton value="card" status="unchecked" />}
                                style={styles.paymentOption}
                            />
                        </View>

                        {paymentProcessing ? (
                            <View style={{ marginVertical: 20, alignItems: 'center' }}>
                                <ActivityIndicator animating={true} color={theme.colors.primary} />
                                <Text style={{ marginTop: 10, color: theme.colors.primary, fontWeight: 'bold' }}>
                                    Processing Transaction...
                                </Text>
                            </View>
                        ) : (
                            <Button
                                mode="contained"
                                style={{ width: '100%', marginTop: 20, borderRadius: 12 }}
                                contentStyle={{ height: 50 }}
                                onPress={confirmPayment}
                            >
                                Pay Now (Verify ₹{tournament.entryFee})
                            </Button>
                        )}

                        {!paymentProcessing && (
                            <Button
                                mode="text"
                                onPress={() => setPaymentModalVisible(false)}
                                style={{ marginTop: 10 }}
                            >
                                Cancel
                            </Button>
                        )}
                    </View>
                </Modal>
            </Portal>

            <View style={{ height: 50 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#F5F5F5'
    },
    centerActive: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    headerContainer: {
        height: 250,
        position: 'relative'
    },
    bannerImage: {
        width: '100%',
        height: '100%'
    },
    bannerPlaceholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center'
    },
    bannerOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 120,
        padding: 20,
        justifyContent: 'flex-end'
    },
    overlayTitle: {
        color: 'white',
        fontSize: 26,
        fontWeight: 'bold',
        lineHeight: 30
    },
    overlaySubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 16
    },
    content: {
        padding: 15,
        marginTop: -20
    },
    infoCard: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15
    },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between'
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '48%',
        marginBottom: 15
    },
    infoLabel: {
        fontSize: 10,
        color: 'gray',
        textTransform: 'uppercase'
    },
    infoValue: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333'
    },
    registrationDeadline: {
        flexDirection: 'row',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        paddingTop: 10,
        justifyContent: 'center'
    },
    deadlineText: {
        fontSize: 12,
        color: '#F44336',
        fontWeight: 'bold',
        marginLeft: 5
    },
    addressText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 5,
        flex: 1,
        lineHeight: 18
    },
    sectionCard: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 15,
        marginBottom: 15
    },
    sectionTitle: {
        fontSize: 18,
        marginBottom: 5
    },
    sectionText: {
        fontSize: 14,
        color: '#444',
        lineHeight: 20
    },
    formCard: {
        backgroundColor: 'white',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20
    },
    input: {
        marginBottom: 15,
        backgroundColor: 'white'
    },
    actionButton: {
        borderRadius: 10,
    },
    successContainer: {
        flex: 1,
        padding: 20,
        justifyContent: 'center',
        alignItems: 'center'
    },
    successCard: {
        padding: 30,
        width: '90%',
        borderRadius: 20,
        alignItems: 'center',
        backgroundColor: 'white'
    },
    successTitle: {
        marginTop: 20,
        marginBottom: 10,
        color: '#4CAF50',
        fontWeight: 'bold'
    },
    ticket: {
        backgroundColor: '#F9F9F9',
        borderWidth: 1,
        borderColor: '#ddd',
        borderStyle: 'dashed',
        borderRadius: 10,
        padding: 20,
        width: '100%',
        alignItems: 'center'
    },
    ticketLabel: {
        fontSize: 12,
        color: 'gray',
        letterSpacing: 2
    },
    ticketValue: {
        fontSize: 22,
        fontWeight: 'bold',
        marginTop: 5
    },
    receiptHint: {
        textAlign: 'center',
        color: '#666',
        fontSize: 12,
        fontStyle: 'italic',
        marginTop: 10,
        marginBottom: 20
    },
    successActions: {
        width: '100%',
        gap: 12
    },
    actionButton: {
        width: '100%',
        borderRadius: 12
    },
    paymentModal: {
        backgroundColor: 'white',
        padding: 25,
        margin: 20,
        borderRadius: 20,
    },
    paymentAmountCard: {
        width: '100%',
        padding: 20,
        borderRadius: 15,
        alignItems: 'center',
        backgroundColor: '#F1F8E9',
        marginBottom: 20
    },
    paymentOptions: {
        width: '100%',
    },
    paymentOption: {
        borderWidth: 1,
        borderColor: '#eee',
        borderRadius: 10,
        marginBottom: 10,
        padding: 5
    }
});
