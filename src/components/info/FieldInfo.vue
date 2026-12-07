<template>
  <div style="height: 100%">
    <InfoCard
      :info="formState.formGroup"
      :contentStyle="{ height: cardHeight }"
    >
      <CompactForm
        :infoType="type === 'dictionaries' ? 'dictionaries-field' : 'field'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :displayCollapsePanel="formState.displayCollapsePanel"
        :filterOptionList="formState.filterOptionList"
        :fnParams="props"
        :indexDto="{
          groupIndex: info?.parentIndex,
          fieldIndex: info?.index
        }"
        :scrollField="state.curEditor?.name"
        :belongToList="belongToList"
        @btnClick="handleBtnClick"
        @valueChange="onFormValueChange"
        @onSelectChange="onSelectChange"
        @syncNameChange="syncNameChange"
        @onCheckboxValueChange="onCheckboxValueChange"
        @onCheckboxGroupChange="onCheckboxGroupChange"
      ></CompactForm>
    </InfoCard>
    <FormulaEditor
      v-if="state.isShowFormulaEditor"
      :openModal="state.isShowFormulaEditor"
      :info="formState.formGroup"
      :curModule="state.curModule"
      :IsVirtualField="state.curEditor?.name === 'definition'"
      :curEditor="state.curEditor"
      @onCloseEditor="onCloseEditor"
    ></FormulaEditor>
    <ListContentEditor
      v-if="state.isShowListContentEditor"
      :openModal="state.isShowListContentEditor"
      :curModule="state.curModule"
      :info="formState.formGroup"
      @onCloseEditor="onCloseEditor"
    ></ListContentEditor>
    <FieldTree
      :isShowModal="state.isShowFieldTreeModal"
      :rootNodeType="state.rootNodeType"
      :allowDataType="allowType"
      :params="state.curFieldTreeNode"
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldTreeModal = false"
    ></FieldTree>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  onMounted,
  watchEffect,
  toRaw,
  toRefs,
  onUnmounted,
  watch,
  computed,
  nextTick
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { AutoTranslateDatas, defaultI18nDatas } from "@/model/const/language";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  GroupInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { flattenDeep, merge, pick } from "lodash-es";
import {
  AdvancedPropertiesDto,
  DataEditType,
  DataPropertiesDto,
  FieldEditPropertiesDto,
  FieldViewPropertiesDto
} from "@/model/properties-model";
import { AccountHelper } from "@/utils/account-helper";
import { WithNil } from "@/model/basic-model";
import { RootTreeNodeType } from "@/model/const/tree";
import { klona } from "klona";
import { message } from "ant-design-vue";

defineOptions({ name: "FieldInfo" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  moduleInfo: {
    type: Object,
    default: {}
  },
  type: {
    type: String,
    default: "module"
  },
  formArray: {
    type: Object
  },
  mode: {
    type: String,
    default: ""
  },
  belongToList: {
    type: Array,
    default: []
  },
  outControlCollapseKey: {
    type: Array,
    default: []
  },
  isBatchSelect: {
    type: Boolean,
    default: false
  },
  batchSelectDatas: {
    type: Array,
    default: []
  },
  cardHeight: {
    type: String,
    default: "calc(100% - 43px)"
  }
});
const emits = defineEmits(["onUpdate"]);

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  translateDatas: Record<string, any>;
  isShowFormulaEditor: boolean;
  isShowListContentEditor: boolean;
  activeCollapseKey: string[];
  unnecessaryFieldEditData: FieldEditPropertiesDto;
  cloneInfoData: WithNil<FieldInfoDto>;
  curEditor: WithNil<BasicFormItemDto>;
  isShowFieldTreeModal: boolean;
  rootNodeType: RootTreeNodeType[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
}>({
  projectInfo: null,
  curModule: null,
  translateDatas: defaultI18nDatas,
  isShowFormulaEditor: false,
  isShowListContentEditor: false,
  activeCollapseKey: [
    "Base",
    "DataProperties",
    "ViewProperties",
    "EditProperties",
    "SearchProperties"
  ],
  unnecessaryFieldEditData: FieldEditPropertiesDto.createOtherUnnecessary(),
  cloneInfoData: null,
  curEditor: null,
  isShowFieldTreeModal: false,
  rootNodeType: [],
  curFieldTreeNode: null
});
const formState = reactive<{
  formGroup: FieldInfoDto;
  formArray: Record<string, BasicFormItemDto[][]>;
  displayCollapsePanel: string[];
  filterOptionList: any[];
}>({
  formGroup: FieldInfoDto.create(),
  formArray: {},
  displayCollapsePanel: [],
  filterOptionList: []
});

