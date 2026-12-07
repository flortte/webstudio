<template>
  <div id="webStudio" class="screen-full hidden">
    <a-layout style="min-height: 100vh" direction="vertical">
      <a-layout-header
        :style="{
          position: 'fixed',
          zIndex: 1,
          width: '100%',
          color:
            !store.accountList.length ||
            state.isShowDesignHome ||
            loginState.isShowLoginPage
              ? 'white'
              : token.colorFill,
          backgroundColor:
            !store.accountList.length ||
            state.isShowDesignHome ||
            loginState.isShowLoginPage
              ? 'transparent'
              : app.darkMode === 'light'
                ? '#ffffff'
                : '#121212'
        }"
      >
        <div class="header">
          <div class="project-config">
            <a-dropdown trigger="click">
              <div
                id="file"
                class="file-icon pointer"
                @mouseenter="handleMouseOver('file')"
                @mouseleave="handleMouseLeave('file')"
              >
                <a-tooltip>
                  <template #title>文件</template>
                  <MenuOutlined />
                </a-tooltip>
              </div>
              <template #overlay>
                <a-menu mode="vertical" @click="handleAccountMenuSelect">
                  <div v-for="(item, i) in account_menu" :key="item.type">
                    <a-upload
                      v-if="item.type === 'upload'"
                      style="width: 100%"
                      :show-upload-list="false"
                      name="file"
                      accept=".zip"
                      :before-upload="beforeUpload"
                    >
                      <a-menu-item
                        :key="item.type"
                        :disabled="handleDisabled(item.type)"
                        >{{ item.title }}</a-menu-item
                      >
                    </a-upload>
                    <a-upload
                      v-else-if="item.type === 'uploadOld'"
                      style="width: 100%"
                      :show-upload-list="false"
                      name="file"
                      accept=".xml"
                      :before-upload="beforeUpload"
                    >
                      <a-menu-item
                        :key="item.type"
                        :disabled="handleDisabled(item.type)"
                        >{{ item.title }}</a-menu-item
                      >
                    </a-upload>
                    <a-sub-menu
                      v-else-if="item.type === 'record'"
                      :key="item.type"
                      :disabled="handleDisabled(item.type)"
                    >
                      <template #title>
                        {{ item.title }}
                      </template>
                      <a-menu-item
                        v-for="(item, i) in state.historyList"
                        :key="item.url"
                        >{{ item.url }}</a-menu-item
                      >
                    </a-sub-menu>
                    <a-menu-item
                      v-else
                      :key="item.type"
                      :disabled="handleDisabled(item.type)"
                      >{{ item.title }}</a-menu-item
                    >
                    <a-menu-divider v-if="item.divided" />
                  </div>
                </a-menu>
              </template>
            </a-dropdown>
            <div
              id="design"
              class="file-icon pointer"
              @click="openDesignAccount"
              @mouseenter="handleMouseOver('design')"
              @mouseleave="handleMouseLeave('design')"
            >
              <a-tooltip>
                <template #title>设计者之家</template>
                <HomeOutlined />
              </a-tooltip>
            </div>
            <template v-if="store.accountList.length > 0">
              <a-select
                style="min-width: 250px"
                :value="store.accountIndex"
                :bordered="false"
                :options="state.accountList"
                @select="handleClickAccount"
                @change="handleProject"
              >
                <template #option="{ value, label }">
                  <div class="flex-between">
                    <div class="account-name">{{ label }}</div>
                    <div>
                      <CloseOutlined
                        title="关闭账套"
                        class="list-close"
                        :style="{ fontSize: '12px' }"
                        @click.stop.prevent="handelBeforeTabRemove(value)"
                      />
                    </div>
                  </div>
                </template>
              </a-select>
            </template>
            <span v-else class="header-span">请上传或新建账套</span>
          </div>
          <div
            class="header-right"
            :style="{
              width:
                store.accountList.length &&
                !state.isShowDesignHome &&
                !loginState.isShowLoginPage
                  ? '420px'
                  : '150px'
            }"
          >
            <template
              v-if="
                store.accountList.length &&
                !state.isShowDesignHome &&
                !loginState.isShowLoginPage
              "
            >
              <a-input
                clearable
                style="width: 300px"
                placeholder="全局搜索..."
                v-model:value="search_content"
                @pressEnter="handleSearch"
              >
                <template #suffix>
                  <!-- <SearchOutlined /> -->
                  <div
                    title="区分大小写"
                    :class="{
                      flex: true,
                      'search-icon':
                        state.caseSensitive && app.darkMode === 'dark'
                    }"
                  >
                    <CustomIcon
                      class="pointer"
                      :name="
                        state.caseSensitive && app.darkMode !== 'dark'
                          ? 'qufendaxiaoxie-select'
                          : app.darkMode === 'dark'
                            ? 'qufendaxiaoxie-white-copy'
                            : 'qufendaxiaoxie-weixuan'
                      "
                      @click="state.caseSensitive = !state.caseSensitive"
                    ></CustomIcon>
                  </div>
                  <div
                    title="全字匹配"
                    :class="{
                      flex: true,
                      'search-icon':
                        state.fullCharacterMatching && app.darkMode === 'dark'
                    }"
                  >
                    <CustomIcon
                      class="pointer"
                      :name="
                        state.fullCharacterMatching && app.darkMode !== 'dark'
                          ? 'quanzipipei-select'
                          : app.darkMode === 'dark'
                            ? 'quanzipipei-white-copy'
                            : 'quanzipipei'
                      "
                      @click="
                        state.fullCharacterMatching =
                          !state.fullCharacterMatching
                      "
                    ></CustomIcon>
                  </div>
                  <!-- <div
                    title="使用正则表达式"
                    :class="{
                      flex: true,
                      'search-icon':
                        state.useRegularExpressions && app.darkMode === 'dark'
                    }"
                  >
                    <CustomIcon
                      class="pointer"
                      :name="
                        state.useRegularExpressions && app.darkMode !== 'dark'
                          ? 'shiyongzhengzebiaodashi-select'
                          : app.darkMode === 'dark'
                          ? 'shiyongzhengzebiaodashi-white'
                          : 'shiyongzhengzebiaodashi-copy'
                      "
                      @click="
                        state.useRegularExpressions =
                          !state.useRegularExpressions
                      "
                    ></CustomIcon>
                  </div> -->
                </template>
              </a-input>
              <button
                type="button"
                class="header-agent-button"
                :class="{ 'is-active': agentOpen }"
                :title="agentOpen ? '收起 AI 助手' : '展开 AI 助手'"
                :aria-label="agentOpen ? '收起 AI 助手' : '展开 AI 助手'"
                :aria-expanded="agentOpen"
                aria-controls="agent-sidebar"
                @click="agentOpen = !agentOpen"
              ><RobotOutlined /></button>
            </template>
            <button
              id="theme-button"
              class="VPSwitch"
              type="button"
              role="switch"
              :aria-checked="app.darkMode === 'dark'"
              aria-label="切换明暗主题"
              :class="{ VPSwitchDark: app.darkMode === 'dark' }"
              @click="changeTheme"
            >
              <span class="check" :class="{ dark: app.darkMode === 'dark' }">
                <span class="icon">
                  <CustomIcon
                    :name="app.darkMode === 'dark' ? 'Moon' : 'Sun'"
                  ></CustomIcon>
                </span>
              </span>
            </button>
            <div
              class="dynamic-icon"
              v-if="
                store.accountList.length &&
                !state.isShowDesignHome &&
                !loginState.isShowLoginPage
              "
            >
              <a-tooltip>
                <template #title>语种配置</template>
                <GlobalOutlined
                  :style="{ fontSize: '18px' }"
                  @click="openLanguageModal"
                />
              </a-tooltip>
            </div>
            <a-dropdown>
              <a class="flex-center" href="javascript:void(0)">
                <a-badge :dot="state.dotShow">
                  <a-avatar :src="avatar" size="small" />
                </a-badge>
                <span v-if="loginState.userInfo?.user" class="user-name">{{
                  loginState.userInfo?.user
                }}</span>
              </a>
              <template #overlay>
                <a-menu>
                  <a-menu-item @click="internalLogin">登录</a-menu-item>
                  <a-menu-item
                    v-if="loginState.userInfo?.user"
                    @click="openAgentModelConfig"
                    >AI 模型配置</a-menu-item
                  >
                  <a-menu-item @click="exitLogin">退出</a-menu-item>
                  <a-divider
                    :style="{
                      border: `1px solid ${
                        app.darkMode === 'light'
                          ? 'rgba(5, 5, 5, 0.06)'
                          : '#3e4141'
                      }`,
                      margin: '5px 0'
                    }"
                  />
                  <a-menu-item @click="updateCheck(false)"
                    ><a-badge :dot="state.dotShow" :offset="[6, 0]">
                      检查更新</a-badge
                    ></a-menu-item
                  >
                </a-menu>
              </template>
            </a-dropdown>
          </div>
        </div>
      </a-layout-header>
      <a-layout-content
        key="content"
        class="designer-workspace"
        :class="{ 'has-agent': agentOpen }"
        v-show="
          store.accountList.length &&
          !state.isShowDesignHome &&
          !loginState.isShowLoginPage
        "
        :style="{
          height: 'calc(100vh - 43px)',
          marginTop: '43px'
        }"
      >
        <Splitter
          ref="splitterRef"
          class="main-splitter"
          size="20%"
          minLeft="3%"
          maxLeft="60%"
          minRight="15%"
          :collapsible="true"
          collapseDirection="before"
          splitBarSize="2px"
          :style="{
            height: 'calc(100% - 16px)'
          }"
        >
          <template #left>
            <div
              class="left-content"
              :style="{
                width: isCollapse ? '56px' : 'auto',
                backgroundColor:
                  app.darkMode === 'light' ? '#ffffff' : '#121212'
              }"
            >
              <!-- 账套菜单 -->
              <TreeMenu
                ref="treeMenuRef"
                :refreshSign="state.refreshSign"
                :clearBreadCrumb="state.clearBreadCrumb"
                @select="updateBreadCrumb"
                @onNodeCustomDataChange="onNodeCustomDataChange"
              ></TreeMenu>
            </div>
          </template>
          <template #right>
            <div
              class="content"
              :style="{
                backgroundColor:
                  app.darkMode === 'light' ? '#f4f7f9' : '#222323'
              }"
            >
              <div
                v-if="route.name === 'home' || store.curLanguages?.length"
                class="router-content"
              >
                <div
                  v-if="state.breadCrumbList.length"
                  class="flex bread-crumb"
                  :style="{
                    backgroundColor:
                      app.darkMode === 'light' ? '#f5f5f5' : 'rgb(67 67 67)',
                    borderBottom: `1px solid ${
                      app.darkMode === 'light' ? '#e5e7eb' : '#3e4141'
                    }`
                  }"
                >
                  <a-breadcrumb v-if="store.accountList.length">
                    <a-breadcrumb-item
                      v-for="(item, index) in state.breadCrumbList"
                      :key="item.key"
                      @click="handleBreadCrumbItemClick(item, index, 'outer')"
                      >{{ item.title }}
                      <template #overlay v-if="item?.children?.length">
                        <a-menu>
                          <a-menu-item
                            v-for="(data, i) in item.children"
                            :key="data.key"
                            @click="
                              handleBreadCrumbItemClick(
                                data,
                                index,
                                'inner',
                                i
                              )
                            "
                          >
                            <span>{{ data.title }}</span>
                          </a-menu-item>
                        </a-menu>
                      </template>
                    </a-breadcrumb-item>
                  </a-breadcrumb>
                  <a-tooltip v-if="!agentOpen" title="展开 AI 助手">
                    <button
                      type="button"
                      class="breadcrumb-agent-expand"
                      :style="{ color: token.colorText }"
                      aria-label="展开 AI 助手"
                      :aria-expanded="agentOpen"
                      aria-controls="agent-sidebar"
                      @click="agentOpen = true"
                    >
                      <span role="img" class="anticon" aria-hidden="true">
                        <svg
                          viewBox="0 0 24 24"
                          width="1em"
                          height="1em"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                            d="M5 3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h9.5V5H5Zm11.3 0v14H19a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.7Z"
                          />
                        </svg>
                      </span>
                    </button>
                  </a-tooltip>
                </div>
                <router-view v-slot="{ Component }" :key="store.accountIndex">
                  <component
                    :is="Component"
                    :searchInfo="state.searchInfo"
                    :breadCrumb="state.breadCrumbList"
                    :nodeCustomData="state.nodeCustomData"
                    :clearBreadCrumb="state.clearBreadCrumb"
                    :agentRevision="agentRevision"
                    :assistantReplacesProperties="smallScreen && agentOpen"
                    @breadCrumbChange="updateBreadCrumb"
                    @onUpdate="onUpdate"
                    @agent-select="onAgentSelect"
                  />
                </router-view>
              </div>
            </div>
          </template>
        </Splitter>
        <AgentSidebar
          v-model:open="agentOpen"
          :selection="agentSelection"
          :user-name="loginState.userInfo?.user || ''"
          @changed="onAgentChanged"
          @open-config="openAgentModelConfig"
        />
      </a-layout-content>
      <div
        v-show="
          !store.accountList.length ||
          state.isShowDesignHome ||
          loginState.isShowLoginPage
        "
        key="login"
        class="layout-container"
      >
        <!-- 页面内容 -->
        <slot>
          <div
            v-if="loginState.isShowLoginPage"
            id="login-container"
            class="login-container"
          >
            <img
              style="width: 240px; padding-bottom: 15px"
              src="@/assets/images/logo透明.png"
              alt="logo"
            />
            <a-form
              class="login-form"
              ref="loginFormRef"
              :model="loginForm"
              name="login"
              :wrapper-col="{ span: 24 }"
              :style="{
                width: '92%'
              }"
              autocomplete="off"
              @finish="onFinishPage"
            >
              <a-form-item
                class="m-b-20"
                name="user"
                :rules="[{ required: true, message: '请输入你的用户名!' }]"
              >
                <a-input
                  class="h-40"
                  v-model:value="loginForm.user"
                  placeholder="用户名"
                >
                  <template #prefix><UserOutlined /></template>
                </a-input>
              </a-form-item>

              <a-form-item
                class="m-b-50"
                name="password"
                :rules="[{ required: true, message: '请输入你的密码!' }]"
              >
                <a-input-password
                  class="h-40"
                  autocomplete
                  v-model:value="loginForm.password"
                  placeholder="密码"
                >
                  <template #prefix><LockOutlined /></template>
                </a-input-password>
              </a-form-item>
              <div style="display: flex; justify-content: space-around">
                <a-button
                  style="height: 36px; padding: 4px 60px; box-shadow: none"
                  type="primary"
                  html-type="submit"
                  :loading="loginState.submitLoading"
                  >登录</a-button
                >
                <a-button
                  style="height: 36px; padding: 4px 60px"
                  @click="cancelLoginPage"
                  >取消</a-button
                >
              </div>
            </a-form>
          </div>
          <div v-else class="m-t-80" v-if="loginState.userInfo">
            <InterdependentAccount
              :mode="'home'"
              :mergeList="state.mergeList"
            ></InterdependentAccount>
          </div>
        </slot>
      </div>
    </a-layout>

    <!-- 登录 -->
    <a-modal
      v-model:open="loginState.isShowLoginModal"
      title="登录"
      :destroy-on-close="true"
      :footer="null"
      @ok="onFinish"
    >
      <a-form
        ref="loginFormRef"
        :model="loginForm"
        name="login"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
        :style="{ marginTop: '20px' }"
        autocomplete="off"
        @finish="onFinish"
      >
        <a-form-item
          label="用户名"
          name="user"
          :rules="[{ required: true, message: '请输入你的用户名!' }]"
        >
          <a-input v-model:value="loginForm.user" />
        </a-form-item>

        <a-form-item
          label="密码"
          name="password"
          :rules="[{ required: true, message: '请输入你的密码!' }]"
        >
          <a-input-password v-model:value="loginForm.password" />
        </a-form-item>
        <a-form-item :wrapper-col="{ offset: 19, span: 5 }">
          <a-button
            style="padding: 4px 13px"
            type="primary"
            html-type="submit"
            :loading="loginState.submitLoading"
            :disabled="!loginForm.user || !loginForm.password"
            >登录</a-button
          >
        </a-form-item>
      </a-form>
    </a-modal>
    <!-- 语种配置 -->
    <a-modal
      v-model:open="languageState.isShowLanguageModal"
      title="语种配置"
      :destroy-on-close="true"
    >
      <template #footer>
        <a-button
          class="m-r-15"
          key="submit"
          type="primary"
          @click="submitLanguage"
          >保存配置</a-button
        >
      </template>
      <div class="language-transfer">
        <a-transfer
          v-model:target-keys="languageState.curLanguages"
          :data-source="languageState.allLanguages"
          :titles="['所有语种', '当前语种']"
          :render="(item: any) => item.value"
          :rowKey="(item: any) => item.code"
          :select-all-labels="selectAllLabels"
          :filterOption="filterLanguage"
          showSearch
          @change="handleLanguagesChange"
        />
      </div>
    </a-modal>
    <!-- 选择依存账套 -->
    <a-modal
      v-model:open="isShowMergeListModal"
      title="依存账套列表"
      width="60vw"
      :destroy-on-close="true"
      :footer="null"
    >
      <InterdependentAccount
        :size="'small'"
        :mergeList="state.mergeList"
        @handleDbClick="mergeList($event)"
      ></InterdependentAccount>
    </a-modal>
    <!-- 合并账套信息 -->
    <a-modal
      v-model:open="mergeFormState.isShowMergeInfoModal"
      title="合并账套信息"
      width="60vw"
      wrapClassName="modal-merge-form"
      :okButtonProps="{
        'html-type': 'submit',
        disabled:
          !mergeFormState.mergeForm.user || !mergeFormState.mergeForm.password
      }"
      :destroy-on-close="true"
      :confirmLoading="mergeFormState.submitLoading"
      @ok="onFinishMergeForm"
    >
      <a-form
        ref="mergeFormRef"
        :model="mergeFormState.mergeForm"
        name="merge"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
        :style="{ marginTop: '20px' }"
        autocomplete="off"
      >
        <a-form-item label="账套ID" name="ID">
          <a-input readonly v-model:value="mergeFormState.mergeForm.ID" />
        </a-form-item>
        <a-form-item label="账套版本" name="Version">
          <a-input readonly v-model:value="mergeFormState.mergeForm.Version" />
        </a-form-item>
        <a-form-item
          label="用户名"
          name="user"
          :rules="[{ required: true, message: '请输入你的用户名!' }]"
        >
          <a-input v-model:value="mergeFormState.mergeForm.user" />
        </a-form-item>

        <a-form-item
          label="密码"
          name="password"
          :rules="[{ required: true, message: '请输入你的密码!' }]"
        >
          <a-input-password v-model:value="mergeFormState.mergeForm.password" />
        </a-form-item>
        <a-form-item label="账套版本" name="type">
          <a-select v-model:value="mergeFormState.mergeForm.type">
            <a-select-option value="@">当前版本</a-select-option>
            <a-select-option value=">">最新版本</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
    <a-modal
      v-model:visible="state.checkModal"
      title="更新提示"
      width="38vw"
      :okText="
        state.updateData?.updateStatus === 0
          ? '更新完成'
          : state.checkData?.need_update === 0
            ? '好的'
            : '更新'
      "
      :confirmLoading="state.updateData?.updateStatus === 1 ? true : false"
      @ok="updateProject"
    >
      <template #default>
        <div v-html="state.checkData?.msg"></div>
        <h3 v-if="state.updateData">更新进度：</h3>
        <a-progress
          v-if="state.updateData"
          :percent="state.updateData?.percent"
          :status="state.updateData?.status"
        />
      </template>
    </a-modal>
    <AgentModelConfigModal
      v-model:open="agentConfigOpen"
      :user-name="loginState.userInfo?.user || ''"
    />
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  onMounted,
  createVNode,
  watchEffect,
  onUnmounted,
  computed,
  toRaw,
  watch
} from "vue";
import {
  MenuOutlined,
  RobotOutlined,
  DownOutlined,
  CloseOutlined,
  UserOutlined,
  GlobalOutlined,
  ExclamationCircleOutlined,
  HomeOutlined,
  LockOutlined
} from "@ant-design/icons-vue";
import { AccountActionMenu } from "@/model/const/menu";
import {
  AutoTranslateDatas,
  defaultI18nDatas,
  systemI18nCodes,
  systemI18nDataValues
} from "@/model/const/language";
import {
  AccountDto,
  BasicFormItemDto,
  CVItemPropsNewDto,
  CatalogModuleInfoDto
} from "@/model/account-model";
import type { AccountActionType } from "#/menu";
import { useRoute, useRouter } from "vue-router";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { WithNil } from "@/model/basic-model";
import {
  message,
  Modal,
  Select,
  SelectOption,
  SelectProps
} from "ant-design-vue";
import avatar from "@/assets/images/touxiang.png";
import { debounce, flattenDeep, isNil } from "lodash-es";
import {
  CheckMergeProject,
  MergeProject,
  UpdateMergeProject,
  UploadProjectInfo,
  UploadOldProjectInfo
} from "@/api/project";
import {
  CreateHistory,
  GetHistory,
  GetXmlFile,
  SaveJsonFile,
  UpdateCheck,
  UpdateProject
} from "@/api/history";
import { SelectAllLabel } from "ant-design-vue/lib/transfer";
import { LoadingService } from "@/utils/loading";
import Splitter from "@/components/common/Splitter.vue";
import AgentSidebar from "@/components/agent/AgentSidebar.vue";
import AgentModelConfigModal from "@/components/agent/AgentModelConfigModal.vue";
import { closeAgentSession } from "@/api/agent";
import { useMediaQuery } from "@vueuse/core";
import { useAppStore } from "@/store/modules/app";
import { theme } from "ant-design-vue";
import { DesignHelper } from "@/utils/design-helper";
import Sortable from "sortablejs";
import { AccountHelper } from "@/utils/account-helper";
import { klona } from "klona";
import { io } from "socket.io-client";
import { GetMergeProject } from "@/api/project";
import { VxeGlobalThemeName, VxeUI } from "vxe-table";

