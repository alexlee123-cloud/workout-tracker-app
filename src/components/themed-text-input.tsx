import { StyleSheet, TextInput, TextInputProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

// A TextInput whose text and placeholder colors follow light/dark mode
// (a plain TextInput with color: 'white' disappears on a light background).
export function ThemedTextInput({ style, ...props }: TextInputProps) {
    const theme = useTheme();
    return (
        <TextInput
            placeholderTextColor={theme.textSecondary}
            {...props}
            style={[styles.input, { color: theme.text }, props.editable === false && styles.disabled, style]}
        />
    );
}

const styles = StyleSheet.create({
    input: {
        borderWidth: 1,
        borderColor: 'gray',
        borderRadius: 8,
        padding: 12,
        minWidth: 0,   // lets two boxes share a row in a narrow browser window
    },
    disabled: {
        opacity: 0.6,
    },
});
