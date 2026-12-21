<script lang="ts">
    import { hhmm } from "../lib/time";
    import Icon from "./Icon.svelte";

    type Props = { online: boolean; savedAt: number; hour12: boolean; retrying: boolean; onretry: () => void };
    let { online, savedAt, hour12, retrying, onretry }: Props = $props();
</script>

<div class="status-pill" role="status">
    <Icon name={online ? "alert" : "offline"} size={14} />
    <span>{online ? "Couldn't refresh" : "Offline"}{savedAt ? ` · showing data from ${hhmm(savedAt, hour12)}` : ""}</span>
    <button class="retry" onclick={onretry} disabled={retrying}>{retrying ? "Retrying…" : "Retry"}</button>
</div>

<style>
    .status-pill {
        position: fixed;
        left: 50%;
        bottom: 28px;
        translate: -50% 0;
        z-index: 5;
        display: flex;
        align-items: center;
        gap: 10px;
        height: 38px;
        padding: 0 5px 0 14px;
        border-radius: 19px;
        background: var(--sheet);
        box-shadow: 0 6px 20px rgb(0 0 0 / 0.18), 0 0 0 1px var(--divider);
        color: var(--secondary);
        font-size: 12px;
        font-weight: 400;
        white-space: nowrap;
    }

    .retry {
        --size: 28px;
        padding: 0 12px;
        font-size: 12px;
        font-weight: 500;
        color: var(--accent-text);
        background-color: var(--surface-hover);
    }
</style>