defineOptions({ name: "index" });

const router = useRouter();
const route = useRoute();
const store = useAccountListStoreWithOut();
const app = useAppStore();
const agentSelection = ref<{ name: string; type: string } | null>(null);
const agentOpen = ref(false);
const agentConfigOpen = ref(false);
function openAgentModelConfig() {
  if (!loginState.userInfo?.user) {
    internalLogin();
    return;
  }
  agentConfigOpen.value = true;
}
const smallScreen = useMediaQuery("(max-width: 1439px)");
function onAgentSelect(selection: { name: string; type: string } | null) {
  agentSelection.value = selection;
  if (smallScreen.value && selection) agentOpen.value = false;
}
const agentRevision = ref(0);

function isCurrentRouteTargetMissing(): boolean {
  const acc = store.accountList[store.accountIndex];
  const key = route.params?.key as string | undefined;
  const rName = String(route.name || "");
  if (!acc || !key) return false;
  if (rName === "catalog") {
    return !acc.catalogs?.some(c => c.rid === key);
  }
  if (rName === "dictionaries-field") {
    return !acc.dictionaries?.some(d => d.rid === key);
  }
  if (rName === "group") {
    return !acc.catalogs?.some(c =>
      c.modules?.some(m => m.groups?.some(g => g.rid === key))
    );
  }
  if (["module", "groups", "fill", "link", "query", "design"].includes(rName)) {
    return !acc.catalogs?.some(c => c.modules?.some(m => m.rid === key));
  }
  return false;
}

