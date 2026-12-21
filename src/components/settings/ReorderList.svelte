<script lang="ts" generics="T">
    import { tick, type Snippet } from "svelte";
    import Icon from "../Icon.svelte";

    type Props = {
        items: T[];
        key: (item: T) => string;
        name: (item: T) => string;
        row: Snippet<[T]>;
        chips?: boolean;
        label: string;
    };
    let { items = $bindable(), key, name, row, chips = false, label }: Props = $props();

    let from = $state<number | null>(null);
    let over = $state<number | null>(null);
    let list: HTMLUListElement;

    function move(a: number, b: number) {
        if (a === b || b < 0 || b >= items.length) return false;
        const [x] = items.splice(a, 1);
        items.splice(b, 0, x);
        return true;
    }

    async function onkey(e: KeyboardEvent, i: number) {
        const delta = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : 0;
        if (!delta) return;
        e.preventDefault();
        if (move(i, i + delta)) {
            await tick();
            list.querySelectorAll<HTMLButtonElement>(".grip")[i + delta]?.focus();
        }
    }
</script>

<ul class={["reorder", chips ? "chips" : "rows"]} aria-label={label} bind:this={list}>
    {#each items as item, i (key(item))}
        <li
            draggable="true"
            class={{ dragging: from === i, over: over === i && from !== null && from !== i }}
            ondragstart={(e) => {
                from = i;
                e.dataTransfer?.setData("text/plain", String(i));
                if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
            }}
            ondragover={(e) => {
                if (from === null) return;
                e.preventDefault();
                over = i;
            }}
            ondrop={(e) => {
                e.preventDefault();
                if (from !== null) move(from, i);
                from = over = null;
            }}
            ondragend={() => (from = over = null)}
        >
            <button type="button" class="grip transparent" aria-label="Move {name(item)}" title="Drag, or use the arrow keys" onkeydown={(e) => onkey(e, i)}>
                <Icon name="grip" size={chips ? 12 : 14} />
            </button>
            <span class="content">{@render row(item)}</span>
            <button type="button" class="remove transparent" aria-label="Remove {name(item)}" onclick={() => items.splice(i, 1)}>
                <Icon name="x" size={chips ? 12 : 14} />
            </button>
        </li>
    {/each}
</ul>

<style>
    .reorder {
        list-style: none;
        margin: 0;
        padding: 0;
    }

    .rows {
        padding: 0 4px;
        border-radius: 14px;
        background: var(--surface);

        & li {
            display: flex;
            align-items: center;
            gap: 10px;
            min-height: 44px;
            padding: 0 6px 0 4px;
            border-bottom: 1px solid var(--divider);

            &:last-child {
                border-bottom: 0;
            }
        }
    }

    .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        & li {
            display: flex;
            align-items: center;
            gap: 6px;
            height: 36px;
            padding: 0 4px 0 4px;
            border-radius: 18px;
            background: var(--surface);
        }
    }

    li {
        transition: opacity 0.15s, box-shadow 0.15s;
    }

    li.dragging {
        opacity: 0.4;
    }

    li.over {
        box-shadow: inset 0 2px 0 var(--accent-text);
    }

    .chips li.over {
        box-shadow: inset 2px 0 0 var(--accent-text);
    }

    .content {
        display: flex;
        align-items: center;
        gap: 10px;
        flex: 1;
        min-width: 0;
        font-size: 14px;
        color: var(--primary);
    }

    .chips .content {
        gap: 8px;
        font-size: 13px;
    }

    button {
        --size: 28px;
        width: 28px;
        padding: 0;
        justify-content: center;
        color: var(--tertiary);
        flex: 0 0 auto;
    }

    .chips button {
        --size: 24px;
        width: 24px;
    }

    .grip {
        cursor: grab;
    }

    button :global(svg) {
        width: 14px;
        height: 14px;
    }

    .chips button :global(svg) {
        width: 12px;
        height: 12px;
    }
</style>
