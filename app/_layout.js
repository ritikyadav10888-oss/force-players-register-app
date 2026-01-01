import { Slot, Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '../src/theme';
import { useEffect } from 'react';

function NavigationGuard() {
    const { user, userData, loading } = useAuth();
    const router = useRouter();
    const segments = useSegments();

    useEffect(() => {
        if (loading) return;

        const inAuthGroup = segments[0] === '(auth)';
        const inTournamentView = segments[0] === 'tournament';
        const inPlayerGroup = segments[0] === '(player)';
        const inOrganizerGroup = segments[0] === '(organizer)';
        const inOwnerGroup = segments[0] === '(owner)';

        if (!user && !inAuthGroup && !inTournamentView) {
            // If not logged in and not in a public group, go to login
            router.replace('/(auth)/login');
        } else if (user && inAuthGroup) {
            // If logged in but in auth group, go to the appropriate dashboard based on role
            if (userData?.role === 'owner') {
                router.replace('/(owner)');
            } else if (userData?.role === 'organizer') {
                router.replace('/(organizer)');
            } else if (userData?.role === 'guest') {
                router.replace('/(player)');
            } else {
                // Default for logged-in users in auth group if role is not specifically handled
                router.replace('/');
            }
        } else if (user && userData) {
            // If logged in and not in auth group, ensure they are in the correct role group
            if (userData.role === 'owner' && !inOwnerGroup) {
                router.replace('/(owner)');
            } else if (userData.role === 'organizer' && !inOrganizerGroup) {
                router.replace('/(organizer)');
            } else if (userData.role === 'guest' && !inPlayerGroup) {
                router.replace('/(player)');
            }
            // If user is logged in and already in their correct role group, do nothing (allow navigation)
        }
    }, [user, userData, loading, segments]);

    return <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)/login" />
        <Stack.Screen name="(owner)" />
        <Stack.Screen name="(organizer)/index" />
        <Stack.Screen name="(organizer)/profile" />
        <Stack.Screen name="(organizer)/players/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="(player)/index" />
        <Stack.Screen name="tournament/[id]" options={{ presentation: 'modal', headerShown: true, title: 'Register' }} />
    </Stack>;
}

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <PaperProvider theme={theme}>
                <AuthProvider>
                    <NavigationGuard />
                </AuthProvider>
            </PaperProvider>
        </SafeAreaProvider>
    );
}
