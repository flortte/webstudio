<template>
  <div ref="formContainerRef">
    <a-form
      ref="formRef"
      name="common"
      layout="horizontal"
      :label-col="{ span: 9 }"
      :wrapper-col="{ span: 14 }"
      :model="formState.formGroup"
    >
      <a-collapse
        v-model:activeKey="state.activeCollapseKey"
        :bordered="false"
        :style="{
          backgroundColor: token.colorBgLayout
        }"
      >
        <template v-for="(list, key) in formState.formArray" :key="key">
          <a-collapse-panel
            v-if="displayCollapsePanel.includes(key)"
            :header="state.translateDatas[key]"
            :key="key"
            :style="{
              padding: '0px'
            }"
          >
            <div
              v-for="(fieldArr, index) in list"
              :key="`${key}_${index}_${fieldArr.length}`"
            >
              <template v-for="item in fieldArr" :key="`${key}_${item.name}`">
                <a-form-item
                  class="p-b-2"
                  v-if="visibleFn(item)"
                  :name="item.name"
                  :required="item.required"
                  :help="getFormItemHelpText(item)"
                  :validateStatus="
                    calcFieldValidate(collapseMapData[key], item)
                  "
                >
                  <template v-slot:label>
                    <div class="flex-between font-size-13">
                      <div class="flex">
                        <template v-if="item.type === 'checkbox-group'">
                          <div
                            class="pointer m-r-5"
                            @click="changeExpandStatus(key, item)"
                          >
                            <PlusSquareOutlined v-if="!item?.expand" />
                            <MinusSquareOutlined v-else />
                          </div>
                        </template>
                        <template
                          v-else-if="
                            item.name === 'caption' &&
                            store.curLanguages.length > 1
                          "
                        >
                          <div
                            class="pointer m-r-5"
                            @click="startMultiLangTranslate()"
                          >
                            <PlusSquareOutlined v-if="!store.isShowI18nInput" />
                            <MinusSquareOutlined v-else />
                          </div>
                        </template>
                        <div>
                          {{
                            state.translateDatas[item.label] ||
                            systemI18nData[item.label] ||
                            item.label
                          }}
                        </div>
                      </div>
                      <!-- <CustomIcon
                          v-if="item.name === 'caption'"
                          class="custom-icon"
                          :name="
                            !store.isShowI18nInput
                              ? 'duoyuyanfanyi'
                              : 'duoyuyanfanyi-select-copy'
                          "
                          size="16"
                          :title="
                            store.isShowI18nInput ? '结束翻译' : '开始翻译'
                          "
                          @click.native.stop.prevent="startMultiLangTranslate"
                        ></CustomIcon> -->

                      <!-- <SyncOutlined
                          v-else-if="
                            item.name === 'name' && infoType === 'field'
                          "
                          title="Name同步"
                          class="pointer"
                          style="font-size: 14px; margin: 0 5px"
                          :style="{
                            color:
                              formState.formGroup?.isSync !== null &&
                              infoType === 'field'
                                ? formState.formGroup?.isSync == false
                                  ? 'red'
                                  : '#1890ff'
                                : ''
                          }"
                          @click.native.stop.prevent="syncNameChange"
                        /> -->
                    </div>
                  </template>
                  <template
                    v-if="
                      typeof key === 'string' &&
                      (key === 'Base' ||
                        key === 'ViewSQL' ||
                        key === 'Attributes')
                    "
                  >
                    <template v-if="item.name === 'caption'">
                      <a-input
                        :style="getBoldStyle(item)"
                        v-model:value="formState.formGroup[item.name]"
                        :placeholder="state.translateDatas[item.label]"
                        :disabled="disabledFn(item)"
                        :title="store.isShowI18nInput ? '结束翻译' : '开始翻译'"
                        @blur="onBlurChange($event, item)"
                        @change="onCaptionChange($event, item)"
                      ></a-input>
                    </template>
                    <template v-else-if="item.type === 'input'">
                      <template
                        v-if="
                          formState.formGroup.languages &&
                          item.name.startsWith('$')
                        "
                      >
                        <a-input
                          :style="getBoldStyle(item)"
                          class="language-input"
                          v-model:value="
                            formState.formGroup.languages[item.name]
                          "
                          :placeholder="item.placeholder"
                          :disabled="disabledFn(item)"
                          @blur="onBlurChange($event, item)"
                        ></a-input>
                      </template>
                      <template v-else>
                        <a-input
                          :style="getBoldStyle(item)"
                          :class="
                            formState.formGroup?.isSync !== null &&
                            infoType === 'field'
                              ? formState.formGroup?.isSync == false
                                ? 'name-input'
                                : 'language-input'
                              : ''
                          "
                          v-model:value="formState.formGroup[item.name]"
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          :readonly="item.readonly"
                          @change="onInputChange($event, item)"
                          @blur="onBlurChange($event, item)"
                        ></a-input>
                      </template>
                    </template>
                    <template v-else-if="item.type === 'number-input'">
                      <a-input-number
                        :style="getBoldStyle(item)"
                        v-model:value="formState.formGroup[item.name]"
                        :min="0"
                        :disabled="disabledFn(item)"
                        @blur="onBlurChange($event, item)"
                      />
                    </template>
                    <template v-else-if="item.type === 'auto-complete'">
                      <a-auto-complete
                        :key="formState.formGroup.rid + '_' + item.name"
                        :style="getBoldStyle(item)"
                        v-model:value="formState.formGroup[item.name]"
                        :options="item.options"
                        :placeholder="state.translateDatas[item.label]"
                        :disabled="disabledFn(item)"
                        :filter-option="
                          (inputValue, option) => (
                            getCurAutoComplete(item, null),
                            filterOption(inputValue, option)
                          )
                        "
                        @blur="onBlurChange($event, item)"
                      >
                      </a-auto-complete>
                    </template>
                    <template v-else-if="item.type === 'select'">
                      <template v-if="item.data">
                        <a-select
                          allow-clear
                          :style="getBoldStyle(item)"
                          v-model:value="formState.formGroup[item.name]"
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          @change="onSelectChange($event, item)"
                          @blur="onBlurChange($event, item)"
                          @dropdownVisibleChange="onDropdownVisibleChange"
                        >
                          <a-select-option
                            v-for="data in item.data"
                            :key="data"
                            :value="data"
                            >{{ state.translateDatas[data] }}</a-select-option
                          >
                        </a-select>
                      </template>
                      <template v-else>
                        <a-select
                          allow-clear
                          :style="getBoldStyle(item)"
                          v-model:value="formState.formGroup[item.name]"
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          :options="item.options"
                          @change="
                            (value, option) =>
                              onSelectChange(value, item, undefined, option)
                          "
                          @blur="onBlurChange($event, item)"
                          @popupScroll="onDropdownVisibleChange"
                          @dropdownVisibleChange="onDropdownVisibleChange"
                        ></a-select>
                      </template>
                    </template>
                    <template v-else-if="item.type === 'checkbox'">
                      <a-checkbox
                        v-model:checked="formState.formGroup[item.name]"
                        :disabled="disabledFn(item)"
                        @change="onCheckboxValueChange($event, item)"
                        @blur="onBlurChange($event, item)"
                      ></a-checkbox>
                    </template>
                    <template v-else-if="item.type === 'checkbox-group'">
                      <div
                        class="m-l-12"
                        :style="{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontWeight: item.different ? 'bolder' : 'normal'
                        }"
                        v-if="!item?.['expand']"
                      >
                        [{{
                          getCheckboxGroupText(
                            item,
                            formState.formGroup[item.name]
                          )
                        }}]
                      </div>
                      <div
                        v-else
                        class="checkbox-aaa"
                        @focusout="onBlurChange($event, item)"
                        tabindex="-1"
                      >
                        <a-checkbox-group
                          v-model:value="formState.formGroup[item.name]"
                          :name="item.name"
                          :disabled="disabledFn(item)"
                          :options="item.options"
                          @change="onCheckboxGroupChange($event, item)"
                        >
                          <template #label="{ label }">
                            {{ state.translateDatas[label] }}
                          </template>
                        </a-checkbox-group>
                      </div>
                    </template>
                    <template v-else-if="item.type === 'button'">
                      <!-- <label
                          :class="{
                            'm-r-8': item.placeholder !== ''
                          }"
                          >{{ state.translateDatas[item.placeholder] }}</label
                        > -->
                      <a-button
                        :style="getBoldStyle(item)"
                        @click="btnClick(item)"
                        :disabled="disabledFn(item)"
                        >({{ getFormItemModelData(item) }})</a-button
                      >
                    </template>
                    <template v-else-if="item.type === 'textarea'">
                      <template v-if="item.name.includes('sql')">
                        <a-button
                          :style="getBoldStyle(item)"
                          class="buttonTypeStyle"
                          @click="btnClick(item)"
                          :disabled="disabledFn(item)"
                          >({{
                            getFormItemModelData(item) || "ViewSQL"
                          }})</a-button
                        >
                      </template>
                      <template v-else>
                        <a-textarea
                          v-model:value="formState.formGroup[item.name]"
                          :placeholder="state.translateDatas[item.placeholder]"
                          :disabled="disabledFn(item)"
                          :rows="1"
                          @blur="onBlurChange($event, item)"
                        />
                      </template>
                    </template>
                  </template>
                  <template v-else>
                    <template v-if="item.name === 'caption'">
                      <a-input
                        :style="getBoldStyle(item)"
                        v-model:value="
                          formState.formGroup[collapseMapData[key]][item.name]
                        "
                        :placeholder="state.translateDatas[item.label]"
                        :disabled="disabledFn(item)"
                        :title="store.isShowI18nInput ? '结束翻译' : '开始翻译'"
                        @change="onCaptionChange($event, item)"
                        @blur="onBlurChange($event, item, collapseMapData[key])"
                      ></a-input>
                    </template>
                    <template v-else-if="item.type === 'input'">
                      <template v-if="item.name.startsWith('$')">
                        <a-input
                          class="language-input"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]].languages[
                              item.name
                            ]
                          "
                          :placeholder="item.placeholder"
                          :disabled="disabledFn(item)"
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                        ></a-input>
                      </template>
                      <template v-else>
                        <a-input
                          :style="getBoldStyle(item)"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          :readonly="item.readonly"
                          @change="onInputChange($event, item)"
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                        ></a-input>
                      </template>
                    </template>
                    <template v-else-if="item.type === 'input-button'">
                      <a-input-group compact style="display: flex">
                        <a-input
                          :style="getBoldStyle(item)"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                        ></a-input>
                        <a-button
                          @click="btnClick(item)"
                          :disabled="disabledFn(item)"
                        >
                          <template #icon><EllipsisOutlined /></template>
                        </a-button>
                      </a-input-group>
                    </template>
                    <template v-else-if="item.type === 'number-input'">
                      <a-input-number
                        :style="getBoldStyle(item)"
                        style="width: 100%"
                        v-model:value="
                          formState.formGroup[collapseMapData[key]][item.name]
                        "
                        :min="0"
                        :precision="calcNumberPrecision(item)"
                        :step="calcNumberStep(item)"
                        :placeholder="state.translateDatas[item.label]"
                        :disabled="disabledFn(item)"
                        @blur="onBlurChange($event, item, collapseMapData[key])"
                      />
                    </template>
                    <template v-else-if="item.type === 'auto-complete'">
                      <a-auto-complete
                        :id="'common_' + collapseMapData[key] + '_' + item.name"
                        :key="
                          formState.formGroup.rid +
                          '_common_' +
                          collapseMapData[key] +
                          '_' +
                          item.name
                        "
                        :style="getBoldStyle(item)"
                        v-model:value="
                          formState.formGroup[collapseMapData[key]][item.name]
                        "
                        :options="item.options"
                        :placeholder="state.translateDatas[item.label]"
                        :disabled="disabledFn(item)"
                        :filter-option="
                          (inputValue, option) => (
                            getCurAutoComplete(item, collapseMapData[key]),
                            filterOption(inputValue, option)
                          )
                        "
                        @blur="onBlurChange($event, item, collapseMapData[key])"
                      >
                      </a-auto-complete>
                    </template>
                    <template v-else-if="item.type === 'select'">
                      <template v-if="item.data">
                        <a-select
                          :style="getBoldStyle(item)"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          allow-clear
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          @change="
                            onSelectChange($event, item, collapseMapData[key])
                          "
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                          @dropdownVisibleChange="onDropdownVisibleChange"
                        >
                          <a-select-option
                            v-for="data in item.data"
                            :key="data"
                            :value="data"
                            >{{
                              state.translateDatas[data] || data
                            }}</a-select-option
                          >
                        </a-select>
                      </template>
                      <template v-else>
                        <a-select
                          :style="getBoldStyle(item)"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          allow-clear
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          :options="item.options"
                          @change="
                            (value, option) =>
                              onSelectChange(
                                value,
                                item,
                                collapseMapData[key],
                                option
                              )
                          "
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                          @dropdownVisibleChange="onDropdownVisibleChange"
                        ></a-select>
                      </template>
                    </template>
                    <template v-else-if="item.type === 'field-select'">
                      <a-input-group compact style="display: flex">
                        <a-input
                          :style="getBoldStyle(item)"
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          :placeholder="state.translateDatas[item.label]"
                          :disabled="disabledFn(item)"
                          allow-clear
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                        ></a-input>
                        <a-button
                          @click="openSelectModal(item, collapseMapData[key])"
                        >
                          <template #icon><EllipsisOutlined /></template>
                        </a-button>
                      </a-input-group>
                    </template>
                    <template v-else-if="item.type === 'checkbox'">
                      <a-checkbox
                        v-model:checked="
                          formState.formGroup[collapseMapData[key]][item.name]
                        "
                        :disabled="disabledFn(item)"
                        @change="onCheckboxValueChange($event, item)"
                        @blur="onBlurChange($event, item, collapseMapData[key])"
                      ></a-checkbox>
                    </template>
                    <template v-else-if="item.type === 'checkbox-group'">
                      <div
                        class="m-l-12"
                        :style="{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          fontWeight: item.different ? 'bolder' : 'normal'
                        }"
                        v-if="!item?.['expand']"
                      >
                        [{{
                          getCheckboxGroupText(
                            item,
                            formState.formGroup[collapseMapData[key]][item.name]
                          )
                        }}]
                      </div>
                      <div
                        v-else
                        class="checkbox-aaa"
                        @focusout="
                          onBlurChange($event, item, collapseMapData[key])
                        "
                        tabindex="-1"
                      >
                        <a-checkbox-group
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          :name="item.name"
                          :disabled="disabledFn(item)"
                          :options="item.options"
                          @change="
                            onCheckboxGroupChange(
                              $event,
                              item,
                              collapseMapData[key]
                            )
                          "
                        >
                          <template #label="{ label }">
                            {{ state.translateDatas[label] }}
                          </template>
                        </a-checkbox-group>
                      </div>
                    </template>
                    <template v-else-if="item.type === 'button'">
                      <!-- <label
                          :class="{
                            'm-r-8': item.placeholder !== ''
                          }"
                          >{{ state.translateDatas[item.placeholder] }}</label
                        > -->
                      <a-button
                        :style="getBoldStyle(item)"
                        class="buttonTypeStyle"
                        @click="btnClick(item)"
                        :disabled="disabledFn(item)"
                        >({{ getFormItemModelData(item) }})</a-button
                      >
                    </template>
                    <template v-else-if="item.type === 'textarea'">
                      <template v-if="item.name.includes('sql')">
                        <a-button
                          :style="getBoldStyle(item)"
                          class="buttonTypeStyle"
                          @click="btnClick(item)"
                          :disabled="disabledFn(item)"
                          >({{
                            getFormItemModelData(item, collapseMapData[key]) ||
                            "ViewSQL"
                          }})</a-button
                        >
                      </template>
                      <template v-else>
                        <a-textarea
                          v-model:value="
                            formState.formGroup[collapseMapData[key]][item.name]
                          "
                          :placeholder="state.translateDatas[item.placeholder]"
                          :disabled="disabledFn(item)"
                          :rows="1"
                          @blur="
                            onBlurChange($event, item, collapseMapData[key])
                          "
                        />
                      </template>
                    </template>
                    <template v-else-if="item.name.startsWith('slot')">
                      <slot :name="calcSlot(item)"></slot>
                    </template>
                  </template>
                </a-form-item>
              </template>
            </div>
          </a-collapse-panel>
        </template>
      </a-collapse>
    </a-form>
    <FieldTree
      :isShowModal="state.isShowFieldTreeModal"
      :type="state.curFieldData?.name"
      :rootNodeType="state.rootNodeType"
      :params="state.curFieldTreeNode"
      :isShowChildTable="isShowChildTable"
      :needSysFields="needSysFields"
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldTreeModal = false"
    ></FieldTree>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  toRaw,
  onUnmounted,
  markRaw,
  watch,
  nextTick
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal, theme } from "ant-design-vue";
import {
  EllipsisOutlined,
  SyncOutlined,
  PlusSquareOutlined,
  MinusSquareOutlined
} from "@ant-design/icons-vue";
import {
  AutoTranslateDatas,
  defaultI18nDatas,
  systemI18nDataValues
} from "@/model/const/language";
import {
  BaseInfoDto,
  BasicFormItemDto,
  FieldTreeSelectDto
} from "@/model/account-model";
import { AccountHelper } from "@/utils/account-helper";
import { debounce, flattenDeep, isNil } from "lodash-es";
import { ClassificationMapDatas } from "@/model/const/form";
import { WithNil } from "@/model/basic-model";
import { klona } from "klona";
import { Rule } from "ant-design-vue/es/form";
import { RootTreeNodeType } from "@/model/const/tree";
import { AccountCheckObjType } from "@/model/properties-model";