function onAgentChanged() {
  agentRevision.value++;
  if (isCurrentRouteTargetMissing()) {
    store.curModule = null;
    store.selectLeft("space", false);
    store.changeRoute();
  }
  onUpdate();
}
watch(
  () => [route.fullPath, store.accountIndex],
  () => { agentSelection.value = null; }
);
const { useToken } = theme;
const { token } = useToken();

// 账套操作
const account_menu = AccountActionMenu;
const search_content = ref("");

// 侧边菜单操作
const isCollapse = ref(false);
const activeOperationName = ref<AccountActionType>();

// 模板引用定义
const loginFormRef = ref();
const mergeFormRef = ref();
const saveFormRef = ref();
const timer = ref();

const isShowMergeListModal = ref(false);
const state = reactive<{
  translateDatas: Record<string, any>;
  uploadProject: WithNil<AccountDto>;
  isShowSaveModal: boolean;
  historyList: { url: string }[];
  checkModal: boolean;
  checkData: any;
  loadingComponent: any;
  updateData: any;
  breadCrumbList: any[];
  clearBreadCrumb: boolean;
  refreshSign: string;
  isShowDesignHome: boolean;
  caseSensitive: boolean;
  fullCharacterMatching: boolean;
  useRegularExpressions: boolean;
  searchInfo: any;
  overlayDiv: any;
  accountList: SelectProps["options"];
  fileDom: any;
  designDom: any;
  mergeList: any[];
  nodeCustomData: any;
  dotShow: boolean;
  accountListOpen: boolean;
  enableBatchRemoveList: boolean;
  batchRemoveList: any[];
}>({
  translateDatas: defaultI18nDatas,
  uploadProject: null,
  isShowSaveModal: false,
  historyList: [],
  checkModal: false,
  checkData: null,
  loadingComponent: null,
  updateData: null,
  breadCrumbList: [],
  clearBreadCrumb: false,
  refreshSign: Date.now().toLocaleString(),
  isShowDesignHome: false,
  caseSensitive: false,
  fullCharacterMatching: false,
  useRegularExpressions: false,
  searchInfo: null,
  overlayDiv: null,
  accountList: [],
  fileDom: null,
  designDom: null,
  mergeList: [],
  nodeCustomData: null,
  dotShow: false,
  accountListOpen: false,
  enableBatchRemoveList: false,
  batchRemoveList: []
});
const loginState = reactive<{
  isShowLoginModal: boolean;
  isShowLoginPage: boolean;
  submitLoading: boolean;
  userInfo: any;
}>({
  userInfo: null,
  isShowLoginModal: false,
  isShowLoginPage: false,
  submitLoading: false
});
const loginForm = reactive({
  user: "",
  password: ""
});
const languageState = reactive<{
  isShowLanguageModal: boolean;
  curLanguages: string[];
  allLanguages: any[];
  newLanguages: any[];
}>({
  isShowLanguageModal: false,
  curLanguages: [],
  allLanguages: systemI18nCodes,
  newLanguages: []
});
const mergeFormState = reactive<{
  isShowMergeInfoModal: boolean;
  submitLoading: boolean;
  mergeForm: any;
}>({
  isShowMergeInfoModal: false,
  submitLoading: false,
  mergeForm: {
    ID: "",
    Version: "",
    user: "",
    password: "",
    type: ""
  }
});
let sortableInstance: any = null;
const treeMenuRef = ref();
const splitterRef = ref();
const splitterPane = ref();
const themeBtn = ref();
const wsuriPro = location.hostname + ":" + location.port;
const wsuriDev = "http://127.0.0.1:92";
const wsuri = import.meta.env.MODE === "development" ? wsuriDev : wsuriPro;
const socket: any = io(wsuri, {
  transports: ["websocket"],
  extraHeaders: { "Access-Control-Allow-Origin": "*" }
}); //;
// 当前账套数据
const info = computed(() => store.accountList[store.accountIndex]);