const timer = ref();
const allowType = ref([]);
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  // handleSpecialFieldProps();
  translateInfo();
});
watch(
  () => props.info,
  (currentValue, prevValue) => {
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    const curModule = AccountHelper.findSpecifiedTypeData(
      "module",
      props.moduleInfo?.rid
    );
    state.curModule = {
      module: curModule,
      catalogIndex: props.moduleInfo?.parentIndex,
      moduleIndex: props.moduleInfo?.index,
      type: "select"
    };
    console.log(
      "watch监听FieldInfo的props.info变化",
      currentValue,
      state.curModule
    );
    if (currentValue && currentValue.item) {
      if (!state.cloneInfoData) {
        if (
          props.type === "module" &&
          state.curModule &&
          state.curModule.module
        ) {
          state.cloneInfoData = klona(
            state.curModule.module.groups?.[toRaw(currentValue).parentIndex]
              ?.fields[toRaw(currentValue).index]
          );
        } else {
          state.cloneInfoData = klona(currentValue.item) as FieldInfoDto;
        }
        console.log(
          "字段信息仅执行一次深拷贝，FieldInfo---cloneInfoData",
          state.cloneInfoData
        );
      }
      if (
        currentValue &&
        currentValue?.item?.rid !== formState.formGroup?.rid
      ) {
        // 获取单击传入的值
        formState.formGroup = currentValue.item;
      }
      formState.formArray = props.formArray;
      const dto = FieldInfoDto.create();
      AccountHelper.handleDefectField(formState.formGroup, dto);
      handleCheckboxGroupField(formState.formGroup);
      if (
        !formState.formGroup.languages ||
        !Object.keys(formState.formGroup.languages).length
      ) {
        formState.formGroup.languages = {};
        store.curLanguages.forEach((e: string) => {
          if (e === "$00000804") {
            formState.formGroup.languages[e] = formState.formGroup.name;
          } else {
            formState.formGroup.languages[e] = "";
          }
        });
      }
      handleSpecialFieldProps();
      checkDisplayPanel(props.mode);
      console.log("字段信息表单", formState.formGroup, formState.formArray);
      state.isShowFormulaEditor = state.isShowListContentEditor = false;
    }
  },
  {
    immediate: true
  }
);
watch(
  () => props.mode,
  (currentValue, prevValue) => {
    console.log("FieldInfo监听到mode变化", currentValue, formState.formGroup);
    checkDisplayPanel(currentValue);
  }
);
const stop = watchEffect(
  () => {
    switch (store.moduleBusinessType) {
      case "select":
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
      case "verify":
        if (store.verifyModule?.module) {
          state.curModule = klona(store.verifyModule) as CatalogModuleInfoDto;
        }
        break;
      case "search":
        if (store.searchModule?.module) {
          state.curModule = klona(store.searchModule) as CatalogModuleInfoDto;
        }
        break;
      default:
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
    }
    if (formState.formGroup.data.formula) {
      formState.formGroup.data.formula_value =
        formState.formGroup.data.formula?.formula;
    }
    if (!formState.displayCollapsePanel.length) {
      checkDisplayPanel(props.mode);
    }
    // formState.formArray = { ...formState.formArray };
    formState.formArray = props.formArray;
    console.log(
      "FieldInfo当前数据以及传入info数据",
      formState.formGroup,
      formState.formArray,
      props.belongToList
    );
  },
  {
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log("FieldInfo所追踪数据更改时触发", e);
    }
  }
);
/** 根据查看模式检查显示面板 */
function checkDisplayPanel(mode: string) {
  if (mode.includes("design")) {
    formState.displayCollapsePanel = ["Base", "AppViewProperties"];
  } else {
    if (
      ["dtImage", "dtUrl", "dtMemo"].indexOf(
        formState.formGroup.data.data_type
      ) !== -1
    ) {
      formState.displayCollapsePanel = state.activeCollapseKey.slice(0, 4);
    } else {
      formState.displayCollapsePanel = state.activeCollapseKey;
    }
    if (props.outControlCollapseKey.length) {
      formState.displayCollapsePanel = props.outControlCollapseKey as string[];
    }
  }
}
/** 解析处理复选框组字段数据 */
function handleCheckboxGroupField(dto: FieldInfoDto) {
  dto.data.attributesList = AccountHelper.handleStringArrayData(
    dto.data.attributes
  );
  dto.view.ShowInGridList = AccountHelper.handleStringArrayData(
    dto.view.show_in_grid
  );
  // dto.app_view.ShowInGridList = AccountHelper.handleStringArrayData(
  //   dto.app_view.show_in_grid
  // );
  dto.edit.formatsList = AccountHelper.handleStringArrayData(dto.edit.formats);
  dto.edit.dataButtonsList = AccountHelper.handleStringArrayData(
    dto.edit.data_buttons
  );
}
function handleSpecialFieldProps() {
  formState.filterOptionList = [];
  formState.formArray?.["DataProperties"]?.forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "default_data") {
        formState.filterOptionList.push({
          name: "default_data",
          fn: ele.filterOption
        });
      } else if (
        ele.name === "user_defined_controller" &&
        props.type === "module"
      ) {
        ele.options = props.moduleInfo.groups
          .filter((item: GroupInfoDto) => !item.is_table)
          .map((g: GroupInfoDto) => {
            return {
              label: g.caption,
              options: g.fields.map(f => {
                return {
                  value: f.name,
                  label: f.caption
                };
              })
            };
          });
      }
    });
  });
  formState.formArray?.["EditProperties"]?.forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "editor") {
        onSelectChange(formState.formGroup.data.data_type, {
          name: "data_type"
        } as BasicFormItemDto);
      } else if (
        props.type === "module" &&
        state.curModule &&
        state.curModule.module &&
        ele.name === "object_name"
      ) {
        switch (formState.formGroup.edit.link_class_name) {
          case "DataFill":
            ele.options = state.curModule.module?.Fills.filter(
              e =>
                e.attributes.includes("faManual") &&
                e.attributes.includes("faDialog")
            ).map(e => {
              return { value: e.rid, label: e.name };
            });
            break;
          case "DataLink":
            ele.options = state.curModule.module?.Links.map(e => {
              return { value: e.rid, label: e.name };
            });
            break;
          case "DataQuery":
            ele.options = state.curModule.module?.Queries.map(e => {
              return { value: e.rid, label: e.name };
            });
            break;
        }
        formState.formGroup.edit.object_name =
          formState.formGroup.edit.link?.object_name;
      } else if (props.type === "module" && ele.name === "file_name") {
        const groupData =
          state.curModule?.module?.groups?.[props.info.parentIndex];
        const mainTableFields = flattenDeep(
          state.curModule?.module?.groups
            .filter(g => !g.is_table)
            .map(g =>
              g.fields
                .filter(
                  f =>
                    f.data.data_type !== "dtImage" &&
                    f.data.data_type !== "dtUrl" &&
                    f.data.data_type !== "dtMemo"
                )
                .map(f => f.name)
            )
        );
        const isTableFields =
          groupData?.fields
            .filter(
              f =>
                f.data.data_type !== "dtImage" &&
                f.data.data_type !== "dtUrl" &&
                f.data.data_type !== "dtMemo"
            )
            .map(f => `${groupData.name}.${f.name}`) || [];
        if (groupData?.is_table) {
          ele.data = [...isTableFields, ...mainTableFields];
        } else {
          ele.data = mainTableFields;
        }
      }
    });
  });
  formState.formArray = { ...formState.formArray };
  console.log("重新计算特殊字段属性", formState.formArray);
}
function onCheckboxGroupChange(
  value: string[],
  item: BasicFormItemDto,
  collapseKey?: string
) {
  const parseString = value.length ? `[${value.toLocaleString()}]` : "[]";
  switch (item.name) {
    case "attributesList":
      formState.formGroup.data.attributes = parseString;
      break;
    case "ShowInGridList":
      if (collapseKey) {
        formState.formGroup[collapseKey].show_in_grid = parseString;
      }
      break;
    case "formatsList":
      formState.formGroup.edit.formats = parseString;
      break;
    case "dataButtonsList":
      formState.formGroup.edit.data_buttons = parseString;
      break;
  }
  handleCheckboxGroupField(formState.formGroup);
}
function handleBtnClick(item: BasicFormItemDto) {
  state.curEditor = item;
  switch (item.name) {
    case "items_class_name":
      state.isShowListContentEditor = true;
      break;
    case "formula_value":
    case "definition":
    case "foot_calculation_formula_value":
      state.isShowFormulaEditor = true;
      break;
    case "object_name":
      if (formState.formGroup.edit.link_class_name === "Dictionary") {
        state.rootNodeType = ["dictionaries"];
      } else {
        state.rootNodeType = ["space"];
      }
      state.isShowFieldTreeModal = true;
      break;
  }
}
function onCheckboxValueChange(value: boolean, item: BasicFormItemDto) {
  const targetCheckbox = klona(toRaw(item));
  switch (targetCheckbox.name) {
    case "catalogue":
    case "thumbnails":
      if (!formState.formGroup.edit.link) return;
      formState.formGroup.edit.link[targetCheckbox.name] = value;
      break;
  }
}
function handleDefaultDataOptions(options: any[], specialOptions?: any[]) {
  if (props.type === "module") {
    formState.formArray["DataProperties"][2][3].options = options;
    if (specialOptions?.length)
      formState.formArray["SearchProperties"][0][1].options = specialOptions;
  } else {
    formState.formArray["DataProperties"][1][1].options = options;
  }
  console.log(
    "字段切换后解析formArray",
    formState.formArray,
    formState.formGroup
  );
}
function syncNameChange(oldName: string) {
  if (oldName === formState.formGroup.name) {
    message.warning("名称未修改，无需更新！");
    return;
  }
  let oldField = "";
  let newField = "";
  if (props.type === "module" && state.curModule && state.curModule.module) {
    const groupData =
      state.curModule.module.groups[formState.formGroup.parentIndex];
    oldField = groupData.is_table
      ? `${state.curModule.module.name}.${groupData.name}.${oldName}`
      : `${state.curModule.module.name}.${oldName}`;
    newField = groupData.is_table
      ? `${state.curModule.module.name}.${groupData.name}.${formState.formGroup.name}`
      : `${state.curModule.module.name}.${formState.formGroup.name}`;
  } else {
    const groupData =
      projectInfo.value?.dictionaries[formState.formGroup.parentIndex];
    oldField = `${groupData?.name}.${oldName}`;
    newField = `${groupData?.name}.${formState.formGroup.name}`;
  }
  console.log("同步修改", oldField, newField);
  setTimeout(() => {
    AccountHelper.handleNameChange(oldField, newField);
  }, 100);
}
function onSelectChange(
  value: string,
  item: BasicFormItemDto,
  sourceData?: any
) {
  const targetItem = klona(item);
  switch (targetItem.name) {
    case "type":
      if (value === "Temporary") {
        formState.formGroup.edit.read_only = true;
      }
      break;
    case "data_type":
      console.log("data_type触发");
      checkDisplayPanel(props.mode);
      let editorList: DataEditType[] = [];
      switch (value) {
        case "dtString":
          editorList = [
            "TextEdit",
            "MaskEdit",
            "ComboBox",
            "CheckComboBox",
            "ButtonEdit",
            "HyperLinkEdit",
            "ChemicalEdit"
          ];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([
            {
              value: "%UserName%",
              label: "%UserName%"
            },
            {
              value: "%Department%",
              label: "%Department%"
            }
          ]);
          break;
        case "dtInteger":
        case "dtFloat":
          editorList = [
            "SpinEdit",
            "CalcEdit",
            "CurrencyEdit",
            "TextEdit",
            "ComboBox",
            "ButtonEdit"
          ];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([]);
          break;
        case "dtBoolean":
          editorList = ["CheckBox"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([
            {
              value: "True",
              label: "True"
            },
            {
              value: "False",
              label: "False"
            }
          ]);
          break;
        case "dtDateTime":
          editorList = ["DateEdit", "TimeEdit"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions(
            [
              {
                value: "%Date%",
                label: "%Date%"
              },
              {
                value: "%DateTime%",
                label: "%DateTime%"
              }
            ],
            [
              {
                value: "%Date%",
                label: "%Date%"
              },
              {
                value: "%LastWeek%",
                label: "%LastWeek%"
              },
              {
                value: "%LastMonth%",
                label: "%LastMonth%"
              },
              {
                value: "%LastYear%",
                label: "%LastYear%"
              },
              {
                value: "%ThisWeek%",
                label: "%ThisWeek%"
              },
              {
                value: "%ThisMonth%",
                label: "%ThisMonth%"
              },
              {
                value: "%ThisYear%",
                label: "%ThisYear%"
              },
              {
                value: "%NextWeek%",
                label: "%NextWeek%"
              },
              {
                value: "%NextMonth%",
                label: "%NextMonth%"
              },
              {
                value: "%NextYear%",
                label: "%NextYear%"
              }
            ]
          );
          break;
        case "dtMemo":
          editorList = ["Memo", "Mark", "HTML"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([]);
          break;
        case "dtImage":
          editorList = ["Image"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([]);
          break;
        case "dtUrl":
          editorList = ["Url"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([]);
          break;
        case "dtBinary":
        case "dtTimeStamp":
          editorList = ["TextEdit"];
          formState.formArray["EditProperties"][0][0].data = editorList;
          handleDefaultDataOptions([]);
          break;
      }
      console.log("数据检测", item, formState.formArray, formState.formGroup);
      // if (props.type === 'dictionaries') {
      //   if (
      //     !formState.formArray['DataProperties'][1][1].options?.find(
      //       e => e.value === formState.formGroup.data.default_data
      //     )
      //   )
      //     formState.formGroup.data.default_data = null;
      // } else {
      //   if (
      //     !formState.formArray['DataProperties'][2][3].options?.find(
      //       e => e.value === formState.formGroup.data.default_data
      //     )
      //   )
      //     formState.formGroup.data.default_data = null;
      // }
      if (!editorList.includes(formState.formGroup.edit.editor)) {
        formState.formGroup.edit.editor = editorList[0];
        onSelectChange(editorList[0], {
          name: "editor"
        } as BasicFormItemDto);
      }
      break;
    case "editor":
      //console.log('editor触发', value, state.cloneInfoData?.edit);
      if (state.cloneInfoData?.edit.editor === value) {
        formState.formGroup.edit = klona(state.cloneInfoData?.edit);
      } else {
        let dto = FieldEditPropertiesDto.create();
        dto.editor = value as DataEditType;
        switch (value) {
          case "TextEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "rows",
                "user_left_alignment_on_editing"
              ])
            };
            break;
          case "MaskEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "user_left_alignment_on_editing",
                "edit_mark"
              ])
            };
            break;
          case "ComboBox":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "user_left_alignment_on_editing",
                "drop_down_list_style",
                "auto_fill",
                "items",
                "items_class_name"
              ])
            };
            break;
          case "CheckComboBox":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "user_left_alignment_on_editing",
                "delimiter",
                "items",
                "items_class_name"
              ])
            };
            break;
          case "ButtonEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "user_left_alignment_on_editing",
                "link",
                "link_class_name"
              ])
            };
            break;
          case "HyperLinkEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "user_left_alignment_on_editing",
                "kind"
              ])
            };
            break;
          case "ChemicalEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing"
              ])
            };
            break;
          case "SpinEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing",
                "display_format",
                "edit_format",
                "increment",
                "large_increment",
                "max_value",
                "min_value",
                "use_ctrl_increment",
                "use_display_format_when_editing"
              ])
            };
            dto.display_format = "#,##.00";
            break;
          case "CalcEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing",
                "display_format",
                "precision",
                "quick_close",
                "scientific_format",
                "use_thousand_separator"
              ])
            };
            dto.display_format = "#,##.00";
            break;
          case "CurrencyEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing",
                "decimal_places",
                "display_format",
                "edit_format",
                "increment",
                "large_increment",
                "max_value",
                "min_value",
                "nullable",
                "null_string",
                "use_ctrl_increment",
                "use_display_format_when_editing"
              ])
            };
            dto.display_format = "#,##.00";
            break;
          case "DateEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing",
                "arrows_for_year",
                "data_buttons",
                "data_on_error",
                "kind",
                "save_time",
                "show_time",
                "week_numbers",
                "years_in_month_list"
              ])
            };
            dto.kind = "ckDate";
            break;
          case "TimeEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "user_left_alignment_on_editing",
                "auto_correct_hours",
                "circular",
                "show_date",
                "time_format",
                "use24_hour_format",
                "use_ctrl_increment",
                "use_time_format_when_unfocused"
              ])
            };
            break;
          case "Memo":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "rows",
                "scroll_bars",
                "want_returns",
                "want_tabs",
                "word_wrap"
              ])
            };
            break;
          case "Mark":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, ["rows", "formats"])
            };
            break;
          case "HTML":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, ["rows"])
            };
            break;
          case "Image":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "rows",
                "max_size",
                "cutter",
                "proportional",
                "show_focus_rect",
                "stretch",
                "file_name",
                "mark_position"
              ])
            };
            break;
          case "Url":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, ["rows", "file_name"])
            };
            break;
          // this.$set(this.info, 'mark_image', null);
        }
        formState.formGroup.edit = klona(toRaw(dto));
        formState.formGroup.edit.formatsList =
          AccountHelper.handleStringArrayData(formState.formGroup.edit.formats);
        formState.formGroup.edit.dataButtonsList =
          AccountHelper.handleStringArrayData(
            formState.formGroup.edit.data_buttons
          );
        console.log("-------------------edit", formState.formGroup.edit);
      }
      break;
    case "link_class_name":
      if (!formState.formGroup.edit.link) return;
      if (state.cloneInfoData?.edit.link_class_name !== value) {
        formState.formGroup.edit.object_name =
          formState.formGroup.edit.link.object_name = null;
      } else {
      }
      handleSpecialFieldProps();
      break;
    case "object_name":
      if (!formState.formGroup.edit.link) return;
      if (sourceData)
        formState.formGroup.edit.link.object_id = sourceData.value;
      formState.formGroup.edit.object_name =
        formState.formGroup.edit.link.object_name = value;
      console.log("object_name触发", formState.formGroup);
      break;
  }
  // if (isSave) debounceSave(formState.formGroup, 100);
}
function translateInfo() {
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.["$00000409"];
  });
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  state.curFieldTreeNode = params;
  if (!formState.formGroup.edit.link) return;
  formState.formGroup.edit.object_name =
    formState.formGroup.edit.link.object_name =
      AccountHelper.createSplitFieldByPoint(params, true);
  debounceSave(formState.formGroup, 100);
}
function onCloseEditor(data: any, backOnly = false) {
  let changeProps: any = {};
  switch (state.curEditor?.name) {
    case "items_class_name":
      state.isShowListContentEditor = false;
      formState.formGroup.edit = data as FieldEditPropertiesDto;
      formState.formGroup.edit.items = toRaw(data.items);
      changeProps["edit"] = {
        items: toRaw(data.items)
      };
      break;
    case "definition":
    case "formula_value":
    case "foot_calculation_formula_value":
      state.isShowFormulaEditor = false;
      if (state.curEditor?.name === "definition") {
        formState.formGroup.data = data as DataPropertiesDto;
        changeProps["data"] = {
          definition: toRaw(data.definition)
        };
      } else if (state.curEditor?.name === "foot_calculation_formula_value") {
        formState.formGroup.view = data as FieldViewPropertiesDto;
        changeProps["view"] = {
          foot_calculation_formula_class_name: toRaw(
            data.foot_calculation_formula_class_name
          ),
          foot_calculation_formula: toRaw(data.foot_calculation_formula)
        };
      } else {
        formState.formGroup.data = data as DataPropertiesDto;
        changeProps["data"] = {
          formula_class_name: toRaw(data.formula_class_name),
          formula: toRaw(data.formula)
        };
      }
      break;
  }
  formState.formGroup.edit.items = toRaw(formState.formGroup.edit.items);
  formState.formGroup.edit.link = toRaw(formState.formGroup.edit.link);
  if (state.curEditor) {
    AccountHelper.controlInputItemStyle(
      "field",
      state.curEditor,
      formState.formGroup,
      data?.[state.curEditor.name],
      state.translateDatas
    );
  }
  if (!backOnly) debounceSave(formState.formGroup, 100, changeProps);
}
function onFormValueChange(data: FieldInfoDto, changeProps: any) {
  if (changeProps) {
    if (
      changeProps.data?.hasOwnProperty("formula_value") &&
      changeProps.data?.formula_value === ""
    ) {
      // 同步清空formula
      Object.assign(changeProps, {
        data: {
          formula_class_name: "None",
          formula: null
        }
      });
      data.data.formula_class_name = "None";
      data.data.formula = null;
    } else if (
      changeProps.view?.hasOwnProperty("foot_calculation_formula_value") &&
      changeProps.view?.foot_calculation_formula_value === ""
    ) {
      // 同步清空formula
      Object.assign(changeProps, {
        view: {
          foot_calculation_formula_class_name: "None",
          foot_calculation_formula: null
        }
      });
      data.view.foot_calculation_formula_class_name = "None";
      data.view.foot_calculation_formula = null;
    } else if (changeProps.data?.hasOwnProperty("attributesList")) {
      const parseString = changeProps.data.attributesList.length
        ? `[${changeProps.data.attributesList.toLocaleString()}]`
        : "[]";
      changeProps.data.attributes = parseString;
    } else if (changeProps.view?.hasOwnProperty("ShowInGridList")) {
      const parseString = changeProps.view.ShowInGridList.length
        ? `[${changeProps.view.ShowInGridList.toLocaleString()}]`
        : "[]";
      changeProps.view.show_in_grid = parseString;
    } else if (changeProps.edit?.hasOwnProperty("formatsList")) {
      const parseString = changeProps.edit.formatsList.length
        ? `[${changeProps.edit.formatsList.toLocaleString()}]`
        : "[]";
      changeProps.edit.formats = parseString;
    } else if (changeProps.edit?.hasOwnProperty("dataButtonsList")) {
      const parseString = changeProps.edit.dataButtonsList.length
        ? `[${changeProps.edit.dataButtonsList.toLocaleString()}]`
        : "[]";
      changeProps.edit.data_buttons = parseString;
    } else if (
      changeProps.base &&
      Object.prototype.hasOwnProperty.call(changeProps.base, "caption")
    ) {
      if (!changeProps.base.languages) changeProps.base.languages = {};
      changeProps.base.languages["$00000804"] = changeProps.base.caption;
    }
  }
  console.log("校验后表单数据", data, changeProps);
  debounceSave(data, 0, changeProps);
}

