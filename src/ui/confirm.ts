import { Alert, Platform } from 'react-native';

/** Asks "are you sure?" with the phone's own alert box. Resolves true if the person says yes. */
export function confirm(title: string, message: string, yes = 'Yes'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n${message}`)); // alerts do nothing on the web preview
  return new Promise(resolve => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: yes, style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