onMounted(async () => {
  const globalLoading = LoadingService.open();
  socket.connect();
  console.log("socket初始化", socket);
  socket.on("connect", () => {
    console.log("socketio连接成功！！！！", socket.id);
    updateCheck(true);
    // socket.emit('message', { sid: socket.id });
  });
  socket.io.engine.on("upgrade", () => {
    const upgradedTransport = socket.io.engine.transport.name; // 在大多数情况下, "websocket"
    console.log("socketio升级协议", upgradedTransport);
  });
  socket.on("disconnect", () => {
    console.log("socketio结束连接！！！！");
  });
  socket.on("error", error => {
    console.log("socket连接错误:", error);
  });
  const user = localStorage.getItem("login_user")
    ? JSON.parse(localStorage.getItem("login_user") || "")
    : null;
  if (user) {
    loginState.userInfo = user;
  }
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.[store.defaultLanguage || "$00000409"];
  });
  themeBtn.value = document.getElementById("theme-button");
  themeChangeListener();
  themeBtn.value?.addEventListener("click", themeChangeListener);
  try {
    state.historyList = [...(await getHistoryProject())].reverse();
  } catch {
    state.historyList = [];
  }
  initSearchInfo();
  if (store.accountList?.length) {
    // info.value = klona(store.accountList[store.accountIndex]);
    state.accountList = store.accountList.map((e, i) => {
      return {
        value: i,
        label: e.name,
        checked: false
      };
    });
  }
  getMergeList();
  // state.breadCrumbList = klona(routeStore.curRouteNodeList);
  console.log("当前时间戳", state.refreshSign);
  document.addEventListener("keydown", keydownSaveListener);
  timer.value = setTimeout(() => {
    (globalLoading?.loadingInstance as any)?.close();
  }, 500);
});
router.beforeEach((to, from) => {
  console.log("路由信息", to, from);
  if (to.name === "search") {
    if (!state.searchInfo) {
      initSearchInfo();
    }
    search_content.value = state.searchInfo.value;
  } else {
    search_content.value = "";
  }
  return true;
});
//获取数据时必须要监视，此处的data就是上面结构出的data
watchEffect(
  () => {
    console.log("index监听账套数据变化", store.accountList);
    if (store.accountList?.length) {
      const _ =
        store.accountList.length +
        store.accountIndex +
        store.curLanguages.length;
      // info.value = klona(store.accountList[store.accountIndex]);
      state.accountList = store.accountList.map((e, i) => {
        return {
          value: i,
          label: e.name,
          checked: false
        };
      });
      onUpdate();
      if (!state.searchInfo) {
        initSearchInfo();
      }
      state.caseSensitive = state.searchInfo.caseSensitive;
      state.fullCharacterMatching = state.searchInfo.fullCharacterMatching;
      state.useRegularExpressions = state.searchInfo.useRegularExpressions;
      console.log("store获取账套列表");
    } else {
      state.breadCrumbList = [];
      // loginState.isShowLoginPage = true;
    }
    languageState.curLanguages = klona(store.curLanguages);
  },
  {
    flush: "post",
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log("index主页所追踪数据更改时触发", e);
    }
  }
);
const initSearchInfo = () => {
  state.searchInfo = klona(store.searchInfo) || {
    value: "",
    caseSensitive: false,
    fullCharacterMatching: false,
    useRegularExpressions: false
  };
  if (route.name === "search") {
    search_content.value = state.searchInfo.value;
  } else {
    search_content.value = "";
  }
};
const themeChangeListener = debounce(() => {
  VxeUI.setTheme(app.darkMode as VxeGlobalThemeName);
  const dom: any = document.getElementsByClassName("ant-layout-content");
  if (dom && dom.length) {
    dom[0].style.backgroundColor =
      app.darkMode === "light" ? "#f1f2f7" : "rgb(39 41 41)";
  }
  state.fileDom = document.getElementById("file");
  state.designDom = document.getElementById("design");
  state.fileDom.style.fill = app.darkMode === "light" ? "#333333" : "#e8e5df";
  state.fileDom.style.color = app.darkMode === "light" ? "#272827" : "#e8e5df";
  state.fileDom.style.backgroundColor = "inherit";
  state.designDom.style.fill = app.darkMode === "light" ? "#333333" : "#e8e5df";
  state.designDom.style.color =
    app.darkMode === "light" ? "#272827" : "#e8e5df";
  state.designDom.style.backgroundColor = "inherit";
  overlayListener();
}, 50);

