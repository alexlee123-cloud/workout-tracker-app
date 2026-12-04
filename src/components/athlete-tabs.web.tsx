// The athlete's tabs in a web browser (phones use athlete-tabs.tsx). See web-shell.tsx for the layout.
import { WebShell } from '@/components/web-shell';

export default function AthleteTabs() {
    return (
        <WebShell
            roleLabel="Athlete"
            tabs={[
                { name: 'today', href: '/today', label: 'Today' },
                { name: 'week', href: '/week', label: 'Week' },
                { name: 'account', href: '/account', label: 'Account' },
            ]}
        />
    );
}
