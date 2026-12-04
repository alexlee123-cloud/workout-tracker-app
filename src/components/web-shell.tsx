// The web layout shared by the coach and athlete tabs (used by app-tabs.web.tsx and athlete-tabs.web.tsx).
// Wide browser window: a sidebar on the left with the page beside it.
// Narrow window (a phone's browser): the same links in a bar across the top.
import { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { TabList, TabListProps, Tabs, TabSlot, TabTrigger, TabTriggerSlotProps } from 'expo-router/ui';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing, WebMaxWidth } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

export type WebTab = { name: string; href: string; label: string };

// Wider than this counts as a computer screen.
const WIDE = 768;

export function WebShell({ tabs, roleLabel }: { tabs: WebTab[]; roleLabel: string }) {
    const { width } = useWindowDimensions();
    const wide = width >= WIDE;

    return (
        <Tabs style={[styles.root, wide && styles.rootWide]}>
            <TabList asChild>
                <NavBar wide={wide} roleLabel={roleLabel}>
                    {tabs.map((tab) => (
                        <TabTrigger key={tab.name} name={tab.name} href={tab.href as never} asChild>
                            <NavButton wide={wide}>{tab.label}</NavButton>
                        </TabTrigger>
                    ))}
                </NavBar>
            </TabList>
            <ThemedView style={styles.content}>
                <View style={styles.page}>
                    <TabSlot style={styles.slot} />
                </View>
            </ThemedView>
        </Tabs>
    );
}

// `ref` is left out of the spread: its type doesn't match Pressable's, and the tabs work without it.
function NavButton({ children, isFocused, wide, ref: _ref, ...props }: TabTriggerSlotProps & { wide: boolean }) {
    return (
        <Pressable {...props} style={({ pressed }) => pressed && styles.pressed}>
            <ThemedView
                type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
                style={[styles.navButton, wide && styles.navButtonWide]}>
                <ThemedText themeColor={isFocused ? 'text' : 'textSecondary'}>{children}</ThemedText>
            </ThemedView>
        </Pressable>
    );
}

function NavBar({ wide, roleLabel, children, ...props }: TabListProps & { wide: boolean; roleLabel: string; children?: ReactNode }) {
    const { signOut } = useAuth();
    return (
        <ThemedView {...props} type="backgroundElement" style={[styles.nav, wide && styles.navWide]}>
            <View style={wide ? styles.brandWide : styles.brand}>
                <ThemedText type="smallBold">Workout Tracker</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">{roleLabel}</ThemedText>
            </View>
            {children}
            <Pressable onPress={() => signOut()} style={[styles.logout, wide && styles.logoutWide]}>
                <ThemedText type="small" style={styles.logoutText}>Log out</ThemedText>
            </Pressable>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, flexDirection: 'column' },
    rootWide: { flexDirection: 'row' },
    nav: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: Spacing.two,
        padding: Spacing.two,
    },
    navWide: {
        flexDirection: 'column',
        flexWrap: 'nowrap',
        alignItems: 'stretch',
        width: 220,
        padding: Spacing.three,
        gap: Spacing.one,
    },
    brand: { marginRight: Spacing.two },
    brandWide: { marginBottom: Spacing.three },
    navButton: { paddingVertical: Spacing.one, paddingHorizontal: Spacing.three, borderRadius: Spacing.three },
    navButtonWide: { paddingVertical: Spacing.two, borderRadius: Spacing.two },
    pressed: { opacity: 0.7 },
    logout: { marginLeft: 'auto', paddingHorizontal: Spacing.two },
    logoutWide: { marginLeft: 0, marginTop: 'auto', paddingVertical: Spacing.two },
    logoutText: { color: '#ef4444' },
    content: { flex: 1, alignItems: 'center' },
    page: { flex: 1, width: '100%', maxWidth: WebMaxWidth, paddingHorizontal: Spacing.three },
    slot: { flex: 1 },
});
