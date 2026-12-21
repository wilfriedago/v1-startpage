<script lang="ts">
    let { title, meta = "", id }: { title: string; meta?: string; id: string } = $props();
</script>

<header class="section-header">
    <h2 {id}>{title}</h2>
    {#if meta}<span class="meta">{meta}</span>{/if}
</header>

<style>
    .section-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--divider);
    }

    h2 {
        font-size: 15px;
        font-weight: 500;
        letter-spacing: 0;
        line-height: 1.2;
    }

    .meta {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
