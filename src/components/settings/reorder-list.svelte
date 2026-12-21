<script lang="ts" generics="T">
    import { tick, type Snippet } from 'svelte'

    import Icon from '../icon.svelte'

    type Props = {
        items: T[]
        key: (item: T) => string
        name: (item: T) => string
        row: Snippet<[T]>
        chips?: boolean
        label: string
    }
    let { items = $bindable(), key, name, row, chips = false, label }: Props = $props()

    let from = $state<number | null>(null)
    let over = $state<number | null>(null)
    let list: HTMLUListElement

    const button = $derived([
        'transparent shrink-0 justify-center p-0 text-tertiary',
        chips ? 'w-6 [--size:24px] [&_svg]:size-3' : 'w-7 [--size:28px] [&_svg]:size-3.5'
    ])

    function move(a: number, b: number) {
        if (a === b || b < 0 || b >= items.length) return false
        const [x] = items.splice(a, 1)
        items.splice(b, 0, x)
        return true
    }

    async function onkey(e: KeyboardEvent, i: number) {
        const delta =
            e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0
        if (!delta) return
        e.preventDefault()
        if (move(i, i + delta)) {
            await tick()
            list.querySelectorAll<HTMLButtonElement>('[data-grip]')[i + delta]?.focus()
        }
    }
</script>

<ul class={chips ? 'flex flex-wrap gap-2' : 'rounded-xl bg-surface px-1'} aria-label={label} bind:this={list}>
    {#each items as item, i (key(item))}
        <li
            draggable="true"
            class={[
                'flex items-center transition-[opacity,box-shadow] duration-150',
                chips
                    ? 'h-9 gap-1.5 rounded-[18px] bg-surface px-1'
                    : 'min-h-11 gap-2.5 border-b border-divider pr-1.5 pl-1 last:border-b-0',
                from === i && 'opacity-40',
                over === i &&
                    from !== null &&
                    from !== i &&
                    (chips ? 'shadow-[inset_2px_0_0_var(--accent-text)]' : 'shadow-[inset_0_2px_0_var(--accent-text)]')
            ]}
            ondragstart={(e) => {
                from = i
                e.dataTransfer?.setData('text/plain', String(i))
                if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
            }}
            ondragover={(e) => {
                if (from === null) return
                e.preventDefault()
                over = i
            }}
            ondrop={(e) => {
                e.preventDefault()
                if (from !== null) move(from, i)
                from = over = null
            }}
            ondragend={() => (from = over = null)}
        >
            <button
                type="button"
                class={[button, 'cursor-grab']}
                data-grip
                aria-label="Move {name(item)}"
                title="Drag, or use the arrow keys"
                onkeydown={(e) => onkey(e, i)}
            >
                <Icon name="grip" size={chips ? 12 : 14} />
            </button>
            <span
                class={['flex min-w-0 flex-1 items-center text-primary', chips ? 'gap-2 text-sm' : 'gap-2.5 text-base']}
            >
                {@render row(item)}
            </span>
            <button type="button" class={button} aria-label="Remove {name(item)}" onclick={() => items.splice(i, 1)}>
                <Icon name="x" size={chips ? 12 : 14} />
            </button>
        </li>
    {/each}
</ul>
