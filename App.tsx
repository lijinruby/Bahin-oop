import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PhoneStorage } from './src/services/Storage';
import { App } from './src/ui/App';

const store = new PhoneStorage();

export default function Root() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <App store={store} />
    </SafeAreaProvider>
  );
}