defineOptions({ name: "CompactForm" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  formArray: {
    type: Object,
    default: {}
  },
  formGroup: {
    type: Object,
    default: {}
  },
  displayCollapsePanel: {
    type: Array,
    default: []
  },
  filterOptionList: {
    type: Array,
    default: []
  },
  calcArrayType: {
    type: String,
    default: "Base"
  },
  fnParams: {
    type: Object,
    default: {}
  },
  infoType: String,
  indexDto: Object,
  needI18nTranslate: {
    type: Boolean,
    default: true
  },
  isShowChildTable: Boolean,
  needSysFields: Boolean,
  scrollField: String,
  belongToList: {
    type: Array,
    default: []
  }
});
const emits = defineEmits([
  "btnClick",
  "valueChange",
  "onSelectChange",
  "onCheckboxValueChange",
  "onCheckboxGroupChange",
  "onInputChange",
  "syncNameChange",
  "onSaveFieldChange"
]);
defineExpose({ onFormValidateChange });
const systemI18nData: any = systemI18nDataValues;
const collapseMapData: any = ClassificationMapDatas;
const state = reactive<{
  translateDatas: Record<string, any>;
  enTranslateDatas: Record<string, any>;
  activeCollapseKey: string[];
  cloneData: any;
  isShowFieldTreeModal: boolean;
  rootNodeType: RootTreeNodeType[];
  curFieldData: WithNil<BasicFormItemDto>;
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  curFieldKey: WithNil<string>;
  curType: WithNil<string>;
  captionListenData: any;
  currentFocusedInput: any;
}>({
  translateDatas: toRaw(defaultI18nDatas),
  enTranslateDatas: toRaw(defaultI18nDatas),
  activeCollapseKey: [],
  cloneData: null,
  isShowFieldTreeModal: false,
  rootNodeType: ["space"],
  curFieldData: null,
  curFieldTreeNode: null,
  curFieldKey: null,
  curType: null,
  captionListenData: null,
  currentFocusedInput: null
});
const formState = reactive<{
  formGroup: BaseInfoDto;
  formArray: Record<string, BasicFormItemDto[][]>;
  initialFormArray: any;
  restFormArray: any;
  filterOptionList: any[];
  curFilterItem: any;
  errorFields: any[];
  invalidateList: string[];
  changedProps: any;
}>({
  formGroup: {} as BaseInfoDto,
  formArray: {},
  initialFormArray: [],
  restFormArray: [],
  filterOptionList: [],
  curFilterItem: null,
  errorFields: [],
  invalidateList: [],
  changedProps: {}
});
const formRef = ref();
const formContainerRef = ref<HTMLElement | null>(null);

