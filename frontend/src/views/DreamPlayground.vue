<script setup>
const parkUrl = 'https://wcm666hub.github.io/dream-night-park/'
</script>

<template>
  <section class="park" aria-label="梦境游乐园">
    <iframe :src="parkUrl" title="梦境游乐园 · Dream Night Park" referrerpolicy="no-referrer" allow="autoplay 'none'; fullscreen" allowfullscreen />
  </section>
</template>

<style scoped>
.park{background:#160d2b;border-radius:16px;overflow:hidden}
.park iframe{display:block;width:100%;height:clamp(440px,80dvh,1080px);border:0;background:#160d2b}
</style>
