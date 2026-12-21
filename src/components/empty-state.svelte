<script lang="ts">
    import Button from 'prism/Button'

    import type { IconName } from '../lib/icons'
    import Icon from './icon.svelte'

    type Props = { icon: IconName; title: string; body: string; action: string; onaction: () => void }
    let { icon, title, body, action, onaction }: Props = $props()
</script>

<div class="flex flex-col items-start gap-3.5 pt-6 pb-2">
    <span class="grid size-9.5 place-items-center rounded-full bg-surface text-secondary">
        <Icon name={icon} size={18} />
    </span>
    <span class="flex max-w-[46ch] flex-col gap-1">
        <strong class="text-base font-medium">{title}</strong>
        <span class="text-sm leading-[1.45] font-normal text-secondary">{body}</span>
    </span>
    <Button class="text-base" onclick={onaction}><Icon name="plus" size={16} />{action}</Button>
</div>
