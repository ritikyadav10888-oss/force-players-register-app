import { MD3LightTheme, configureFonts } from 'react-native-paper';

// "Force" Brand Colors
// Primary: Deep Navy Blue for professionalism
// Secondary: Vibrant bright blue for actions
// Background: Soft grey/white for cleanliness

const fontConfig = {
    fontFamily: 'System', // Use system fonts for native feel, or custom if linked
};

export const theme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: '#0D47A1', // Deep rich blue
        onPrimary: '#FFFFFF',
        primaryContainer: '#D1E4FF',
        onPrimaryContainer: '#001D36',

        secondary: '#00C853', // Success green for sports/turf feel? Or maybe energetic blue.
        // Let's stick to a monochromatic blue scheme with an accent.
        secondary: '#2962FF', // Bright Blue accent
        onSecondary: '#FFFFFF',
        secondaryContainer: '#E0E8FF',
        onSecondaryContainer: '#001946',

        tertiary: '#FF6D00', // Orange for call to actions / alerts (typical sports color)

        background: '#F5F7FA', // Very light blue-grey
        surface: '#FFFFFF',
        surfaceVariant: '#E1E2EC',
        onSurface: '#191C1E',

        error: '#BA1A1A',
    },
    roundness: 12, // More modern rounded corners
    // fonts: configureFonts({config: fontConfig}), // Default is fine
};
