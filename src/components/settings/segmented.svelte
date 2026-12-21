<script lang="ts" generics="T extends string">
    let {
        options,
        value = $bindable(),
        label,
    }: { options: { value: T; label: string }[]; value: T; label: string } = $props();
</script>

<div class="inline-flex shrink-0 gap-0.5 rounded-full bg-surface p-0.75" role="radiogroup" aria-label={label}>
    {#each options as o (o.value)}
        <button
            type="button"
            class={[
                "transparent px-3.5 py-0 text-sm [--size:30px]",
                value === o.value ? "bg-segment-on text-primary shadow-segment" : "text-secondary",
            ]}
            role="radio"
            aria-checked={value === o.value}
            onclick={() => (value = o.value)}
        >
            {o.label}
        </button>
    {/each}
</div>
