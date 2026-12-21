<script lang="ts">
    import Icon from "../Icon.svelte";

    let {
        value = $bindable(),
        min = 1,
        max = 10,
        label,
    }: { value: number; min?: number; max?: number; label: string } = $props();
</script>

<div class="stepper" role="group" aria-label={label}>
    <button type="button" class="transparent" aria-label="Fewer" disabled={value <= min} onclick={() => (value = Math.max(min, value - 1))}>
        <Icon name="minus" size={12} />
    </button>
    <output aria-live="polite">{value}</output>
    <button type="button" class="transparent" aria-label="More" disabled={value >= max} onclick={() => (value = Math.min(max, value + 1))}>
        <Icon name="plus" size={12} />
    </button>
</div>

<style>
    .stepper {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        height: 28px;
        padding: 0 4px;
        border-radius: 14px;
        background: var(--surface);
    }

    button {
        --size: 22px;
        color: var(--secondary);
        padding: 0;
        width: 22px;
        justify-content: center;
    }

    button :global(svg) {
        width: 12px;
        height: 12px;
    }

    output {
        min-width: 18px;
        text-align: center;
        font-size: 13px;
    }
</style>
