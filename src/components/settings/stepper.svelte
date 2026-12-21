<script lang="ts">
    import Icon from '../icon.svelte'

    let {
        value = $bindable(),
        min = 1,
        max = 10,
        label,
        class: className = ''
    }: { value: number; min?: number; max?: number; label: string; class?: string } = $props()

    const button = 'transparent w-5.5 justify-center p-0 text-secondary [--size:22px] [&_svg]:size-3'
</script>

<div
    class={['inline-flex h-7 items-center gap-0.5 rounded-xl bg-surface px-1', className]}
    role="group"
    aria-label={label}
>
    <button
        type="button"
        class={button}
        aria-label="Fewer"
        disabled={value <= min}
        onclick={() => (value = Math.max(min, value - 1))}
    >
        <Icon name="minus" size={12} />
    </button>
    <output class="min-w-4.5 text-center text-sm" aria-live="polite">{value}</output>
    <button
        type="button"
        class={button}
        aria-label="More"
        disabled={value >= max}
        onclick={() => (value = Math.min(max, value + 1))}
    >
        <Icon name="plus" size={12} />
    </button>
</div>