const getBoldStyle = (item: BasicFormItemDto) => {
  return { fontWeight: item.different ? "bolder" : "normal" };
};
const getFormItemModelData = (item: BasicFormItemDto, collapseKey?: string) => {
  const splitArr = typeof item.name === "string" ? item.name.split(".") : [];
  if (splitArr.length > 1) {
    return AccountHelper.getObjInfo(formState.formGroup, splitArr) || "None";
  } else {
    if (collapseKey) {
      return typeof formState.formGroup[collapseKey][item.name as string] ===
        "string"
        ? formState.formGroup[collapseKey][item.name as string]
        : item.buttonText || item.name;
    } else {
      return typeof formState.formGroup[item.name as string] === "string"
        ? formState.formGroup[item.name as string]
        : item.buttonText || item.name;
    }
  }
};
const getFormItemHelpText = (item: BasicFormItemDto) => {
  return item.required &&
    formState.errorFields.length &&
    formState.errorFields.find(e => e.name[0] === item.name)
    ? state.translateDatas[item.label] + "必填！"
    : "";
};
const calcFieldValidate = (key: string, item: BasicFormItemDto) => {
  if (formState.formGroup && item?.name && item?.required) {
    return (
      key ? formState.formGroup[key][item.name] : formState.formGroup[item.name]
    )
      ? "success"
      : "error";
  } else {
    return "success";
  }
};
/** 计算数字精度 */
const calcNumberPrecision = (item: BasicFormItemDto) => {
  if (item.name !== "increment") return undefined;
  if (formState.formGroup?.edit?.editor === "SpinEdit") {
    if (formState.formGroup?.data?.data_type === "dtInteger") return 0;
    else if (formState.formGroup?.data?.data_type === "dtFloat")
      return Number.isInteger(formState.formGroup?.data?.scale)
        ? formState.formGroup?.data?.scale
        : undefined;
    else return undefined;
  } else return undefined;
};
/** 计算数字步数 */
const calcNumberStep = (item: BasicFormItemDto) => {
  if (item.name !== "increment") return 1;
  if (formState.formGroup?.edit?.editor === "SpinEdit") {
    if (formState.formGroup?.data?.data_type === "dtInteger") return 1;
    else if (formState.formGroup?.data?.data_type === "dtFloat")
      return Math.pow(
        10,
        !isNil(calcNumberPrecision(item)) ? -calcNumberPrecision(item) : 1
      );
    else return 1;
  } else return 1;
};
const calcSlot = (item: BasicFormItemDto) => {
  const splitA = item.name.slice(5);
  return splitA;
};
const getCheckboxGroupText = (item: BasicFormItemDto, value: any) => {
  // console.log('获取checkboxGroup数据', item, value);
  return value && value.length ? value.toLocaleString() : null;
};
const handleFocus = (event: any) => {
  const element = event.target;
  if (
    element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.isContentEditable
  ) {
    state.currentFocusedInput = element;
  }
};
onMounted(() => {
  document.addEventListener("focus", handleFocus, {
    capture: true,
    passive: true
  });
});
const curFilterValue: any = markRaw({});
const debouncedCalcFormArrayPropsClass = debounce(
  (infoType: any, formGroup: any, formArray: any, enTranslateDatas: any) => {
    if (infoType !== "project") {
      AccountHelper.calcFormArrayPropsClass(
        infoType,
        formGroup,
        formArray,
        enTranslateDatas
      );
    }
  },
  50 // 100ms 防抖延迟
);
watch(
  () => props.formGroup,
  (currentValue, prevValue) => {
    if (
      prevValue &&
      currentValue &&
      props.formGroup?.rid !== formState.formGroup?.rid
    ) {
      // //切换字段第一时间，同步深拷贝当前旧字段的所有数据，完全独立于后续新赋值操作
      // const oldFieldSnapshot = {
      //   formGroupCopy: klona(formState.formGroup),
      //   changedPropsCopy: klona(formState.changedProps),
      //   cloneDataCopy: klona(state.cloneData)
      // };
      // store.storeSnapshotChangeForm(oldFieldSnapshot);
      // // 把提前生成的旧快照直接推入队列，后续新字段的赋值操作完全不会影响这份已经生成的旧快照
      // pendingSaveQueue.push(async () => {
      //   console.log(
      //     "表单容器---watch---异步队列---执行旧字段保存任务",
      //     oldFieldSnapshot
      //   );
      //   if (Object.keys(oldFieldSnapshot.changedPropsCopy).length <= 0) return;
      //   const { formGroupCopy, changedPropsCopy, cloneDataCopy } =
      //     oldFieldSnapshot;
      //   if (
      //     formGroupCopy.name !== cloneDataCopy.name &&
      //     !cloneDataCopy.name.includes("未命名") &&
      //     changedPropsCopy?.base?.name
      //   ) {
      //     console.log("表单失去焦点，触发保存");
      //     syncNameChange(formGroupCopy, cloneDataCopy);
      //     cloneDataCopy["name"] = formGroupCopy.name;
      //   }
      //   emits("valueChange", formGroupCopy, changedPropsCopy);
      //   // 清空当前的变更标记，避免后续被新字段的变更污染
      //   formState.changedProps = {};
      // });
      // // 检测到新选中项切换，先标记锁开启，完全冻结所有保存逻辑
      // isSwitchingSelectedItem = true;
      // console.log("表单容器---异步队列---flush");
      // saveFormData.flush();
      formRef.value?.scrollToField("name");
    }
    formState.formArray = klona(toRefs(props).formArray.value);
    formState.formGroup = toRefs(props).formGroup.value as BaseInfoDto;
    state.cloneData = klona(formState.formGroup);
    if (store.isShowI18nInput && props.needI18nTranslate) {
      //console.log('formState.initialFormArray', formState.initialFormArray);
      calcBasicInfoFormArray();
    }

    // if (store.isShowI18nInput && props.needI18nTranslate) {
    //   calcBasicInfoFormArray();
    // }
    // if (props.infoType !== "project") {
    //   AccountHelper.calcFormArrayPropsClass(
    //     props.infoType as any,
    //     formState.formGroup,
    //     formState.formArray,
    //     state.enTranslateDatas
    //   );
    // }
    debouncedCalcFormArrayPropsClass(
      props.infoType as any,
      formState.formGroup,
      formState.formArray,
      state.enTranslateDatas
    );
    console.log(
      "watch监听InfoForm的props.formGroup变化",
      currentValue,
      formState.formArray
    );
    console.log("表单数据拷贝副本", state.cloneData);
  },
  {
    immediate: true
  }
);
watch(
  () => props.scrollField,
  (currentValue, prevValue) => {
    if (currentValue) {
      setTimeout(() => {
        console.log("scrollField自动定位", currentValue);
        formRef.value?.scrollToField(currentValue);
      }, 100);
    }
  },
  {
    immediate: true
  }
);
watch(
  () => props.formArray,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log("CompactForm---监听到formArray动态变化", currentValue);
      formState.formArray = currentValue;
      // 先过滤掉多语言翻译输入
      if (store.isShowI18nInput && props.needI18nTranslate) {
        calcBasicInfoFormArray();
      }
      console.log("formState.formArray", formState.formArray);
    }
  }
);

