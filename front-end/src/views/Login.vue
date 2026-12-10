<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, AudioLines, LogIn, UserPlus } from '@lucide/vue';
import { MIN_PASSWORD_LENGTH } from '@/constants/api';
import type { AuthMode } from '@/types/api';
import { useAuthStore } from '@stores/authStore';
import { describeAuthError } from '@/utils/apiErrors';

const router = useRouter();
const authStore = useAuthStore();

const mode = ref<AuthMode>('login');
const email = ref<string>('');
const password = ref<string>('');
const errorMessage = ref<string>('');

const isRegister = computed(() => mode.value === 'register');

onMounted(() => {
  if (authStore.isAuthenticated) router.replace({ name: 'dashboard' });
});

function toggleMode() {
  mode.value = isRegister.value ? 'login' : 'register';
  errorMessage.value = '';
}

function validate(): string {
  if (!email.value.trim()) return 'Informe seu email.';
  if (!password.value) return 'Informe sua senha.';
  if (isRegister.value && password.value.length < MIN_PASSWORD_LENGTH) {
    return `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return '';
}

async function submit() {
  errorMessage.value = validate();
  if (errorMessage.value) return;

  try {
    const entered = await authStore.authenticate(
      mode.value,
      email.value.trim().toLowerCase(),
      password.value,
    );
    if (entered) await router.push({ name: 'dashboard' });
  } catch (error) {
    errorMessage.value = describeAuthError(error, mode.value);
  }
}

function goBack() {
  router.push({ name: 'dashboard' });
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-base-100 p-8.5">
    <form
      class="card w-full max-w-md bg-base-200"
      novalidate
      @submit.prevent="submit"
    >
      <div class="card-body gap-2.5">
        <h1 class="mb-2.5 flex items-center gap-3 text-3xl font-bold">
          <AudioLines class="size-9 text-primary" />
          {{ isRegister ? 'Criar conta' : 'Entrar' }}
        </h1>
        <p class="text-base-content/60">
          Guarde seus projetos na nuvem e use em outros dispositivos. O app
          continua funcionando offline.
        </p>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Email</legend>
          <input
            v-model="email"
            type="email"
            autocomplete="email"
            class="input w-full"
            placeholder="voce@exemplo.com"
            @input="errorMessage = ''"
          />
        </fieldset>

        <fieldset class="fieldset">
          <legend class="fieldset-legend">Senha</legend>
          <input
            v-model="password"
            type="password"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            class="input w-full"
            @input="errorMessage = ''"
          />
        </fieldset>

        <p v-if="errorMessage" class="text-sm text-error" role="alert">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          class="btn btn-primary mt-2.5 gap-2"
          :disabled="authStore.busy"
        >
          <span
            v-if="authStore.busy"
            class="loading loading-spinner loading-sm"
          ></span>
          <UserPlus v-else-if="isRegister" class="size-6" />
          <LogIn v-else class="size-6" />
          {{ isRegister ? 'Criar conta' : 'Entrar' }}
        </button>

        <button type="button" class="btn btn-ghost" @click="toggleMode">
          {{
            isRegister
              ? 'Já tenho conta. Entrar'
              : 'Não tenho conta. Criar agora'
          }}
        </button>

        <button type="button" class="btn btn-ghost gap-2" @click="goBack">
          <ArrowLeft class="size-6" />
          Continuar sem conta
        </button>
      </div>
    </form>
  </div>
</template>
