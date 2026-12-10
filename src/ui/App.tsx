import React from 'react';
import { ActivityIndicator, AppState, AppStateStatus, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BahinError } from '../models/BahinError';
import { House } from '../models/House';
import { DemoHouse } from '../services/DemoHouse';
import { IStorage } from '../services/Storage';
import { Actions, ScreenId } from './Actions';
import { Button } from './components';
import { confirm } from './confirm';
import { haptic } from './haptics';
import { BillDetails } from './dialogs/BillDetails';
import { BillForm } from './dialogs/BillForm';
import { Settings } from './dialogs/Settings';
import { Icon } from './Icon';
import { ScreenType } from './Screen';
import { BillsScreen } from './screens/BillsScreen';
import { ChoresScreen } from './screens/ChoresScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ReportScreen } from './screens/ReportScreen';
import { SettleScreen } from './screens/SettleScreen';
import { colors, radius, serif, shadow, space, text } from './theme';

type Dialog = { type: 'add' } | { type: 'edit' | 'bill'; id: string } | { type: 'settings' };

interface State {
  house: House | null;
  loading: boolean;
  screen: ScreenId;
  dialog: Dialog | null;
  toast: string;
  version: number; // bumped after every change, because the House object is changed in place
}

/** The tab bar. Each tab is described by a screen class, so adding a page never needs a change here. */
function NavBar({ screens, current, onGo }: { screens: ScreenType[]; current: ScreenId; onGo: (id: ScreenId) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.nav, { paddingBottom: 8 + insets.bottom }]}>
      {screens.map(({ meta }) => {
        const on = meta.id === current;
        return (
          <Pressable key={meta.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={meta.label}
            onPress={() => onGo(meta.id)} style={s.tab}>
            <View style={[s.ico, on && { backgroundColor: colors.green }]}><Icon name={meta.icon} size={22} color={on ? '#fff' : '#8a928b'} /></View>
            <Text style={[s.tabLabel, on && { color: colors.ink, fontWeight: '700' }]}>{meta.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Connects taps and forms to the model, then redraws the current screen. */
export class App extends React.Component<{ store: IStorage }, State> implements Actions {
  state: State = { house: null, loading: true, screen: 'home', dialog: null, toast: '', version: 0 };

  readonly #screens: ScreenType[] = [HomeScreen, BillsScreen, SettleScreen, ChoresScreen, ReportScreen];
  #queue: Promise<void> = Promise.resolve(); // saving runs one at a time, in order
  #toastTimer: ReturnType<typeof setTimeout> | undefined;
  #appState?: { remove(): void };
  #createName = '';
  #createHouse = '';

  async componentDidMount() {
    this.#appState = AppState.addEventListener('change', (status: AppStateStatus) => {
      if (status === 'active') this.#makeRepeatingBills(); // a new day may have started while the app was in the background
    });
    try {
      const house = await this.props.store.load();
      this.setState({ house, loading: false }, () => this.#makeRepeatingBills());
    } catch (error) {
      console.error(error);
      this.setState({ loading: false });
      this.#toast('Could not read the saved house');
    }
  }

  componentWillUnmount() {
    this.#appState?.remove();
    clearTimeout(this.#toastTimer);
  }

  // ----- Actions: everything the screens may ask for -----
  go(screen: ScreenId) { this.setState({ screen }); }
  addBill() {
    if (!this.state.house?.members.length) return this.#toast('Add a housemate first');
    this.setState({ dialog: { type: 'add' } });
  }
  openBill(id: string) { this.setState({ dialog: { type: 'bill', id } }); }
  openSettings() { this.setState({ dialog: { type: 'settings' } }); }
  editBill(id: string) { this.setState({ dialog: { type: 'edit', id } }); }
  async deleteBill(id: string) {
    if (!(await confirm('Delete this bill?', 'This cannot be undone.', 'Delete'))) return;
    haptic.warn();
    this.#change(h => h.removeBill(id));
  }
  pay(index: number) { this.#change(h => h.markPaid(h.suggestedPayments()[index])); haptic.success(); }
  nudge(memberId: string) { this.#change(h => this.#toast(h.remindMember(memberId))); }
  remindDue() {
    this.#change(h => {
      const first = h.suggestedPayments()[0];
      if (first) this.#toast(h.remindMember(first.from));
    });
  }
  toggleChore(index: number) { this.#change(h => h.chores.toggle(index)); haptic.tap(); }
  swapChore(index: number) { this.#change(h => h.chores.swap(index)); }
  rotateChores() { this.#change(h => h.rotateChores()); }
  async stopRepeat(id: string) {
    if (!(await confirm('Stop repeating?', 'Bills already added stay.', 'Stop'))) return;
    this.#change(h => h.stopRecurring(id));
  }

  // ----- helpers -----
  /** Exception handling in one place: show the message instead of crashing. */
  #change(work: (house: House) => void) {
    const house = this.state.house;
    if (!house) return;
    try {
      work(house);
      this.#commit(house);
    } catch (error) {
      if (!(error instanceof BahinError)) console.error(error);
      this.#toast(error instanceof BahinError ? error.message : 'Something went wrong. Please try again.');
    }
  }

  #commit(house: House) {
    this.setState(prev => ({ house, version: prev.version + 1 }));
    this.#queue = this.#queue.then(() => this.props.store.save(house)).catch(() => this.#toast('Your change was not saved'));
  }

  /** Adds this month's rent, WiFi and other repeating bills if they are due. */
  #makeRepeatingBills() {
    const house = this.state.house;
    if (house?.applyRecurring()) this.#commit(house);
  }

  #toast(message: string) {
    clearTimeout(this.#toastTimer);
    this.setState({ toast: message });
    this.#toastTimer = setTimeout(() => this.setState({ toast: '' }), 3500);
  }

  #close = () => this.setState({ dialog: null });

  #start(house: House) {
    this.setState({ house, screen: 'home' }, () => this.#commit(house));
  }

  async #reset() {
    if (!(await confirm('Erase this house?', 'This removes everything from this phone.', 'Erase'))) return;
    this.#queue = this.#queue.then(() => this.props.store.clear());
    this.setState({ house: null, dialog: null, screen: 'home' });
  }

  #fastForward() {
    this.#change(h => { h.fastForward(); this.#toast(`Jumped to ${h.today}`); });
    this.#close();
  }

  // ----- drawing -----
  #welcome(): React.ReactNode {
    const create = () => {
      try {
        const house = new House(this.#createHouse);
        house.addMember(this.#createName);
        this.#start(house);
      } catch (error) {
        haptic.warn();
        this.#toast(error instanceof BahinError ? error.message : 'Something went wrong. Please try again.');
      }
    };
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={s.welcome} keyboardShouldPersistTaps="handled">
          <Image source={require('../../assets/icon.png')} style={s.logo} accessibilityLabel="Bahin logo" />
          <Text style={s.brand}>Bahin</Text>
          <Text style={s.tagline}>Split bills, settle up and share the chores, fairly.</Text>

          <Button kind="primary" label="Try the demo house" onPress={() => this.#start(DemoHouse.create())} style={s.demo} />

          <View style={s.or}><View style={s.orLine} /><Text style={s.orText}>or start your own</Text><View style={s.orLine} /></View>

          <View style={s.createCard}>
            <TextInput style={s.input} placeholder="House name" placeholderTextColor="#a7a99e" maxLength={50} accessibilityLabel="House name" onChangeText={t => { this.#createHouse = t; }} />
            <TextInput style={s.input} placeholder="Your name" placeholderTextColor="#a7a99e" maxLength={40} accessibilityLabel="Your name" onChangeText={t => { this.#createName = t; }} />
            <Button label="Create my house" onPress={create} style={{ marginTop: space.md }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  #dialogView(house: House): React.ReactNode {
    const dialog = this.state.dialog;
    if (!dialog) return null;
    const saved = () => { this.#commit(house); this.#close(); };
    switch (dialog.type) {
      case 'add': return <BillForm key="add" house={house} onClose={this.#close} onSaved={saved} />;
      case 'edit': {
        const bill = house.ledger.expenses.find(e => e.id === dialog.id);
        return <BillForm key={dialog.id} house={house} bill={bill} onClose={this.#close} onSaved={saved} />;
      }
      case 'bill': return (
        <BillDetails house={house} id={dialog.id} onClose={this.#close}
          onEdit={() => this.editBill(dialog.id)}
          onDelete={async () => { await this.deleteBill(dialog.id); if (!house.ledger.expenses.some(e => e.id === dialog.id)) this.#close(); }} />
      );
      case 'settings': return (
        <Settings house={house} onClose={this.#close} onChanged={() => this.#commit(house)}
          onFastForward={() => this.#fastForward()} onReset={() => this.#reset()} />
      );
    }
  }

  render() {
    const { house, loading, screen, toast } = this.state;
    if (loading) return <View style={s.center}><ActivityIndicator color={colors.green} /></View>;
    const Current = this.#screens.find(t => t.meta.id === screen)!;
    return (
      <SafeAreaView edges={['top']} style={s.root}>
        <View style={s.frame}>
          {house ? <Current house={house} actions={this} /> : this.#welcome()}
          {house ? <NavBar screens={this.#screens} current={screen} onGo={id => this.go(id)} /> : null}
          {house ? this.#dialogView(house) : null}
          {toast ? <View style={s.toast} pointerEvents="none"><Text style={s.toastText} accessibilityRole="alert">{toast}</Text></View> : null}
        </View>
      </SafeAreaView>
    );
  }
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  frame: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  nav: { flexDirection: 'row', paddingTop: 8, paddingHorizontal: 6, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3 },
  ico: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 12, fontWeight: '500', color: '#8a928b', textAlign: 'center' },
  welcome: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl + 4 },
  logo: { width: 96, height: 96, borderRadius: 24, boxShadow: '0 4px 8px rgba(28,43,36,0.08), 0 12px 28px rgba(28,43,36,0.14)' },
  brand: { marginTop: space.lg, fontFamily: serif, fontSize: 44, lineHeight: 52, color: colors.ink, textAlign: 'center' },
  tagline: { marginTop: 6, marginBottom: space.xxl, maxWidth: 280, fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center' },
  demo: { alignSelf: 'stretch', minHeight: 52, borderRadius: radius.md },
  or: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: space.md, marginVertical: space.xl },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontSize: 12, color: colors.muted, textAlign: 'center' },
  createCard: { alignSelf: 'stretch', padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, ...shadow.card },
  input: { minHeight: 48, marginTop: space.sm, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, backgroundColor: colors.bg, color: colors.ink, fontSize: 16 },
  toast: { position: 'absolute', left: space.lg, right: space.lg, bottom: 96, alignItems: 'center' },
  toastText: { maxWidth: 400, paddingVertical: 13, paddingHorizontal: 16, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.ink, color: '#fff', fontSize: 13.5, lineHeight: 19, textAlign: 'center', ...shadow.lift },
});
