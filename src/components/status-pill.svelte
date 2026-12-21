<script lang="ts">
    import { hhmm } from '../lib/time'
    import Icon from './icon.svelte'

    type Props = { online: boolean; savedAt: number; hour12: boolean; retrying: boolean; onretry: () => void }
    let { online, savedAt, hour12, retrying, onretry }: Props = $props()
</script>

<div
    class="fixed bottom-7 left-1/2 z-5 flex h-9.5 -translate-x-1/2 items-center gap-2.5 rounded-full bg-sheet pr-1.25 pl-3.5 text-xs font-normal whitespace-nowrap text-secondary shadow-pill"
    role="status"
>
    <Icon name={online ? 'alert' : 'offline'} size={14} />
    <span>
        {online ? "Couldn't refresh" : 'Offline'}{savedAt ? ` · showing data from ${hhmm(savedAt, hour12)}` : ''}
    </span>
    <button
        class="bg-surface-hover px-3 py-0 text-xs font-medium text-accent-text [--size:28px]"
        onclick={onretry}
        disabled={retrying}
    >
        {retrying ? 'Retrying…' : 'Retry'}
    </button>
</div>
