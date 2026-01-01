import React from 'react';
import { View, StyleSheet, ScrollView, Image, Platform } from 'react-native';
import { Button, Title, Text, Surface, Avatar, List, Divider, useTheme } from 'react-native-paper';
import { useAuth } from '../../src/context/AuthContext';
import { Stack, useRouter } from 'expo-router';

export default function OrganizerProfile() {
    const { userData, logout } = useAuth();
    const theme = useTheme();
    const router = useRouter();

    if (!userData) return null; // Should be handled by layout redirect

    return (
        <ScrollView contentContainerStyle={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Stack.Screen options={{ title: 'My Profile', headerBackTitle: 'Dashboard' }} />

            <View style={styles.header}>
                <View style={styles.avatarContainer}>
                    {userData.profilePic ? (
                        <Avatar.Image size={120} source={{ uri: userData.profilePic }} />
                    ) : (
                        <Avatar.Text size={120} label={userData.name?.charAt(0) || 'O'} style={{ backgroundColor: theme.colors.primary }} />
                    )}
                </View>
                <Title style={styles.name}>{userData.name}</Title>
                <Text style={styles.role}>Verified Organizer</Text>
            </View>

            <Surface style={styles.infoCard} elevation={1}>
                <List.Item
                    title="Email"
                    description={userData.email}
                    left={props => <List.Icon {...props} icon="email" />}
                />
                <Divider />
                <List.Item
                    title="Phone"
                    description={userData.phone || 'Not provided'}
                    left={props => <List.Icon {...props} icon="phone" />}
                />
                <Divider />
                <List.Item
                    title="Address"
                    description={userData.address || 'Not provided'}
                    left={props => <List.Icon {...props} icon="map-marker" />}
                    descriptionNumberOfLines={3}
                />
                <Divider />
                <List.Item
                    title="ID / Aadhar Verification"
                    description={userData.idCardNumber ? `ID: ${userData.idCardNumber}` : 'Pending'}
                    left={props => <List.Icon {...props} icon="card-account-details" />}
                />
            </Surface>

            {userData.aadharPhoto && (
                <Surface style={[styles.infoCard, { padding: 15 }]} elevation={1}>
                    <Text style={{ marginBottom: 10, fontWeight: 'bold' }}>ID Document</Text>
                    <Image
                        source={{ uri: userData.aadharPhoto }}
                        style={styles.idImage}
                        resizeMode="cover"
                    />
                </Surface>
            )}

            <Button
                mode="outlined"
                onPress={() => logout()}
                icon="logout"
                style={styles.logoutButton}
                textColor={theme.colors.error}
            >
                Sign Out
            </Button>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
        paddingBottom: 50
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10
    },
    avatarContainer: {
        ...(Platform.OS === 'web' ? {
            boxShadow: '0 5px 15px rgba(0,0,0,0.2)'
        } : {
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 5 },
            shadowOpacity: 0.2,
            shadowRadius: 5,
        }),
        marginBottom: 15
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold'
    },
    role: {
        color: 'gray',
        textTransform: 'uppercase',
        fontSize: 12,
        letterSpacing: 1
    },
    infoCard: {
        borderRadius: 15,
        backgroundColor: 'white',
        marginBottom: 20,
        overflow: 'hidden'
    },
    idImage: {
        width: '100%',
        height: 200,
        borderRadius: 10,
        backgroundColor: '#f0f0f0'
    },
    logoutButton: {
        marginTop: 20,
        borderColor: '#ffdddd'
    }
});
