<script lang="ts">
    let { title, meta = "", id }: { title: string; meta?: string; id: string } = $props();
</script>

<header class="flex items-end justify-between gap-4 border-b border-divider pb-3">
    <h2 {id} class="text-md leading-tight font-medium tracking-normal">{title}</h2>
    {#if meta}<span class="truncate text-xs font-normal text-tertiary">{meta}</span>{/if}
</header>
