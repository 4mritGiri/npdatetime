`DateField.svelte`

```html
<script>
  import { onMount } from "svelte";
  import NepaliDatePicker from "@4mritgiri/npdatetime";
  import "@4mritgiri/npdatetime/picker.css";

  const options = { mode: "BS", disableFutureDates: true };

  let { name, value = $bindable("") } = $props();
  let input;
  let picker;

  onMount(() => {
    input.value = value;
    picker = new NepaliDatePicker(input, {
      ...options,
      onChange: () => (value = input.value),
    });
    return () => picker.destroy();
  });
  $effect(() => {
    const wanted = value;
    if (picker && input.value !== wanted) picker.setValue(wanted);
  });
</script>

<!-- The picker wraps the input, so the input needs a parent of its own. -->
<div><input bind:this={input} {name} aria-label="Date"></div>
```
