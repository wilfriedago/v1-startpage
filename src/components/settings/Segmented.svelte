<script lang="ts" generics="T extends string">
    let {
        options,
        value = $bindable(),
        label,
    }: { options: { value: T; label: string }[]; value: T; label: string } = $props();
</script>

<div class="segmented" role="radiogroup" aria-label={label}>
    {#each options as o (o.value)}
        <button
            type="button"
            class={["transparent", { on: value === o.value }]}
            role="radio"
            aria-checked={value === o.value}
            onclick={() => (value = o.value)}
        >
            {o.label}
        </button>
    {/each}
</div>

<style>
    .segmented {
        display: inline-flex;
        flex: 0 0 auto;
        gap: 2px;
        padding: 3px;
        border-radius: 19px;
        background: var(--surface);
    }

    button {
        --size: 30px;
        padding: 0 14px;
        font-size: 13px;
        color: var(--secondary);
    }

    button.on {
        color: var(--primary);
        background-color: var(--segment-on);
        box-shadow: var(--segment-shadow);
    }
</style>