const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    formValue.edit.items = toRaw(formValue.edit.items);
    formValue.edit.link = toRaw(formValue.edit.link);
    let selectedDatas: BaseInfoDto[] = [];
    if (props.type === "dictionaries") {
      if (!projectInfo.value) return;
      if (props.isBatchSelect) {
        selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
        selectedDatas.forEach((e: any) => {
          if (changeProps) {
            Object.entries(changeProps).forEach(([key, value]) => {
              if (key === "base") {
                // Object.assign(e, value);
                merge(e, value);
              } else {
                // Object.assign(e[key], value);
                merge(e[key], value);
              }
            });
          }
          projectInfo.value.dictionaries[e.parentIndex].fields[e.index] =
            klona(e);
        });
        console.log("批量修改属性后", selectedDatas);
      } else {
        projectInfo.value.dictionaries[props.info.parentIndex].fields[
          props.info.index
        ] = klona(formValue);
      }
      store.setAccountList("set", projectInfo.value);
    } else {
      if (!state.curModule || !state.curModule.module) return;
      if (props.isBatchSelect) {
        selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
        selectedDatas.forEach((e: any) => {
          if (changeProps) {
            Object.entries(changeProps).forEach(([key, value]) => {
              if (key === "base") {
                // Object.assign(e, value);
                merge(e, value);
              } else {
                // Object.assign(e[key], value);
                merge(e[key], value);
              }
            });
          }
          if (e.hasOwnProperty("caIndex") && e.hasOwnProperty("moIndex")) {
            projectInfo.value.catalogs[e.caIndex].modules[e.moIndex].groups[
              e.parentIndex
            ].fields[e.index] = klona(e);
          } else {
            state.curModule!.module!.groups[props.info.parentIndex].fields[
              e.index
            ] = klona(e);
          }
        });
        console.log("批量修改属性后", selectedDatas);
      } else {
        state.curModule.module.groups[props.info.parentIndex].fields[
          props.info.index
        ] = toRaw(formValue);
      }
      console.log("FieldInfo保存当前数据", state.curModule.module);
      if (
        props.isBatchSelect &&
        props.batchSelectDatas[0]?.hasOwnProperty("caIndex")
      ) {
        store.setAccountList("set", projectInfo.value);
      } else {
        console.log(
          "FieldInfo保存当前数据storeCurModule",
          klona(toRaw(state.curModule.module))
        );
        store.storeCurModule(
          {
            module: klona(toRaw(state.curModule.module)),
            catalogIndex: state.curModule.catalogIndex,
            moduleIndex: state.curModule.moduleIndex,
            type: "update",
            accountIndex: store.accountIndex
          },
          true
        );
      }
    }
    console.log("debounceSave---onUpdate触发");
    emits("onUpdate", formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
  stop();
  // 清空所有大对象引用，帮助GC快速回收
  state.curModule = null;
  state.cloneInfoData = null;
  state.curEditor = null;
  state.translateDatas = {};
  formState.formGroup = FieldInfoDto.create();
  formState.formArray = {};
  // 清空所有弹窗打开状态标记，避免卸载后残留弹窗DOM引用
  state.isShowFormulaEditor = false;
  state.isShowListContentEditor = false;
  state.isShowFieldTreeModal = false;
});
</script>
<style scoped lang="less"></style>
