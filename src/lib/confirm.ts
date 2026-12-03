import { Alert, Platform } from 'react-native';

// Asks "are you sure?" before something that can't be undone, like deleting.
// Resolves to true if the person taps the red button, false if they cancel.
export function confirmAction(title: string, message: string, confirmLabel = 'Delete'): Promise<boolean> {
    // Alert.alert buttons don't work in a web browser, so use the browser's own box there.
    if (Platform.OS === 'web') {
        return Promise.resolve(window.confirm(`${title}\n\n${message}`));
    }
    return new Promise((resolve) => {
        Alert.alert(
            title,
            message,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
                { text: confirmLabel, style: 'destructive', onPress: () => resolve(true) },
            ],
            { cancelable: true, onDismiss: () => resolve(false) },
        );
    });
}
