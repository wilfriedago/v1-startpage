<script lang="ts">
    import Button from 'prism/Button'
    import Input from 'prism/Input'
    import Spinner from 'prism/Spinner'

    import type { IconName } from '../../lib/icons'
    import Icon from '../icon.svelte'

    type Props = {
        id: string
        label: string
        placeholder: string
        icon: IconName
        /** Resolve the input into something to add; throw an Error with a readable message to reject. */
        submit: (value: string) => Promise<void> | void
        input?: HTMLInputElement
    }
    let { id, label, placeholder, icon, submit, input = $bindable() }: Props = $props()

    let value = $state('')
    let pending = $state(false)
    let error = $state('')

    async function onsubmit(e: SubmitEvent) {
        e.preventDefault()
        const v = value.trim()
        if (!v || pending) return
        pending = true
        error = ''
        try {
            await submit(v)
            value = ''
        } catch (err) {
            error = err instanceof Error ? err.message : "Couldn't add that"
        } finally {
            pending = false
        }
    }
</script>

<form class="flex items-center gap-2" {onsubmit}>
    <Input
        {id}
        aria-label={label}
        small
        class="text-base"
        {placeholder}
        autocomplete="off"
        spellcheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        bind:value
        bind:input
        oninput={() => (error = '')}
    >
        {#snippet leading()}<Icon name={icon} size={16} />{/snippet}
    </Input>
    <Button
        class="min-w-16 shrink-0 justify-center text-base"
        primary
        type="submit"
        disabled={!value.trim() || pending}
    >
        {#if pending}<Spinner size={16} />{:else}Add{/if}
    </Button>
</form>
{#if error}<p class="mt-1.5 text-xs font-normal text-warn-text" id="{id}-error" role="alert">{error}</p>{/if}
