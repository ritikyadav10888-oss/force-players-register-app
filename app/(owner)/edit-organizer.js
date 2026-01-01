import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ScrollView, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { TextInput, Button, Title, Text, Surface, useTheme, Avatar } from 'react-native-paper';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../src/config/firebase';

export default function EditOrganizerScreen() {
    const { organizerId } = useLocalSearchParams();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [idCardNumber, setIdCardNumber] = useState('');
    const [profilePic, setProfilePic] = useState(null);
    const [aadharPhoto, setAadharPhoto] = useState(null);

    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const { updateOrganizer } = useAuth();
    const router = useRouter();
    const theme = useTheme();

    useEffect(() => {
        if (organizerId) {
            fetchOrganizerData();
        }
    }, [organizerId]);

    const fetchOrganizerData = async () => {
        try {
            const docRef = doc(db, "users", organizerId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                const data = docSnap.data();
                setName(data.name || '');
                setEmail(data.email || '');
                setPhone(data.phone || '');
                setAddress(data.address || '');
                setIdCardNumber(data.idCardNumber || '');
                setProfilePic(data.profilePic || null);
                setAadharPhoto(data.aadharPhoto || null);
            } else {
                Alert.alert('Error', 'Organizer not found');
                router.back();
            }
        } catch (error) {
            console.error("Error fetching organizer:", error);
            Alert.alert('Error', 'Failed to load organizer data');
        } finally {
            setLoading(false);
        }
    };

    const pickImage = async (setImageSetter) => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.3,
            base64: true,
        });

        if (!result.canceled) {
            const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
            setImageSetter(base64Img);
        }
    };

    const handleUpdate = async () => {
        if (!name || !phone) {
            Alert.alert('Error', 'Name and Phone are required');
            return;
        }

        setUpdating(true);
        try {
            const updatedData = {
                name,
                phone,
                address,
                idCardNumber,
                profilePic,
                aadharPhoto
            };

            await updateOrganizer(organizerId, updatedData);
            Alert.alert('Success', 'Organizer updated successfully!');
            router.back();
        } catch (error) {
            Alert.alert('Error', error.message);
        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Title style={styles.title}>Edit Organizer</Title>

            <View style={styles.centerAPI}>
                <TouchableOpacity onPress={() => pickImage(setProfilePic)}>
                    {profilePic ? (
                        <Avatar.Image size={100} source={{ uri: profilePic }} />
                    ) : (
                        <Avatar.Icon size={100} icon="camera-plus" style={{ backgroundColor: theme.colors.surfaceVariant }} />
                    )}
                </TouchableOpacity>
                <Text style={{ marginTop: 5, color: 'gray' }}>Tap to change Profile Pic</Text>
            </View>

            <Surface style={styles.formSection} elevation={1}>
                <TextInput
                    label="Email (Read-only)"
                    value={email}
                    mode="outlined"
                    disabled
                    style={styles.input}
                    left={<TextInput.Icon icon="email" />}
                />
                <TextInput
                    label="Full Name *"
                    value={name}
                    onChangeText={setName}
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon="account" />}
                />
                <TextInput
                    label="Phone Number *"
                    value={phone}
                    onChangeText={setPhone}
                    mode="outlined"
                    keyboardType="phone-pad"
                    style={styles.input}
                    left={<TextInput.Icon icon="phone" />}
                />
                <TextInput
                    label="Address"
                    value={address}
                    onChangeText={setAddress}
                    mode="outlined"
                    style={styles.input}
                    multiline
                    left={<TextInput.Icon icon="map-marker" />}
                />
                <TextInput
                    label="ID Card / Aadhar Number"
                    value={idCardNumber}
                    onChangeText={setIdCardNumber}
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon="card-account-details" />}
                />

                <View style={styles.uploadSection}>
                    <Text style={{ marginBottom: 10, fontWeight: 'bold' }}>ID Card / Aadhar Photo</Text>
                    <TouchableOpacity onPress={() => pickImage(setAadharPhoto)} style={styles.uploadBox}>
                        {aadharPhoto ? (
                            <Image source={{ uri: aadharPhoto }} style={styles.previewImage} resizeMode="cover" />
                        ) : (
                            <View style={{ alignItems: 'center' }}>
                                <Avatar.Icon size={50} icon="cloud-upload" style={{ backgroundColor: 'transparent' }} color={theme.colors.primary} />
                                <Text>Upload Image</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </Surface>

            <Button
                mode="contained"
                onPress={handleUpdate}
                loading={updating}
                disabled={updating}
                style={styles.button}
                contentStyle={{ height: 50 }}
            >
                Update Details
            </Button>
            <View style={{ height: 50 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
        backgroundColor: '#fff',
        flexGrow: 1
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    title: {
        marginBottom: 20,
        textAlign: 'center'
    },
    centerAPI: {
        alignItems: 'center',
        marginBottom: 20
    },
    formSection: {
        padding: 15,
        backgroundColor: 'white',
        borderRadius: 10,
        marginBottom: 20
    },
    input: {
        marginBottom: 15,
        backgroundColor: 'white'
    },
    button: {
        marginTop: 10
    },
    uploadSection: {
        marginTop: 10
    },
    uploadBox: {
        height: 150,
        borderWidth: 1,
        borderColor: '#ccc',
        borderStyle: 'dashed',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        backgroundColor: '#f9f9f9'
    },
    previewImage: {
        width: '100%',
        height: '100%'
    }
});
