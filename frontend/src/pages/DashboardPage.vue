<template>
  <div class="panel">
    <div class="panel-head">
      <h2>系统看板</h2>
      <button class="btn primary" @click="loadHealth">刷新状态</button>
    </div>
    <div class="health-card" :class="{ ok: health.status === 'healthy' }">
      <p><strong>后端服务：</strong> {{ health.service || "-" }}</p>
      <p><strong>运行状态：</strong> {{ health.status || "-" }}</p>
      <p><strong>服务器时间：</strong> {{ health.time || "-" }}</p>
      <p v-if="error" class="error">{{ error }}</p>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { fetchHealth } from "../api/health";

const health = reactive({
  service: "",
  status: "",
  time: "",
});
const error = ref("");

async function loadHealth() {
  error.value = "";
  try {
    const data = await fetchHealth();
    health.service = data.service;
    health.status = data.status;
    health.time = data.time;
  } catch (err) {
    error.value = err.message;
  }
}

onMounted(loadHealth);
</script>
