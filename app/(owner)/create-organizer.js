import React, { useState } from 'react';
import { View, StyleSheet, Alert, ScrollView, Image, TouchableOpacity } from 'react-native';
import { TextInput, Button, Title, Text, Surface, useTheme, Avatar } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
// Helper for simple storage simulation or if user configures storage later:
// import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

export default function CreateOrganizerScreen() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // New Fields
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [idCardNumber, setIdCardNumber] = useState('');

    const [profilePic, setProfilePic] = useState(null);
    const [aadharPhoto, setAadharPhoto] = useState(null);

    const [loading, setLoading] = useState(false);

    const { createOrganizer } = useAuth();
    const router = useRouter();
    const theme = useTheme();

    const pickImage = async (setImageSetter) => {
        // No permissions request is necessary for launching the image library
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.3, // Low quality to keep size small for Firestore
            base64: true,
        });

        if (!result.canceled) {
            // Create a data URI for persistent storage (replaces temporary blob/file URI)
            const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
            setImageSetter(base64Img);
        }
    };

    const handleCreate = async () => {
        if (!name || !email || !password || !phone) {
            Alert.alert('Error', 'Please fill required fields (Name, Email, Password, Phone)');
            return;
        }

        setLoading(true);
        try {
            // In a real app, you would upload images to Firebase Storage here
            // and get the URLs. For now, we save the local URIs or null.
            // const profilePicUrl = await uploadImage(profilePic); 

            const organizerData = {
                name,
                phone,
                address,
                idCardNumber,
                profilePic: profilePic || null,
                aadharPhoto: aadharPhoto || null,
                isVerified: true // Auto-verify functionality for Owner created accounts
            };

            await createOrganizer(email, password, organizerData);
            Alert.alert('Success', 'Organizer account created successfully!');
            router.back();
        } catch (error) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Title style={styles.title}>Create New Organizer</Title>

            {/* Profile Picture Picker */}
            <View style={styles.centerAPI}>
                <TouchableOpacity onPress={() => pickImage(setProfilePic)}>
                    {profilePic ? (
                        <Avatar.Image size={100} source={{ uri: profilePic }} />
                    ) : (
                        <Avatar.Icon size={100} icon="camera-plus" style={{ backgroundColor: theme.colors.surfaceVariant }} />
                    )}
                </TouchableOpacity>
                <Text style={{ marginTop: 5, color: 'gray' }}>Tap to add Profile Pic</Text>
            </View>

            <Surface style={styles.formSection} elevation={1}>
                <TextInput
                    label="Full Name *"
                    value={name}
                    onChangeText={setName}
                    mode="outlined"
                    style={styles.input}
                    left={<TextInput.Icon icon="account" />}
                />
                <TextInput
                    label="Email *"
                    value={email}
                    onChangeText={setEmail}
                    mode="outlined"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                    left={<TextInput.Icon icon="email" />}
                />
                <TextInput
                    label="Password *"
                    value={password}
                    onChangeText={setPassword}
                    mode="outlined"
                    secureTextEntry
                    style={styles.input}
                    left={<TextInput.Icon icon="lock" />}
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

                {/* Aadhar Photo Picker */}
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
                onPress={handleCreate}
                loading={loading}
                disabled={loading}
                style={styles.button}
                contentStyle={{ height: 50 }}
            >
                Create Account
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
