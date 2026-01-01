import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView, TouchableOpacity, Image, Platform, Dimensions } from 'react-native';
import { TextInput, Button, Title, Text, List, Modal, Portal, RadioButton, Checkbox, ActivityIndicator, Surface, useTheme } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { collection, getDocs, query, where, addDoc } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { useAuth } from '../../src/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRef } from 'react';

export default function CreateScreen() {
    const params = useLocalSearchParams();
    const theme = useTheme();
    const { user } = useAuth();
    const router = useRouter();

    // Web Refs for Hidden Date Pickers
    const regDateInputRef = useRef(null);
    const startDateInputRef = useRef(null);
    const endDateInputRef = useRef(null);

    // Tournament Details
    const [name, setName] = useState('');
    const [gameName, setGameName] = useState('');
    const [description, setDescription] = useState('');
    const [rules, setRules] = useState('');
    const [selectedEntryTypes, setSelectedEntryTypes] = useState([]); // Multi-select array
    const [entryFee, setEntryFee] = useState('');
    const [winningPrize, setWinningPrize] = useState('');
    const [maxParticipants, setMaxParticipants] = useState('');
    const [selectedAgeGroups, setSelectedAgeGroups] = useState([]); // Array for multi-select

    // Dates
    const [registrationLastDate, setRegistrationLastDate] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [address, setAddress] = useState('');

    // Banner
    const [banner, setBanner] = useState(null);

    // Organizer Selection
    const [organizers, setOrganizers] = useState([]);
    const [selectedOrganizer, setSelectedOrganizer] = useState(
        params.organizerId ? { id: params.organizerId, name: params.organizerName } : null
    );
    const [loadingOrganizers, setLoadingOrganizers] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const [submitting, setSubmitting] = useState(false);

    // Games List
    const FAMOUS_GAMES = [
        "Cricket",
        "Football",
        "Volleyball",
        "Badminton",
        "Pickleball",
        "Hockey",
        "Basketball",
        "Kabaddi",
        "Tennis",
        "Table Tennis",
        "Carrom",
        "Chess",
        "Athletics",
        "Other"
    ];

    const [showGameModal, setShowGameModal] = useState(false);

    // Age Groups List
    const AGE_GROUPS = [
        "Under-10 (U-10)",
        "Under-12 (U-12)",
        "Under-14 (U-14)",
        "Under-16 (U-16)",
        "Under-18 (U-18)",
        "Under-21 (U-21)",
        "Open Category",
        "Veterans (40+)",
        "Other"
    ];

    const [showAgeModal, setShowAgeModal] = useState(false);

    const [showRegPicker, setShowRegPicker] = useState(false);
    const [showStartPicker, setShowStartPicker] = useState(false);
    const [showEndPicker, setShowEndPicker] = useState(false);

    const formatDate = (date) => {
        if (!date) return '';
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const handleDateChange = (event, selectedDate, type) => {
        if (Platform.OS !== 'web') {
            setShowRegPicker(false);
            setShowStartPicker(false);
            setShowEndPicker(false);
        }

        if (selectedDate) {
            const formatted = formatDate(selectedDate);
            if (type === 'reg') setRegistrationLastDate(formatted);
            if (type === 'start') setStartDate(formatted);
            if (type === 'end') setEndDate(formatted);
        }
    };

    // Entry Types List
    const ENTRY_TYPES = [
        "Male Single",
        "Female Single",
        "Male Doubles",
        "Female Doubles",
        "Mixed",
        "Male Team",
        "Female Team"
    ];

    const [showEntryModal, setShowEntryModal] = useState(false);

    // Auto-select logic based on Game Name
    useEffect(() => {
        if (gameName === "Badminton" || gameName === "Tennis" || gameName === "Table Tennis" || gameName === "Pickleball") {
            const defaults = ["Male Single", "Female Single", "Male Doubles", "Female Doubles", "Mixed"];
            setSelectedEntryTypes(defaults);
        } else if (gameName === "Football" || gameName === "Cricket" || gameName === "Volleyball" || gameName === "Hockey" || gameName === "Kabaddi" || gameName === "Basketball") {
            setSelectedEntryTypes(["Male Team", "Female Team"]);
        } else if (gameName === "Chess" || gameName === "Carrom") {
            setSelectedEntryTypes(["Male Single", "Female Single"]);
        }
    }, [gameName]);

    // Game Specific Rules
    const GAME_RULES = {
        "Cricket": "1. Standard ICC T20 rules apply.\n2. 11 players per team.\n3. Matches will be played with a leather ball.\n4. Organizing committee's decision is final.\n5. Umpire decision will be final and binding.",
        "Football": "1. FIFA standard rules apply.\n2. 11 players per side + 3 substitutes.\n3. Two halves of 45 minutes each.\n4. Yellow/Red card disciplinary rules apply.\n5. Referee decision will be final and binding.",
        "Badminton": "1. BWF scoring system (21 points).\n2. Best of 3 sets.\n3. Shuttlecocks will be provided.\n4. Players must wear non-marking shoes.\n5. Umpire decision will be final and binding.",
        "Volleyball": "1. Best of 3 sets (25, 25, 15).\n2. Rotating service rules apply.\n3. 6 players on court.\n4. Standard net height for men/women categories.\n5. Referee decision will be final and binding.",
        "Pickleball": "1. Standard USAPA rules.\n2. Double bounce rule applies.\n3. Games to 11, must win by 2.\n4. All paddles must be USAPA approved.\n5. Umpire decision will be final and binding.",
        "Basketball": "1. FIBA rules apply.\n2. Four quarters of 10 minutes.\n3. 5 players per team on court.\n4. Standard 3-point and foul rules.\n5. Referee decision will be final and binding.",
        "Kabaddi": "1. Standard Pro-Kabaddi rules.\n2. 7 players per team.\n3. Two halves of 20 minutes.\n4. Bonus and Super Tackle rules apply.\n5. Referee/Official decision will be final and binding.",
        "Tennis": "1. ITF rules apply.\n2. Standard 3-set matches.\n3. Tie-breaker at 6-6.\n4. Advantage scoring applicable.\n5. Umpire decision will be final and binding.",
        "Table Tennis": "1. ITTF rules apply.\n2. 11 points per game.\n3. Best of 5 games per match.\n4. Service must be visible as per rules.\n5. Umpire decision will be final and binding.",
        "Chess": "1. FIDE laws of chess apply.\n2. Time control will be communicated at venue.\n3. Touch-move rule strictly followed.\n4. Use of electronic devices prohibited.\n5. Arbiter decision will be final and binding.",
        "Carrom": "1. AICF rules apply.\n2. Standard white/black/queen point system.\n3. Thumbing and finger-flick rules as per tournament level.\n4. Maximum 29 points or 8 boards.\n5. Umpire decision will be final and binding.",
        "Athletics": "1. IAAF rules apply.\n2. No false starts allowed.\n3. Proper sports attire required.\n4. Decision of photo-finish camera/official is final.\n5. Official's decision will be final and binding."
    };

    // Update Rules when Game Name changes
    useEffect(() => {
        if (gameName && GAME_RULES[gameName]) {
            setRules(GAME_RULES[gameName]);
        }
    }, [gameName]);

    useEffect(() => {
        if (!params.organizerId) {
            fetchOrganizers();
        }
    }, [params.organizerId]);

    const fetchOrganizers = async () => {
        setLoadingOrganizers(true);
        try {
            const q = query(collection(db, 'users'), where('role', '==', 'organizer'));
            const querySnapshot = await getDocs(q);
            const orgs = [];
            querySnapshot.forEach((doc) => {
                orgs.push({ id: doc.id, ...doc.data() });
            });
            setOrganizers(orgs);
        } catch (error) {
            console.error("Error fetching organizers:", error);
            Alert.alert('Error', 'Failed to fetch organizers');
        } finally {
            setLoadingOrganizers(false);
        }
    };

    const pickBanner = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.2, // Reduced quality further to fit Firestore 1MB limit
            base64: true,
        });

        if (!result.canceled) {
            setBanner(`data:image/jpeg;base64,${result.assets[0].base64}`);
        }
    };

    const handleCreate = async () => {
        if (!name || !gameName || !selectedOrganizer || !startDate || !registrationLastDate) {
            Alert.alert('Error', 'Please fill essential fields (Tournament Name, Game Name, Organizer, Start Date, Registration Last Date)');
            return;
        }

        // Check banner size if exists (Firestore document limit 1MB)
        if (banner && banner.length > 1000000) {
            Alert.alert('Image Too Large', 'Tournament banner is too large for the database. Please pick a smaller image or a direct photo.');
            return;
        }

        setSubmitting(true);
        try {
            await addDoc(collection(db, 'tournaments'), {
                name,
                gameName,
                description: description || "",
                rules: rules || "",
                entryType: selectedEntryTypes.join(', '),
                ageGroup: selectedAgeGroups.join(', '),
                entryFee: parseFloat(entryFee) || 0,
                winningPrize: winningPrize || "",
                maxParticipants: parseInt(maxParticipants) || 0,
                registrationLastDate: registrationLastDate || "",
                startDate,
                endDate: endDate || "",
                banner: banner || null,
                organizerId: selectedOrganizer.id,
                organizerName: selectedOrganizer.name,
                organizerEmail: selectedOrganizer.email || "",
                address: address || "",
                createdBy: user?.uid || "unknown",
                createdAt: new Date().toISOString()
            });
            Alert.alert('Success', 'Tournament created successfully!');
            router.back();
        } catch (error) {
            console.error("Error creating tournament:", error);
            Alert.alert('Error', error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Title style={styles.title}>Create Tournament</Title>

            {/* Banner Picker */}
            <TouchableOpacity onPress={pickBanner} style={styles.bannerContainer}>
                {banner ? (
                    <Image source={{ uri: banner }} style={styles.bannerImage} />
                ) : (
                    <View style={styles.bannerPlaceholder}>
                        <MaterialCommunityIcons name="image-plus" size={50} color="gray" />
                        <Text style={{ color: 'gray' }}>Tap to upload Tournament Banner</Text>
                    </View>
                )}
            </TouchableOpacity>

            <Surface style={styles.section} elevation={1}>
                <TextInput
                    label="Tournament Name *"
                    value={name}
                    onChangeText={setName}
                    mode="outlined"
                    style={styles.input}
                />

                <View style={styles.row}>
                    <TouchableOpacity onPress={() => setShowGameModal(true)} style={[styles.selector, { flex: 2, marginBottom: 10, marginRight: 10 }]}>
                        <Text style={[styles.selectorText, !gameName && { color: 'gray' }]}>
                            {gameName ? gameName : "Select Game *"}
                        </Text>
                        <List.Icon icon="controller-classic" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => setShowAgeModal(true)} style={[styles.selector, { flex: 1.5, marginBottom: 10 }]}>
                        <Text style={[styles.selectorText, selectedAgeGroups.length === 0 && { color: 'gray' }, { fontSize: 13 }]} numberOfLines={1}>
                            {selectedAgeGroups.length > 0 ? selectedAgeGroups.join(', ') : "Age Groups"}
                        </Text>
                    </TouchableOpacity>
                </View>

                {selectedAgeGroups.includes("Other") && (
                    <TextInput
                        label="Enter Custom Age Group"
                        mode="outlined"
                        style={[styles.input, { marginBottom: 10 }]}
                        placeholder="e.g. U-15"
                        onBlur={(e) => {
                            // Logic to handle custom text if needed, but for now simple
                        }}
                    />
                )}

                {gameName === "Other" && (
                    <TextInput
                        label="Enter Game Name Manually"
                        onChangeText={setGameName}
                        mode="outlined"
                        style={[styles.input, { marginTop: 5 }]}
                    />
                )}
                <TextInput
                    label="Venue Address / Location *"
                    value={address}
                    onChangeText={setAddress}
                    mode="outlined"
                    multiline
                    numberOfLines={4}
                    style={styles.input}
                    left={<TextInput.Icon icon="map-marker" />}
                />
                <TextInput
                    label="Description"
                    value={description}
                    onChangeText={setDescription}
                    mode="outlined"
                    multiline
                    numberOfLines={3}
                    style={styles.input}
                />
                <TextInput
                    label="Rules"
                    value={rules}
                    onChangeText={setRules}
                    mode="outlined"
                    multiline
                    numberOfLines={4}
                    style={styles.input}
                />
            </Surface>

            <Surface style={styles.section} elevation={1}>
                <View style={styles.row}>
                    <TouchableOpacity onPress={() => setShowEntryModal(true)} style={[styles.selector, { flex: 1, marginRight: 10, marginBottom: 10 }]}>
                        <Text style={[styles.selectorText, selectedEntryTypes.length === 0 && { color: 'gray' }, { fontSize: 13 }]} numberOfLines={1}>
                            {selectedEntryTypes.length > 0 ? selectedEntryTypes.join(', ') : "Entry Types *"}
                        </Text>
                    </TouchableOpacity>
                    <TextInput
                        label="Max Teams"
                        value={maxParticipants}
                        onChangeText={setMaxParticipants}
                        mode="outlined"
                        keyboardType="numeric"
                        style={[styles.input, { flex: 1 }]}
                    />
                </View>
                <View style={styles.row}>
                    <TextInput
                        label="Entry Fee"
                        value={entryFee}
                        onChangeText={setEntryFee}
                        mode="outlined"
                        keyboardType="numeric"
                        style={[styles.input, { flex: 1, marginRight: 10 }]}
                        left={<TextInput.Affix text="₹" />}
                    />
                    <TextInput
                        label="Winning Prize"
                        value={winningPrize}
                        onChangeText={setWinningPrize}
                        mode="outlined"
                        style={[styles.input, { flex: 1 }]}
                        placeholder="e.g. ₹5000"
                    />
                </View>
            </Surface>

            <Surface style={styles.section} elevation={1}>
                {Platform.OS === 'web' ? (
                    <View>
                        <TouchableOpacity onPress={() => regDateInputRef.current?.showPicker()}>
                            <View pointerEvents="none">
                                <TextInput
                                    label="Registration Last Date *"
                                    value={registrationLastDate}
                                    mode="outlined"
                                    style={[styles.input, { borderLeftWidth: 3, borderLeftColor: '#F44336' }]}
                                    left={<TextInput.Icon icon="calendar-clock" />}
                                    editable={false}
                                    placeholder="Select Date"
                                />
                            </View>
                        </TouchableOpacity>
                        <input
                            ref={regDateInputRef}
                            type="date"
                            style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
                            onChange={(e) => {
                                const date = new Date(e.target.value);
                                if (!isNaN(date)) {
                                    setRegistrationLastDate(formatDate(date));
                                }
                            }}
                        />
                    </View>
                ) : (
                    <TouchableOpacity onPress={() => setShowRegPicker(true)}>
                        <View pointerEvents="none">
                            <TextInput
                                label="Registration Last Date * (Tap to Select)"
                                value={registrationLastDate}
                                mode="outlined"
                                style={[styles.input, { borderLeftWidth: 3, borderLeftColor: '#F44336' }]}
                                left={<TextInput.Icon icon="calendar-clock" />}
                                editable={false}
                            />
                        </View>
                    </TouchableOpacity>
                )}

                <View style={styles.row}>
                    {Platform.OS === 'web' ? (
                        <>
                            <View style={{ flex: 1, marginRight: 10 }}>
                                <TouchableOpacity onPress={() => startDateInputRef.current?.showPicker()}>
                                    <View pointerEvents="none">
                                        <TextInput
                                            label="Start Date *"
                                            value={startDate}
                                            mode="outlined"
                                            style={styles.input}
                                            left={<TextInput.Icon icon="calendar-start" />}
                                            editable={false}
                                        />
                                    </View>
                                </TouchableOpacity>
                                <input
                                    ref={startDateInputRef}
                                    type="date"
                                    style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
                                    onChange={(e) => {
                                        const date = new Date(e.target.value);
                                        if (!isNaN(date)) {
                                            setStartDate(formatDate(date));
                                        }
                                    }}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <TouchableOpacity onPress={() => endDateInputRef.current?.showPicker()}>
                                    <View pointerEvents="none">
                                        <TextInput
                                            label="End Date"
                                            value={endDate}
                                            mode="outlined"
                                            style={styles.input}
                                            left={<TextInput.Icon icon="calendar-end" />}
                                            editable={false}
                                        />
                                    </View>
                                </TouchableOpacity>
                                <input
                                    ref={endDateInputRef}
                                    type="date"
                                    style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
                                    onChange={(e) => {
                                        const date = new Date(e.target.value);
                                        if (!isNaN(date)) {
                                            setEndDate(formatDate(date));
                                        }
                                    }}
                                />
                            </View>
                        </>
                    ) : (
                        <>
                            <TouchableOpacity onPress={() => setShowStartPicker(true)} style={{ flex: 1, marginRight: 10 }}>
                                <View pointerEvents="none">
                                    <TextInput
                                        label="Start Date *"
                                        value={startDate}
                                        mode="outlined"
                                        style={styles.input}
                                        left={<TextInput.Icon icon="calendar-start" />}
                                        editable={false}
                                    />
                                </View>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setShowEndPicker(true)} style={{ flex: 1 }}>
                                <View pointerEvents="none">
                                    <TextInput
                                        label="End Date"
                                        value={endDate}
                                        mode="outlined"
                                        style={styles.input}
                                        left={<TextInput.Icon icon="calendar-end" />}
                                        editable={false}
                                    />
                                </View>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </Surface>

            <List.Section>
                <List.Subheader>Assign Organizer</List.Subheader>
                <TouchableOpacity onPress={() => setShowModal(true)} style={styles.selector}>
                    <Text style={styles.selectorText}>
                        {selectedOrganizer ? `${selectedOrganizer.name || selectedOrganizer.email}` : "Select an Organizer"}
                    </Text>
                    <List.Icon icon="chevron-down" />
                </TouchableOpacity>
            </List.Section>

            <Button
                mode="contained"
                onPress={handleCreate}
                loading={submitting}
                disabled={submitting}
                style={styles.button}
                contentStyle={{ height: 50 }}
            >
                Create Tournament
            </Button>

            <Portal>
                {/* Organizer Modal */}
                <Modal visible={showModal} onDismiss={() => setShowModal(false)} contentContainerStyle={styles.modalContent}>
                    <Title>Select Organizer</Title>
                    {loadingOrganizers ? (
                        <ActivityIndicator />
                    ) : (
                        <ScrollView style={{ maxHeight: 300 }}>
                            {organizers.map(org => (
                                <RadioButton.Item
                                    key={org.id}
                                    label={org.name ? `${org.name} (${org.email})` : org.email}
                                    value={org.id}
                                    status={selectedOrganizer?.id === org.id ? 'checked' : 'unchecked'}
                                    onPress={() => {
                                        setSelectedOrganizer(org);
                                        setShowModal(false);
                                    }}
                                />
                            ))}
                            {organizers.length === 0 && <Text style={{ padding: 20 }}>No organizers found. Create one first.</Text>}
                        </ScrollView>
                    )}
                    <Button onPress={() => setShowModal(false)} style={{ marginTop: 10 }}>Cancel</Button>
                </Modal>

                {/* Game Selection Modal */}
                <Modal visible={showGameModal} onDismiss={() => setShowGameModal(false)} contentContainerStyle={styles.modalContent}>
                    <Title style={{ marginBottom: 10 }}>Select Game</Title>
                    <ScrollView style={{ maxHeight: 400 }}>
                        {FAMOUS_GAMES.map(game => (
                            <RadioButton.Item
                                key={game}
                                label={game}
                                value={game}
                                status={gameName === game ? 'checked' : 'unchecked'}
                                onPress={() => {
                                    setGameName(game);
                                    setShowGameModal(false);
                                }}
                            />
                        ))}
                    </ScrollView>
                    <Button onPress={() => setShowGameModal(false)} style={{ marginTop: 10 }}>Cancel</Button>
                </Modal>

                {/* Age Selection Modal */}
                <Modal visible={showAgeModal} onDismiss={() => setShowAgeModal(false)} contentContainerStyle={styles.modalContent}>
                    <Title style={{ marginBottom: 10 }}>Select Age Groups</Title>
                    <ScrollView style={{ maxHeight: 400 }}>
                        {AGE_GROUPS.map(age => (
                            <Checkbox.Item
                                key={age}
                                label={age}
                                status={selectedAgeGroups.includes(age) ? 'checked' : 'unchecked'}
                                onPress={() => {
                                    if (selectedAgeGroups.includes(age)) {
                                        setSelectedAgeGroups(selectedAgeGroups.filter(item => item !== age));
                                    } else {
                                        setSelectedAgeGroups([...selectedAgeGroups, age]);
                                    }
                                }}
                            />
                        ))}
                    </ScrollView>
                    <Button mode="contained" onPress={() => setShowAgeModal(false)} style={{ marginTop: 10 }}>Done</Button>
                </Modal>

                {/* Entry Type Selection Modal */}
                <Modal visible={showEntryModal} onDismiss={() => setShowEntryModal(false)} contentContainerStyle={styles.modalContent}>
                    <Title style={{ marginBottom: 10 }}>Select Entry Types</Title>
                    <ScrollView style={{ maxHeight: 400 }}>
                        {ENTRY_TYPES.map(type => (
                            <Checkbox.Item
                                key={type}
                                label={type}
                                status={selectedEntryTypes.includes(type) ? 'checked' : 'unchecked'}
                                onPress={() => {
                                    if (selectedEntryTypes.includes(type)) {
                                        setSelectedEntryTypes(selectedEntryTypes.filter(item => item !== type));
                                    } else {
                                        setSelectedEntryTypes([...selectedEntryTypes, type]);
                                    }
                                }}
                            />
                        ))}
                    </ScrollView>
                    <Button mode="contained" onPress={() => setShowEntryModal(false)} style={{ marginTop: 10 }}>Done</Button>
                </Modal>

                {/* Date Pickers for Mobile */}
                {Platform.OS !== 'web' && showRegPicker && (
                    <DateTimePicker
                        value={new Date()}
                        mode="date"
                        display="default"
                        onChange={(e, d) => handleDateChange(e, d, 'reg')}
                    />
                )}
                {Platform.OS !== 'web' && showStartPicker && (
                    <DateTimePicker
                        value={new Date()}
                        mode="date"
                        display="default"
                        onChange={(e, d) => handleDateChange(e, d, 'start')}
                    />
                )}
                {Platform.OS !== 'web' && showEndPicker && (
                    <DateTimePicker
                        value={new Date()}
                        mode="date"
                        display="default"
                        onChange={(e, d) => handleDateChange(e, d, 'end')}
                    />
                )}
            </Portal>

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
        backgroundColor: '#fff',
        flexGrow: 1
    },
    title: {
        marginBottom: 20,
        textAlign: 'center'
    },
    bannerContainer: {
        width: '100%',
        height: 180,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
        marginBottom: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#ddd',
        borderStyle: 'dashed',
    },
    bannerImage: {
        width: '100%',
        height: '100%',
    },
    bannerPlaceholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    section: {
        padding: 15,
        backgroundColor: 'white',
        borderRadius: 12,
        marginBottom: 15,
        elevation: 1,
    },
    input: {
        marginBottom: 10,
        backgroundColor: 'white'
    },
    row: {
        flexDirection: 'row',
    },
    selector: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 8,
        padding: 15,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white'
    },
    selectorText: {
        fontSize: 16
    },
    button: {
        marginTop: 10,
        marginBottom: 30
    },
    modalContent: {
        backgroundColor: 'white',
        padding: 20,
        margin: 20,
        borderRadius: 12
    }
});
