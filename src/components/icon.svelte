<script lang="ts">
    import { iconMarkup, type IconName } from "../lib/icons";

    let { name, size = 18, class: className = "" }: { name: IconName; size?: number; class?: string } = $props();
</script>

<svg
    class={["block shrink-0", className]}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
>
    {@html iconMarkup(name)}
</svg>
