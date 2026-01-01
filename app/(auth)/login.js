import React, { useState } from 'react';
import { View, StyleSheet, Alert, Image, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import { TextInput, Button, Text, Title, Surface, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isRegistering, setIsRegistering] = useState(false);
    const [loading, setLoading] = useState(false);
    const { login, register } = useAuth();
    const router = useRouter();
    const theme = useTheme();

    const handleAuth = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }
        setLoading(true);
        try {
            if (isRegistering) {
                await register(email, password);
                Alert.alert('Success', 'Account created! Logging in...');
            } else {
                await login(email, password);
            }
            router.replace('/');
        } catch (error) {
            console.error("Auth Action Failed:", error);
            Alert.alert(
                (isRegistering ? 'Registration Failed' : 'Login Failed') + ` (${error.code})`,
                error.message
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <LinearGradient
            colors={[theme.colors.primary, '#001946']}
            style={styles.background}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.keyboardView}
            >
                <Surface style={styles.card} elevation={4}>
                    {/* Placeholder Logo area */}
                    <View style={styles.logoContainer}>
                        <View style={[styles.logoCircle, { backgroundColor: theme.colors.primaryContainer }]}>
                            <Text style={{ fontSize: 32 }}>F</Text>
                        </View>
                        <Title style={[styles.brandName, { color: theme.colors.primary }]}>FORCE</Title>
                        <Text style={styles.subtitle}>Player Registration</Text>
                    </View>

                    <Title style={styles.headerTitle}>{isRegistering ? 'Create Account' : 'Welcome Back'}</Title>

                    <TextInput
                        label="Email"
                        value={email}
                        onChangeText={setEmail}
                        mode="outlined"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={styles.input}
                        left={<TextInput.Icon icon="email" />}
                    />

                    <TextInput
                        label="Password"
                        value={password}
                        onChangeText={setPassword}
                        mode="outlined"
                        secureTextEntry
                        style={styles.input}
                        left={<TextInput.Icon icon="lock" />}
                    />

                    <Button
                        mode="contained"
                        onPress={handleAuth}
                        loading={loading}
                        disabled={loading}
                        style={styles.mainButton}
                        contentStyle={{ height: 50 }}
                    >
                        {isRegistering ? 'Sign Up' : 'Login'}
                    </Button>

                    <Button
                        onPress={() => setIsRegistering(!isRegistering)}
                        style={styles.textButton}
                        labelStyle={{ fontSize: 13 }}
                    >
                        {isRegistering ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
                    </Button>
                </Surface>
            </KeyboardAvoidingView>
        </LinearGradient>
    );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
    background: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    keyboardView: {
        width: '100%',
        alignItems: 'center',
        padding: 20
    },
    card: {
        width: width > 500 ? 450 : '100%',
        padding: 24,
        borderRadius: 20,
        backgroundColor: 'white',
        alignItems: 'center' // Center content inside card
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 20
    },
    logoCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8
    },
    brandName: {
        fontWeight: 'bold',
        fontSize: 24,
        letterSpacing: 2
    },
    subtitle: {
        fontSize: 12,
        color: 'gray'
    },
    headerTitle: {
        alignSelf: 'flex-start',
        marginBottom: 15,
        marginTop: 10
    },
    input: {
        width: '100%',
        marginBottom: 12,
        backgroundColor: 'white'
    },
    mainButton: {
        width: '100%',
        marginTop: 12,
        borderRadius: 8
    },
    textButton: {
        marginTop: 10
    }
});
