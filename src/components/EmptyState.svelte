<script lang="ts">
    import Button from "prism/Button";
    import type { IconName } from "../lib/icons";
    import Icon from "./Icon.svelte";

    type Props = { icon: IconName; title: string; body: string; action: string; onaction: () => void };
    let { icon, title, body, action, onaction }: Props = $props();
</script>

<div class="empty">
    <span class="badge"><Icon name={icon} size={18} /></span>
    <span class="text">
        <strong>{title}</strong>
        <span>{body}</span>
    </span>
    <Button onclick={onaction}><Icon name="plus" size={16} />{action}</Button>
</div>

<style>
    .empty {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 14px;
        padding: 24px 0 8px;
    }

    .badge {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: var(--surface);
        color: var(--secondary);
        display: grid;
        place-items: center;
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-width: 46ch;

        & strong {
            font-size: 14px;
            font-weight: 500;
        }

        & span {
            font-size: 13px;
            font-weight: 400;
            line-height: 1.45;
            color: var(--secondary);
        }
    }

    .empty :global(button) {
        font-size: 14px;
    }
</style>
