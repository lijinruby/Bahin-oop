import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Dates } from '../models/Dates';
import { Expense } from '../models/Expense';
import { ActivityEntry, House } from '../models/House';
import { Member } from '../models/Member';
import { Money } from '../models/Money';
import { Actions, ScreenId } from './Actions';
import { Avatar, Eyebrow } from './components';
import { Icon, IconName } from './Icon';
import { SwipeRow } from './SwipeRow';
import { colors, radius, space, text } from './theme';

export interface ScreenProps { house: House; actions: Actions; }
export interface ScreenMeta { id: ScreenId; label: string; icon: IconName; }

/** What the App needs to know about a page class, so it can build the tab bar and draw it. */
export interface ScreenType {
  new (props: ScreenProps): Screen<any>;
  readonly meta: ScreenMeta;
}

/**
 * Every page of the app is a Screen. The base class draws the header and scrolling,
 * and calls the child's title(), subtitle() and body() (template method + polymorphism).
 */
export abstract class Screen<S = {}> extends React.Component<ScreenProps, S> {
  protected abstract title(house: House): string;
  protected abstract subtitle(house: House): string;
  protected abstract body(house: House): React.ReactNode;

  /** Small line above the title (only the home page uses it). */
  protected eyebrow(_house: House): string { return ''; }
  /** Something on the right of the title: a badge, buttons, an avatar. */
  protected aside(_house: House): React.ReactNode { return null; }
  /** Home has a bigger greeting and no divider line. */
  protected get large(): boolean { return false; }

  protected get house(): House { return this.props.house; }
  protected get actions(): Actions { return this.props.actions; }

  render() {
    const house = this.props.house;
    const eyebrow = this.eyebrow(house);
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.top, this.large && styles.topLarge]}>
          <View style={{ flex: 1 }}>
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <Text style={[text.h1, this.large && styles.h1Large]}>{this.title(house)}</Text>
            <Text style={[styles.sub, this.large && { fontSize: 14, marginTop: 6 }]}>{this.subtitle(house)}</Text>
          </View>
          {this.aside(house)}
        </View>
        <View style={styles.body}>{this.body(house)}</View>
      </ScrollView>
    );
  }

  /** Avatars get a colour from their place in the house, so each person keeps theirs. */
  protected avatar(member: Member, size = 38): React.ReactNode {
    return <Avatar initials={member.initials} tone={Math.max(0, this.house.allMembers.indexOf(member))} size={size} />;
  }

  protected timeAgo(at: number): string {
    const minutes = Math.max(0, Math.round((Date.now() - at) / 60_000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
    return `${Math.round(minutes / 1440)}d ago`;
  }

  protected activityIcon(entry: ActivityEntry): React.ReactNode {
    const paid = entry.kind === 'payment';
    return (
      <View style={[styles.actIcon, paid && { backgroundColor: '#fdf0d2' }]}>
        <Icon name={paid ? 'checkmark-circle-outline' : 'receipt-outline'} size={17} color={paid ? '#c9921f' : '#8a8f87'} />
      </View>
    );
  }

  /** One row per bill. Tap to open it, or drag it to the left for Edit and Delete. */
  protected billRows(bills: readonly Expense[], today: string): React.ReactNode {
    return bills.map((e, i) => {
      const late = !!e.due && e.due < today;
      return (
        <View key={e.id}>
          <SwipeRow label={`${e.description}, ${Money.format(e.cents)}`} onPress={() => this.actions.openBill(e.id)}
            onEdit={() => this.actions.editBill(e.id)} onDelete={() => this.actions.deleteBill(e.id)}>
            <View style={styles.billRow}>
              <View style={styles.billIcon}><Text style={{ fontSize: 18 }}>{e.icon}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.billTitle} numberOfLines={1}>{e.description}</Text>
                <Text style={text.small} numberOfLines={1}>{e.payer.name} paid · {Dates.short(e.date)}</Text>
                {e.due ? <Text style={[text.small, late && styles.late]}>{late ? 'Past due' : 'Due'} {Dates.short(e.due)}</Text> : null}
              </View>
              <Text style={styles.billMoney}>{Money.format(e.cents)}</Text>
            </View>
          </SwipeRow>
          {i < bills.length - 1 ? <View style={styles.billDivider} /> : null}
        </View>
      );
    });
  }
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: space.xxl },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: 24, paddingHorizontal: space.xl, paddingBottom: space.lg, borderBottomWidth: 1, borderBottomColor: colors.line },
  topLarge: { paddingTop: 28, borderBottomWidth: 0 },
  h1Large: { fontSize: 34, lineHeight: 40, marginTop: 6, letterSpacing: -0.6 },
  sub: { marginTop: 3, color: colors.muted, fontSize: 13.5 },
  body: { paddingHorizontal: space.xl },
  actIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#efede4', alignItems: 'center', justifyContent: 'center' },
  billRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 68, paddingVertical: 10, paddingHorizontal: space.lg, backgroundColor: colors.surface },
  billDivider: { height: 1, marginHorizontal: space.lg, backgroundColor: colors.line },
  billIcon: { width: 42, height: 42, borderRadius: radius.md - 4, backgroundColor: '#f3f1e8', alignItems: 'center', justifyContent: 'center' },
  billTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
  billMoney: { fontWeight: '700', fontSize: 15, color: colors.ink, fontVariant: ['tabular-nums'] },
  late: { color: colors.bad, fontWeight: '600' },
});