const overlayListener = () => {
  // 创建遮罩元素
  const display =
    app.darkMode === "dark" &&
    (!store.accountList.length ||
      state.isShowDesignHome ||
      loginState.isShowLoginPage);
  console.log("是否遮罩", display);
  if (!state.overlayDiv) {
    state.overlayDiv = document.createElement("div");
  }
  state.overlayDiv.style.position = "fixed";
  state.overlayDiv.style.top = "0";
  state.overlayDiv.style.left = "0";
  state.overlayDiv.style.width = "100%";
  state.overlayDiv.style.height = "100%";
  state.overlayDiv.style.backgroundColor = "rgba(0, 0, 0, 0.2)";
  state.overlayDiv.style.zIndex = "9999";
  state.overlayDiv.style.display = display ? "block" : "none";
  state.overlayDiv.style.pointerEvents = "none"; // 允许点击穿透
  if (display) {
    document.body.appendChild(state.overlayDiv);
  } else {
    if (document.body.contains(state.overlayDiv))
      document.body.removeChild(state.overlayDiv);
  }
};
const keydownSaveListener = (e: any) => {
  if (
    e.keyCode == 83 &&
    (navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey)
  ) {
    //避免触发浏览器保存网页操作
    e.preventDefault();
    onFinishSaveForm();
  }
};
const handleMouseOver = (id: string) => {
  const dom = id === "file" ? state.fileDom : state.designDom;
  if (dom) {
    dom.style.backgroundColor =
      app.darkMode === "light" ? "#e8eaec" : "#262b32";
  }
};
const handleMouseLeave = (id: string) => {
  const dom = id === "file" ? state.fileDom : state.designDom;
  if (dom) {
    dom.style.backgroundColor = "inherit";
    dom.style.fill = app.darkMode === "light" ? "#333333" : "#e8e5df";
    dom.style.color = app.darkMode === "light" ? "#272827" : "#e8e5df";
  }
};
const selectAllLabels: SelectAllLabel[] = [
  ({ selectedCount, totalCount }) => `${selectedCount}/${totalCount}  `,
  ({ selectedCount, totalCount }) => `${selectedCount}/${totalCount}  `
];
const filterLanguage = (inputValue: string, option: any) => {
  return option.value.indexOf(inputValue) > -1;
};
const handleLanguagesChange = (targetKeys: string[]) => {
  languageState.newLanguages = targetKeys;
};
function submitLanguage() {
  if (sortableInstance) {
    sortableInstance.destroy();
    sortableInstance = null;
  }
  languageState.isShowLanguageModal = false;
  store.storeCurLanguage(
    languageState.newLanguages.length
      ? languageState.newLanguages
      : languageState.curLanguages
  );
  message.success("新语种添加成功！");
}
function internalLogin() {
  loginState.isShowLoginPage = true;
  setTimeout(() => {
    const loginContainer = document.getElementById("login-container");
    if (loginContainer) {
      loginContainer.classList.remove("fade-out");
      loginContainer.classList.add("fade-in");
    }
    loginFormRef.value?.resetFields();
    overlayListener();
  }, 50);
}
const onFinish = (values: any) => {
  login(values);
  loginState.isShowLoginModal = false;
};
const onFinishPage = (values: any) => {
  login(values);
  loginState.isShowLoginPage = false;
  overlayListener();
};
function login(values: any) {
  loginFormRef.value
    .validate()
    .then(() => {
      localStorage.setItem("login_user", JSON.stringify(values));
      loginState.userInfo = values;
      message.success("登录成功！");
      // window.location.reload();
      loginState.isShowLoginPage = false;
      state.isShowDesignHome = false;
      getMergeList();
    })
    .catch((error: any) => {
      console.log("error", error);
    });
}
function cancelLoginPage() {
  setTimeout(() => {
    const loginContainer = document.getElementById("login-container");
    if (loginContainer) {
      loginContainer.classList.remove("fade-in");
      loginContainer.classList.add("fade-out");
      loginState.isShowLoginModal = false;
      if (store.accountList.length) {
        loginState.isShowLoginPage = false;
      }
      themeChangeListener();
    }
  }, 50);
}
function exitLogin() {
  localStorage.removeItem("login_user");
  loginState.userInfo = null;
  void closeAgentSession().catch(() => message.warning("平台会话注销失败"));
  loginState.isShowLoginPage = false;
  overlayListener();
  message.success("退出登录成功！");
}
function updateBreadCrumb(data: any) {
  console.log("面包屑更新", data);
  if (data) state.breadCrumbList = data;
  else {
    state.clearBreadCrumb = true;
    setTimeout(() => {
      if (treeMenuRef.value) treeMenuRef.value.initTreeData();
      state.clearBreadCrumb = false;
    }, 100);
  }
}
function onNodeCustomDataChange(nodeData: any) {
  state.nodeCustomData = nodeData;
}
function onUpdate() {
  state.refreshSign = Date.now().toLocaleString();
}
function handleBreadCrumbItemClick(
  data: any,
  index: number,
  type: "outer" | "inner",
  innerIndex?: number
) {
  console.log("面包屑选中", data, index, type);
  if (type === "outer") {
    state.breadCrumbList.splice(index + 1, state.breadCrumbList.length - 1);
  } else {
    if (isNil(innerIndex)) return;
    if (
      index !== state.breadCrumbList.length - 1 &&
      data.title === state.breadCrumbList[index + 1].title
    )
      return;
    if (index !== state.breadCrumbList.length - 1) {
      state.breadCrumbList.splice(index + 1, state.breadCrumbList.length - 1);
    }
    state.breadCrumbList.push(data);
  }
  AccountHelper.handleRouteChange(data.key);
}
// function initProject() {
//   GetProjectInfo()
//     .then((res: any) => {
//       // store.db_init(res);
//       store.setAccountList('add', res);
//       info.value = res;
//       console.log('接口获取账套列表', info);
//     })
//     .catch(err => {
//       console.error(err);
//     });
// }
function openLanguageModal() {
  languageState.isShowLanguageModal = true;
  setTimeout(() => {
    const ul: any = document.getElementsByClassName(
      "ant-transfer-list-content"
    );
    if (ul.length > 1) {
      sortableInstance = Sortable.create(ul[1], {
        animation: 150,
        onEnd(event) {
          AccountHelper.DragEnd(event, languageState.curLanguages, ul[1]);
          // handleDBSet();
        }
      });
    }
  }, 100);
}
const selectVersionState = reactive({
  selectVersion: null,
  confirmLoading: false
});
function mergeList(data: any) {
  console.log("获取合并账套数据", data);
  Modal.confirm({
    title: `确定合并${data.ID}:V${data.Version}版本账套吗?`,
    icon: createVNode(ExclamationCircleOutlined),
    content: createVNode(
      Select,
      {
        style: {
          width: "90%"
        },
        onChange: (e: any) => {
          selectVersionState.selectVersion = e;
        }
      },
      () => [
        createVNode(
          SelectOption,
          { value: "@", title: "当前版本" },
          { default: () => "当前版本" }
        ),
        createVNode(
          SelectOption,
          { value: ">", title: "最新版本" },
          { default: () => "最新版本" }
        )
      ]
    ),
    okButtonProps: {
      loading: selectVersionState.confirmLoading
    },
    onOk() {
      selectVersionState.confirmLoading = true;
      const dto = {
        id: data.ID,
        version: data.Version,
        data: info.value,
        type: selectVersionState.selectVersion || "@"
      };
      const user = JSON.parse(localStorage.getItem("login_user") || "");
      Object.assign(dto, user);
      const hide = message.loading("账套更新中......", 0);
      MergeProject(dto)
        .then((res: any) => {
          selectVersionState.confirmLoading = false;
          store.setAccountList("set", res);
          message.success("合并账套成功");
          console.log("合并账套成功", res);
          store.selectLeft("home");
          store.changeRoute();
          isShowMergeListModal.value = false;
          hide();
        })
        .catch(() => {
          selectVersionState.confirmLoading = false;
          hide();
        });
    },
    onCancel() {
      console.log("Cancel");
    },
    class: "test"
  });
}
// 检测依存账套
function handleCheck(data: any) {
  CheckMergeProject(data)
    .then((res: any) => {
      if (res?.["has_update"]) {
        info.value["merge_info"].Version = res.project.Version;
      }
      let dto = {
        id: mergeFormState.mergeForm.ID || data.id,
        version: mergeFormState.mergeForm.Version || data.version,
        data: info.value,
        type: mergeFormState.mergeForm.type || "@"
      };
      if (loginState.userInfo) {
        dto = { ...dto, ...loginState.userInfo };
      }
      handleUpdate(dto);
    })
    .catch();
}
// 更新依存账套
function handleUpdate(params: any) {
  const hide = message.loading("继承账套更新中.......", 0);
  UpdateMergeProject(params)
    .then((res: any) => {
      if (res === true) {
        message.success("当前继承账套已是最新");
      } else {
        store.setAccountList("set", res);
        message.success("继承账套更新成功");
      }
      hide();
    })
    .catch(() => {
      hide();
    });
}
function onFinishMergeForm() {
  mergeFormRef.value
    .validate()
    .then(() => {
      for (let i in mergeFormState.mergeForm) {
        info.value.merge_info[i] = mergeFormState.mergeForm[i];
      }
      store.setAccountList("set", info.value);
      handleCheck(mergeFormState.mergeForm);
      mergeFormState.isShowMergeInfoModal = false;
    })
    .catch((error: any) => {
      console.log("error", error);
    });
}
function saveJsonFile() {
  if (
    info.value.save_mode !== "download" &&
    (isNil(info.value.save_url) || info.value.save_url?.trim() === "")
  ) {
    message.warning("保存路径为空！请填写后保存！");
    return;
  }
  SaveJsonFile({
    app_design: store.getProject?.app_design || [],
    save_url: info.value.save_url,
    save_mode: info.value.save_mode || "save",
    enable_trigger: info.value.enable_trigger
  }).then((res: any) => {
    console.log("异步保存json", res);
    if (info.value.save_mode === "download") {
      DesignHelper.downloadByContent(res.data, "model.zip", "application/zip");
    }
  });
}
function onFinishSaveForm() {
  console.log("当前账套数据", info.value);
  if (info.value.hasOwnProperty("@Fillcolor")) {
    delete info.value["@Fillcolor"];
  }
  if (info.value.hasOwnProperty("@Selected")) {
    delete info.value["@Selected"];
  }
  Modal.confirm({
    title: "保存账套",
    content: "是否确认保存账套",
    onOk: () => {
      if (
        info.value.save_mode !== "download" &&
        (isNil(info.value.save_url) || info.value.save_url?.trim() === "")
      ) {
        message.warning("保存路径为空！请填写后保存！");
        return;
      }
      // const data = klona(info.value);
      delete info.value?.curRoute;
      delete info.value?.["@Curroute"];
      delete info.value?.curRouteType;
      delete info.value?.["@Curroutetype"];
      const globalLoading = LoadingService.open();
      console.log("保存账套", info.value);
      CreateHistory({
        data: info.value,
        project_name: info.value.name,
        save_mode: info.value.save_mode || "save",
        save_url: info.value.save_url,
        enable_trigger: info.value.enable_trigger,
        description: info.value?.["description"]
      })
        .then((res: any) => {
          console.log("账套保存", res);
          if (res?.history_id) {
            // 保存
            message.success(res.name + " 成功保存在 " + info.value.save_url);
          } else {
            const blob = new Blob([res.data], { type: "text/xml" });
            const aTag = document.createElement("a");
            aTag.download = "project4.xml";
            aTag.href = window.URL.createObjectURL(blob);
            aTag.click();
          }
          state.isShowSaveModal = false;
          saveJsonFile();
          getHistoryProject().then(res => {
            state.historyList = res as any[];
            state.historyList = [...state.historyList].reverse();
          });
          store.setAccountList("set", info.value);
          state.refreshSign = Date.now().toLocaleString();
          (globalLoading?.loadingInstance as any)?.close();
        })
        .catch((err: any) => {
          console.error(err);
          message.error(`账套保存失败！${err?.message}`);
          (globalLoading?.loadingInstance as any)?.close();
        });
    }
  });
  // });
}
const beforeUpload = (file: any) => {
  let formData = new FormData();
  if (file?.filePath) {
    formData.append("file", file.filePath, "project4.xml");
  } else {
    formData.append("file", file);
  }
  const globalLoading = LoadingService.open();
  if (activeOperationName.value === "upload") {
    UploadProjectInfo(formData)
      .then((res: any) => {
        handleAfterUpload(res);
        (globalLoading?.loadingInstance as any)?.close();
      })
      .catch(err => {
        console.error(err);
        message.error("账套读取失败");
        (globalLoading?.loadingInstance as any)?.close();
      });
  } else {
    UploadOldProjectInfo(formData)
      .then((res: any) => {
        handleAfterUpload(res);
        (globalLoading?.loadingInstance as any)?.close();
      })
      .catch(err => {
        console.error(err);
        message.error("账套读取失败");
        (globalLoading?.loadingInstance as any)?.close();
      });
  }
  console.log("beforeUpload", file);
  function handleAfterUpload(res: any) {
    if (res) {
      const sameProject = store.accountList.find(
        e => e.save_url === res.save_url
      );
      const sameProjectIndex = store.accountList.findIndex(
        e => e.save_url === res.save_url
      );
      if (sameProject) {
        Modal.confirm({
          title: "提示",
          content: `该账套和已打开的第${sameProjectIndex + 1}个【${
            sameProject.name
          }】账套保存路径相同，继续操作会覆盖之前的账套，是否继续？`,
          onOk: () => {
            if (res.hasOwnProperty("Uiproperties")) {
              res.UIProperties = res.Uiproperties;
              delete res.Uiproperties;
            }
            state.uploadProject = res;
            store.setAccountList("set", res, sameProjectIndex);
            state.refreshSign = Date.now().toLocaleString();
            store.selectLeft("home");
            store.changeRoute();
            message.success("账套读取成功！");
            loginState.isShowLoginPage = false;
            state.isShowDesignHome = false;
          }
        });
      } else {
        if (res.hasOwnProperty("Uiproperties")) {
          res.UIProperties = res.Uiproperties;
          delete res.Uiproperties;
        }

        state.uploadProject = res;
        store.setAccountList("add", res);
        state.refreshSign = Date.now().toLocaleString();
        store.selectLeft("home");
        store.changeRoute();
        message.success("账套读取成功！");
        loginState.isShowLoginPage = false;
        state.isShowDesignHome = false;
        // 同时初始化路由表
        // routeStore.updateStore();
      }
      if (
        state.uploadProject &&
        state.uploadProject.hasOwnProperty("merge_info") &&
        state.uploadProject.merge_info.type === ">"
      ) {
        if (!loginState.userInfo?.user) {
          message.warn("检测为继承账套，请先登录后操作！");
          return;
        }
        handleCheck({
          id: state.uploadProject.merge_info.ID,
          version: state.uploadProject.merge_info.Version,
          user: state.uploadProject.merge_info.user,
          password: state.uploadProject.merge_info.password
        });
      }
    } else {
      message.warning("未获取到相关账套信息！");
    }
  }
  return false;
};
async function handleAccountMenuSelect(item: any) {
  activeOperationName.value =
    item.keyPath?.length > 1
      ? item.keyPath[0]
      : (item.key as AccountActionType);
  console.log("选中顶部账套操作栏", activeOperationName.value);
  switch (activeOperationName.value) {
    case "history":
    case "check":
      if (!store.accountList.length) {
        message.warn("请先打开一个账套！");
        return;
      }
      store.selectLeft(activeOperationName.value);
      store.changeRoute();
      break;
    case "save":
      if (!store.accountList.length) {
        message.warn("请先打开一个账套！");
        return;
      }
      onFinishSaveForm();
      break;
    case "add":
      Modal.confirm({
        title: "新建账套",
        content: "是否确认新建账套",
        onOk: () => {
          const newDto = AccountDto.create();
          newDto.name =
            store.accountList.length > 0
              ? "新账套(" + store.accountList.length + ")"
              : "新账套";
          store.setAccountList("add", newDto);
          state.refreshSign = Date.now().toLocaleString();
          store.selectLeft("home");
          store.changeRoute();
        }
      });
      break;
    case "merge":
      if (localStorage.getItem("login_user")) {
        isShowMergeListModal.value = true;
      } else {
        loginState.isShowLoginModal = true;
      }
      break;
    case "info":
      if (!store.accountList.length) {
        message.warn("请先打开一个账套！");
        return;
      }
      mergeFormState.isShowMergeInfoModal = true;
      mergeFormState.mergeForm = klona(info.value.merge_info);
      break;
    case "record":
      const url: string = item.keyPath[1];
      let blob: any = null;
      let formData = new FormData();
      formData.append("file_path", url);
      GetXmlFile(formData)
        .then(res => {
          console.log("获取xml", url, res);
          if (res.data.size > 60) {
            if (url.endsWith("zip")) {
              activeOperationName.value = "upload";
              blob = new Blob([res.data], { type: "application/zip" });
            } else {
              activeOperationName.value = "uploadOld";
              blob = new Blob([res.data], { type: "text/xml" });
            }
            beforeUpload({ filePath: blob });
          } else {
            message.error(`找不到该路径下的文件！`);
          }
        })
        .catch(err => {
          message.error(`获取文件失败！${err?.message}`);
        });
      break;
  }
}
function onDropdownVisibleChange(open: boolean) {
  setTimeout(() => {
    if (!state.enableBatchRemoveList) {
      state.accountListOpen = open;
      console.log("手动控制关闭");
    } else {
      state.accountListOpen = true;
    }
  }, 100);
}
// 直接点击账套标题
function handleClickAccount() {
  console.log("click");
  state.accountListOpen = false;
  state.isShowDesignHome = false;
  loginState.isShowLoginPage = false;
  themeChangeListener();
  overlayListener();
}
async function handleProject(key: number) {
  console.log("change", key);
  state.accountListOpen = false;
  if (key !== store.accountIndex) {
    const newProject = store.accountList[key];
    console.log("切换账套", newProject);
    store.storeCurModule({} as CatalogModuleInfoDto, false, false);
    search_content.value = "";
    const data = newProject?.UIProperties?.Languages?.Item;
    if ((Array.isArray(data) && data?.length) || data) {
      const curLanguages = Array.isArray(data)
        ? data.map((e: any) => e["@Name"])
        : [data["@Name"]];
      store.storeCurLanguage(curLanguages, false);
    }
    // store.selectLeft('home');
    // store.changeRoute();
    store.setIndex(key, route);
    state.clearBreadCrumb = true;
    setTimeout(() => {
      state.clearBreadCrumb = false;
    }, 100);
  }
}
function handelBeforeTabRemove(key: number) {
  Modal.confirm({
    title: "提示",
    content: createVNode("div", {}, "确定关闭该账套嘛"),
    onOk() {
      // info.value = {} as AccountDto;
      state.accountListOpen = false;
      store.setAccountList("del", {} as AccountDto, key, false);
      store.storeCurModule({} as CatalogModuleInfoDto, false, false);
      store.setCopy({} as CVItemPropsNewDto);
      state.refreshSign = Date.now().toLocaleString();
      state.breadCrumbList = [];
      // if (!store.accountList.length) {
      //   loginState.isShowLoginPage = true;
      // }
    }
  });
}
function removeSelectAccount() {
  console.log(state.batchRemoveList);
  state.batchRemoveList = state.accountList?.filter(e => e.checked) || [];
  if (state.batchRemoveList.length) {
    Modal.confirm({
      title: "确定删除吗？",
      content: "删除后将不能找回, 请慎重操作!",
      okText: "删除",
      okType: "danger",
      cancelText: "取消",
      centered: true,
      onOk() {
        state.accountList = state.accountList?.filter(
          item => !state.batchRemoveList.find(c => c.value === item.value)
        );
        const list: AccountDto[] = state.accountList?.map(e => toRaw(e.data));
        store.batchSetAccountList(list);
        state.enableBatchRemoveList = false;
        state.batchRemoveList = [];
        state.accountListOpen = false;
        message.success("删除成功");
      },
      onCancel() {
        console.log("Cancel");
      }
    });
  }
}
function handleDisabled(type: AccountActionType) {
  if (type === "info") return !info.value?.hasOwnProperty("merge_info");
  if (type === "merge")
    return info.value?.hasOwnProperty("merge_info") && info.value.merge_info;
  if (type === "export_analysis")
    return !info.value?.hasOwnProperty("Analysises");
  if (type === "del_analysis") return !info.value?.hasOwnProperty("Analysises");
  return false;
}
// 顶部搜索
async function handleSearch() {
  // trim()去掉字符串的头尾空格
  if (search_content.value.trim() !== "") {
    state.searchInfo = {
      value: search_content.value,
      caseSensitive: state.caseSensitive,
      fullCharacterMatching: state.fullCharacterMatching,
      useRegularExpressions: state.useRegularExpressions
    };
    store.selectLeft("search");
    store.changeRoute(search_content.value);
    console.log(
      "sss-搜索",
      state.searchInfo,
      state.breadCrumbList,
      state.nodeCustomData
    );
    store.storeSearchInfo(state.searchInfo);
  } else {
    store.selectLeft("home");
    store.changeRoute();
    state.searchInfo = null;
    store.storeSearchInfo(null);
  }
}
function getHistoryProject(): Promise<any> {
  return new Promise((resolve, reject) => {
    GetHistory()
      .then(res => {
        console.log("历史账套", res);
        resolve(res);
      })
      .catch(err => {
        reject(err);
        console.error(err);
      });
  });
}
function changeTheme() {
  app.toggleDarkMode();
}
function updateCheck(onlyShow = false) {
  UpdateCheck({ id: socket.id })
    .then(res => {
      // console.log('检查更新', res);
    })
    .catch(err => {
      console.error(err);
    });

  console.log("检查更新", socket);
  socket.on("msg", function (data: any) {
    console.log("socketio接收消息:", data);
    if (Object.hasOwnProperty.call(data, "need_update")) {
      state.checkData = data;
      if (data.need_update === 1) state.dotShow = true;
      else state.dotShow = false;
      if (!onlyShow) {
        state.checkModal = true;
      }
    } else if (Object.hasOwnProperty.call(data, "status")) {
      if (data.status === 1) {
        const percent: number = Number(
          ((data.pos / data.total) * 100).toFixed(1)
        );
        state.updateData = {
          percent: percent,
          status: percent < 100 ? "active" : "success",
          updateStatus: data.status
        };
      } else {
        if (state.updateData.updateStatus === 1) {
          message.success(`${data.msg}，请重新启动后端服务并刷新页面后继续!`);
        }
        state.updateData.updateStatus = data.status;
        // state.loadingComponent?.loadingInstance.close();
        // state.checkModal = false;
      }
    }
  });
}
function updateProject() {
  if (state.updateData?.updateStatus === 0) {
    location.reload();
  } else {
    if (state.checkData?.need_update == 1) {
      //需要更新
      UpdateProject({ id: socket.id })
        .then(res => {
          // console.log('检查更新', res);
          // state.loadingComponent = LoadingService.open({
          //   target: document.querySelector('#webStudio'),
          //   message: '正在下载升级包，请稍候...',
          //   positionType: 'relative',
          //   zIndex: 1
          // });
          message.info("正在下载升级包，请稍候...");
          state.updateData = {
            percent: 0,
            status: "active",
            updateStatus: 1
          };
          state.dotShow = false;
        })
        .catch(err => {
          console.error(err);
        });
    } else {
      state.checkModal = false;
    }
  }
}
function openDesignAccount() {
  state.isShowDesignHome = true;
  overlayListener();
}
function getMergeList() {
  const user = localStorage.getItem("login_user");
  const userInfo = user ? JSON.parse(user) : null;
  if (userInfo) {
    GetMergeProject(userInfo)
      .then((res: any) => {
        state.mergeList = res.sort((a: any, b: any) => {
          const dateA: Date = new Date(a.PublishDate);
          const dateB: Date = new Date(b.PublishDate);
          return dateB - dateA; // 倒序排列
        });
      })
      .catch(() => {
        state.mergeList = [];
      });
  }
}
onUnmounted(() => {
  clearTimeout(timer.value);
  // info.value = {} as AccountDto;
  themeBtn.value?.removeEventListener("click", themeChangeListener);
  document.removeEventListener("keydown", keydownSaveListener);
  themeBtn.value = null;
  socket.off("connect");
  socket.off("disconnect");
  socket.off("error");
  socket.off("msg");
  socket.io.engine.removeAllListeners();
  socket.disconnect();
  socket.close();
  // 清理手动创建的overlay DOM元素，避免残留在body上
  if (state.overlayDiv && document.body.contains(state.overlayDiv)) {
    document.body.removeChild(state.overlayDiv);
    state.overlayDiv = null;
  }
  // 所有原有的setTimeout在onUnmounted中统一兜底清空：
  // timerPool.forEach(id => clearTimeout(id));
  // timerPool.length = 0;
});
</script>
<style lang="less" scoped>
[data-theme="dark"] {
  .ant-table-tbody > tr:hover.ant-table-row-selected > td,
  .ant-table-tbody > tr.ant-table-row-selected td {
    background-color: #262626;
  }
}
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.2s ease;
  transform: translateZ(0); /* 触发GPU加速 */
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
.flip-list-move {
  transition: transform 0.2s;
}
:deep(.ant-layout-header) {
  height: 43px;
  padding: 0;
}
:deep(.ant-layout-sider) {
  background-color: #0c2035;
}
:deep(.ant-layout-sider-trigger) {
  background-color: #0c2035;
  // border-top: 1px solid #f5f5f5;
}
:deep(.ant-layout-content) {
  // background-color: #3e4141;
}
:deep(.ant-tabs-nav-container) {
  color: @fore_color-1;
  width: auto;
  line-height: 44px;
  height: 50px;
  cursor: pointer;
}
:deep(.ant-dropdown-menu-item) {
  width: 100%;
}
:deep(.ant-transfer-list-checkbox) {
  border: none;
  margin-bottom: 0px;
}
.list-close {
  &:hover {
    color: red;
  }
}
.language-transfer {
  display: flex;
  justify-content: center;
}
:deep(.ant-transfer) {
  margin-top: 20px;
}
:deep(.ant-transfer-list) {
  width: 200px;
  height: 300px;
}
:deep(.modal-merge-form .ant-modal-footer) {
  padding-right: 82px;
}
:deep(.ant-breadcrumb-overlay-link):hover {
  cursor: pointer;
}
.header {
  padding: 0 20px 0 10px;
  height: 43px;
  display: flex;
  justify-content: space-between;
  .project-config {
    display: flex;
    align-items: center;
    .file-icon {
      width: 30px;
      height: 30px;
      display: flex;
      justify-content: center;
      align-items: center;
      border-radius: 5px;
      margin-right: 8px;
      // &:hover {
      //   background-color: #f3f3f4;
      //   color: #1b1b1b;
      // }
    }
  }

  .header-right {
    width: 280px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    .header-agent-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 18px;
      height: 24px;
      margin-left: 8px;
      padding: 0;
      border: 0;
      background: transparent;
      color: inherit;
      font-size: 18px;
      cursor: pointer;
      transition: color 0.15s ease;
      &.is-active {
        color: #1677ff;
      }
      &:focus-visible {
        outline: 2px solid currentColor;
        outline-offset: 2px;
      }
    }
    .VPSwitch {
      position: relative;
      border-radius: 11px;
      display: block;
      width: 40px;
      height: 22px;
      margin-left: 8px;
      flex-shrink: 0;
      border: 1px solid rgba(60, 60, 60, 0.29);
      background-color: #f1f1f1;
      transition:
        rgba(60, 60, 60, 0.29) 0.25s,
        #f1f1f1 0.25s;
      .dark {
        transform: translate(18px);
        background-color: #1a1a1a !important;
      }
      .check {
        position: absolute;
        top: 1px;
        left: 1px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background-color: #ffffff;
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.04),
          0 1px 2px rgba(0, 0, 0, 0.06);
        transition:
          #ffffff 0.25s,
          transform 0.25s;
        .icon {
          position: relative;
          display: block;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          overflow: hidden;
          svg {
            position: absolute;
            top: 3px;
            left: 3px;
            width: 12px !important;
            height: 12px !important;
          }
        }
      }
    }
    .VPSwitchDark {
      background-color: #3a3a3a !important;
    }
    .dynamic-icon {
      margin: 5px 8px 0 8px;
    }
  }
  .header-span {
    line-height: 60px;
  }
}
.account-name {
  width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: break-all;
}
.designer-workspace {
  display: flex;
  min-width: 0;
  overflow: hidden;
  &.has-agent {
    .content {
      margin-right: 5px;
    }
  }
}
.main-splitter {
  flex: 1;
  min-width: 0;
  width: 0;
}
.main-splitter > :deep(.splitter-bar) {
  margin: 15px 0 1px;
  transform: translateX(6px);
}
.left-content {
  height: 100%;
  padding-top: 5px;
  // background-color: #121212;
  // new-design:1
  height: calc(100% - 16px);
  // background-color: rgb(0 38 73);
  border-radius: 5px;
  margin: 15px 0 0px 12px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
}
.content {
  // flex: auto;
  // height: 100vh;
  // margin-top: 45px;
  // padding-bottom: 40px;
  overflow: hidden;
  height: calc(100% - 16px);
  border-radius: 5px;
  margin: 15px 15px 0px 12px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
  .router-content {
    // width: 100%;
    height: 100%;
    // new-design:2
    // width: 98%;
    // height: 96%;
    // background: #fcfcfc;
    // background: #2c2c2c;
    // margin: 15px 11px 0 12px;
    // box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    // border-radius: 5px;
    .bread-crumb {
      padding: 5px;
      .breadcrumb-agent-expand {
        margin-left: auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 22px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: inherit;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        opacity: 0.78;
        transition: background-color 0.15s ease, opacity 0.15s ease;
        &:hover {
          opacity: 1;
          background-color: rgba(128, 128, 128, 0.14);
        }
        &:focus-visible {
          outline: 2px solid currentColor;
          outline-offset: 1px;
        }
      }
      // new-design:3
      // background: #fcfcfc;
      // background: #2c2c2c;
      // border-bottom: 1px solid #e5e7eb;
    }
    .dynamic-component {
      // new-design:4
      height: 100%;
    }
  }
}
.custom-icon {
  cursor: pointer;
  margin: 0px 5px;
}
.bg-full {
  background: url(../assets/images/bg2.jpg) no-repeat center center fixed;
  background-size: 100% 100%;
  margin: auto;
}
.layout-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: url("@/assets/images/bg2.jpg") center/cover;
}

