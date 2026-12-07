<template>
  <div style="height: 100%">
    <div
      id="card-header"
      class="card-header"
      :style="{
        backgroundColor: app.darkMode === 'light' ? '#f9f9f9' : 'rgb(53 53 53)',
        padding:
          route.name === 'check' ? '8px 4px 7px 10px' : '6px 4px 7px 10px'
      }"
    >
      <div class="inner" slot="title">
        <slot name="title">属性 </slot>
        <div class="flex-between" style="width: 100%; cursor: pointer">
          <CustomIcon
            v-if="isShowTranslate"
            size="20"
            title="自动翻译"
            class="translate_icon"
            :name="'MT_translate'"
            @click.native="changeLanguage"
          ></CustomIcon>
          <!-- <div v-if="info" class="compact">
            <span>极简模式：</span>
            <a-switch
              :checked="store.formMode === 'compact'"
              size="small"
              @click="changeMode"
            />
          </div> -->
          <!-- <BarsOutlined
            style="display: block"
            title="开启极简模式"
            :style="{ color: store.formMode === 'normal' ? 'auto' : '#1890ff' }"
            @click="changeMode"
          /> -->
        </div>
      </div>
      <div class="name" v-if="state.info && state.info.inherit_from_parent">
        Override：
        <a-switch
          size="small"
          v-model:checked="state.info.override"
          @click="handleChanges"
        />
      </div>
      <div slot="extra">
        <slot name="extra"></slot>
      </div>
    </div>
    <div class="content" :style="state.cardContentStyle">
      <slot></slot>
    </div>
  </div>
</template>
<script lang="ts" setup>
import { onMounted, onUnmounted, reactive, ref, watchEffect } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { BaseInfoDto } from '@/model/account-model';
import { WithNil } from '@/model/basic-model';
import { toRefs } from 'vue';
import { useAppStore } from '@/store/modules/app';
import { theme } from 'ant-design-vue';
import { BarsOutlined } from '@ant-design/icons-vue';
import { useRoute } from 'vue-router';

defineOptions({ name: 'InfoCard' });

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  isShowTranslate: {
    type: Boolean,
    default: true
  },
  contentStyle: {
    type: Object,
    default: {
      height: 'calc(100% - 37px)'
    }
  }
});

const emits = defineEmits(['onOverrideChange']);
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();
const store = useAccountListStoreWithOut();
const route = useRoute();

const state = reactive<{
  translateDatas: any;
  info: WithNil<BaseInfoDto>;
  cardContentStyle: any;
}>({
  translateDatas: {},
  info: null,
  cardContentStyle: {}
});
const themeBtn = ref();

onMounted(() => {
  themeBtn.value = document.getElementById('theme-button');
  themeChangeListener();
  themeBtn.value?.addEventListener('click', themeChangeListener);
});
watchEffect(() => {
  state.info = toRefs(props).info.value as BaseInfoDto;
  state.cardContentStyle = {
    // padding: '4px 4px 0 4px',
    ...props.contentStyle
  };
});
const themeChangeListener = () => {
  const doms = document.getElementsByClassName('card-header');
  if (!doms) return;
  Array.prototype.forEach.call(doms, e => {
    e.style.borderBottom =
      app.darkMode === 'light' ? '1px solid #e8eaec' : '1px solid #3e4141';
  });
};
function handleChanges(value: boolean) {
  emits('onOverrideChange', state.info);
}
function changeLanguage() {
  store.setDefaultLanguage(
    store.defaultLanguage === '$00000409' ? '$00000804' : '$00000409'
  );
}
onUnmounted(() => {
  themeBtn.value?.removeEventListener('click', themeChangeListener);
  themeBtn.value = null;
});
</script>
<style lang="less" scoped>
.card-header {
  // border-bottom: 1px solid #3e4141;
  // padding: 14px 16px;
  line-height: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  .inner {
    display: flex;
    align-items: center;
    min-height: 20px;
    padding-left: 16px;
    width: 100%;
    height: 20px;
    font-size: 17px;
    // color: #17233d;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    .translate_icon {
      color: #5a5cd2;
      cursor: pointer;
      margin-left: 10px;
    }
    .compact {
      font-size: 13px;
      line-height: 13px;
    }
  }
  .name {
    display: flex;
    align-items: center;
    font-size: 16px;
    padding-left: 20px;
  }
}
.content {
  // padding: 16px;
  overflow-y: auto;
  //height: 78vh;
}
.content::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
</style>
