<template>
  <div v-if="visible" class="modal-mask" @click.self="$emit('close')">
    <div class="modal-card">
      <h3>{{ mode === "create" ? "Create User" : "Edit User" }}</h3>
      <form @submit.prevent="submit">
        <div class="form-grid">
          <label>
            Username
            <input v-model.trim="form.username" :disabled="mode === 'edit'" required />
          </label>
          <label>
            Real Name
            <input v-model.trim="form.realName" required />
          </label>
          <label>
            Phone
            <input v-model.trim="form.phone" placeholder="11 digits" />
          </label>
          <label>
            Email
            <input v-model.trim="form.email" type="email" />
          </label>
          <label>
            Organization
            <input v-model.trim="form.orgName" required />
          </label>
          <label>
            Roles (comma separated)
            <input v-model.trim="roleText" placeholder="SuperAdmin,Operator" />
          </label>
        </div>
        <div class="actions">
          <button type="button" class="btn ghost" @click="$emit('close')">Cancel</button>
          <button type="submit" class="btn primary">Save</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from "vue";

const props = defineProps({
  visible: { type: Boolean, default: false },
  mode: { type: String, default: "create" },
  initialValue: {
    type: Object,
    default: () => ({
      username: "",
      realName: "",
      phone: "",
      email: "",
      orgName: "",
      roleNames: [],
    }),
  },
});

const emit = defineEmits(["close", "submit"]);

const form = reactive({
  username: "",
  realName: "",
  phone: "",
  email: "",
  orgName: "",
});

const roleText = ref("");

watch(
  () => props.initialValue,
  (value) => {
    form.username = value.username || "";
    form.realName = value.realName || "";
    form.phone = value.phone || "";
    form.email = value.email || "";
    form.orgName = value.orgName || "";
    roleText.value = Array.isArray(value.roleNames) ? value.roleNames.join(",") : "";
  },
  { immediate: true }
);

function submit() {
  const roles = roleText.value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  emit("submit", {
    ...form,
    roleNames: roles,
  });
}
</script>