watch(
  () => store.defaultLanguage,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log("监听到默认语言切换", currentValue, prevValue);
      translateInfo();
    }
  },
  {
    immediate: true
  }
);
let calcTimer: any = null;
const runCalcBasicInfoFormArray = () => {
  clearTimeout(calcTimer);
  calcTimer = setTimeout(() => {
    if (props.needI18nTranslate && store.isShowI18nInput) {
      calcBasicInfoFormArray();
    }
  }, 50);
};
watch(
  [
    () => props.formArray,
    () => store.isShowI18nInput,
    () => props.calcArrayType
  ],
  () => {
    runCalcBasicInfoFormArray();
  },
  {
    immediate: true,
    deep: false // 关闭深度监听，只比较引用，进一步减少触发
  }
);
const stop = watchEffect(
  () => {
    // translateInfo();
    state.captionListenData = klona(formState.formGroup);
    // if (
    //   state.curType === props.infoType &&
    //   props.formGroup?.rid !== formState.formGroup.rid
    // ) {
    //   store.storeCardInfoData(
    //     props.infoType as AccountCheckObjType,
    //     klona(toRaw(formState.formGroup)),
    //     store.curCardInfoData?.indexDto as any
    //   );
    // }
    // 修改属性引起其他项的联动，formArray需要更新
    formState.formArray = props.formArray;
    state.curType = klona(props.infoType);
    formState.filterOptionList = props.filterOptionList as string[];
    formState.curFilterItem = null;
    state.activeCollapseKey = props.displayCollapsePanel as string[];
    // if (store.isShowI18nInput && props.needI18nTranslate) {
    //   calcBasicInfoFormArray();
    // }
    console.log("CompactForm监听触发", state.curType, formState.formArray);
    // console.log('CompactForm的props', props);
  },
  {
    flush: "post",
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log("CompactForm所追踪数据更改时触发", e);
    }
  }
);
const getCurAutoComplete = (item: any, key: WithNil<string>) => {
  debounceUpdateCurAutoComplete(item, key);
};
// 延迟300ms，仅在输入停顿后更新
const debounceUpdateCurAutoComplete = debounce(
  (item: any, key: WithNil<string>) => {
    console.log("filter触发获取当前字段数据", item, key);
    formState.curFilterItem = item;
    if (formState.formGroup[key])
      curFilterValue[item.name] = key
        ? formState.formGroup[key][item.name]
        : formState.formGroup[item.name];
  },
  300
);
const filterOptionMap = computed(() => {
  const map = new Map();
  props.filterOptionList.forEach(item => map.set(item.name, item));
  return map;
});

