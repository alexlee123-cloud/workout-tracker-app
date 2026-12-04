// The coach's tabs in a web browser (phones use app-tabs.tsx). See web-shell.tsx for the layout.
import { WebShell } from '@/components/web-shell';

export default function AppTabs() {
    return (
        <WebShell
            roleLabel="Coach"
            tabs={[
                { name: 'home', href: '/home', label: 'Home' },
                { name: 'exercises', href: '/exercises', label: 'Exercises' },
                { name: 'routines', href: '/routines', label: 'Routines' },
                { name: 'schedules', href: '/schedules', label: 'Schedules' },
                { name: 'groups', href: '/groups', label: 'Groups' },
            ]}
        />
    );
}
