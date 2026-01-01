import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';

export default function OwnerTabLayout() {
    const theme = useTheme();

    return (
        <Tabs screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.primary,
            tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: '500',
                paddingBottom: 5,
            },
            tabBarStyle: {
                borderTopRightRadius: 20,
                borderTopLeftRadius: 20,
                height: 70, // Increased from 60
                paddingTop: 5,
                backgroundColor: 'white',
                position: 'absolute',
                borderTopWidth: 0,
                elevation: 15, // Slightly more elevation
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.1,
                shadowRadius: 12,
            }
        }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Owner',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="shield-account" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="tournaments"
                options={{
                    title: 'Tournament',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="trophy" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="players"
                options={{
                    title: 'Player',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="account-group" size={size} color={color} />
                    ),
                }}
            />
            {/* Hide other management screens from the tab bar */}
            <Tabs.Screen
                name="create-organizer"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="create"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="edit-organizer"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}