/* 如果需要半透明遮罩 */
.layout-container::before {
  content: "";
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50vh; /* 控制背景图片显示高度 */
  background: linear-gradient(to top, rgba(0, 0, 0, 0.3), transparent);
  z-index: 0;
}

/* 确保内容在背景之上 */
.layout-container > * {
  position: relative;
  z-index: 1;
}
/* 淡入动画 */
.login-container.fade-in {
  animation: fadeIn 1.5s forwards;
  visibility: visible;
}

/* 淡出动画 */
.login-container.fade-out {
  animation: fadeOut 1.5s forwards;
}

/* 关键帧动画 */
@keyframes fadeIn {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
}

@keyframes fadeOut {
  0% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    visibility: hidden;
  }
}

.login-container {
  // border: 1px solid #99bfd1;
  width: 420px;
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  flex-direction: column;
  justify-content: center;
  position: absolute;
  top: 30%;
  right: 10%;
  // left: 61%;
}
.login-form {
  background-color: rgba(0, 0, 0, 0.2);
  padding: 2rem;
  border-radius: 10px;
  height: 270px;
}
.search-icon {
  width: 20px;
  height: 20px;
  border: 1px solid #1890ff;
  border-radius: 3px;
}
.user-name {
  width: 50px;
  margin-left: 8px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
