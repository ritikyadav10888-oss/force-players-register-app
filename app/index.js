import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';

export default function Index() {
    const { user, userData, loading, logout } = useAuth();
    const router = useRouter();
    const segments = useSegments();

    const fetchProfile = () => {
        // AuthProvider's useEffect will handle the logic when auth state changes
        // but we can force a reload if needed by re-triggering auth check or logic
        router.replace('/');
    };

    useEffect(() => {
        if (loading) return;

        console.log("Auth Status Check:", { hasUser: !!user, hasData: !!userData, email: user?.email });

        if (!user) {
            router.replace('/(auth)/login');
        } else if (userData) {
            if (userData.role === 'owner') {
                router.replace('/(owner)');
            } else if (userData.role === 'organizer') {
                router.replace('/(organizer)');
            } else if (userData.role === 'guest') {
                router.replace('/(player)');
            } else {
                console.warn("Unknown user role:", userData.role);
            }
        }
    }, [user, userData, loading]);

    return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <ActivityIndicator size="large" color="#0D47A1" />

            {(loading || (user && !userData)) && (
                <View style={{ marginTop: 20, alignItems: 'center' }}>
                    <Text style={{ marginBottom: 10, color: 'gray' }}>
                        {loading ? "Checking authentication..." : "Setting up your profile..."}
                    </Text>

                    {!loading && user && !userData && (
                        <>
                            <Text style={{ textAlign: 'center', color: '#666', marginBottom: 20, fontSize: 13 }}>
                                We couldn't find your profile data. This can happen if your internet is slow or your account wasn't fully set up.
                            </Text>
                            <Button mode="contained" onPress={fetchProfile} style={{ marginBottom: 10, width: 200 }}>
                                Retry Now
                            </Button>
                            <Button mode="outlined" onPress={() => logout()} style={{ width: 200 }}>
                                Log Out
                            </Button>
                        </>
                    )}
                </View>
            )}
        </View>
    );
}