const filterOption = (inputValue: string, option: any) => {
  if (!inputValue) return true;
  if (!formState.filterOptionList.length) return false;
  const rawInput = toRaw(inputValue);
  const rawOption = toRaw(option);
  const curFilterItemName = toRaw(formState.curFilterItem)?.name;
  if (!curFilterItemName) return true;
  // 直接从预生成的Map取配置，省去遍历查找
  const curFnConfig = filterOptionMap.value.get(curFilterItemName)?.fn;
  if (!curFnConfig) return rawOption.label?.includes(rawInput);
  // 传入原始对象执行计算，完全不触发响应式追踪
  return AccountHelper.setFnData(
    curFnConfig,
    toRaw(curFilterValue[curFilterItemName]),
    rawOption
  );
};
function changeExpandStatus(key: string, item: BasicFormItemDto) {
  item.expand = item.hasOwnProperty("expand") ? !item.expand : true;
  let value = null;
  if (key === "Base" || key === "ViewSQL" || key === "Attributes") {
    value = formState.formGroup[item.name];
  } else {
    value = formState.formGroup?.[ClassificationMapDatas[key]]?.[item.name];
  }
  AccountHelper.controlInputItemStyle(
    state.curType,
    item,
    formState.formGroup,
    value,
    state.enTranslateDatas
  );
}
const visibleFn = (item: BasicFormItemDto) => {
  if (!item.visibleFn) {
    return item.hasOwnProperty("dynamicVisible") && !isNil(item.dynamicVisible)
      ? item.dynamicVisible
      : item.visible;
  } else {
    const calcValue = AccountHelper.setFnData(
      item.visibleFn,
      formState.formGroup,
      props.fnParams
    );
    const keyValuePair: string[] = [];
    if (Object.keys(formState.changedProps).length) {
      for (const [key, value] of Object.entries(formState.changedProps)) {
        if (value && Object.keys(value).length) {
          for (const [key1, value1] of Object.entries(value)) {
            keyValuePair.push(`${key}.${key1}`);
          }
        }
      }
    }
    if (keyValuePair.find(e => item.visibleFn?.includes(e))) {
      // console.log('计算显隐发现存在变化属性', item, keyValuePair);
      return calcValue;
    } else {
      return item.hasOwnProperty("dynamicVisible") &&
        !isNil(item.dynamicVisible)
        ? item.dynamicVisible
        : calcValue;
    }
  }
};
const disabledFn = (item: BasicFormItemDto) => {
  if (!item.disabledFn) return item.disabled;
  return AccountHelper.setFnData(item.disabledFn, formState.formGroup, null);
};
function syncNameChange() {
  emits("syncNameChange", formState.formGroup.initialName);
  formState.formGroup.isSync = true;
  formState.formGroup.initialName = state.cloneData.name =
    formState.formGroup.name;
  // emits('valueChange', formState.formGroup);
}
function translateInfo() {
  state.translateDatas = klona(defaultI18nDatas);
  state.enTranslateDatas = klona(defaultI18nDatas);
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] =
      value?.[store.defaultLanguage ? store.defaultLanguage : "$00000409"];
    state.enTranslateDatas[key] = value?.["$00000409"];
  });
}
function startMultiLangTranslate() {
  store.changeIsShowI18nInput();
  setTimeout(() => {
    calcBasicInfoFormArray();
  }, 10);
}
function calcBasicInfoFormArray() {
  if (store.isShowI18nInput && props.needI18nTranslate) {
    let normalBaseArray: any = [];
    formState.formArray[props.calcArrayType].forEach(
      (e: BasicFormItemDto[], index: number) => {
        const temp = e.filter(d => {
          if (!d.name.startsWith("$")) {
            return toRaw(d);
          }
        });
        if (temp.length) {
          normalBaseArray.push(temp);
        }
      }
    );
    formState.formArray[props.calcArrayType] = normalBaseArray;
    formState.restFormArray = formState.initialFormArray = [];
    formState.formArray[props.calcArrayType].forEach(
      (e: BasicFormItemDto[], index: number) => {
        if (e.length) {
          if (!e.find(i => i.name === "caption")) {
            formState.restFormArray.push(e);
          }
          if (
            e.find(i => i.name === "caption") &&
            !formState.initialFormArray.length
          ) {
            formState.initialFormArray = e;
          }
        }
      }
    );
  }
  const languageInputArray = store.curLanguages
    .filter(e => e !== "$00000804")
    .map(e => {
      const dto = BasicFormItemDto.create(e, e);
      dto.placeholder = systemI18nData[dto.label];
      return dto;
    });
  const array = AccountHelper.chunkArray([
    ...formState.initialFormArray,
    ...languageInputArray,
    ...flattenDeep(formState.restFormArray)
  ]);
  if (store.isShowI18nInput && props.needI18nTranslate) {
    formState.formArray[props.calcArrayType] = array;
  } else {
    formState.formArray[props.calcArrayType] = [
      formState.initialFormArray,
      ...formState.restFormArray
    ];
  }
  console.log(
    "需要替换的数组",
    array,
    formState.formArray,
    state.translateDatas
  );
}
function onBlurChange(e: any, item: BasicFormItemDto, key?: string) {
  console.log(
    "输入失去焦点触发",
    e.target?.value,
    state.cloneData,
    formState.formGroup
  );
  console.log("此时的formArray", formState.formArray);
  if (item.type !== "select") {
    AccountHelper.controlInputItemStyle(
      state.curType,
      item,
      formState.formGroup,
      e.target?.value,
      state.enTranslateDatas,
      key
    );
  }
  if (item.type === "input" && item.name === "name") {
    if (props.infoType === "field-editor") {
      if (/[\u4e00-\u9fff]/.test(e.target?.value)) {
        Modal.error({
          title: "名称包含无效字符！",
          onOk() {
            formState.formGroup.name = state.cloneData.name;
            formState.formGroup.caption = formState.formGroup.languages[
              "$00000804"
            ] = state.cloneData.caption;
          }
        });
        return;
      }
    }
    if (
      props.belongToList.find(
        (dto: any) =>
          dto.name === e.target?.value && dto.rid !== formState.formGroup.rid
      )
    ) {
      Modal.error({
        title: "名称重复无效！",
        onOk() {
          formState.formGroup.name = state.cloneData.name;
          if (
            formState.formGroup.hasOwnProperty("button") &&
            formState.formGroup.button.caption
          ) {
            formState.formGroup.button.caption =
              formState.formGroup.button.languages["$00000804"] =
                state.cloneData.button.caption;
          } else {
            formState.formGroup.caption = formState.formGroup.languages[
              "$00000804"
            ] = state.cloneData.caption;
          }
        }
      });
      return;
    }
    if (formState.formGroup.name !== state.cloneData.name) {
      if (
        !Object.hasOwnProperty.call(formState.formGroup, "isSync") ||
        isNil(formState.formGroup.isSync)
      ) {
        formState.formGroup.isSync = false;
        formState.formGroup.initialName = state.cloneData.name;
      } else if (formState.formGroup.initialName !== formState.formGroup.name) {
        formState.formGroup.isSync = false;
      }
    }
  }
  switch (item.type) {
    case "checkbox-group":
      if (!e.currentTarget.contains(e.relatedTarget)) {
        if (key) {
          if (!formState.changedProps[key]) formState.changedProps[key] = {};
          formState.changedProps[key][item.name] =
            formState.formGroup[key][item.name];
        } else {
          if (!formState.changedProps["base"])
            formState.changedProps["base"] = {};
          formState.changedProps["base"][item.name] =
            formState.formGroup[item.name];
        }
        emits("valueChange", formState.formGroup, formState.changedProps);
      }
      break;
    default:
      if (
        item.type === "input-button" &&
        key &&
        e.target?.value.trim() !== "" &&
        !isNil(e.target?.value.trim())
      ) {
        formState.formGroup[key][item.name] = state.cloneData[key][item.name];
      }
      if (
        (key &&
          formState.formGroup[key][item.name] !==
            state.cloneData[key][item.name]) ||
        formState.formGroup[item.name] !== state.cloneData[item.name]
      ) {
        if (key) {
          if (!formState.changedProps[key]) formState.changedProps[key] = {};
          formState.changedProps[key][item.name] =
            formState.formGroup[key][item.name];
        } else {
          if (!formState.changedProps["base"])
            formState.changedProps["base"] = {};
          formState.changedProps["base"][item.name] =
            formState.formGroup[item.name];
        }
        if (
          item.type === "input" &&
          item.name === "name" &&
          formState.formGroup.name !== state.cloneData.name &&
          !state.cloneData.name.includes("未命名")
        ) {
          syncNameChange();
        }
        emits("valueChange", formState.formGroup, formState.changedProps);
        if (key)
          state.cloneData[key][item.name] = formState.formGroup[key][item.name];
        else state.cloneData[item.name] = formState.formGroup[item.name];
      } else if (
        item.name.startsWith("$") &&
        ((key &&
          formState.formGroup[key]["languages"][item.name] !==
            state.cloneData[key]["languages"][item.name]) ||
          formState.formGroup["languages"]?.[item.name] !==
            state.cloneData["languages"]?.[item.name])
      ) {
        if (key) {
          if (!formState.changedProps[key]) formState.changedProps[key] = {};
          if (!formState.changedProps[key]?.["languages"])
            formState.changedProps[key]["languages"] = {};
          formState.changedProps[key]["languages"][item.name] =
            formState.formGroup[key]["languages"][item.name];
        } else {
          if (!formState.changedProps["base"])
            formState.changedProps["base"] = {};
          if (!formState.changedProps["base"]["languages"])
            formState.changedProps["base"]["languages"] = {};
          formState.changedProps["base"]["languages"][item.name] =
            formState.formGroup["languages"][item.name];
        }
        emits("valueChange", formState.formGroup, formState.changedProps);
      }
      break;
  }
  // setTimeout(() => {
  //   if (state.currentFocusedInput) {
  //     state.currentFocusedInput.focus();
  //   }
  // }, 200);
}
function onInputChange(e: any, item: BasicFormItemDto) {
  if (item.name === "name") {
    console.log("name文本输入触发", state.captionListenData);
    if (
      formState.formGroup.hasOwnProperty("button") &&
      formState.formGroup.button.caption === state.captionListenData.name
    ) {
      formState.formGroup.button.caption = formState.formGroup.button.languages[
        "$00000804"
      ] = e.target?.value;
    } else if (state.captionListenData.name === formState.formGroup.caption) {
      formState.formGroup.caption = formState.formGroup.languages["$00000804"] =
        e.target?.value;
    }
    emits("onInputChange", item, state.cloneData.name);
  } else {
    emits("onInputChange", item);
  }
}
function onCaptionChange(e: any, item: BasicFormItemDto) {
  if (formState.formGroup.hasOwnProperty("button")) {
    formState.formGroup.button.languages["$00000804"] = e.target?.value;
  } else {
    formState.formGroup.languages["$00000804"] = e.target?.value;
  }
}
function onSelectChange(
  value: string,
  item: BasicFormItemDto,
  key?: string,
  sourceData?: any
) {
  console.log("下拉框选中触发", value, sourceData, formState.formGroup);
  const actualValue = sourceData ? sourceData.label : value;
  AccountHelper.controlInputItemStyle(
    state.curType,
    item,
    formState.formGroup,
    actualValue,
    state.enTranslateDatas
  );
  if (key) {
    if (!formState.changedProps[key]) formState.changedProps[key] = {};
    formState.changedProps[key][item.name] = actualValue;
  }
  if (
    (key &&
      formState.formGroup[key][item.name] !==
        state.cloneData[key][item.name]) ||
    formState.formGroup[item.name] !== state.cloneData[item.name]
  ) {
    emits("valueChange", formState.formGroup);
  }
  emits("onSelectChange", actualValue, item, sourceData);
}
function onDropdownVisibleChange(open: boolean) {
  if (open) {
    setTimeout(() => {
      const ele = document.getElementsByClassName("ant-select-item");
      Array.prototype.forEach.call(ele, e => {
        e.style.lineHeight = 1.1;
        e.style.minHeight = "18px";
        e.style.fontSize = "13px";
      });
      // console.log('获取下拉菜单', ele);
    }, 50);
  }
}
function onCheckboxValueChange(e: any, item: BasicFormItemDto) {
  //console.log('复选框勾选触发', e.target.checked, item);
  emits("onCheckboxValueChange", e.target.checked, item);
  // emits('valueChange', formState.formGroup);
}
function onCheckboxGroupChange(
  e: any,
  item: BasicFormItemDto,
  collapseKey?: string
) {
  // console.log('复选框组勾选触发', collapseKey);
  emits("onCheckboxGroupChange", e, item, collapseKey);
  // emits('valueChange', formState.formGroup);
}
function btnClick(item: BasicFormItemDto) {
  emits("btnClick", item);
}
function openSelectModal(item: BasicFormItemDto, key?: string) {
  state.curFieldData = item;
  state.curFieldKey = key;
  state.isShowFieldTreeModal = true;
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", state.curFieldData);
  state.curFieldTreeNode = params;
  if (state.curFieldKey && state.curFieldData) {
    formState.formGroup[state.curFieldKey][state.curFieldData.name] =
      AccountHelper.createSplitFieldByPoint(params, true);
  }
  emits("onSaveFieldChange", params);
}
function onFormValidateChange(
  successCb: (value: any) => void,
  errorCb: (error: any) => void
) {
  formRef.value
    .validate()
    .then((res: any) => {
      //console.log('values', formState.formGroup); // 返回的res结果信息不完整
      successCb(formState.formGroup);
    })
    .catch((error: any) => {
      // console.log('error', error);
      if (error.errorFields?.length) {
        formState.errorFields = error.errorFields;
        errorCb(error);
      }
    });
}
onUnmounted(() => {
  document.removeEventListener("focus", handleFocus, { capture: true });
  // 清理表单焦点监听
  // const formContainer = formContainerRef.value;
  // if (formContainer) {
  //   formContainer.removeEventListener("focusin", () => {});
  // }
  // document.removeEventListener("click", () => {});
  // document.removeEventListener("visibilitychange", () => {});
  formRef.value = null;
  formState.formArray = {};
  formState.formGroup = {} as BaseInfoDto;
  stop();
});
</script>
<style scoped lang="less">
:deep(.ant-collapse) {
  // background-color: #fff;
  font-size: 13px;
}
:deep(.ant-collapse-header-text) {
  font-weight: bold;
}
:deep(.ant-collapse-header) {
  padding: 1px !important;
  line-height: 1 !important;
  padding-top: 3px !important;
}
:deep(.ant-collapse-content-box) {
  padding: 2px !important;
}
:deep(.ant-collapse-expand-icon) {
  height: 16px !important;
}
:deep(.ant-form-item) {
  margin-bottom: 0px;
  border: none;
  line-height: 1.2;
}
:deep(.ant-form-item-label) {
  text-align: left;
  padding-left: 38px;
  label {
    height: 16px;
  }
}
:deep(.ant-form-item-control-input) {
  min-height: 16px;
}
:deep(.ant-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 23px;
  padding: 0px 3px;
  font-size: 13px;
  // width: 26px;
}
:deep(.ant-input) {
  border: none;
  padding: 0px 11px;
  line-height: 1.4;
  font-size: 13px;
}
:deep(.ant-input-affix-wrapper) {
  border: none;
  padding: 0px 11px;
  line-height: 1.4;
  font-size: 13px;
}
:deep(.ant-select-selector) {
  border: none !important;
  height: 16px !important;
  font-size: 13px;
}
:deep(.ant-select-selection-item) {
  line-height: 16px !important;
}
:deep(.ant-input-number) {
  border: none !important;
  line-height: 1.1;
}
:deep(.ant-input-number-input) {
  height: 16px !important;
}
:deep(.ant-select-selection-placeholder) {
  line-height: 16px !important;
}
:deep(.ant-select-selection-search-input) {
  height: 16px !important;
}
:deep(.ant-select-dropdown .ant-select-item) {
  line-height: 1.1 !important;
}
:deep(.ant-checkbox-wrapper) {
  border: none !important;
  margin: 0px;
  height: 16px !important;
  font-size: 13px;
}
:deep(.ant-checkbox-inner) {
  width: 14px;
  height: 14px;
}
.language-input {
  border-color: #348ded;
}
.name-input {
  border-color: red;
}
.diff-input {
  font-weight: bolder;
}
.custom-icon {
  cursor: pointer;
  margin: 0px 5px;
}
.checkbox-aaa {
  // background-color: red;
}
.buttonTypeStyle {
  width: 140px;
  height: 20px;
  margin-bottom: 2px;
  overflow: hidden;
  font-size: 12px;
}
</style>
