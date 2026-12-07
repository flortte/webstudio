import {
  AccountCheckInfoDto,
  AccountCheckMappedTypeDatas,
  AccountDto,
  AccountSearchInfoDto,
  AccountSearchMappedTypeDatas,
  BaseInfoDto,
  BasicFormItemDto,
  CVItemPropsNewDto,
  CatalogInfoDto,
  CatalogModuleInfoDto,
  ConditionalResponderDto,
  DictionariesInfoDto,
  EditorType,
  FieldInfoDto,
  FieldTreeSelectDto,
  FillInfoDto,
  FillParamsDto,
  GroupInfoDto,
  IfConditionsDto,
  IfElseConfigDto,
  LinkInfoDto,
  ModuleInfoDto,
  QueryInfoDto,
  TreeNodeDto
} from "@/model/account-model";
import { WithNil } from "@/model/basic-model";
import {
  GroupDefaultSystemFields,
  MainTreeDatas,
  ModuleDefaultSystemFields
} from "@/model/const/tree";
import {
  AccountCheckObjType,
  BasicDataType,
  ButtonPropertiesDto,
  FieldDataTypeDto,
  FieldEditPropertiesDto,
  LinkType,
  MajorCategoryType,
  MenuOpType
} from "@/model/properties-model";
import { flattenDeep, isNil } from "lodash-es";
import { klona } from "klona";
import { uuid } from "./uuid";
import {
  SystemTreeChildrenDatas,
  SystemTreeDatas
} from "@/model/const/sys_tree";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { Modal, message } from "ant-design-vue";
import { createVNode, toRaw } from "vue";
import { ExclamationCircleOutlined } from "@ant-design/icons-vue";
import { RouteLocationNormalizedLoaded, useRoute } from "vue-router";
import { ActivatedModuleType, ActivatedRouteType } from "#/menu";
import { useRoutePageStoreWithOut } from "@/store/modules/route";
import {
  ClassificationMapDatas,
  DictionariesFieldInfoFormArray,
  DictionariesInfoDtoFormArray,
  FieldInfoFormArray,
  FillInfoFormArray,
  GroupInfoFormArray,
  LinkInfoFormArray,
  ModuleInfoFormArray,
  QueryInfoFormArray,
  StringifyListMapDatas
} from "@/model/const/form";
import { defaultI18nDatas } from "@/model/const/language";

export class AccountHelper {
  /**
   * 计算两个字符串的中文部分长度是否相等，用于检测存在重复字段
   * @param str1 字符1
   * @param str2 字符2
   * @returns 长度是否相等
   */
  public static countChineseCharacters(
    str1: WithNil<string>,
    str2: WithNil<string>
  ) {
    const chinesePattern = /[\u4e00-\u9fa5]/g;
    const count1 = str1?.length
      ? (str1?.match(chinesePattern) || []).length
      : 0;
    const count2 = str2?.length
      ? (str2?.match(chinesePattern) || []).length
      : 0;
    return count1 === count2;
  }
  /**
   * 计算两个字符串的英文部分长度是否相等，用于检测存在重复字段
   * @param str1 字符1
   * @param str2 字符2
   * @returns 长度是否相等
   */
  public static countEnglishCharacters(
    str1: WithNil<string>,
    str2: WithNil<string>
  ) {
    const enPattern = /[a-zA-Z]+/g;
    const count1 = str1?.length ? (str1?.match(enPattern) || []).length : 0;
    const count2 = str2?.length ? (str2?.match(enPattern) || []).length : 0;
    return count1 === count2;
  }
  /** 判断name格式是否为xxx(1) */
  public static checkNamePattern(str: WithNil<string>) {
    if (!str) return;
    const strictPattern = /\(\d+\)/;
    return strictPattern.test(str);
  }
  public static extractNamePattern(str: WithNil<string>) {
    if (!str) return;
    const match = str.match(/^([^(]+)(\(\d+$)?/);
    return match ? match[1] : null;
  }
  /**
   * 处理重复字段赋值
   * @param list 列表数据
   * @param dto 创建模型数据
   * @param incrementFields 需要自增的字段键值集合
   * @param selfIncreasingFields 简单自增进1，不做特殊处理
   * @returns
   */
  public static handleSameFields(
    type: "copy" | "cut" | "add",
    list: BaseInfoDto[],
    dto: BaseInfoDto,
    incrementFields: string[],
    selfIncreasingFields?: string[],
    callback?: (dto: number, updateDto?: any) => void
  ) {
    let sameNumber = 0;
    let name = this.extractNamePattern(dto.name);
    incrementFields.forEach(f => {
      const df = f.split(".");
      let sameFields = [];
      if (df.length > 1) {
        const value = this.getObjInfo(dto, df);
        const defaultData = value?.split(/\d+/)[0];
        let startIndex = 0;
        list.forEach((e: BaseInfoDto) => {
          if (
            this.getObjInfo(e, df)?.includes(defaultData) &&
            this.countEnglishCharacters(this.getObjInfo(e, df), defaultData)
          ) {
            const tempIndex = this.getObjInfo(e, df)?.slice(defaultData.length)
              ? Number(this.getObjInfo(e, df)?.slice(defaultData.length))
              : 0;
            if (
              ((type === "copy" || type === "add") &&
                !isNil(tempIndex) &&
                tempIndex >= startIndex) ||
              (type === "cut" && this.getObjInfo(e, df) === value)
            ) {
              startIndex = tempIndex;
              sameFields.push(e);
            }
          }
          // return this.getObjInfo(e, df)?.includes(defaultData);
        });
        sameNumber = sameFields.length;
        console.log("嵌套结构查重列表", sameFields, startIndex);
        if (sameFields.length) {
          this.setObjInfo(
            dto,
            df,
            sameFields.length ? defaultData + (startIndex + 1) : defaultData
          );
        }
      } else {
        let startIndex = 0;
        // console.log('查重列表', list);
        list.forEach((e: BaseInfoDto) => {
          if (selfIncreasingFields?.includes(f)) {
            const defaultData = dto[f].split(/\d+/)[0];
            if (
              e[f].includes(defaultData) &&
              this.countEnglishCharacters(e[f], defaultData)
            ) {
              const tempIndex = e[f].slice(defaultData.length)
                ? Number(e[f].slice(defaultData.length))
                : 0;
              if (
                ((type === "copy" || type === "add") &&
                  !isNil(tempIndex) &&
                  Number(tempIndex) >= startIndex) ||
                (type === "cut" && e[f] === dto[f])
              ) {
                startIndex = tempIndex;
                sameFields.push(e);
                dto[f] = defaultData;
              }
            }
          } else {
            const rightStr = this.checkNamePattern(e[f]) && e[f].includes(name);
            if (rightStr) {
              // 存在自增形式(1)
              if (name && this.countChineseCharacters(e[f], name)) {
                const matchStr = e[f].match(/\((\d+)\)/);
                const tempIndex = matchStr ? matchStr[1] : null;
                if (
                  ((type === "copy" || type === "add") &&
                    !isNil(tempIndex) &&
                    Number(tempIndex) >= startIndex) ||
                  (type === "cut" && e[f] === dto[f])
                ) {
                  startIndex = Number(tempIndex);
                  sameFields.push(e);
                  dto[f] = name;
                }
              }
            } else {
              if (
                e[f] === dto[f] &&
                this.countChineseCharacters(e[f], dto[f])
              ) {
                const tempIndex = e[f].slice(dto[f].length)
                  ? Number(e[f].slice(dto[f].length))
                  : 0;
                if (
                  ((type === "copy" || type === "add") &&
                    !isNil(tempIndex) &&
                    tempIndex >= startIndex) ||
                  (type === "cut" && e[f] === dto[f])
                ) {
                  startIndex = Number(tempIndex);
                  sameFields.push(e);
                }
              }
            }
          }
        });
        sameNumber = sameFields.length;
        // console.log('查重起始位', startIndex, dto[f], sameNumber);
        if (selfIncreasingFields?.includes(f)) {
          dto[f] =
            sameFields.length && dto[f] && dto[f].trim() !== ""
              ? `${dto[f]}${startIndex + 1}`
              : dto[f];
        } else {
          dto[f] =
            sameFields.length && dto[f] && dto[f].trim() !== ""
              ? `${dto[f]}(${startIndex + 1})`
              : dto[f];
        }
      }
    });
    if (callback) callback(sameNumber, dto);
    return dto;
  }
  /**
   * 获取嵌套对象数据
   * @param item 源对象
   * @param splitArr 分隔字段属性集合
   * @returns 源数据
   */
  public static getObjInfo(item: BaseInfoDto, splitArr: string[]) {
    let targetData: any = null;
    splitArr.forEach((e, i) => {
      if (i === 0) {
        targetData = item?.[e];
      } else {
        targetData = targetData?.[e];
      }
    });
    return targetData;
  }
  /**
   * 对嵌套对象内字段赋值
   * @param item 源对象
   * @param splitArr 分隔字段属性集合
   * @param value 赋值数据
   */
  public static setObjInfo(
    item: BaseInfoDto,
    splitArr: string[],
    value: string
  ) {
    let restArr = [...splitArr];
    splitArr.some((e, i) => {
      restArr = restArr.filter(a => a !== e);
      if (restArr.length > 0) {
        this.setObjInfo(item?.[e], restArr, value);
      } else {
        item[e] = value;
      }
      return true;
    });
  }
  /**
   * 列表数据内部拖拽结束事件
   * @param event sortableJs 给出的event
   * @param list 源数据
   * @param ulEle 源列表DOM
   * @returns
   */
  public static DragEnd(
    event: any, // Sortable.SortableEvent
    list: any,
    ulEle: any,
    coverIndex = 0
  ) {
    if (event.newIndex === event.oldIndex || !ulEle) return;
    let newIndex = event.newIndex || 0;
    let oldIndex = event.oldIndex || 0;
    let tempSrc = null;
    if (coverIndex > 0 && ulEle.children[0].classList.length < 2) {
      //拖拽的不是实际的tr行元素，是antd表格内的一个隐藏行用于校准列对齐
      tempSrc = ulEle.children[0];
      ulEle.removeChild(tempSrc);
      console.log("暂时移出特殊元素", tempSrc);
    }
    newIndex = (event.newIndex || 0) - coverIndex;
    oldIndex = (event.oldIndex || 0) - coverIndex;
    let $li = ulEle.children[newIndex];
    let $oldLi = ulEle.children[oldIndex];
    // 先删除移动的节点
    ulEle.removeChild($li);
    // 再插入移动的节点到原有节点，还原了移动的操作
    if (newIndex > oldIndex) {
      ulEle.insertBefore($li, $oldLi);
    } else {
      ulEle.insertBefore($li, $oldLi.nextSibling);
    }
    if (tempSrc) {
      ulEle.insertBefore(tempSrc, ulEle.firstChild);
      // console.log('重新插入特殊元素', ulEle);
    }
    const item = list.splice(oldIndex, 1);
    list.splice(newIndex, 0, item[0]);
    console.log("拖拽结束后的list", ulEle, list, oldIndex, newIndex, item);
  }

  /**
   * 防呆处理，对象中缺失字段补全
   * @param obj 待处理对象
   * @param dto 初始数据模型
   */
  public static handleDefectField(obj: any, dto: any) {
    for (let i in dto) {
      if (!obj.hasOwnProperty(i) || isNil(obj[i])) {
        obj[i] = dto[i];
      }
    }
  }

  /** 拖拽模态框监听器 */
  public static dragModalTitleListener() {
    const modalTitleList = document.getElementsByClassName("ant-modal-header");
    const modalContentList =
      document.getElementsByClassName("ant-modal-content");
    const curModalTitle: any = modalTitleList[modalTitleList.length - 1];
    const curModalContent: any = modalContentList[modalContentList.length - 1];
    if (!curModalTitle) return;
    curModalTitle.style.cursor = "move";
    curModalTitle.addEventListener("mousedown", (event: any) => {
      // 计算坐标
      const x = event.pageX - curModalContent.offsetLeft;
      const y = event.pageY - curModalContent.offsetTop;
      // 给页面添加鼠标移动事件
      document.addEventListener("mousemove", boxMove);
      // 鼠标松开后移除页面的鼠标移动事件
      document.addEventListener("mouseup", function () {
        document.removeEventListener("mousemove", boxMove);
      });
      function boxMove(event: any) {
        curModalContent.style.left = event.pageX - x + "px";
        curModalContent.style.top = event.pageY - y + "px";
      }
    });
  }
  /** 模态框全屏 */
  public static fullScreen(
    e: Event,
    isFullscreen: boolean,
    bodyStyle: any,
    isNeedOverflow = true
  ) {
    if (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    if (isFullscreen) {
      const modalContentList =
        document.getElementsByClassName("ant-modal-content");
      const curModalContent: any =
        modalContentList[modalContentList.length - 1];
      curModalContent.style.left = "";
      curModalContent.style.top = "";
      const offsetHeight =
        (document!.querySelector(".ant-modal-header") as any)!.offsetHeight +
        (document!.querySelector(".ant-modal-footer") as any)!.offsetHeight;
      const fullBodyStyle = {
        height: `calc(100vh - ${offsetHeight}px)`,
        overflowY: isNeedOverflow ? "auto" : "initial"
      };
      delete bodyStyle["max-height"];
      Object.assign(bodyStyle, fullBodyStyle);
      return {
        maxWidth: "100vw",
        top: 0,
        paddingBottom: 0
      };
    } else {
      Object.assign(bodyStyle, {
        overflowY: isNeedOverflow ? "auto" : "initial"
      });
      return {};
    }
  }
  public static transferTreeNode(e: BaseInfoDto): TreeNodeDto {
    const dto = TreeNodeDto.create(e.rid, e.name);
    dto.customData = e;
    return dto;
  }
  /**
   * 初始化字段树（包含业务字典、空间、系统表）
   * @param info 账套数据
   * @param callback 回调函数，主要出现在字典遍历和字段集遍历时针对group的数据过滤处理
   * @param showDictionaries 是否显示业务字典
   * @param showSpace 是否显示业务空间
   * @param showSystemTable 是否显示系统表
   * @param allowDataType 限制数据类型
   * @returns 转换后的树
   */
  public static initFieldTreeData(
    info: AccountDto,
    callback: (dto: TreeNodeDto) => TreeNodeDto,
    showDictionaries: boolean = true,
    showSpace: boolean = true,
    showSystemTable: boolean = true,
    allowDataType: string[]
  ) {
    const initData = klona(MainTreeDatas);
    initData.forEach(init => {
      if (init.key === "dictionaries") {
        if (!showDictionaries) {
          init.visible = false;
          init.style = {
            display: "none"
          };
        } else {
          init.children = info.dictionaries.map(e => {
            let dto = this.transferTreeNode(e);
            dto = callback(dto);
            if (dto.customData.filter_fields?.length) {
              dto.visible = true;
            } else {
              dto.visible = false;
              dto.style = {
                display: "none"
              };
            }
            return dto;
          });
        }
      } else if (init.key === "system" && !showSystemTable) {
        init.visible = false;
        init.style = {
          display: "none"
        };
      } else if (init.key === "space") {
        if (showSpace) {
          init.children = info.catalogs.map(e => {
            const dto = this.transferTreeNode(e);
            if (e.modules?.length) {
              dto.children = e.modules.map(mo => {
                const momo = this.transferTreeNode(mo);
                if (mo.groups.length) {
                  momo.children = mo.groups
                    .filter(g => g.is_table)
                    .map(g => {
                      let g1 = this.transferTreeNode(g);
                      g1 = callback(g1);
                      if (g1.customData.filter_fields?.length) {
                        g1.visible = true;
                      } else {
                        g1.visible = false;
                        g1.style = {
                          display: "none"
                        };
                      }
                      return g1;
                    });
                  const mainTFields = flattenDeep(
                    mo.groups
                      .filter(g => !g.is_table)
                      .map(g =>
                        g.fields.filter(f =>
                          allowDataType.length
                            ? allowDataType.includes(f.data?.data_type)
                            : f
                        )
                      )
                  );
                  // console.log('过滤特殊字段数据', allowDataType, momo);
                  if (
                    !momo.children.find(d => d.visible) &&
                    !mainTFields.length
                  ) {
                    momo.visible = false;
                    momo.style = {
                      display: "none"
                    };
                  }
                }
                return momo;
              });
              if (!dto.children.find(d => d.visible)) {
                dto.visible = false;
                dto.style = {
                  display: "none"
                };
              }
            }
            return dto;
          });
        } else {
          init.visible = false;
          init.style = {
            display: "none"
          };
        }
      }
    });
    return initData;
  }
  public static getIsNotTableFieldsList(
    moduleId: string,
    info: WithNil<AccountDto>,
    allowDataType: string[],
    needSysFields = true
  ) {
    let fieldsList: FieldInfoDto[] = [];
    info?.catalogs.forEach(ca => {
      const findModule = ca.modules.find(e => e.rid === moduleId);
      if (findModule) {
        fieldsList = flattenDeep(
          findModule.groups
            .filter(g => !g.is_table)
            .map(g =>
              g.fields.filter(f =>
                allowDataType.length
                  ? allowDataType.includes(f.data.data_type)
                  : f
              )
            )
        );
        const sysFields = ModuleDefaultSystemFields.map(e => {
          const dto = FieldInfoDto.create();
          dto.name = dto.caption = e.key;
          dto.rid = uuid();
          dto.data.data_type = e.field_type as BasicDataType;
          return dto;
        });
        if (!allowDataType?.length && needSysFields) {
          fieldsList = [...sysFields, ...fieldsList];
        }
      }
    });
    return fieldsList;
  }
  /**
   * 字段拼接，结果形如:[xxx.xxx]
   * @param params 包含父子节点数据
   * @param onlyPoint 是否只使用点号拼接
   * @returns 拼接后字符串
   */
  public static createSplitFieldByPoint(
    params: FieldTreeSelectDto,
    onlyPoint: boolean = false
  ) {
    let tempString: string = "";
    if (params.node.parent && params.isTableField) {
      tempString = `[${params.node.parent.node.title}.${params.node.title}.${params.item.name}]`;
    } else if (params.item.hasOwnProperty("groups")) {
      tempString = `[${params.item.name}]`;
    }
    // else if (params.expandedKeys.includes('system')) {
    //   tempString = `[${params.node.key}.${params.item.name}]`;
    // }
    else {
      tempString = `[${params.node.title}.${params.item.name}]`;
    }
    if (onlyPoint) {
      tempString = tempString.slice(1, tempString.length - 1);
    }
    return tempString;
  }
  /**
   * 输入框自动在光标位置插入数据，需要覆写双向绑定数据
   * @param el DOM元素
   * @param text 待插入文本
   */
  public static insertAtCursor(el: any, text: string) {
    if (
      typeof el.selectionStart === "number" &&
      typeof el.selectionEnd === "number"
    ) {
      // 对于支持selectionStart和selectionEnd属性的浏览器
      var startPos = el.selectionStart;
      var endPos = el.selectionEnd;
      if (startPos === 0 && endPos === 0 && el.value) {
        // 说明有值但是没有光标且没有聚焦到文本框里，自动把新值插到最后面
        el.value = el.value + text;
      } else {
        el.value =
          el.value.substring(0, startPos) +
          text +
          el.value.substring(endPos, el.value.length);
      }
      el.selectionStart = el.selectionEnd = startPos + text.length;
    } else {
      // 对于不支持selectionStart和selectionEnd属性的浏览器（IE下）
      el.value = el.value + text;
    }
  }
  /**
   * 处理数组数据，还原成2个一组的二维数组
   * @param array 待处理数组
   * @returns 返回处理好的数组
   */
  public static chunkArray(array: any[]) {
    let result = [];
    for (let i = 0; i < array.length; i += 2) {
      result.push(array.slice(i, i + 2));
    }
    return result;
  }
  /**
   * 通过 name + . 拼接的字符串解析该模块下的节点树和选中源（仅筛选子表）
   * @param field 待解析字符串
   * @param projectInfo 账套数据
   * @returns
   */
  public static findNodeDataByPoint(
    field: string,
    projectInfo: WithNil<AccountDto>,
    needFilter = false
  ): WithNil<TreeNodeDto> {
    if (!field) return;
    const splitArr = field?.split(".");
    let belongModule: any = null;
    let findModuleIndex: WithNil<number> = null;
    let findCatalogIndex: WithNil<number> = null;
    let belongGroup: any = null;
    let belongSys: any = null;
    let createNode: WithNil<TreeNodeDto> = null;
    const sysFields = GroupDefaultSystemFields.map(e => {
      const dto = FieldInfoDto.create();
      dto.name = dto.caption = e.key;
      dto.rid = uuid();
      return dto;
    });
    if (splitArr.length > 2) {
      // 业务空间下的【模块.子表名称.字段名】
      projectInfo?.catalogs.forEach((ca, caIndex) => {
        if (!belongModule) {
          ca.modules.forEach((e, moIndex) => {
            if (e.name === splitArr[0]) {
              belongModule = e;
              findModuleIndex = moIndex;
              findCatalogIndex = caIndex;
            }
          });
        }
      });
      if (belongModule) {
        //确认是否每一项键值都能查到对应的
        createNode = AccountHelper.transferTreeNode(belongModule);
        if (!isNil(findModuleIndex) && !isNil(findCatalogIndex)) {
          createNode.parent = TreeNodeDto.create("space", "业务空间");
          createNode.index = findModuleIndex;
          createNode.parentIndex = findCatalogIndex;
        }
        createNode.children = createNode.customData.groups
          ?.filter((g: GroupInfoDto) => g.is_table)
          .map((e: GroupInfoDto) => {
            const dto = AccountHelper.transferTreeNode(e);
            if (needFilter) {
              dto.customData.filter_fields = [
                ...sysFields,
                ...dto.customData.fields
              ];
            }
            return dto;
          });
        return createNode;
      } else {
        return null;
      }
    } else {
      // 业务字典,只需要查一层，也可能是【模块.非子表字段】
      belongGroup = projectInfo?.dictionaries.find(e => e.name === splitArr[0]);
      belongSys = SystemTreeDatas.children.find(e => e.title === splitArr[0]);
      console.log(belongGroup, belongSys);
      if (belongGroup) {
        createNode = AccountHelper.transferTreeNode(belongGroup);
        createNode.parent = TreeNodeDto.create("dictionaries", "业务字典");
        createNode.index = projectInfo?.dictionaries.findIndex(
          e => e.name === splitArr[0]
        );
        if (needFilter) {
          createNode.customData.filter_fields = [
            ...sysFields,
            ...createNode.customData.fields
          ];
        }
        return createNode;
      } else if (belongSys) {
        createNode = klona(belongSys) as TreeNodeDto;
        createNode.parent = TreeNodeDto.create("system", "系统表");
        createNode.customData = {
          fields: SystemTreeChildrenDatas[createNode.key]
        };
        if (needFilter) {
          createNode.customData.filter_fields = [
            ...createNode.customData.fields
          ];
        }
        return createNode;
      } else {
        projectInfo?.catalogs.forEach((ca, caIndex) => {
          ca.modules.forEach((e, moIndex) => {
            if (e.name === splitArr[0]) {
              belongModule = e;
              findModuleIndex = moIndex;
              findCatalogIndex = caIndex;
            }
          });
        });
        if (belongModule) {
          createNode = AccountHelper.transferTreeNode(belongModule);
          if (!isNil(findModuleIndex) && !isNil(findCatalogIndex)) {
            createNode.parent = TreeNodeDto.create("space", "业务空间");
            createNode.index = belongModule.index = findModuleIndex;
            createNode.parentIndex = belongModule.parentIndex =
              findCatalogIndex;
          }
          console.log("查找到模块数据", belongModule, createNode);
          createNode.children = createNode.customData.groups
            ?.filter((g: GroupInfoDto) => g.is_table)
            .map((e: GroupInfoDto) => {
              const dto = AccountHelper.transferTreeNode(e);
              if (needFilter) {
                dto.customData.filter_fields = [
                  ...sysFields,
                  ...dto.customData.fields
                ];
              }
              return dto;
            });
          return createNode;
        } else {
          return null;
        }
      }
    }
  }
  /**
   * 根据拼接字符和层级获取最后一位的数据源
   * @param field 待解析字符串
   * @param projectInfo 账套数据
   */
  public static findNodeDataByPointLevel(
    field: string,
    projectInfo: WithNil<AccountDto>
  ): WithNil<BaseInfoDto> {
    const splitArr = field.split(".");
    let belongModule: any = null;
    let findModuleIndex: WithNil<number> = null;
    let findCatalogIndex: WithNil<number> = null;
    let findGroupIndex: WithNil<number> = null;
    let belongGroup: any = null;
    let findData: WithNil<BaseInfoDto> = null;
    // 业务空间下的【模块.子表名称.字段名】
    projectInfo?.catalogs.forEach((ca, caIndex) => {
      if (!belongModule) {
        ca.modules.forEach((e, moIndex) => {
          if (e.name === splitArr[0]) {
            belongModule = e;
            findModuleIndex = moIndex;
            findCatalogIndex = caIndex;
          }
        });
      }
    });
    if (splitArr.length > 1) {
      if (splitArr.length > 2) {
        if (belongModule) {
          belongModule.groups.forEach((e: GroupInfoDto, i: number) => {
            if (e.name === splitArr[1]) {
              belongGroup = e;
              findGroupIndex = i;
            }
          });
          belongGroup.fields.forEach((e: FieldInfoDto, fi: number) => {
            if (e.name === splitArr[2]) {
              findData = e;
            }
            if (findData) {
              findData.moIndex = findModuleIndex;
              findData.gIndex = findGroupIndex;
              findData.fIndex = fi;
            }
          });
        }
      } else {
        if (belongModule) {
          belongModule.groups
            .filter((g: GroupInfoDto) => g.is_table)
            .forEach((g: GroupInfoDto, i: number) => {
              if (g.name === splitArr[1]) {
                findData = g;
                findData.moIndex = findModuleIndex;
                findData.gIndex = i;
              }
            });
          if (!findData) {
            belongModule.groups
              .filter((g: GroupInfoDto) => !g.is_table)
              .forEach((g: GroupInfoDto, i: number) => {
                g.fields.forEach((f, fi) => {
                  if (f.name === splitArr[1]) {
                    findData = f;
                  }
                  if (findData) {
                    findData.moIndex = findModuleIndex;
                    findData.gIndex = i;
                    findData.fIndex = fi;
                  }
                });
              });
          }
        }
      }
    } else {
      findData = belongModule;
      if (findData) {
        findData.moIndex = findModuleIndex;
        findData.caIndex = findCatalogIndex;
      }
    }
    return findData;
  }
  public static setFnData(fnString: string, data: any, option: any): any {
    const fn = new Function(
      "data",
      "option",
      `
    return (function recursiveFn(data, option) {
      // console.log('fn计算参数', data, option);
      ${fnString}
    })(data, option);
    `
    );
    if (typeof fn !== "function") {
      return option;
    } else {
      return fn(data, option);
    }
  }
  /**
   * 处理字符串类型的数组数据，转化成string[]
   * @param arrString 待处理数据
   * @returns string[]
   */
  public static handleStringArrayData(arrString: WithNil<string>): string[] {
    if (!isNil(arrString) && typeof arrString === "string") {
      return arrString.replace(/\[|]/g, "").replace(/\s*/g, "").split(",");
    } else {
      return [];
    }
  }
  /**
   * 获取子表下的所有字段列表数据
   * @param info 模块信息数据
   */
  public static getIsTableGroupFieldData(
    info: ModuleInfoDto
  ): FieldDataTypeDto[] {
    const tempData: FieldDataTypeDto[] = [];
    info.groups.forEach(e => {
      if (e.is_table && e.fields?.length) {
        e.fields.forEach(f => {
          tempData.push(
            FieldDataTypeDto.create(
              `${info.name}.${e.name}.${f.name}`,
              f.data.data_type
            )
          );
        });
      }
    });
    return tempData;
  }
  public static getAliasStringsFromSQL(sql: WithNil<string>) {
    if (!sql) return;
    const regex = /as\s+(\w+)/gi;
    let matches = [];
    let match;
    while ((match = regex.exec(sql))) {
      matches.push(match[1]); // 添加别名到matches数组
    }
    return matches;
  }
  /**
   * 在账套中查找特殊字段列表
   * @param info 账套数据
   * @returns 特殊字段列表
   */
  public static findSpecialSplitByPointFields(
    info: WithNil<AccountDto>
  ): string[] {
    if (!info) return [];
    let specialFields: string[] = [];
    info.dictionaries.forEach((e, index) => {
      const mapSys = GroupDefaultSystemFields.map(ms => `${e.name}.${ms.key}`);
      specialFields = [...mapSys, ...specialFields];
      e.fields.forEach((f, fIndex) => {
        const fieldName = `${e.name}.${f.name}`;
        specialFields.push(fieldName);
      });
    });
    for (const [key, value] of Object.entries(SystemTreeChildrenDatas)) {
      const mapSys = value.map((ms: any) => ms.title);
      specialFields = [...specialFields, ...mapSys];
    }
    info.catalogs.forEach((e, caIndex) => {
      if (e.modules?.length) {
        e.modules.forEach((mo, moIndex) => {
          const mapSys = ModuleDefaultSystemFields.map(
            ms => `${mo.name}.${ms.key}`
          );
          specialFields = [...specialFields, ...mapSys];
          if (mo.groups?.length) {
            mo.groups.forEach((g, gIndex) => {
              const mapGSys = GroupDefaultSystemFields.map(
                gs => `${mo.name}.${g.name}.${gs.key}`
              );
              specialFields = [...specialFields, ...mapGSys];
              if (g.fields?.length) {
                g.fields.forEach((f, fIndex) => {
                  let fieldName = "";
                  let tableFieldName = "";
                  if (g.is_table) {
                    fieldName = `${mo.name}.${g.name}.${f.name}`;
                    tableFieldName = f.data
                      ? `${g.db.table_name}.${f.data.field_name}`
                      : "";
                  } else {
                    fieldName = `${mo.name}.${f.name}`;
                    tableFieldName = f.data
                      ? `${mo.table_name}.${f.data.field_name}`
                      : "";
                  }
                  specialFields.push(fieldName);
                });
              }
            });
          }
        });
      }
    });
    // console.log("特殊字段列表", specialFields);
    return specialFields;
  }
  /**
   * sql脚本解析获取字段列表
   * @param sql sql脚本
   * @returns 字段列表
   */
  public static extractSqlData(sql: WithNil<string>) {
    if (!sql) return;
    const regex = /select\s+(.*?)\s+from/gis;
    const match = regex.exec(sql);
    const aliasStrings = this.getAliasStringsFromSQL(sql);
    let res: string[] = [];
    if (match && match[1]) {
      // 去除括号和逗号，并按逗号分割
      const data = match[1]
        .replace(/\(|\)/g, "") // 去除括号
        .split(",") // 分割字段
        .map(part => {
          let finalTemp: WithNil<string> = part;
          const rnSplitArr = finalTemp.split("\r\n");
          if (rnSplitArr.length > 1) {
            let rnTemp = rnSplitArr[rnSplitArr.length - 1].trim();
            if (rnTemp !== "") {
              finalTemp = rnTemp;
            } else {
              finalTemp = rnTemp = rnSplitArr[0];
            }
            //console.log('换行符检测', rnSplitArr, finalTemp);
          }
          const spaceSplitArr = finalTemp.split(" ");
          if (spaceSplitArr.length > 1) {
            finalTemp = spaceSplitArr[spaceSplitArr.length - 1];
            //console.log('空格检测', spaceSplitArr, finalTemp);
          }
          const splitArr = finalTemp.trim().split(".");
          if (splitArr.length > 1) {
            let temp = splitArr[splitArr.length - 1];
            if (temp.startsWith("[") && temp.endsWith("]")) {
              temp = temp.slice(1, temp.length - 1);
            }
            finalTemp = temp;
            //console.log('点号分隔检测', splitArr, finalTemp);
          } else {
            let temp = finalTemp.trim();
            if (temp.startsWith("[") && temp.endsWith("]")) {
              temp = temp.slice(1, temp.length - 1);
            }
            finalTemp = temp;
          }
          return finalTemp;
        }) // 去除前后空格
        .filter(part => part); // 去除空字段
      res = data;
    }
    if (aliasStrings?.length) {
      aliasStrings.forEach(e => {
        if (!res.includes(e)) {
          if (e.startsWith("[") && e.endsWith("]")) {
            res.push(e.slice(1, e.length - 2));
          } else {
            res.push(e);
          }
        }
      });
    }
    // console.log('匹配sql', match, aliasStrings, res);
    return res;
  }
  /**
   * 解析字符数据中包含的特殊拼接字段是否存在
   * @param str 待解析数据
   * @param specialFields 特殊字段列表
   * @returns 排查出的不合法字段列表
   */
  public static extractStrDataVerify(
    str: WithNil<string>,
    specialFields: string[],
    matchSquare = false,
    onlyGetMatch = false
  ): string[] {
    if (!str) return [];
    // /([\u4e00-\u9fa5\da-zA-Z\uffe5_-]+(?:$\d+$)?)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5_-]+(?:$\d+$)?)/gu
    // /([^.[\]]+)(?:$\d+$)?\s*\.\s*([^.[\]]+)(?:$\d+$)?/gu
    const twoStrReg = matchSquare
      ? /$([^.[$]+)(?:$\d+$)?\s*\.\s*([^.[\]]+)(?:$\d+$)?\]/gu
      : /\[(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([\u4e00-\u9fa5A-Za-z0-9_￥$]+(?:\$\d+)?)\s*\.\s*([\u4e00-\u9fa5A-Za-z0-9_￥$]+(?:\$\d+)?)\]/gu;
    // /([\u4e00-\u9fa5\da-zA-Z\uffe5_-]+(?:$\d+$)?)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5_-]+(?:$\d+$)?)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5_-]+(?:$\d+$)?)/gu
    // /([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)/gu
    // 原逻辑 /(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)/gu
    const threeStrReg = matchSquare
      ? /$([^.[$]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)\]/gu
      : /\[([\u4e00-\u9fa5A-Za-z0-9_￥$]+(?:\$\d+)?)\s*\.\s*([\u4e00-\u9fa5A-Za-z0-9_￥$]+(?:\$\d+)?)\s*\.\s*([\u4e00-\u9fa5A-Za-z0-9_￥$]+(?:\$\d+)?)\]/gu;
    // 为了支持匹配第三个点后的字符串部分能包含()这个括号
    // const threeStrReg = matchSquare
    //   ? /\[([^.[$]+(?:$\d+$)?\s*\.\s*[^.[\]]+(?:$\d+$)?\s*\.\s*[^[\]]+(?:$\d+$)?)\]/gu
    //   : /(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([^.[\]]+(?:$\d+$)?\s*\.\s*[^.[\]]+(?:$\d+$)?\s*\([^[\]]+(?:$\d+$)?\))/gu;
    let matchStrList: string[] = [];
    const twoMatch = str.match(twoStrReg);
    const threeMatch = str.match(threeStrReg);
    // 先优化非matchSquare的内容，使这部分提取出来的字段手动去除[]这个
    if (twoMatch?.length) {
      console.log("twoMatch", twoMatch);
      twoMatch.forEach(e => {
        const index = str.indexOf(e);
        let result = str.substring(index + e.length);
        if (matchStrList.indexOf(e) === -1 && !result.startsWith(".")) {
          matchStrList.push(e);
        }
      });
    }
    if (threeMatch?.length) {
      console.log("threeMatch", threeMatch);
      threeMatch.forEach(e => {
        if (matchStrList.indexOf(e) === -1) {
          matchStrList.push(e);
        }
      });
    }
    if (onlyGetMatch) {
      return matchStrList.map(d => {
        if (d.startsWith("[") && d.endsWith("]")) {
          return d.substring(1, d.length - 1);
        } else return d;
      });
    } else {
      const findErr = matchStrList
        .map(d => {
          if (d.startsWith("[") && d.endsWith("]")) {
            return d.substring(1, d.length - 1);
          } else return d;
        })
        .filter(fs => !specialFields.includes(fs));

      if (findErr.length) {
        console.log("校验错误", matchStrList, specialFields, findErr);
        return findErr;
      } else {
        return [];
      }
    }
  }
  /**
   * 账套合法性校验
   * @param info 账套数据
   */
  public static checkAccountVerify(
    info: AccountDto
  ): Record<MajorCategoryType, AccountCheckInfoDto[]> {
    const errInfo: Record<MajorCategoryType, AccountCheckInfoDto[]> = {
      space: [],
      dictionaries: [],
      permission: [],
      language: []
    };
    const warningInfo: Record<MajorCategoryType, AccountCheckInfoDto[]> = {
      space: [],
      dictionaries: [],
      permission: [],
      language: []
    };
    // 用.拼接的模块.字段，模块.字段集.字段，系统表.系统字段，模块.系统字段，字段集.系统字段组成的列表，用于排重
    let specialFields: string[] = [];
    // 用.拼接的模块.字段集
    let shortSpecialFields: string[] = [];
    const moduleNameList: string[] = [];
    const specialTableFields: string[] = [];
    const fillsList: {
      fills: FillInfoDto[];
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
    }[] = [];
    const linksList: {
      links: LinkInfoDto[];
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
    }[] = [];
    const queriesList: {
      queries: QueryInfoDto[];
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
    }[] = [];
    const fieldEditItemsList: {
      field: FieldInfoDto;
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
      fieldName: string;
      index: number;
      parentIndex?: number;
    }[] = [];
    const fieldEditLinkList: {
      field: FieldInfoDto;
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
      fieldName: string;
      index: number;
      parentIndex?: number;
    }[] = [];
    const fieldDataFormulaList: {
      field: FieldInfoDto;
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
      fieldName: string;
      index: number;
      parentIndex?: number;
    }[] = [];
    const moduleIfConditionsList: {
      config: WithNil<ConditionalResponderDto>;
      module: ModuleInfoDto;
      catalog: CatalogInfoDto;
      index: number;
      parentIndex?: number;
    }[] = [];
    const isEmpty = (obj: any) => {
      return obj && Object.keys(obj).length === 0 && obj.constructor === Object;
    };
    // 空值和空字符串校验
    const nullStringCheck = (
      str: string,
      index: number,
      data: any,
      majorType: MajorCategoryType,
      type: AccountCheckObjType,
      splitField: string,
      belongedCatalog?: string,
      parentIndex?: number
    ) => {
      if (isNil(data[str]) || data[str]?.trim() === "") {
        const dto = new AccountCheckInfoDto(
          uuid(),
          type,
          data[str],
          splitField,
          "值为空",
          data,
          index,
          "error",
          belongedCatalog,
          parentIndex
        );
        errInfo[majorType].push(dto);
        return dto;
      } else if (data[str].trim() !== data[str]) {
        console.log("值含有空字符", index);
        const dto = new AccountCheckInfoDto(
          uuid(),
          type,
          data[str],
          splitField,
          "值含有空字符",
          data,
          index,
          "error",
          belongedCatalog,
          parentIndex
        );
        errInfo[majorType].push(dto);
      }
      return null;
    };
    const uniqueCheck = (
      str: string,
      index: number,
      data: any,
      list: any[],
      majorType: MajorCategoryType,
      type: AccountCheckObjType,
      splitField: string,
      belongedCatalog?: string
    ) => {
      if (list.find(e => e[str] === data[str])) {
        const dto = new AccountCheckInfoDto(
          uuid(),
          type,
          data[str],
          splitField,
          "值重复",
          data,
          index,
          "error",
          belongedCatalog
        );
        errInfo[majorType].push(dto);
        return dto;
      }
    };
    const getFullFieldNames = (s: string, checkShortFields = false) => {
      if (!s || typeof s !== "string" || s.trim() === "") return [];
      // 为了测试能否检测出字段带有()
      // const twoStrReg =
      //   /([\u4e00-\u9fa5]+)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5]+)/gu;
      const twoStrReg =
        /(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([^.[\]]+)(?:$\d+$)?\s*\.\s*([^.[\]]+)(?:$\d+$)?/gu;
      // const threeStrReg =
      //   /([\u4e00-\u9fa5a-zA-Z]+)\s*\.\s*([\u4e00-\u9fa5]+)\s*\.\s*([\u4e00-\u9fa5\da-zA-Z\uffe5]+)/gu;
      const threeStrReg =
        /(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)\s*\.\s*([^.[\]]+(?:$\d+$)?)/gu;
      let matchStrList: string[] = [];
      const twoMatch = s.match(twoStrReg);
      const threeMatch = s.match(threeStrReg);
      if (twoMatch?.length) {
        twoMatch.forEach(e => {
          const index = s.indexOf(e);
          let result = s.substring(index + e.length);
          if (matchStrList.indexOf(e) === -1 && !result.startsWith(".")) {
            matchStrList.push(e);
          }
        });
      }
      if (threeMatch?.length) {
        threeMatch.forEach(e => {
          matchStrList = matchStrList.filter(m => !e.includes(m));
          if (matchStrList.indexOf(e) === -1) {
            matchStrList.push(e);
          }
        });
      }
      let findErr = matchStrList.filter(fs => !specialFields.includes(fs));
      if (checkShortFields) {
        findErr = findErr.filter(fs => !shortSpecialFields.includes(fs));
      }
      if (findErr.length) {
        //console.log('校验错误', matchStrList);
        return findErr;
      } else {
        return [];
      }
    };
    const fillsCheck = () => {
      fillsList.forEach(e => {
        e.fills.forEach((fill, fillIndex) => {
          if (
            !fill.properties_class_name ||
            fill.properties_class_name === "None"
          ) {
            warningInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "fill",
                fill.name,
                `${e.module.name}.${fill.name}`,
                "填充属性没有完整定义",
                fill,
                fillIndex,
                "warning",
                e.catalog.name
              )
            );
            return;
          }
          if (!fill.properties.output?.length) {
            warningInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "fill",
                fill.name,
                `${e.module.name}.${fill.name}`,
                "填充属性没有配置输出",
                fill,
                fillIndex,
                "warning",
                e.catalog.name
              )
            );
          }
          let fieldsList = fill.properties.conditions
            ? getFullFieldNames(fill.properties.conditions)
            : [];
          if (fieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "fill",
                fieldsList.toLocaleString(),
                `${e.module.name}.${fill.name}`,
                "填充的条件定义错误",
                fill,
                fillIndex,
                "error",
                e.catalog.name
              )
            );
          }
          fill.properties.output.forEach(data => {
            if (data.dest_field && !specialFields.includes(data.dest_field)) {
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "fill",
                  data.dest_field,
                  `${e.module.name}.${fill.name}`,
                  "填充字段定义错误",
                  fill,
                  fillIndex,
                  "error",
                  e.catalog.name
                )
              );
            }
            if (
              fill.properties_class_name === "Expression" &&
              data.source_field &&
              !specialFields.includes(data.source_field)
            ) {
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "fill",
                  data.source_field,
                  `${e.module.name}.${fill.name}`,
                  "表达式类型下源字段定义错误",
                  fill,
                  fillIndex,
                  "error",
                  e.catalog.name
                )
              );
            }
            if (
              fill.properties_class_name === "SQLScript" &&
              data.source_field &&
              !AccountHelper.extractSqlData(fill.properties.sql)?.includes(
                data.source_field
              )
            ) {
              // console.log(
              //   'SQL脚本类型下源字段定义错误',
              //   AccountHelper.extractSqlData(fill.properties.sql)
              // );
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "fill",
                  data.source_field,
                  `${e.module.name}.${fill.name}`,
                  "SQL脚本类型下源字段定义错误",
                  fill,
                  fillIndex,
                  "error",
                  e.catalog.name
                )
              );
            }
          });
        });
      });
    };
    const linksCheck = () => {
      linksList.forEach(e => {
        e.links.forEach((link, index) => {
          if (
            !link.properties_class_name ||
            link.properties_class_name === "None"
          ) {
            warningInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "link",
                link.name,
                `${e.module.name}.${link.name}`,
                "链接属性没有完整定义",
                link,
                index,
                "warning",
                e.catalog.name
              )
            );
            return;
          }
          if (
            link.properties?.module === "" ||
            (link.properties_class_name === "SQLScript" &&
              link.properties.field_name === "")
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "link",
                link.name,
                `${e.module.name}.${link.name}`,
                "链接属性模块必填，SQL脚本类型下字段必填",
                link,
                index,
                "error",
                e.catalog.name
              )
            );
            return;
          }
          if (
            link.properties?.module &&
            !moduleNameList.includes(link.properties.module)
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "link",
                link.properties.module,
                `${e.module.name}.${link.name}`,
                "链接模块不存在",
                link,
                index,
                "error",
                e.catalog.name
              )
            );
            return;
          }
          const linkFieldsList = link.properties.conditions
            ? getFullFieldNames(link.properties.conditions)
            : [];
          if (linkFieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "link",
                linkFieldsList.toLocaleString(),
                `${e.module.name}.${link.name}`,
                "链接的条件定义错误",
                link,
                index,
                "error",
                e.catalog.name
              )
            );
          }
          if (
            link.properties_class_name === "SQLScript" &&
            link.properties.sql &&
            !AccountHelper.extractSqlData(link.properties.sql)?.includes(
              link.properties.field_name
            )
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "link",
                link.properties.field_name,
                `${e.module.name}.${link.name}`,
                "SQL脚本类型下源字段定义错误",
                link,
                index,
                "error",
                e.catalog.name
              )
            );
          }
        });
      });
    };
    const queriesCheck = () => {
      queriesList.forEach(e => {
        e.queries.forEach((query, index) => {
          if (
            !query.properties_class_name ||
            query.properties_class_name === "None"
          ) {
            warningInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "query",
                query.name,
                `${e.module.name}.${query.name}`,
                "查询属性没有完整定义",
                query,
                index,
                "warning",
                e.catalog.name
              )
            );
            return;
          }
          if (!query.properties.output?.length) {
            warningInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "query",
                query.name,
                `${e.module.name}.${query.name}`,
                "查询属性没有配置字段",
                query,
                index,
                "warning",
                e.catalog.name
              )
            );
          }
          let queryFieldsList = query.properties.conditions
            ? getFullFieldNames(query.properties.conditions)
            : [];
          if (queryFieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "query",
                queryFieldsList.toLocaleString(),
                `${e.module.name}.${query.name}`,
                "查询的条件字段定义错误",
                query,
                index,
                "error",
                e.catalog.name
              )
            );
          }
          query.properties.output.forEach(data => {
            if (
              query.properties_class_name === "Expression" &&
              !specialFields.includes(data.field_name)
            ) {
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "query",
                  data.field_name,
                  `${e.module.name}.${query.name}`,
                  "查询的显示字段不存在",
                  query,
                  index,
                  "error",
                  e.catalog.name
                )
              );
            }
            if (
              query.properties_class_name === "SQLScript" &&
              query.properties.sql &&
              !AccountHelper.extractSqlData(query.properties.sql)?.includes(
                data.field_name
              )
            ) {
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "query",
                  data.field_name,
                  `${e.module.name}.${query.name}`,
                  "查询SQL脚本类型下的字段不存在",
                  query,
                  index,
                  "error",
                  e.catalog.name
                )
              );
            }
          });
        });
      });
    };
    const fieldEditItemsCheck = () => {
      // console.log('fieldEditItemsList', fieldEditItemsList);
      fieldEditItemsList.forEach(e => {
        if (!e.field.edit || !e.field.edit.items) return;
        if (
          !e.field.edit.items_class_name ||
          e.field.edit.items_class_name === "None"
        ) {
          warningInfo["space"].push(
            new AccountCheckInfoDto(
              uuid(),
              "field-items",
              e.field.name,
              e.fieldName,
              "items属性配置没有完整定义",
              e.field,
              e.index,
              "warning",
              e.catalog.name,
              e.parentIndex
            )
          );
          return;
        }
        if (
          e.field.edit.items_class_name === "Strings" &&
          e.field.edit.items.items === ""
        ) {
          errInfo["space"].push(
            new AccountCheckInfoDto(
              uuid(),
              "field-items",
              e.field.name,
              e.fieldName,
              "items属性配置固定类型下文本未填写",
              e.field,
              e.index,
              "error",
              e.catalog.name,
              e.parentIndex
            )
          );
        }
        if (
          ["Expression", "SQLScript"].includes(e.field.edit.items_class_name) &&
          e.field.edit.items.field_name === ""
        ) {
          const msg =
            e.field.edit.items_class_name === "Expression"
              ? "表达式"
              : "SQL脚本";
          errInfo["space"].push(
            new AccountCheckInfoDto(
              uuid(),
              "field-items",
              e.field.name,
              e.fieldName,
              `items属性配置${msg}类型下字段未选择`,
              e.field,
              e.index,
              "error",
              e.catalog.name,
              e.parentIndex
            )
          );
        }
        if (e.field.edit.items_class_name === "Expression") {
          let fieldsList = e.field.edit.items.conditions
            ? getFullFieldNames(e.field.edit.items.conditions)
            : [];
          if (fieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-items",
                fieldsList.toLocaleString(),
                e.fieldName,
                `items属性配置条件语句中${fieldsList.toLocaleString()}不存在`,
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
          }
        } else if (e.field.edit.items_class_name === "SQLScript") {
          if (e.field.edit.items.sql === "") {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-items",
                e.field.name,
                e.fieldName,
                `items属性配置SQL脚本类型下sql未填写`,
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
          } else if (
            e.field.edit.items.field_name &&
            !AccountHelper.extractSqlData(e.field.edit.items.sql)?.includes(
              e.field.edit.items.field_name
            )
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-items",
                e.field.edit.items.field_name,
                e.fieldName,
                `items属性配置SQL脚本类型下sql语句中不存在该字段`,
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
          }
        }
      });
    };
    const fieldEditLinkObjectNameCheck = () => {
      // console.log('fieldEditLinkList', fieldEditLinkList);
      fieldEditLinkList.forEach(e => {
        if (!e.field.edit || !e.field.edit.link_class_name) return;
        if (isNil(e.field.edit.link?.object_name)) {
          errInfo["space"].push(
            new AccountCheckInfoDto(
              uuid(),
              "field-link",
              e.field.name,
              e.fieldName,
              "link链接调用对象未定义",
              e.field,
              e.index,
              "error",
              e.catalog.name,
              e.parentIndex
            )
          );
          return;
        }
        if (!specialFields.includes(e.field.edit.link?.object_name)) {
          errInfo["space"].push(
            new AccountCheckInfoDto(
              uuid(),
              "field-link",
              e.field.link?.object_name,
              e.fieldName,
              "link链接调用对象不存在",
              e.field,
              e.index,
              "error",
              e.catalog.name,
              e.parentIndex
            )
          );
        }
      });
    };
    const fieldDataFormulaCheck = () => {
      // console.log('fieldDataFormulaList', fieldDataFormulaList);
      fieldDataFormulaList.forEach(e => {
        if (
          !e.field.data ||
          isNil(e.field.data.formula) ||
          isNil(e.field.data.formula_class_name) ||
          e.field.data.formula_class_name === "None"
        )
          return;
        if (e.field.data.formula_class_name === "CalcField") {
          if (
            isNil(e.field.data.formula.formula) ||
            e.field.data.formula.formula === ""
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-formula",
                e.field.name,
                e.fieldName,
                "formula公式计算属性未定义",
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
            return;
          }
          let fieldsList = e.field.data.formula.formula
            ? getFullFieldNames(e.field.data.formula.formula)
            : [];
          if (fieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-formula",
                e.field.name,
                e.fieldName,
                `formula公式计算条件中不存在${fieldsList.toLocaleString()}`,
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
          }
        } else if (e.field.data.formula_class_name === "StatisticField") {
          if (
            isNil(e.field.data.formula.conditions) ||
            e.field.data.formula.conditions === ""
          ) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-formula",
                e.field.name,
                e.fieldName,
                "formula公式统计条件未定义",
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
            return;
          }
          let fieldsList = e.field.data.formula.conditions
            ? getFullFieldNames(e.field.data.formula.conditions)
            : [];
          if (fieldsList.length) {
            errInfo["space"].push(
              new AccountCheckInfoDto(
                uuid(),
                "field-formula",
                e.field.name,
                e.fieldName,
                `formula公式统计条件中不存在${fieldsList.toLocaleString()}`,
                e.field,
                e.index,
                "error",
                e.catalog.name,
                e.parentIndex
              )
            );
          }
        }
      });
    };
    /** 模块条件配置 */
    const ifConditionsCheck = () => {
      // console.log("模块条件配置校验", moduleIfConditionsList);
      moduleIfConditionsList.forEach(e => {
        if (e.config?.ifElseList.length) {
          let fieldsList: string[] = [];
          e.config.ifElseList.forEach(ifEle => {
            ifEle.triggerFields?.forEach(triggerField => {
              fieldsList = triggerField
                ? [...fieldsList, ...getFullFieldNames(triggerField)]
                : fieldsList;
            });
            ifEle.ifList.forEach(ifItem => {
              fieldsList = ifItem.dataField
                ? [...fieldsList, ...getFullFieldNames(ifItem.dataField)]
                : fieldsList;
              fieldsList = ifItem.dataValue
                ? [...fieldsList, ...getFullFieldNames(ifItem.dataValue)]
                : fieldsList;
            });
            ifEle.matchedList.forEach(matchItem => {
              fieldsList = matchItem.controlData
                ? [
                    ...fieldsList,
                    ...getFullFieldNames(matchItem.controlData, true)
                  ]
                : fieldsList;
              fieldsList = matchItem.changeData
                ? [...fieldsList, ...getFullFieldNames(matchItem.changeData)]
                : fieldsList;
            });
            ifEle.unmatchedList.forEach(unmatchItem => {
              fieldsList = unmatchItem.controlData
                ? [
                    ...fieldsList,
                    ...getFullFieldNames(unmatchItem.controlData, true)
                  ]
                : fieldsList;
              fieldsList = unmatchItem.changeData
                ? [...fieldsList, ...getFullFieldNames(unmatchItem.changeData)]
                : fieldsList;
            });
          });
          fieldsList = [...new Set(fieldsList)];
          // console.log("模块条件配置校验2", fieldsList);
          if (fieldsList.length) {
            fieldsList.forEach(ddd => {
              errInfo["space"].push(
                new AccountCheckInfoDto(
                  uuid(),
                  "module",
                  ddd,
                  `${e.module.name}`,
                  "模块条件配置有不存在的字段",
                  e.module,
                  e.index,
                  "error",
                  e.catalog.name,
                  e.parentIndex
                )
              );
            });
          }
        }
      });
    };
    info.dictionaries.forEach((e, index) => {
      nullStringCheck(
        "name",
        index,
        e,
        "dictionaries",
        "dictionaries",
        `业务字典`
      );
      nullStringCheck(
        "table_name",
        index,
        e,
        "dictionaries",
        "dictionaries",
        `业务字典`
      );
      const copyArr = klona(info.dictionaries).filter(d => d.rid !== e.rid);
      uniqueCheck(
        "name",
        index,
        e,
        copyArr,
        "dictionaries",
        "dictionaries",
        `业务字典`
      );
      uniqueCheck(
        "table_name",
        index,
        e,
        copyArr,
        "dictionaries",
        "dictionaries",
        `业务字典`
      );
      e.fields.forEach((f, fIndex) => {
        const copyFArr = klona(e.fields).filter(d => d.rid !== f.rid);
        uniqueCheck(
          "name",
          index,
          f,
          copyFArr,
          "dictionaries",
          "dictionaries-field",
          `业务字典字段`
        );
        const fieldName = `${e.name}.${f.name}`;
        if (specialFields.indexOf(fieldName) !== -1) {
          const dto = new AccountCheckInfoDto(
            uuid(),
            "dictionaries-field",
            f.name,
            fieldName,
            "值重复",
            f,
            fIndex,
            "error",
            e.name
          );
          errInfo["dictionaries"].push(dto);
        } else {
          specialFields.push(fieldName);
        }
      });
    });
    for (const [key, value] of Object.entries(SystemTreeChildrenDatas)) {
      const mapSys = value.map((ms: any) => `${key}.${ms.name}`);
      specialFields = [...specialFields, ...mapSys];
    }
    info.catalogs.forEach((e, caIndex) => {
      nullStringCheck("name", caIndex, e, "space", "catalog", `文件夹`, e.name);
      if (!e.modules?.length) {
        const dto = new AccountCheckInfoDto(
          uuid(),
          "catalog",
          e.name,
          "文件夹",
          "子元素为空",
          e,
          caIndex,
          "warning",
          e.name
        );
        warningInfo["space"].push(dto);
      }
      e.modules.forEach((mo, moIndex) => {
        moduleNameList.push(mo.name);
        const mapSys = ModuleDefaultSystemFields.map(
          ms => `${mo.name}.${ms.key}`
        );
        specialFields = [...specialFields, ...mapSys];
        const copyArr = klona(e.modules).filter(d => d.rid !== mo.rid);
        nullStringCheck(
          "name",
          moIndex,
          mo,
          "space",
          "module",
          mo.name,
          e.name
        );
        nullStringCheck(
          "table_name",
          moIndex,
          mo,
          "space",
          "module",
          mo.name,
          e.name
        );
        uniqueCheck(
          "name",
          moIndex,
          mo,
          copyArr,
          "space",
          "module",
          mo.name,
          e.name
        );
        if (!mo.groups?.length) {
          const dto = new AccountCheckInfoDto(
            uuid(),
            "module",
            mo.name,
            "模块",
            "子元素为空",
            mo,
            moIndex,
            "warning",
            e.name
          );
          warningInfo["space"].push(dto);
        }
        if (!isEmpty(mo.advanced?.conditions_config?.config)) {
          if (mo.advanced.conditions_config.config?.ifElseList.length) {
            moduleIfConditionsList.push({
              config: mo.advanced.conditions_config.config,
              module: mo,
              catalog: e,
              index: moIndex,
              parentIndex: caIndex
            });
          }
        }
        fillsList.push({
          fills: mo.Fills,
          module: mo,
          catalog: e
        });
        linksList.push({
          links: mo.Links,
          module: mo,
          catalog: e
        });
        queriesList.push({
          queries: mo.Queries,
          module: mo,
          catalog: e
        });
        mo.groups.forEach((g, gIndex) => {
          const mapGSys = GroupDefaultSystemFields.map(
            gs => `${mo.name}.${g.name}.${gs.key}`
          );
          specialFields = [...specialFields, ...mapGSys];
          shortSpecialFields = [...shortSpecialFields, `${mo.name}.${g.name}`];
          nullStringCheck(
            "name",
            gIndex,
            g,
            "space",
            "group",
            `${e.name}.${mo.name}.${g.name}`,
            e.name
          );
          if (g.is_table) {
            nullStringCheck(
              "table_name",
              gIndex,
              g.db,
              "space",
              "group",
              `${e.name}.${mo.name}.${g.name}`,
              e.name
            );
          }
          if (!g.fields?.length) {
            const dto = new AccountCheckInfoDto(
              uuid(),
              "group",
              g.name,
              "字段集",
              "子元素为空",
              g,
              gIndex,
              "warning",
              e.name
            );
            warningInfo["space"].push(dto);
          }
          g.fields.forEach((f, fIndex) => {
            nullStringCheck(
              "name",
              fIndex,
              f,
              "space",
              "field",
              `${mo.name}.${g.name}.${f.name}`,
              e.name,
              gIndex
            );
            nullStringCheck(
              "field_name",
              fIndex,
              f.data,
              "space",
              "field",
              `${mo.name}.${g.name}.${f.name}`,
              e.name,
              gIndex
            );
            let fieldName = "";
            let tableFieldName = "";
            if (g.is_table) {
              fieldName = `${mo.name}.${g.name}.${f.name}`;
              tableFieldName = `${g.db.table_name}.${f.data.field_name}`;
            } else {
              fieldName = `${mo.name}.${f.name}`;
              tableFieldName = `${mo.table_name}.${f.data.field_name}`;
            }
            if (specialFields.indexOf(fieldName) !== -1) {
              const dto = new AccountCheckInfoDto(
                uuid(),
                "field",
                f.name,
                fieldName,
                "值重复",
                f,
                fIndex,
                "error",
                e.name,
                gIndex
              );
              errInfo["space"].push(dto);
            } else {
              specialFields.push(fieldName);
            }
            if (specialTableFields.indexOf(tableFieldName) !== -1) {
              const dto = new AccountCheckInfoDto(
                uuid(),
                "field",
                tableFieldName,
                fieldName,
                "字段名重复",
                f,
                fIndex,
                "error",
                e.name,
                gIndex
              );
              errInfo["space"].push(dto);
            } else {
              specialTableFields.push(fieldName);
            }
            if (["ComboBox", "CheckComboBox"].indexOf(f.edit.editor) !== -1) {
              fieldEditItemsList.push({
                field: f,
                module: mo,
                catalog: e,
                fieldName: fieldName,
                index: fIndex,
                parentIndex: gIndex
              });
            }
            if (
              f.edit.editor === "ButtonEdit" &&
              f.edit.link_class_name &&
              ["Module", "Dictionary"].indexOf(f.edit.link_class_name) !== -1
            ) {
              fieldEditLinkList.push({
                field: f,
                module: mo,
                catalog: e,
                fieldName: fieldName,
                index: fIndex,
                parentIndex: gIndex
              });
            }
            if (
              ["dtMemo", "dtImage", "dtUrl"].indexOf(f.data.data_type) === -1 &&
              f.data.type === "Physical"
            ) {
              fieldDataFormulaList.push({
                field: f,
                module: mo,
                catalog: e,
                fieldName: fieldName,
                index: fIndex,
                parentIndex: gIndex
              });
            }
          });
        });
      });
    });
    fillsCheck();
    linksCheck();
    queriesCheck();
    fieldEditItemsCheck();
    fieldEditLinkObjectNameCheck();
    fieldDataFormulaCheck();
    ifConditionsCheck();
    info.permissions.forEach((e, index) => {
      const copyArr = klona(info.permissions).filter(d => d.rid !== e.rid);
      nullStringCheck("name", index, e, "permission", "permission", `权限`);
      uniqueCheck("name", index, e, copyArr, "permission", "permission", "");
    });
    info.language_resources.forEach((e, index) => {
      const copyArr = klona(info.language_resources).filter(
        d => d.rid !== e.rid
      );
      nullStringCheck("name", index, e, "language", "language", `语言资源`);
      uniqueCheck("name", index, e, copyArr, "language", "language", "");
    });
    for (const [key, value] of Object.entries(warningInfo)) {
      if (value.length) {
        errInfo[key as MajorCategoryType] = [
          ...errInfo[key as MajorCategoryType],
          ...value
        ];
      }
    }
    return errInfo;
  }
  /**
   * 账套全局搜索结果列表展示
   * @param info 账套数据
   */
  public static accountSearch(
    info: AccountDto,
    searchValue: string,
    searchInfo: any
  ): AccountSearchInfoDto[] {
    let resultInfo: AccountSearchInfoDto[] = [];
    // 是否通过分词截取特殊属性内容
    let isPropsMatch = searchValue.split(":").length > 1;
    let propsContent: string[] = searchValue.split(":");
    // 检测区分大小写
    const calcCaseSensitive = (value: string, searchValue: string) => {
      if (
        searchInfo &&
        searchInfo.caseSensitive &&
        /^[a-zA-Z]+$/.test(value) &&
        /^[a-zA-Z]+$/.test(searchValue)
      ) {
        return value
          .toLocaleLowerCase()
          ?.includes(searchValue?.toLocaleLowerCase());
      } else {
        return true;
      }
    };
    // 检测全字匹配
    const calcFullCharacterMatching = (value: string, searchValue: string) => {
      if (searchInfo && searchInfo.fullCharacterMatching) {
        return value === searchValue;
      } else {
        if (!searchInfo.caseSensitive) {
          return value
            ?.toLocaleLowerCase()
            ?.includes(searchValue?.toLocaleLowerCase());
        } else {
          return value?.includes(searchValue);
        }
      }
    };
    function checkObjProps(
      obj: any,
      mainInfo: BaseInfoDto,
      type: AccountCheckObjType,
      path: string,
      index: number,
      parentIndex?: number,
      moIndex?: number,
      caIndex?: number
    ) {
      for (const [key, value] of Object.entries(obj)) {
        if (
          isPropsMatch &&
          typeof value === "string" &&
          EditorType[propsContent[1]] === value
        ) {
          let formulaResult =
            propsContent[0].toLocaleLowerCase() === "formula" &&
            key === "formula_class_name";
          let itemsResult =
            propsContent[0].toLocaleLowerCase() === "items" &&
            key === "items_class_name";
          let propertiesResult =
            propsContent[0].toLocaleLowerCase() === "properties" &&
            key === "properties_class_name";
          let snapshotResult =
            propsContent[0].toLocaleLowerCase() === "snapshot" &&
            key === "snapshot_class_name";
          let thumbnailsResult =
            propsContent[0].toLocaleLowerCase() === "thumbnails" &&
            key === "thumbnails_class_name";
          let fillResult =
            propsContent[0].toLocaleLowerCase() === "fill" &&
            type === "fill" &&
            key === "properties_class_name";
          let linkResult =
            propsContent[0].toLocaleLowerCase() === "link" &&
            type === "link" &&
            key === "properties_class_name";
          let queryResult =
            propsContent[0].toLocaleLowerCase() === "query" &&
            type === "query" &&
            key === "properties_class_name";
          if (
            formulaResult ||
            itemsResult ||
            propertiesResult ||
            snapshotResult ||
            thumbnailsResult ||
            fillResult ||
            linkResult ||
            queryResult
          ) {
            console.log(`所有包含特殊属性内容的项：${key}: ${value}`);
            const dto = new AccountSearchInfoDto(
              type,
              mainInfo.name,
              path,
              mainInfo,
              index,
              parentIndex,
              moIndex,
              caIndex
            );
            resultInfo.push(dto);
          }
        } else {
          if (
            typeof value === "string" &&
            calcCaseSensitive(value, searchValue) &&
            calcFullCharacterMatching(value, searchValue) &&
            !resultInfo.find(
              e =>
                e.name === mainInfo?.name && e.path === path && e.type === type
            )
          ) {
            const dto = new AccountSearchInfoDto(
              type,
              mainInfo.name,
              path,
              mainInfo,
              index,
              parentIndex,
              moIndex,
              caIndex
            );
            resultInfo.push(dto);
          } else if (
            Object.prototype.toString.call(value) === "[object Object]"
          ) {
            checkObjProps(
              value,
              mainInfo,
              type,
              path,
              index,
              parentIndex,
              moIndex,
              caIndex
            );
          } else if (Array.isArray(value)) {
            console.warn(`对象中包含数组：${key}: ${value}`);
            // value.forEach((e, i) => {
            //   if(Object.prototype.toString.call(e) === '[object Object]') {
            //     checkObjProps(e, arrayType[key] || type, path, i, arrayType, index);
            //   }
            // })
          }
        }
      }
    }
    info.dictionaries.forEach((e, i) => {
      checkObjProps(e, e, "dictionaries", "业务字典", i);
      // if (e.name.includes(searchValue)) {
      //   const dto = new AccountSearchInfoDto(
      //     'dictionaries',
      //     e.name,
      //     '业务字典',
      //     e,
      //     i
      //   );
      //   resultInfo.push(dto);
      // }
      e.fields.forEach((f, fIndex) => {
        checkObjProps(
          f,
          f,
          "dictionaries-field",
          `${e.name}.${f.name}`,
          fIndex,
          i
        );
        // checkObjProps(f.data, 'dictionaries-field', `${e.name}.${f.name}`, fIndex, i);
        // if (
        //   f.name.includes(searchValue) ||
        //   f.data.field_name.includes(searchValue)
        // ) {
        //   const dto = new AccountSearchInfoDto(
        //     'dictionaries-field',
        //     f.name,
        //     `${e.name}.${f.name}`,
        //     f,
        //     fIndex,
        //     i
        //   );
        //   resultInfo.push(dto);
        // }
      });
    });
    info.catalogs.forEach((ca, caIndex) => {
      checkObjProps(ca, ca, "catalog", "文件夹", caIndex);
      // if (ca.name.includes(searchValue)) {
      //   const dto = new AccountSearchInfoDto(
      //     'catalog',
      //     ca.name,
      //     '文件夹',
      //     ca,
      //     caIndex
      //   );
      //   resultInfo.push(dto);
      // }
      ca.modules.forEach((mo, moIndex) => {
        checkObjProps(mo, mo, "module", `${mo.name}`, moIndex, caIndex);
        // if (mo.name.includes(searchValue)) {
        //   const dto = new AccountSearchInfoDto(
        //     'module',
        //     mo.name,
        //     `${mo.name}`,
        //     mo,
        //     moIndex,
        //     caIndex
        //   );
        //   resultInfo.push(dto);
        // }
        mo.groups.forEach((g, gIndex) => {
          checkObjProps(
            g,
            g,
            "group",
            `${mo.name}.${g.name}`,
            gIndex,
            moIndex,
            moIndex,
            caIndex
          );
          // if (g.name.includes(searchValue)) {
          //   const dto = new AccountSearchInfoDto(
          //     'group',
          //     g.name,
          //     `${mo.name}.${g.name}`,
          //     g,
          //     gIndex,
          //     moIndex
          //   );
          //   resultInfo.push(dto);
          // }
          g.fields.forEach((f, fIndex) => {
            let specialField = "";
            if (g.is_table) {
              specialField = `${mo.name}.${g.name}.${f.name}`;
            } else {
              specialField = `${mo.name}.${f.name}`;
            }
            checkObjProps(
              f,
              f,
              "field",
              specialField,
              fIndex,
              gIndex,
              moIndex,
              caIndex
            );
            // if (
            //   f.name.includes(searchValue) ||
            //   f.data.field_name.includes(searchValue)
            // ) {
            //   const dto = new AccountSearchInfoDto(
            //     'field',
            //     f.name,
            //     specialField,
            //     f,
            //     fIndex,
            //     gIndex
            //   );
            //   resultInfo.push(dto);
            // }
          });
        });
        mo.Fills.forEach((fill, fillIndex) => {
          checkObjProps(
            fill,
            fill,
            "fill",
            `${mo.name}.${fill.name}`,
            fillIndex,
            moIndex,
            moIndex,
            caIndex
          );
          checkObjProps(
            fill.properties,
            fill,
            "fill",
            `${mo.name}.${fill.name}`,
            fillIndex,
            moIndex,
            moIndex,
            caIndex
          );
          fill.properties.output?.forEach((out, outIndex) => {
            checkObjProps(
              out,
              fill,
              "fill",
              `${mo.name}.${fill.name}`,
              fillIndex,
              moIndex,
              moIndex,
              caIndex
            );
          });
          // if (fill.name.includes(searchValue)) {
          //   const dto = new AccountSearchInfoDto(
          //     'fill',
          //     fill.name,
          //     `${mo.name}.${fill.name}`,
          //     fill,
          //     fillIndex,
          //     moIndex
          //   );
          //   resultInfo.push(dto);
          // }
        });
        mo.Links.forEach((link, linkIndex) => {
          checkObjProps(
            link,
            link,
            "link",
            `${mo.name}.${link.name}`,
            linkIndex,
            moIndex,
            moIndex,
            caIndex
          );
          checkObjProps(
            link.properties,
            link,
            "link",
            `${mo.name}.${link.name}`,
            linkIndex,
            moIndex,
            moIndex,
            caIndex
          );
          // if (link.name.includes(searchValue)) {
          //   const dto = new AccountSearchInfoDto(
          //     'link',
          //     link.name,
          //     `${mo.name}.${link.name}`,
          //     link,
          //     linkIndex,
          //     moIndex
          //   );
          //   resultInfo.push(dto);
          // }
        });
        mo.Queries.forEach((query, queryIndex) => {
          checkObjProps(
            query,
            query,
            "query",
            `${mo.name}.${query.name}`,
            queryIndex,
            moIndex,
            moIndex,
            caIndex
          );
          checkObjProps(
            query.properties,
            query,
            "query",
            `${mo.name}.${query.name}`,
            queryIndex,
            moIndex,
            moIndex,
            caIndex
          );
          query.properties.output?.forEach((out, outIndex) => {
            checkObjProps(
              out,
              query,
              "query",
              `${mo.name}.${query.name}`,
              queryIndex,
              moIndex,
              moIndex,
              caIndex
            );
          });
          // if (query.name.includes(searchValue)) {
          //   const dto = new AccountSearchInfoDto(
          //     'query',
          //     query.name,
          //     `${mo.name}.${query.name}`,
          //     query,
          //     queryIndex,
          //     moIndex
          //   );
          //   resultInfo.push(dto);
          // }
        });
      });
    });
    info.permissions.forEach((e, index) => {
      checkObjProps(e, e, "permission", "权限", index);
      // if (e.name.includes(searchValue)) {
      //   const dto = new AccountSearchInfoDto(
      //     'permission',
      //     e.name,
      //     '权限',
      //     e,
      //     index
      //   );
      //   resultInfo.push(dto);
      // }
    });
    info.language_resources.forEach((e, index) => {
      checkObjProps(e, e, "language", "语言资源", index);
      // if (e.name.includes(searchValue)) {
      //   const dto = new AccountSearchInfoDto(
      //     'language',
      //     e.name,
      //     '语言资源',
      //     e,
      //     index
      //   );
      //   resultInfo.push(dto);
      // }
    });
    return resultInfo;
  }
  /**
   * 处理模块、字段、字段集的复制剪切粘贴删除
   * @param type 当前进行操作的类型
   * @param props 外部传入的操作对象数据（数据、对象类型、对象索引、父级索引、父级类型、附加数据：上层二级索引）
   * @param callback 回调函数，通知外部操作完成
   */
  public static handleItemCVNew(
    type: string,
    props: CVItemPropsNewDto,
    route: RouteLocationNormalizedLoaded,
    callback: (params?: any) => void
  ) {
    const store = useAccountListStoreWithOut();
    const curModule = klona(store.curModule);
    const projectInfo = klona(store.accountList[store.accountIndex]);
    if (!projectInfo) return;
    let opType = store.copyData?.opType;
    let displayType = AccountSearchMappedTypeDatas[props.menuType];
    let inputParams = {} as CVItemPropsNewDto;
    let menuTypeText: string[] = [];
    let opText: string = "";
    // 用于针对对象根据不同类型取值
    let mappedDatas: any = {};
    let mainTableFields: FieldInfoDto[] = [];
    // 待粘贴区域数据
    let pasteAreaData: any = null;
    let checkedDatas = klona(
      store.copyData?.checkedDatas?.length ? store.copyData?.checkedDatas : []
    );
    const correctText = (data: BaseInfoDto) => {
      const regex = /\(\d+\)/; // \(\) 匹配括号，\d+ 匹配一个或多个数字
      const match = data.caption.match(/\((\d+)\)/);
      const num = match ? parseInt(match[1], 10) : null;
      if (!isNil(num) && data.languages) {
        for (const [key, value] of Object.entries(data.languages)) {
          data.languages[key] = regex.test(value)
            ? value.replace(/\((\d+)\)/, `(${num})`)
            : `${value}(${num})`;
        }
      }
    };
    switch (type) {
      case "copy":
      case "cut":
        opText = type === "copy" ? "复制" : "剪切";
        const handleCV = () => {
          Object.assign(inputParams, props);
          menuTypeText = inputParams.checkedDatas.map(
            e => "【" + e.name + "】"
          );
          message.success(
            menuTypeText.toLocaleString() +
              displayType +
              (!inputParams.checkedDatas.length ? "取消" : "") +
              opText +
              "成功！"
          );
        };
        handleCV();
        store.setCopy(toRaw(inputParams));
        callback(checkedDatas);
        break;
      case "paste":
        if (!store.copyData?.checkedDatas?.length) return;
        opText = opType === "copy" ? "复制" : "剪切";
        menuTypeText = checkedDatas.map(e => "【" + e.name + "】");
        switch (props.menuType) {
          case "catalog":
            if (opType === "cut") {
              projectInfo.catalogs = projectInfo.catalogs.filter(
                e => !checkedDatas.find(f => f.rid === e.rid)
              );
              projectInfo.catalogs.push(...(checkedDatas as any));
            } else {
              checkedDatas.forEach(data => {
                data.inherit_from_parent = false;
                data.rid = uuid();
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  projectInfo.catalogs,
                  data,
                  ["name", "caption"],
                  [],
                  (number: number, data: any) => {
                    correctText(data);
                    console.log("更新后的项", data);
                    if (data && store.copyData?.opType === "copy") {
                      projectInfo.catalogs.push(data);
                    }
                  }
                );
                data.modules.forEach((e: ModuleInfoDto) => {
                  e.inherit_from_parent = false;
                  e.rid = uuid();
                  AccountHelper.handleSameFields(
                    store.copyData?.opType,
                    data.modules,
                    e,
                    ["name", "caption", "table_name"],
                    ["table_name"]
                  );
                  correctText(e);
                  e.groups.forEach((g: GroupInfoDto) => {
                    g.inherit_from_parent = false;
                    g.rid = uuid();
                    g.fields.forEach((f: FieldInfoDto) => {
                      f.inherit_from_parent = false;
                      f.rid = uuid();
                    });
                  });
                });
              });
              // projectInfo.catalogs.splice(
              //   props.menuIndex + 1,
              //   0,
              //   data as CatalogInfoDto
              // );
              if (store.copyData.opType === "cut")
                projectInfo.catalogs.push(...(checkedDatas as any));
            }
            callback(checkedDatas);
            store.setAccountList("set", projectInfo);
            break;
          case "module":
            if (opType === "cut") {
              // if (props.menuIndex === store.copyData.menuIndex) {
              //   message.warning('请勿在已剪切菜单上进行粘贴动作！');
              //   return;
              // }
              const groupByMap = new Map();
              checkedDatas.forEach(e => {
                if (!isNil(e.index) && !isNil(e.parentIndex)) {
                  const arr =
                    groupByMap.get(e.parentIndex + ":" + e.index) || [];
                  arr.push(e);
                  groupByMap.set(e.parentIndex + ":" + e.index, arr);
                }
              });
              for (const [key, value] of groupByMap) {
                console.log(`${key}`, value);
                const splitArr = key.split(":").map(e => Number(e));
                projectInfo.catalogs[splitArr[0]].modules =
                  projectInfo.catalogs[splitArr[0]].modules.filter(
                    e => !value.find(f => e.rid === f.rid)
                  );
                console.log(
                  `过滤后${key}`,
                  projectInfo.catalogs[splitArr[0]].modules
                );
              }
            }
            const moduleList = flattenDeep(
              projectInfo.catalogs.map(e => e.modules.map(mo => mo))
            );
            if (!isNil(props.extraData)) {
              let sameNumber = 0;
              function replaceText(
                str: string,
                target: string,
                replacement: string
              ) {
                // 先检查是否包含，不包含则直接返回原串，避免正则引擎启动
                if (!str.includes(target)) return str;
                // 对 target 进行正则转义，防止括号等字符被当作正则元字符
                const escapedTarget = target.replace(
                  /[.*+?^${}()|[\]\\]/g,
                  "\\$&"
                );
                const regex = new RegExp(
                  `(?<!\\.)${escapedTarget}(?=\\.)|'${escapedTarget}'`,
                  "g"
                );
                return str.replace(regex, match => {
                  if (match.startsWith("'")) {
                    return `'${replacement}'`;
                  } else {
                    return `${replacement}`;
                  }
                });
              }
              checkedDatas.forEach(e => {
                e.inherit_from_parent = false;
                e.rid = uuid();
                const oldName = e.name;
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  moduleList,
                  e,
                  ["name", "caption", "table_name"],
                  ["table_name"],
                  (number: number, data: any) => {
                    sameNumber = number;
                    correctText(e);
                    console.log("更新后的项", data);
                    if (data) {
                      moduleList.push(data);
                    }
                  }
                );
                console.log("重复次数", oldName, e.name, sameNumber);
                e.groups.forEach((g: GroupInfoDto) => {
                  g.inherit_from_parent = false;
                  g.rid = uuid();
                  if (opType !== "cut" && g.is_table) {
                    g.db.table_name = `${this.extractNamePattern(
                      g.db.table_name
                    )}${sameNumber + 1}`;
                  }
                  g.fields.forEach((f: FieldInfoDto) => {
                    f.inherit_from_parent = false;
                    f.rid = uuid();
                  });
                });
                e.Fills?.forEach((fill: FillInfoDto) => {
                  if (fill.properties_class_name === "None") return;
                  fill.properties.output.forEach(data => {
                    if (oldName && data.dest_field && oldName !== e.name) {
                      data.dest_field = replaceText(
                        data.dest_field,
                        oldName,
                        e.name
                      );
                    }
                  });
                  if (fill.properties.conditions)
                    fill.properties.conditions = replaceText(
                      fill.properties.conditions,
                      oldName,
                      e.name
                    );

                  if (fill.properties.sql)
                    fill.properties.sql = replaceText(
                      fill.properties.sql,
                      oldName,
                      e.name
                    );
                });
                e.Queries?.forEach(item => {
                  if (item.properties_class_name === "None") return;
                  if (item.properties.data_link.module)
                    item.properties.data_link.module = replaceText(
                      item.properties.data_link.module,
                      oldName,
                      e.name
                    );
                  if (item.properties_class_name === "Expression") {
                    item.properties.output.forEach(data => {
                      if (data.field_name) {
                        data.field_name = replaceText(
                          data.field_name,
                          oldName,
                          e.name
                        );
                      }
                      if (data.join_conditions)
                        data.join_conditions = replaceText(
                          data.join_conditions,
                          oldName,
                          e.name
                        );
                    });
                    if (item.properties.conditions)
                      item.properties.conditions = replaceText(
                        item.properties.conditions,
                        oldName,
                        e.name
                      );
                  } else {
                    if (item.properties.sql)
                      item.properties.sql = replaceText(
                        item.properties.sql,
                        oldName,
                        e.name
                      );
                  }
                });
                e.Links?.forEach(item => {
                  if (item.properties_class_name === "None") return;
                  if (item.properties.module)
                    item.properties.module = replaceText(
                      item.properties.module,
                      oldName,
                      e.name
                    );
                  if (item.properties.conditions)
                    item.properties.conditions = replaceText(
                      item.properties.conditions,
                      oldName,
                      e.name
                    );
                  if (item.properties.sql)
                    item.properties.sql = replaceText(
                      item.properties.sql,
                      oldName,
                      e.name
                    );
                });
              });
              console.log("粘贴模块数据", checkedDatas);
              projectInfo.catalogs[props.extraData].modules.push(
                ...(checkedDatas as any)
              );
            }
            callback(checkedDatas);
            store.setAccountList("set", projectInfo);
            break;
          case "group":
            pasteAreaData =
              props.type === "dictionaries"
                ? projectInfo.dictionaries
                : curModule?.module || [];
            if (opType === "cut") {
              if (props.type === "groups") {
                const groupByMap = new Map();
                checkedDatas.forEach(e => {
                  if (!isNil(e.index) && e.module_index?.length) {
                    const arr =
                      groupByMap.get(
                        e.module_index[0] + ":" + e.module_index[1]
                      ) || [];
                    arr.push(e);
                    groupByMap.set(
                      e.module_index[0] + ":" + e.module_index[1],
                      arr
                    );
                  }
                });
                for (const [key, value] of groupByMap) {
                  console.log(`${key} = ${value}`);
                  const splitArr = key.split(":");
                  projectInfo.catalogs[splitArr[0]].modules[
                    splitArr[1]
                  ].groups = projectInfo.catalogs[splitArr[0]].modules[
                    splitArr[1]
                  ].groups.filter(e => !value.find(f => e.rid === f.rid));
                  let isCurModule =
                    projectInfo.catalogs[splitArr[0]].modules[splitArr[1]]
                      ?.rid === curModule?.module?.rid;
                  if (!isCurModule) {
                    store.changeAppointedModule({
                      module: toRaw(
                        projectInfo.catalogs[splitArr[0]].modules[splitArr[1]]
                      ),
                      catalogIndex: splitArr[0],
                      moduleIndex: splitArr[1],
                      type: "update"
                    });
                  } else {
                    pasteAreaData =
                      projectInfo.catalogs[splitArr[0]].modules[splitArr[1]];
                  }
                }
              } else {
                pasteAreaData = pasteAreaData.filter(
                  e => !checkedDatas.find(c => c.rid === e.rid)
                );
              }
            }
            if (props.type !== "dictionaries") {
              const mainGroups = pasteAreaData?.groups
                ?.filter((g: GroupInfoDto) => !g.is_table)
                .map((e: GroupInfoDto) => e.fields);
              mainTableFields = flattenDeep(mainGroups);
            } else {
              mainTableFields = flattenDeep(
                pasteAreaData.map((e: GroupInfoDto) => e.fields)
              );
            }
            console.log("主表字段集合", mainTableFields);
            const findDBTableName = (table_name: string) => {
              const res: GroupInfoDto[] = [];
              if (table_name) {
                projectInfo.catalogs.forEach(e =>
                  e.modules.forEach(mo => {
                    mo.groups.forEach(g => {
                      if (
                        g.is_table &&
                        g.db.table_name.replace(/\d/g, "") ===
                          table_name.replace(/\d/g, "")
                      ) {
                        res.push(g);
                      }
                    });
                  })
                );
              }
              return res;
            };
            if (props.type === "groups") {
              checkedDatas.forEach(e => {
                e.inherit_from_parent = false;
                e.rid = uuid();
                let res = [];
                let nextNumber = 0;
                if (e.is_table) {
                  res = findDBTableName(e.db.table_name);
                  res.forEach(r => {
                    const nums = r.db.table_name.match(/\d+/g);
                    if (nums?.length && Number(nums[0]) > nextNumber)
                      nextNumber = Number(nums[0]);
                  });
                  console.log(
                    "查找table_name",
                    e.db.table_name,
                    res,
                    nextNumber
                  );
                }
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  pasteAreaData?.groups,
                  e,
                  ["name", "caption", "db.table_name"],
                  ["db.table_name"],
                  (number: number, data: any) => {
                    if (res.length) {
                      data.name = `${this.extractNamePattern(data.name)}(${
                        nextNumber + 1
                      })`;
                      data.caption = data.languages["$00000804"] =
                        `${this.extractNamePattern(data.caption)}(${
                          nextNumber + 1
                        })`;
                      correctText(data);

                      data.db.table_name = `${data.db.table_name.replace(
                        /\d/g,
                        ""
                      )}${nextNumber + 1}`;
                    }
                    console.log("更新后的项", data);
                    if (data && store.copyData?.opType === "copy") {
                      pasteAreaData?.groups.push(data);
                    }
                  }
                );
                if (!e.is_table) {
                  e.fields.forEach(f => {
                    f.inherit_from_parent = false;
                    f.rid = uuid();
                    AccountHelper.handleSameFields(
                      store.copyData?.opType,
                      mainTableFields,
                      f,
                      ["name", "caption", "data.field_name"],
                      ["data.field_name"],
                      (number: number, data: any) => {
                        correctText(f);
                        console.log("更新后的项", data);
                        if (data) {
                          mainTableFields.push(data);
                        }
                      }
                    );
                  });
                }
              });
              if (store.copyData?.opType === "cut")
                pasteAreaData?.groups.push(...checkedDatas);
            } else {
              checkedDatas.forEach(e => {
                e.inherit_from_parent = false;
                e.rid = uuid();
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  pasteAreaData,
                  e,
                  ["name", "caption", "table_name"],
                  ["table_name"],
                  (number: number, data: any) => {
                    correctText(e);
                    console.log("更新后的项", data);
                    if (data && store.copyData?.opType === "copy") {
                      pasteAreaData?.push(data);
                    }
                  }
                );
                if (props.type !== "dictionaries") {
                  e.fields.forEach(f => {
                    f.inherit_from_parent = false;
                    f.rid = uuid();
                    AccountHelper.handleSameFields(
                      store.copyData?.opType,
                      mainTableFields,
                      f,
                      ["name", "caption", "data.field_name"],
                      ["data.field_name"],
                      (number: number, data: any) => {
                        correctText(f);
                        console.log("更新后的项", data);
                        if (data) {
                          mainTableFields.push(data);
                        }
                      }
                    );
                  });
                }
              });
              if (store.copyData.opType === "cut")
                pasteAreaData.push(...checkedDatas);
              projectInfo.dictionaries = pasteAreaData;
            }
            if (props.type === "dictionaries") {
              store.setAccountList("set", projectInfo, null, false);
            } else {
              if (!curModule || !curModule.module) return;
              store.storeCurModule(
                {
                  module: toRaw(pasteAreaData),
                  catalogIndex: curModule.catalogIndex,
                  moduleIndex: curModule.moduleIndex,
                  type: "update",
                  accountIndex: store.accountIndex
                },
                true,
                false
              );
            }
            callback(checkedDatas);
            store.updateStore();
            break;
          case "field":
            pasteAreaData =
              props.type === "dictionaries"
                ? projectInfo.dictionaries
                : curModule?.module?.groups || [];
            if (opType === "cut") {
              if (props.type === "groups") {
                const groupByMap = new Map();
                checkedDatas.forEach(e => {
                  if (
                    !isNil(e.parentIndex) &&
                    !isNil(e.index) &&
                    e.module_index?.length
                  ) {
                    const arr =
                      groupByMap.get(
                        e.module_index[0] + ":" + e.module_index[1]
                      ) || [];
                    arr.push(e);
                    groupByMap.set(
                      e.module_index[0] + ":" + e.module_index[1],
                      arr
                    );
                  }
                });
                console.log("粘贴后的字段集", checkedDatas, groupByMap);
                for (const [key, value] of groupByMap) {
                  console.log(`${key}`, value);
                  const splitArr = key.split(":");
                  let module =
                    projectInfo.catalogs[splitArr[0]].modules[splitArr[1]];
                  module =
                    module.rid === curModule?.module?.rid
                      ? curModule?.module
                      : module;
                  const fieldByMap = new Map();
                  value.forEach((v: FieldInfoDto) => {
                    if (!isNil(v.parentIndex) && !isNil(v.index)) {
                      const arr = fieldByMap.get(v.parentIndex) || [];
                      arr.push(v);
                      fieldByMap.set(v.parentIndex, arr);
                    }
                  });
                  console.log("剪切后粘贴", fieldByMap);
                  for (const [key1, value1] of fieldByMap) {
                    module.groups[key1].fields = module.groups[
                      key1
                    ].fields.filter(s => !value1.find(d => d.rid === s.rid));
                  }
                  let isCurModule = module?.rid === curModule?.module?.rid;

                  if (!isCurModule) {
                    store.changeAppointedModule({
                      module: toRaw(module),
                      catalogIndex: splitArr[0],
                      moduleIndex: splitArr[1],
                      type: "update"
                    });
                  } else {
                    pasteAreaData = module.groups;
                  }
                  // store.changeAppointedModule({
                  //   module: toRaw(module),
                  //   catalogIndex: splitArr[0],
                  //   moduleIndex: splitArr[1],
                  //   type: 'update'
                  // });
                }
              } else {
                if (!isNil(props.extraData))
                  pasteAreaData[props.extraData].fields = pasteAreaData[
                    props.extraData
                  ].fields.filter(
                    e => !checkedDatas.find(c => c.rid === e.rid)
                  );
              }
            }
            if (props.type !== "dictionaries") {
              const mainGroups = pasteAreaData
                .filter((g: GroupInfoDto) => !g.is_table)
                .map((e: GroupInfoDto) => e.fields);
              mainTableFields = flattenDeep(mainGroups);
            } else {
              mainTableFields = flattenDeep(
                pasteAreaData.map((e: GroupInfoDto) => e.fields)
              );
            }
            if (!isNil(props.extraData)) {
              const group = pasteAreaData[props.extraData];
              checkedDatas.forEach(e => {
                e.inherit_from_parent = false;
                e.rid = uuid();
                if (!group.is_table) {
                  if (store.copyData?.opType === "copy")
                    AccountHelper.handleSameFields(
                      store.copyData?.opType,
                      mainTableFields,
                      e,
                      ["name", "caption", "data.field_name"],
                      ["data.field_name"],
                      (number: number, data: any) => {
                        correctText(e);
                        console.log("更新后的项", data);
                        if (data && store.copyData?.opType === "copy") {
                          mainTableFields.push(data);
                          group.fields.push(data);
                        }
                      }
                    );
                } else {
                  if (store.copyData?.opType === "copy")
                    AccountHelper.handleSameFields(
                      store.copyData?.opType,
                      group.fields,
                      e,
                      ["name", "caption", "data.field_name"],
                      ["data.field_name"],
                      (number: number, data: any) => {
                        correctText(e);
                        console.log("更新后的项", data);
                        if (data && store.copyData?.opType === "copy") {
                          group.fields.push(data);
                        }
                      }
                    );
                }
              });
              if (store.copyData?.opType === "cut") {
                checkedDatas.forEach(s => {
                  AccountHelper.handleSameFields(
                    store.copyData?.opType,
                    group.fields,
                    s,
                    ["name", "caption", "data.field_name"],
                    ["data.field_name"],
                    (number: number, data: any) => {
                      correctText(s);
                      console.log("更新后的项", data);
                      if (data) {
                        group.fields.push(data);
                      }
                    }
                  );
                });
              }
              // group.fields.push(...checkedDatas);
              console.log("粘贴后的字段集2", group);
            }
            if (props.type === "dictionaries") {
              store.setAccountList("set", projectInfo, null, false);
            } else {
              if (!curModule || !curModule.module) return;
              store.storeCurModule(
                {
                  module: toRaw(curModule.module),
                  catalogIndex: curModule.catalogIndex,
                  moduleIndex: curModule.moduleIndex,
                  type: "update",
                  accountIndex: store.accountIndex
                },
                true,
                false
              );
            }
            callback(checkedDatas);
            store.updateStore();
            break;
          case "link":
          case "fill":
          case "query":
            if (props.menuType !== store.copyData.menuType) {
              message.warning("仅支持同类型数据的粘贴操作！");
              return;
            }
            mappedDatas = {
              link: "Links",
              fill: "Fills",
              query: "Queries"
            };
            if (curModule && curModule?.module) {
              pasteAreaData = curModule.module;
            }
            // 暂时只有字段可以多选
            if (opType === "cut") {
              const groupByMap = new Map();
              checkedDatas.forEach(e => {
                if (!isNil(e.index) && e.module_index?.length) {
                  const arr =
                    groupByMap.get(
                      e.module_index[0] + ":" + e.module_index[1]
                    ) || [];
                  arr.push(e);
                  groupByMap.set(
                    e.module_index[0] + ":" + e.module_index[1],
                    arr
                  );
                }
              });
              for (const [key, value] of groupByMap) {
                console.log(`${key}`, value);
                const splitArr = key.split(":");
                projectInfo.catalogs[splitArr[0]].modules[splitArr[1]][
                  mappedDatas[props.menuType]
                ] = projectInfo.catalogs[splitArr[0]].modules[splitArr[1]][
                  mappedDatas[props.menuType]
                ].filter(e => !value.find(f => e.rid === f.rid));
                let isCurModule =
                  projectInfo.catalogs[splitArr[0]].modules[splitArr[1]]
                    ?.rid === curModule?.module?.rid;
                if (isCurModule) {
                  pasteAreaData =
                    projectInfo.catalogs[splitArr[0]].modules[splitArr[1]];
                  console.log(`------------填链查`, pasteAreaData);
                } else {
                  store.changeAppointedModule({
                    module: toRaw(
                      projectInfo.catalogs[splitArr[0]].modules[splitArr[1]]
                    ),
                    catalogIndex: splitArr[0],
                    moduleIndex: splitArr[1],
                    type: "update"
                  });
                }
              }
            }
            checkedDatas.forEach(e => {
              e.inherit_from_parent = false;
              e.rid = uuid();
              let isSame = false;
              if (store.copyData?.opType === "copy") {
                if (e.name === e.button?.caption) isSame = true;
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  pasteAreaData[mappedDatas[props.menuType]],
                  e,
                  ["name", "button.caption"],
                  [],
                  (number: number, data: any) => {
                    console.log("更新后的项", data);
                    if (isSame) {
                      if (!data.button)
                        data.button = ButtonPropertiesDto.create();
                      data.button.caption = data.name;
                    }
                    if (data.button) correctText(data.button);
                    if (data && store.copyData?.opType === "copy") {
                      pasteAreaData[mappedDatas[props.menuType]].push(data);
                    }
                  }
                );
              }
            });
            if (store.copyData?.opType === "cut")
              pasteAreaData[mappedDatas[props.menuType]].push(...checkedDatas);
            if (!curModule || !curModule.module) return;
            callback(checkedDatas);
            store.storeCurModule(
              {
                module: toRaw(pasteAreaData),
                catalogIndex: curModule.catalogIndex,
                moduleIndex: curModule.moduleIndex,
                type: "update",
                accountIndex: store.accountIndex
              },
              true,
              false
            );
            store.updateStore();
            break;
          case "permission":
          case "language":
            const mapped: any = {
              permission: "permissions",
              language: "language_resources"
            };
            if (opType === "cut") {
              projectInfo[mapped[props.menuType]] = projectInfo[
                mapped[props.menuType]
              ].filter(e => !checkedDatas.find(f => e.rid === f.rid));
              console.log("过滤剪切字段", projectInfo[mapped[props.menuType]]);
            }
            checkedDatas.forEach(e => {
              e.inherit_from_parent = false;
              e.rid = uuid();
              if (store.copyData?.opType === "copy")
                AccountHelper.handleSameFields(
                  store.copyData?.opType,
                  projectInfo[mapped[props.menuType]],
                  e,
                  ["name", "caption"],
                  [],
                  (number: number, data: any) => {
                    correctText(e);
                    console.log("更新后的项", data);
                    if (data && store.copyData?.opType === "copy") {
                      projectInfo[mapped[props.menuType]].push(data);
                    }
                  }
                );
            });
            if (store.copyData?.opType === "cut")
              projectInfo[mapped[props.menuType]].push(...checkedDatas);
            store.setAccountList("set", projectInfo, null, false);
            break;
          default:
            break;
        }
        callback(checkedDatas);
        if (store.copyData.opType !== "copy") {
          store.setCopy(inputParams);
        }
        message.success(
          menuTypeText.toLocaleString() + displayType + "粘贴成功！"
        );
        break;
      case "withdraw":
        Object.assign(inputParams, store.copyData);
        menuTypeText = inputParams.checkedDatas.map(e => "【" + e.name + "】");
        if (opType === "copy") {
          message.success(
            menuTypeText.toLocaleString() + displayType + "取消复制成功！"
          );
        } else if (opType === "cut") {
          message.success(
            menuTypeText.toLocaleString() + displayType + "取消剪切成功！"
          );
        }
        if (inputParams.checkedDatas.length) {
          inputParams.checkedDatas = inputParams.checkedDatas.filter(e =>
            props.checkedDatas.find(f => e.rid !== f.rid)
          );
        }
        if (!inputParams.checkedDatas.length)
          inputParams = {} as CVItemPropsNewDto;
        callback(store.copyData?.checkedDatas);
        store.setCopy(toRaw(inputParams));
        break;
    }
  }
  /**
   * name变化处理其他引用
   * @param oldName 旧名字
   * @param newName 新名字
   */
  public static handleNameChange(oldName: string, newName: string) {
    const store = useAccountListStoreWithOut();
    const curModule = store.curModule;
    const projectInfo = store.accountList[store.accountIndex];
    projectInfo.catalogs.forEach(ca => {
      if (ca.modules?.length) {
        ca.modules.forEach(mo => {
          mo.groups.forEach(g => {
            if (g.fields?.length) {
              g.fields.forEach((f: FieldInfoDto) => {
                if (
                  f.data.formula &&
                  f.data.type === "Physical" &&
                  ["dtMemo", "dtImage", "dtUrl"].indexOf(f.data.data_type) ===
                    -1
                ) {
                  if (f.data.formula.formula)
                    f.data.formula.formula = f.data.formula.formula.replace(
                      oldName,
                      newName
                    );
                  if (f.data.formula.conditions)
                    f.data.formula.conditions =
                      f.data.formula.conditions.replace(oldName, newName);
                }
                if (
                  f.edit.editor === "ButtonEdit" &&
                  (f.edit.link_class_name === "Module" ||
                    f.edit.link_class_name === "Dictionary")
                ) {
                  if (f.edit.link && f.edit.link.object_name === oldName) {
                    f.edit.link.object_name = newName;
                  }
                }
              });
            }
          });
          mo.Fills?.forEach(fill => {
            if (fill.properties_class_name === "None") return;
            fill.properties.output.forEach(data => {
              if (data.dest_field === oldName) {
                data.dest_field = newName;
              }
              if (data.source_field === oldName) {
                data.source_field = newName;
              }
            });
            if (fill.properties_class_name === "Expression") {
              fill.properties.conditions = fill.properties.conditions?.replace(
                oldName,
                newName
              );
            } else {
              fill.properties.sql = fill.properties.sql?.replace(
                oldName,
                newName
              );
            }
          });
          mo.Queries?.forEach(item => {
            if (item.properties_class_name === "None") return;
            if (item.properties_class_name === "Expression") {
              item.properties.output.forEach(data => {
                if (data.field_name === oldName) {
                  data.field_name = newName;
                }
              });
              item.properties.conditions = item.properties.conditions?.replace(
                oldName,
                newName
              );
            } else {
              item.properties.sql = item.properties.sql?.replace(
                oldName,
                newName
              );
            }
          });
          mo.Links?.forEach(item => {
            if (item.properties_class_name === "None") return;
            if (item.properties_class_name === "Expression") {
              item.properties.conditions = item.properties.conditions?.replace(
                oldName,
                newName
              );
            } else {
              item.properties.sql = item.properties.sql?.replace(
                oldName,
                newName
              );
            }
          });
        });
      }
    });
    if (curModule) {
      const targetModule =
        projectInfo.catalogs[curModule.catalogIndex].modules[
          curModule.moduleIndex
        ];
      store.storeCurModule(
        {
          module: toRaw(targetModule),
          catalogIndex: curModule.catalogIndex,
          moduleIndex: curModule.moduleIndex,
          type: "update",
          accountIndex: store.accountIndex
        },
        false,
        false
      );
    }
    console.log("name变化处理其他引用", oldName, newName, projectInfo);
    store.setAccountList("set", projectInfo);
  }
  public static handleModuleNameChange(
    oldName: string,
    newName: string,
    module: ModuleInfoDto,
    curMo?: WithNil<CatalogModuleInfoDto>
  ) {
    const store = useAccountListStoreWithOut();
    const curModule = curMo || store.curModule;
    // 移除全量klona拷贝，直接修改对应目录下的模块节点，不需要深拷贝整个账套数据
    const projectInfo = store.accountList[store.accountIndex];
    function replaceText(str: string, target: string, replacement: string) {
      // 先检查是否包含，不包含则直接返回原串，避免正则引擎启动
      if (!str.includes(target)) return str;
      // 对 target 进行正则转义，防止括号等字符被当作正则元字符
      const escapedTarget = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(
        `(?<!\\.)${escapedTarget}(?=\\.)|'${escapedTarget}'`,
        "g"
      );
      return str.replace(regex, match => {
        if (match.startsWith("'")) {
          return `'${replacement}'`;
        } else {
          return `${replacement}`;
        }
      });
    }
    const replaceEveModule = (mo: ModuleInfoDto) => {
      if (mo.advanced.conditions_config?.config?.ifElseList?.length) {
        mo.advanced.conditions_config.config.ifElseList.forEach(el => {
          el.ifList.forEach(elif => {
            elif.dataField = replaceText(
              elif.dataField || "",
              oldName,
              newName
            );
          });
          el.matchedList.forEach(elma => {
            elma.controlData = replaceText(
              elma.controlData || "",
              oldName,
              newName
            );
            if (elma.changeData && typeof elma.changeData === "string") {
              elma.changeData = replaceText(
                elma.changeData || "",
                oldName,
                newName
              );
            }
          });
          el.unmatchedList.forEach(elunma => {
            elunma.controlData = replaceText(
              elunma.controlData || "",
              oldName,
              newName
            );
            if (elunma.changeData && typeof elunma.changeData === "string") {
              elunma.changeData = replaceText(
                elunma.changeData || "",
                oldName,
                newName
              );
            }
          });
          el.triggerFieldDatas?.forEach(eltr => {
            eltr.fullName = replaceText(eltr.fullName || "", oldName, newName);
          });
          const temp = el.triggerFields.toLocaleString();
          const newTemp = replaceText(temp || "", oldName, newName);
          el.triggerFields = newTemp.split(",");
        });
      }
      mo.groups.forEach(g => {
        if (g.advanced?.snapshot) {
          if (g.advanced.snapshot.field_name)
            g.advanced.snapshot.field_name = replaceText(
              g.advanced.snapshot.field_name,
              oldName,
              newName
            );
          if (g.advanced.snapshot.conditions)
            g.advanced.snapshot.conditions = replaceText(
              g.advanced.snapshot.conditions,
              oldName,
              newName
            );
          if (g.advanced.snapshot.sql)
            g.advanced.snapshot.sql = replaceText(
              g.advanced.snapshot.sql,
              oldName,
              newName
            );
        }
        if (g.fields?.length) {
          g.fields.forEach((f: FieldInfoDto) => {
            if (
              f.data.formula &&
              f.data.type === "Physical" &&
              ["dtMemo", "dtImage", "dtUrl"].indexOf(f.data.data_type) === -1
            ) {
              if (f.data.formula.formula) {
                f.data.formula.formula = replaceText(
                  f.data.formula.formula,
                  oldName,
                  newName
                );
              }
              if (f.data.formula.conditions) {
                f.data.formula.conditions = replaceText(
                  f.data.formula.conditions,
                  oldName,
                  newName
                );
              }
            }
            if (f.edit.items_class_name && f.edit.items) {
              if (f.edit.items.field_name)
                f.edit.items.field_name = replaceText(
                  f.edit.items.field_name,
                  oldName,
                  newName
                );
              if (f.edit.items.conditions)
                f.edit.items.conditions = replaceText(
                  f.edit.items.conditions,
                  oldName,
                  newName
                );
              if (f.edit.items.sql)
                f.edit.items.sql = replaceText(
                  f.edit.items.sql,
                  oldName,
                  newName
                );
            }
            if (
              f.edit.editor === "ButtonEdit" &&
              f.edit.link_class_name === "Module"
            ) {
              if (f.edit.link && f.edit.link.object_name) {
                const temp: string[] = f.edit.link.object_name.split(".");
                if (temp[0] === oldName) {
                  f.edit.link.object_name = f.edit.link.object_name.replace(
                    /^[^.]+/,
                    newName
                  );
                }
              }
            }
          });
        }
      });
      mo.Fills?.forEach(fill => {
        if (fill.properties_class_name === "None") return;
        fill.properties.output.forEach(data => {
          if (data.dest_field) {
            data.dest_field = replaceText(data.dest_field, oldName, newName);
          }
          if (data.source_field) {
            data.source_field = replaceText(
              data.source_field,
              oldName,
              newName
            );
          }
          if (data.join_conditions)
            data.join_conditions = replaceText(
              data.join_conditions,
              oldName,
              newName
            );
        });
        if (fill.properties.conditions)
          fill.properties.conditions = replaceText(
            fill.properties.conditions,
            oldName,
            newName
          );

        if (fill.properties.sql)
          fill.properties.sql = replaceText(
            fill.properties.sql,
            oldName,
            newName
          );
      });
      mo.Queries?.forEach(item => {
        if (item.properties_class_name === "None") return;
        if (item.properties.data_link.module)
          item.properties.data_link.module = replaceText(
            item.properties.data_link.module,
            oldName,
            newName
          );
        if (item.properties_class_name === "Expression") {
          item.properties.output.forEach(data => {
            if (data.field_name) {
              data.field_name = replaceText(data.field_name, oldName, newName);
            }
            if (data.join_conditions)
              data.join_conditions = replaceText(
                data.join_conditions,
                oldName,
                newName
              );
          });
          if (item.properties.conditions)
            item.properties.conditions = replaceText(
              item.properties.conditions,
              oldName,
              newName
            );
        } else {
          if (item.properties.sql)
            item.properties.sql = replaceText(
              item.properties.sql,
              oldName,
              newName
            );
        }
      });
      mo.Links?.forEach(item => {
        if (item.properties_class_name === "None") return;
        if (item.properties.module)
          item.properties.module = replaceText(
            item.properties.module,
            oldName,
            newName
          );
        if (item.properties.conditions)
          item.properties.conditions = replaceText(
            item.properties.conditions,
            oldName,
            newName
          );
        if (item.properties.sql)
          item.properties.sql = replaceText(
            item.properties.sql,
            oldName,
            newName
          );
      });
    };
    projectInfo.catalogs.forEach(ca => {
      if (ca.modules?.length) {
        ca.modules.forEach(mo => {
          if (mo.rid !== module.rid) replaceEveModule(mo);
        });
      }
    });
    if (curModule) {
      const targetModule =
        projectInfo.catalogs[curModule.catalogIndex].modules[
          curModule.moduleIndex
        ];
      Object.assign(targetModule, module);
      replaceEveModule(targetModule);
      console.log(
        "handleModuleNameChange---存储name导致更新账套一次",
        targetModule,
        module,
        oldName,
        newName
      );
      store.storeCurModule(
        {
          module: toRaw(targetModule),
          catalogIndex: curModule.catalogIndex,
          moduleIndex: curModule.moduleIndex,
          type: "update",
          accountIndex: store.accountIndex
        },
        true,
        false
      );
    }
    console.log("name变化处理其他引用", oldName, newName, projectInfo);
    store.setAccountList("set", projectInfo);
  }
  public static handleGroupNameChange(
    oldName: string,
    newName: string,
    concatOldName: string,
    concatNewName: string
  ) {
    const store = useAccountListStoreWithOut();
    const curModule = store.curModule;
    const moduleName = curModule?.module?.name ?? "";
    const projectInfo = store.accountList[store.accountIndex];
    function escapeRegExp(s: string) {
      return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    function replaceGroupText(
      str: string,
      target: string,
      replacement: string
    ) {
      if (!moduleName) return str;
      const pattern = `(^|[^\\w\\u4e00-\\u9fa5.])${escapeRegExp(moduleName)}\\.${escapeRegExp(target)}(?=\\.|\\]|$)`;
      return str.replace(
        new RegExp(pattern, "g"),
        (_m, prefix) => `${prefix}${moduleName}.${replacement}`
      );
    }
    function getBeforeSecondDotRegex(str: string) {
      const match = str.match(/^([^.]*\.[^.]*)/);
      return match ? match[1] : str;
    }
    projectInfo.catalogs.forEach(ca => {
      if (ca.modules?.length) {
        ca.modules.forEach(mo => {
          if (mo.advanced.conditions_config?.config?.ifElseList) {
            mo.advanced.conditions_config.config.ifElseList.forEach(el => {
              el.ifList.forEach(elif => {
                elif.dataField = replaceGroupText(
                  elif.dataField || "",
                  oldName,
                  newName
                );
              });
              el.matchedList.forEach(elma => {
                elma.controlData = replaceGroupText(
                  elma.controlData || "",
                  oldName,
                  newName
                );
                if (elma.changeData && typeof elma.changeData === "string") {
                  elma.changeData = replaceGroupText(
                    elma.changeData || "",
                    oldName,
                    newName
                  );
                }
              });
              el.unmatchedList.forEach(elunma => {
                elunma.controlData = replaceGroupText(
                  elunma.controlData || "",
                  oldName,
                  newName
                );
                if (
                  elunma.changeData &&
                  typeof elunma.changeData === "string"
                ) {
                  elunma.changeData = replaceGroupText(
                    elunma.changeData || "",
                    oldName,
                    newName
                  );
                }
              });
              el.triggerFieldDatas?.forEach(eltr => {
                eltr.fullName = replaceGroupText(
                  eltr.fullName || "",
                  oldName,
                  newName
                );
              });
              const temp = el.triggerFields.toLocaleString();
              const newTemp = replaceGroupText(temp || "", oldName, newName);
              el.triggerFields = newTemp.split(",");
            });
          }
          mo.groups.forEach(g => {
            if (g.is_table && g.db.parent_table === oldName) {
              g.db.parent_table = newName;
            }
            if (g.advanced?.snapshot) {
              if (g.advanced.snapshot.field_name)
                g.advanced.snapshot.field_name = replaceGroupText(
                  g.advanced.snapshot.field_name,
                  oldName,
                  newName
                );
              if (g.advanced.snapshot.conditions)
                g.advanced.snapshot.conditions = replaceGroupText(
                  g.advanced.snapshot.conditions,
                  oldName,
                  newName
                );
              if (g.advanced.snapshot.sql)
                g.advanced.snapshot.sql = replaceGroupText(
                  g.advanced.snapshot.sql,
                  oldName,
                  newName
                );
            }
            if (g.fields?.length) {
              g.fields.forEach((f: FieldInfoDto) => {
                if (
                  f.data.formula &&
                  f.data.type === "Physical" &&
                  ["dtMemo", "dtImage", "dtUrl"].indexOf(f.data.data_type) ===
                    -1
                ) {
                  if (f.data.formula.formula) {
                    f.data.formula.formula = replaceGroupText(
                      f.data.formula.formula,
                      oldName,
                      newName
                    );
                  }
                  if (f.data.formula.conditions) {
                    f.data.formula.conditions = replaceGroupText(
                      f.data.formula.conditions,
                      oldName,
                      newName
                    );
                  }
                }
                if (f.edit.items_class_name && f.edit.items) {
                  if (f.edit.items.field_name)
                    f.edit.items.field_name = replaceGroupText(
                      f.edit.items.field_name,
                      oldName,
                      newName
                    );
                  if (f.edit.items.conditions)
                    f.edit.items.conditions = replaceGroupText(
                      f.edit.items.conditions,
                      oldName,
                      newName
                    );
                  if (f.edit.items.sql)
                    f.edit.items.sql = replaceGroupText(
                      f.edit.items.sql,
                      oldName,
                      newName
                    );
                }
                if (
                  f.edit.editor === "ButtonEdit" &&
                  f.edit.link_class_name === "Module" &&
                  concatOldName &&
                  concatNewName
                ) {
                  if (f.edit.link && f.edit.link.object_name) {
                    const temp = f.edit.link.object_name.split(".");
                    if (
                      temp.length > 2 &&
                      concatOldName ===
                        getBeforeSecondDotRegex(f.edit.link.object_name)
                    ) {
                      f.edit.link.object_name = `${concatNewName}.${temp[2]}`;
                      console.log("AAA", f.edit.link.object_name);
                    }
                  }
                }
              });
            }
          });
          mo.Fills?.forEach(fill => {
            if (fill.properties_class_name === "None") return;
            fill.properties.output.forEach(data => {
              if (data.dest_field) {
                data.dest_field = replaceGroupText(
                  data.dest_field,
                  oldName,
                  newName
                );
              }
              if (data.source_field) {
                data.source_field = replaceGroupText(
                  data.source_field,
                  oldName,
                  newName
                );
              }
              if (data.join_conditions)
                data.join_conditions = replaceGroupText(
                  data.join_conditions,
                  oldName,
                  newName
                );
            });
            if (fill.properties.conditions)
              fill.properties.conditions = replaceGroupText(
                fill.properties.conditions,
                oldName,
                newName
              );

            if (fill.properties.sql)
              fill.properties.sql = replaceGroupText(
                fill.properties.sql,
                oldName,
                newName
              );
          });
          mo.Queries?.forEach(item => {
            if (item.properties_class_name === "None") return;
            if (item.properties_class_name === "Expression") {
              item.properties.output.forEach(data => {
                if (data.field_name) {
                  data.field_name = replaceGroupText(
                    data.field_name,
                    oldName,
                    newName
                  );
                }
                if (data.join_conditions)
                  data.join_conditions = replaceGroupText(
                    data.join_conditions,
                    oldName,
                    newName
                  );
              });
              if (item.properties.conditions)
                item.properties.conditions = replaceGroupText(
                  item.properties.conditions,
                  oldName,
                  newName
                );
            } else {
              if (item.properties.sql)
                item.properties.sql = replaceGroupText(
                  item.properties.sql,
                  oldName,
                  newName
                );
            }
          });
          mo.Links?.forEach(item => {
            if (item.properties_class_name === "None") return;
            if (item.properties.conditions)
              item.properties.conditions = replaceGroupText(
                item.properties.conditions,
                oldName,
                newName
              );
            if (item.properties.sql)
              item.properties.sql = replaceGroupText(
                item.properties.sql,
                oldName,
                newName
              );
          });
        });
      }
    });
    if (curModule) {
      const targetModule =
        projectInfo.catalogs[curModule.catalogIndex].modules[
          curModule.moduleIndex
        ];
      store.storeCurModule(
        {
          module: toRaw(targetModule),
          catalogIndex: curModule.catalogIndex,
          moduleIndex: curModule.moduleIndex,
          type: "update",
          accountIndex: store.accountIndex
        },
        false,
        false
      );
      console.log(
        "name变化处理其他引用",
        oldName,
        newName,
        targetModule,
        projectInfo
      );
    }
    store.setAccountList("set", projectInfo);
  }
  public static handleFillNameChange(
    data: BaseInfoDto,
    oldName: string,
    newName: string,
    type: LinkType
  ) {
    const store = useAccountListStoreWithOut();
    const curModule = store.curModule;
    const projectInfo = store.accountList[store.accountIndex];
    function replaceText(str: string, target: string, replacement: string) {
      const regex = new RegExp(`(?<!\\.)${target}(?=\\.)|'${target}'`, "g");
      // 先检查是否包含，不包含则直接返回原串，避免正则引擎启动
      if (!str.includes(oldName)) return str;
      return str.replace(regex, match => {
        if (match.startsWith("'")) {
          return `'${replacement}'`;
        } else {
          return `${replacement}`;
        }
      });
    }
    if (type === "Dictionary") {
      projectInfo.catalogs.forEach(ca => {
        if (ca.modules?.length) {
          ca.modules.forEach(mo => {
            mo.groups.forEach(g => {
              g.fields.forEach(f => {
                if (
                  f.edit.editor === "ButtonEdit" &&
                  f.edit.link_class_name === type
                ) {
                  if (f.edit.link && f.edit.link.object_name) {
                    const temp: string[] = f.edit.link.object_name.split(".");
                    if (temp[0] === oldName) {
                      f.edit.link.object_name = `${newName}.${temp[1]}`;
                    }
                  }
                }
              });
            });
            mo.Fills?.forEach(fill => {
              if (fill.properties_class_name === "None") return;
              fill.properties.output.forEach(data => {
                if (data.dest_field) {
                  data.dest_field = replaceText(
                    data.dest_field,
                    oldName,
                    newName
                  );
                }
                if (data.source_field) {
                  data.source_field = replaceText(
                    data.source_field,
                    oldName,
                    newName
                  );
                }
                if (data.join_conditions)
                  data.join_conditions = replaceText(
                    data.join_conditions,
                    oldName,
                    newName
                  );
              });
              if (fill.properties.conditions)
                fill.properties.conditions = replaceText(
                  fill.properties.conditions,
                  oldName,
                  newName
                );

              if (fill.properties.sql)
                fill.properties.sql = replaceText(
                  fill.properties.sql,
                  oldName,
                  newName
                );
            });
            mo.Queries?.forEach(item => {
              if (item.properties_class_name === "None") return;
              if (item.properties_class_name === "Expression") {
                item.properties.output.forEach(data => {
                  if (data.field_name) {
                    data.field_name = replaceText(
                      data.field_name,
                      oldName,
                      newName
                    );
                  }
                  if (data.join_conditions)
                    data.join_conditions = replaceText(
                      data.join_conditions,
                      oldName,
                      newName
                    );
                });
                if (item.properties.conditions)
                  item.properties.conditions = replaceText(
                    item.properties.conditions,
                    oldName,
                    newName
                  );
              } else {
                if (item.properties.sql)
                  item.properties.sql = replaceText(
                    item.properties.sql,
                    oldName,
                    newName
                  );
              }
            });
            mo.Links?.forEach(item => {
              if (item.properties_class_name === "None") return;
              if (item.properties.conditions)
                item.properties.conditions = replaceText(
                  item.properties.conditions,
                  oldName,
                  newName
                );
              if (item.properties.sql)
                item.properties.sql = replaceText(
                  item.properties.sql,
                  oldName,
                  newName
                );
            });
          });
        }
      });
    } else {
      projectInfo.catalogs.forEach(ca => {
        if (ca.modules?.length) {
          ca.modules.forEach(mo => {
            if (mo.rid === curModule?.module?.rid) {
              mo.groups.forEach(g => {
                g.fields.forEach(f => {
                  if (
                    type !== "Module" &&
                    f.edit.editor === "ButtonEdit" &&
                    f.edit.link_class_name === type
                  ) {
                    if (
                      f.edit.link &&
                      f.edit.link.object_name === oldName &&
                      f.edit.link?.object_id === data.rid
                    ) {
                      f.edit.link.object_name = newName;
                    }
                  }
                });
              });
            }
          });
        }
      });
      if (curModule) {
        const targetModule =
          projectInfo.catalogs[curModule.catalogIndex].modules[
            curModule.moduleIndex
          ];
        store.storeCurModule(
          {
            module: toRaw(targetModule),
            catalogIndex: curModule.catalogIndex,
            moduleIndex: curModule.moduleIndex,
            type: "update",
            accountIndex: store.accountIndex
          },
          true,
          false
        );
        console.log(
          "name变化处理其他引用",
          oldName,
          newName,
          targetModule,
          projectInfo
        );
      }
    }
    store.setAccountList("set", projectInfo);
  }
  public static checkTwoObjDataSame(obj1: any, obj2: any, isChangeData: any) {
    for (const [key, value] of Object.entries(obj1)) {
      // console.log(`${key}: ${value}`);
      if (typeof value === "string" && value !== obj2[key]) {
        console.log(`字符值不相等：${key}: ${value}`, obj2[key]);
        // isChangeData = `${key}: ${value}`;
        isChangeData.push(`${key}: ${value}`);
      } else if (Object.prototype.toString.call(value) === "[object Object]") {
        console.warn(`对象中包含对象：${key}: ${value}`);
        this.checkTwoObjDataSame(value, obj2[key], isChangeData);
      } else if (Array.isArray(value)) {
        console.warn(`对象中包含数组：${key}: ${value}`);
        if (value.length === obj2[key].length) {
          value.forEach((e, i) => {
            if (Object.prototype.toString.call(e) === "[object Object]") {
              this.checkTwoObjDataSame(e, obj2[key]?.[i], isChangeData);
            }
          });
        } else {
          isChangeData.push(`有新增或删除数据！`);
        }
      }
    }
  }
  /**
   * 错误字段数据检测
   * @param str 待检测数据
   * @param specialFields 特殊字段合集
   * @returns
   */
  public static hasErrDataCheck(
    str: WithNil<string>,
    specialFields: string[],
    matchSquare = false
  ) {
    const errList = AccountHelper.extractStrDataVerify(
      str,
      specialFields,
      matchSquare
    );
    if (errList.length) {
      const msg = errList.map(e => "【" + e + "】");
      message.error(
        `条件中有不存在的数据字段${msg.toLocaleString()}，请检查后提交！`,
        5
      );
      return true;
    } else {
      return false;
    }
  }
  /**
   * 提取字符串中所有@[]中括号内包裹的字符
   * @param {string} str - 输入字符串
   * @returns {string[]} - 返回匹配到的所有内容数组
   */
  public static extractAtBracketContent(str: WithNil<string>) {
    if (!str) return [];
    // const regex = /[@#]\[(.*?)\]/g;
    const regex = /[@#]\[([^\]]+)\]/g;
    const matches = [];
    let match;

    // 使用exec循环获取所有匹配项
    while ((match = regex.exec(str)) !== null) {
      matches.push(match[1]); // match[1]是捕获组的内容
    }

    return matches;
  }
  /**
   * 获取对应类型的index数据
   * @param data 传入数据
   * @returns 映射数据
   */
  public static getTargetTypeIndexData(
    type: AccountCheckObjType,
    data: any
  ): any {
    const dto: any = {
      module: {
        parentIndex: data?.caIndex,
        index: data?.moIndex
      },
      groups: {
        index: data?.index
      },
      field: {
        parentIndex: data?.groupIndex,
        index: data?.index
      },
      fill: {
        index: data?.index
      },
      link: {
        index: data?.index
      },
      query: {
        index: data?.index
      }
    };
    return dto[type] as any;
  }
  public static findSpecifiedTypeData(
    type: AccountCheckObjType,
    rid: WithNil<string>
  ) {
    if (!rid) return null;
    const store = useAccountListStoreWithOut();
    const projectInfo = store.accountList[store.accountIndex];
    if (!projectInfo) return;
    let targetData: WithNil<BaseInfoDto> = null;
    console.log("查找指定id的模块数据", projectInfo, rid);
    switch (type) {
      case "module":
        projectInfo.catalogs.forEach((e, i) => {
          if (!targetData) {
            targetData = e.modules.find(m => m.rid === rid);
            if (targetData) {
              targetData.index = e.modules.findIndex(m => m.rid === rid);
              targetData.parentIndex = i;
              targetData.parentRid = e.rid;
            }
          }
        });
        break;
      case "group":
        projectInfo.catalogs.forEach((e, i) => {
          e.modules.forEach((mo, moi) => {
            if (!targetData) {
              targetData = mo.groups.find(g => g.rid === rid);
              if (targetData) {
                targetData.index = mo.groups.findIndex(g => g.rid === rid);
                targetData.parentIndex = moi;
                targetData.rid = targetData.rid;
                targetData.parentRid = mo.rid;
                targetData.catalogRid = e.rid;
              }
            }
          });
        });
        break;
      case "field":
        projectInfo.catalogs.forEach(e => {
          e.modules.forEach(mo => {
            mo.groups.forEach(g => {
              if (!targetData) {
                targetData = g.fields.find(f => f.rid === rid);
              }
            });
          });
        });
        break;
      case "fill":
      case "link":
      case "query":
        const mappedDto: Record<any, string> = {
          fill: "Fills",
          link: "Links",
          query: "Queries"
        };
        projectInfo.catalogs.forEach(e => {
          e.modules.forEach(mo => {
            if (!targetData) {
              targetData = mo[mappedDto[type]].find(f => f.rid === rid);
            }
          });
        });
        break;
      default:
        break;
    }
    return targetData;
  }
  public static findNodeDataByRid(rid: WithNil<string>): any {
    if (!rid) return null;

    const store = useAccountListStoreWithOut();
    const projectInfo = store.accountList[store.accountIndex];

    // 使用提前返回优化嵌套循环
    const findInDictionaries = () => {
      for (const e of projectInfo.dictionaries) {
        if (e.rid === rid) return { type: "dictionaries-field", data: e };
        for (const f of e.fields) {
          if (f.rid === rid) return { type: "dictionaries-field", data: f };
        }
      }
      return null;
    };

    const findInCatalogs = () => {
      for (const [caIndex, ca] of projectInfo.catalogs.entries()) {
        if (ca.rid === rid) return { type: "catalog", data: ca };

        for (const [moIndex, mo] of ca.modules.entries()) {
          if (mo.rid === rid) {
            mo.caIndex = caIndex;
            mo.moIndex = moIndex;
            return { type: "module", data: mo };
          }

          for (const g of mo.groups) {
            if (g.rid === rid) return { type: "group", data: g };
          }

          for (const collections of [mo.Fills, mo.Links, mo.Queries]) {
            for (const item of collections) {
              if (item.rid === rid) {
                return {
                  type:
                    collections === mo.Fills
                      ? "fill"
                      : collections === mo.Links
                        ? "link"
                        : "query",
                  data: item
                };
              }
            }
          }
        }
      }
      return null;
    };

    return findInDictionaries() || findInCatalogs();
  }
  public static handleRouteChange(key: WithNil<string>) {
    return new Promise((resolve, reject) => {
      const store = useAccountListStoreWithOut();
      const handleMenuClick = (
        menuType: ActivatedRouteType,
        item?: BaseInfoDto
      ) => {
        console.log("菜单点击触发", menuType, item);
        store.selectLeft(menuType, false);
        store.changeRoute(null, item as any);
        store.updateStore();
        resolve(true);
      };
      if (key && /\d/.test(key)) {
        // 含有数字，需要自动拼接类型和数据
        let data = this.findNodeDataByRid(key);
        console.log("根据id查找数据", key, data);
        if (data?.type === "module") {
          store.storeCurModule(
            {
              module: data?.data as ModuleInfoDto,
              catalogIndex: data?.data?.caIndex,
              moduleIndex: data?.data?.moIndex,
              type: "select",
              accountIndex: store.accountIndex
            },
            false,
            false
          );
          store.selectLeft("module");
          store.changeRoute();
        } else if (data?.type === "group") {
          handleMenuClick("group", data?.data);
        } else if (key?.includes("groups")) {
          data = this.findNodeDataByRid(key.replace("groups", ""));
          handleMenuClick("groups", data?.data);
        } else if (
          ["fill", "link", "query", "design"].find(d => key.includes(d))
        ) {
          const type = ["fill", "link", "query", "design"].find(d =>
            key.includes(d)
          );
          data = this.findNodeDataByRid(key.replace(type as string, ""));
          handleMenuClick(type as ActivatedRouteType, data?.data);
        } else {
          handleMenuClick(data?.type as ActivatedRouteType, data?.data);
        }
      } else {
        console.log("不含数字的菜单数据", key);
        handleMenuClick(key as ActivatedRouteType);
      }
    });
  }
  // 深层查找对象
  public static deepFindCommonProps(obj1: any, obj2: any) {
    const result: any = {};
    for (const key in obj1) {
      if (obj2.hasOwnProperty(key)) {
        const val1 = obj1[key];
        const val2 = obj2[key];
        if (
          typeof val1 === "object" &&
          val1 !== null &&
          typeof val2 === "object" &&
          val2 !== null
        ) {
          // 递归处理嵌套对象
          const nestedResult = this.deepFindCommonProps(val1, val2);
          if (Object.keys(nestedResult).length > 0) {
            result[key] = nestedResult;
          }
        } else {
          // 基础类型直接赋值
          result[key] = val1;
        }
      }
    }
    return result;
  }
  // 计算行数，总行数，总元素数
  public static countElementsPerLine(container: any, listInfo: any) {
    const children: any[] = Array.from(container.children);
    if (children.length === 0) return 0;

    let lineCount = 1;
    let prevTop = children[0].offsetTop;

    children.forEach((child, index) => {
      if (index > 0 && child.offsetTop !== prevTop) {
        lineCount++;
      }
      prevTop = child.offsetTop;
    });

    // 计算第一行的元素数量
    const firstLineElements = children.filter(
      child => child.offsetTop === children[0].offsetTop
    );
    // 获取总行数
    const uniqueRowTops = new Set(children.map(child => child.offsetTop));
    const totalRows = uniqueRowTops.size;
    const totalElements = children.length;

    const dto = {
      elementsPerRow: firstLineElements.length,
      totalRows: totalRows,
      totalElements: totalElements
    };
    Object.assign(listInfo, dto);
    console.log("每行数，总行数，总元素数", listInfo);
  }
  // 根据不同类型的formArray计算不同的批量属性过滤显隐
  public static filterFormArrayByType(
    type: WithNil<ActivatedModuleType>,
    formArray: Record<string, BasicFormItemDto[][]>,
    data: {
      addDto: any;
      firstDto: any;
      bindCompData: any;
      selectedDatas: any[];
    },
    locateType: "info-list" | "search" = "info-list"
  ): any {
    console.log("过滤formArray", type);
    switch (type) {
      case "groups":
      case "group":
      case "field":
      case "fill":
      case "link":
      case "query":
        Object.entries(formArray).forEach(([key, value]) => {
          value.forEach(e => {
            e.forEach(ele => {
              if (
                ele.name === "name" ||
                ele.name === "field_name" ||
                ele.name === "formula_value" ||
                ele.name === "items_class_name" ||
                ele.name === "is_table" ||
                ele.name === "params" ||
                ele.name === "properties_class_name"
              ) {
                ele.dynamicVisible = false;
              } else {
                // if (ele.hasOwnProperty('dynamicVisible')) return;
                if (ele.visibleFn) {
                  const defaultVisible = ele.hasOwnProperty("dynamicVisible")
                    ? ele.dynamicVisible
                    : this.setFnData(
                        ele.visibleFn,
                        data.firstDto,
                        data.bindCompData
                      );
                  const newDtoVisible = this.setFnData(
                    ele.visibleFn,
                    data.addDto,
                    data.bindCompData
                  );
                  if (defaultVisible && newDtoVisible) {
                    ele.dynamicVisible = true;
                  } else {
                    ele.dynamicVisible = false;
                  }
                }
              }
            });
          });
        });
        if (type === "groups" || type === "group") {
          if (data.selectedDatas.length > 1) {
            if (data.selectedDatas.find(e => !e.is_table)) {
              data.bindCompData.outControlCollapseKey = [
                "Base",
                "EditProperties"
              ];
            } else {
              data.bindCompData.outControlCollapseKey = [
                "Base",
                "EditProperties",
                "ViewProperties",
                "SearchProperties"
              ];
            }
          } else {
            formArray = klona(GroupInfoFormArray);
          }
        } else if (type === "field") {
          if (data.selectedDatas.length > 1) {
            if (
              data.selectedDatas.find(
                e =>
                  ["dtImage", "dtMemo", "dtUrl"].indexOf(e.data.data_type) !==
                  -1
              )
            ) {
              data.bindCompData.outControlCollapseKey = [
                "Base",
                "DataProperties",
                "ViewProperties",
                "EditProperties"
              ];
            }
          } else {
            formArray = klona(FieldInfoFormArray);
          }
        } else if (type === "fill") {
          if (data.selectedDatas.length > 1) {
            if (
              data.selectedDatas.find(
                e => e.attributes?.indexOf("faManual") === -1
              )
            ) {
              data.bindCompData.outControlCollapseKey = ["Base", "Attributes"];
            }
          } else {
            formArray = klona(FillInfoFormArray);
          }
        } else {
          if (data.selectedDatas.length <= 1) {
            formArray = klona(
              type === "link" ? LinkInfoFormArray : QueryInfoFormArray
            );
          }
        }
        if (data.selectedDatas.length > 1) {
          data.bindCompData.isBatchSelect = true;
          data.bindCompData.batchSelectDatas = data.selectedDatas;
        } else {
          data.bindCompData.isBatchSelect = false;
          data.bindCompData.batchSelectDatas = [];
        }
        data.bindCompData.formArray = formArray;
        break;
      case "module":
        Object.entries(formArray).forEach(([key, value]) => {
          value.forEach(e => {
            e.forEach(ele => {
              if (ele.name === "name" || ele.name === "table_name") {
                ele.dynamicVisible = false;
              } else {
                if (ele.visibleFn) {
                  const defaultVisible = ele.hasOwnProperty("dynamicVisible")
                    ? ele.dynamicVisible
                    : this.setFnData(
                        ele.visibleFn,
                        data.firstDto,
                        data.bindCompData
                      );
                  const newDtoVisible = this.setFnData(
                    ele.visibleFn,
                    data.addDto,
                    data.bindCompData
                  );
                  if (defaultVisible && newDtoVisible) {
                    ele.dynamicVisible = true;
                  } else {
                    ele.dynamicVisible = false;
                  }
                }
              }
            });
          });
        });
        if (data.selectedDatas.length > 1) {
          data.bindCompData.isBatchSelect = true;
          data.bindCompData.batchSelectDatas = data.selectedDatas;
          data.bindCompData.formArray = formArray;
          data.bindCompData.outControlCollapseKey = [
            "Base",
            "BehaviorProperties"
          ];
        } else {
          data.bindCompData.isBatchSelect = false;
          data.bindCompData.batchSelectDatas = [];
          data.bindCompData.formArray = klona(ModuleInfoFormArray);
          data.bindCompData.outControlCollapseKey = [
            "Base",
            "AppViewProperties",
            "BehaviorProperties",
            "AdvancedProperties",
            "ViewSQL"
          ];
        }
        break;
      case "catalog":
      case "permission":
      case "language":
        Object.entries(formArray).forEach(([key, value]) => {
          value.forEach(e => {
            e.forEach(ele => {
              if (ele.name === "name") {
                ele.dynamicVisible = false;
              }
            });
          });
        });
        data.bindCompData.formArray = formArray;
        break;
      case "dictionaries":
        Object.entries(formArray).forEach(([key, value]) => {
          value.forEach(e => {
            e.forEach(ele => {
              if (ele.name === "name" || ele.name === "table_name") {
                ele.dynamicVisible = false;
              } else {
                if (ele.visibleFn) {
                  const defaultVisible = ele.hasOwnProperty("dynamicVisible")
                    ? ele.dynamicVisible
                    : this.setFnData(
                        ele.visibleFn,
                        data.firstDto,
                        data.bindCompData
                      );
                  const newDtoVisible = this.setFnData(
                    ele.visibleFn,
                    data.addDto,
                    data.bindCompData
                  );
                  if (defaultVisible && newDtoVisible) {
                    ele.dynamicVisible = true;
                  } else {
                    ele.dynamicVisible = false;
                  }
                }
              }
            });
          });
        });
        if (data.selectedDatas.length > 1) {
          data.bindCompData.isBatchSelect = true;
          data.bindCompData.batchSelectDatas = data.selectedDatas;
          data.bindCompData.formArray = formArray;
        } else {
          data.bindCompData.isBatchSelect = false;
          data.bindCompData.batchSelectDatas = [];
          data.bindCompData.formArray = klona(DictionariesInfoDtoFormArray);
        }
        break;
      case "dictionaries-field":
        Object.entries(formArray).forEach(([key, value]) => {
          value.forEach(e => {
            e.forEach(ele => {
              if (ele.name === "name" || ele.name === "field_name") {
                ele.dynamicVisible = false;
              } else {
                if (ele.visibleFn) {
                  const defaultVisible = ele.hasOwnProperty("dynamicVisible")
                    ? ele.dynamicVisible
                    : this.setFnData(
                        ele.visibleFn,
                        data.firstDto,
                        data.bindCompData
                      );
                  const newDtoVisible = this.setFnData(
                    ele.visibleFn,
                    data.addDto,
                    data.bindCompData
                  );
                  if (defaultVisible && newDtoVisible) {
                    ele.dynamicVisible = true;
                  } else {
                    ele.dynamicVisible = false;
                  }
                }
              }
            });
          });
        });
        if (data.selectedDatas.length > 1) {
          if (
            data.selectedDatas.find(
              e =>
                ["dtImage", "dtMemo", "dtUrl"].indexOf(e.data.data_type) !== -1
            )
          ) {
            data.bindCompData.outControlCollapseKey = [
              "Base",
              "DataProperties",
              "ViewProperties",
              "EditProperties"
            ];
          }
          data.bindCompData.isBatchSelect = true;
          data.bindCompData.batchSelectDatas = data.selectedDatas;
          data.bindCompData.formArray = formArray;
        } else {
          data.bindCompData.isBatchSelect = false;
          data.bindCompData.batchSelectDatas = [];
          data.bindCompData.formArray = klona(DictionariesFieldInfoFormArray);
        }
        break;
      default:
        break;
    }
    return data.bindCompData;
  }
  /**
   * 去除首尾空格后判断是否为空
   * @param str
   * @returns 判断结果
   */
  public static checkRealEmpty(str: any) {
    const trimmedStr =
      typeof str === "string" && str ? str.replace(/(^\s*)|(\s*$)/g, "") : str;
    return trimmedStr === "" || trimmedStr === null || trimmedStr === undefined;
  }
  /**
   * 比较两个对象，找出共有属性中值不同的属性
   * @param obj1 默认数据模型
   * @param obj2 新配置数据
   * @param differentProps 改过后的不同属性列表
   */
  public static findDifferentPropertiesDeep(
    obj1: any,
    obj2: any,
    differentProps: any
  ) {
    for (const [key, value] of Object.entries(obj1)) {
      //console.log(`${key}:`, value, obj2[key]);
      const parseStr =
        typeof value === "string" ? value?.replace(/\s/g, "") : value;
      const parseStr2 =
        typeof obj2[key] === "string"
          ? obj2[key]?.replace(/\s/g, "")
          : obj2[key];
      if (
        ![
          "params",
          "items",
          "fields",
          "modules",
          "Fills",
          "Links",
          "Queries",
          "groups"
        ].includes(key) &&
        !(this.checkRealEmpty(value) && this.checkRealEmpty(obj2[key]))
      ) {
        if (
          typeof value === "boolean" &&
          !isNil(obj2[key]) &&
          value !== obj2?.[key]
        ) {
          // isChangeData = `${key}: ${value}`;
          differentProps.push(key);
        } else if (
          typeof value === "number" &&
          !isNil(obj2[key]) &&
          value !== Number(obj2?.[key])
        ) {
          differentProps.push(key);
        } else if (
          (typeof value === "string" &&
            typeof obj2[key] === "string" &&
            !isNil(value) &&
            !isNil(obj2[key]) &&
            parseStr !== parseStr2) ||
          (this.checkRealEmpty(value) && parseStr2 && value !== parseStr2) ||
          (this.checkRealEmpty(obj2[key]) && value && value !== parseStr2)
        ) {
          //console.log(`calc字符值不相等：${key}: ${value}`, obj2[key]);
          differentProps.push(key);
        } else if (
          Object.prototype.toString.call(value) === "[object Object]"
        ) {
          //console.log(`calc对象中包含对象：${key}:`, value);
          if (!isNil(obj2[key]))
            this.findDifferentPropertiesDeep(value, obj2[key], differentProps);
        } else if (
          Array.isArray(value) &&
          value.every(item => typeof item === "string")
        ) {
          const diffArr =
            value?.filter(data => !obj2[key]?.includes(data)) || [];
          const diffArr2 =
            obj2[key]?.filter(data => !value?.includes(data)) || [];
          const concatArr = [...diffArr, ...diffArr2];
          concatArr.forEach(e => differentProps.push(e));
          // console.log(
          //   `calc对象中包含数组：${key}`,
          //   value,
          //   obj2[key],
          //   concatArr,
          //   differentProps
          // );
        }
      }
    }
  }
  public static getDefaultDto(type: WithNil<ActivatedModuleType>) {
    let defaultDto = null;
    switch (type) {
      case "model":
        defaultDto = AccountDto.create();
        break;
      case "catalog":
        defaultDto = CatalogInfoDto.create();
        break;
      case "module":
        defaultDto = ModuleInfoDto.create();
        break;
      case "groups":
        defaultDto = GroupInfoDto.create();
        break;
      case "group":
        defaultDto = DictionariesInfoDto.create();
        break;
      case "field":
      case "dictionaries-field":
        defaultDto = FieldInfoDto.create();
        defaultDto.edit = FieldEditPropertiesDto.createOtherUnnecessary();
        break;
      case "field-editor":
        defaultDto = FillParamsDto.create();
        defaultDto.edit = FieldEditPropertiesDto.createOtherUnnecessary();
        break;
      case "fill":
        defaultDto = FillInfoDto.create();
        break;
      case "link":
        defaultDto = LinkInfoDto.create();
        break;
      case "query":
        defaultDto = QueryInfoDto.create();
        break;
      default:
        defaultDto = {};
        break;
    }
    return defaultDto;
  }
  public static controlInputItemStyle(
    type: WithNil<ActivatedModuleType>,
    item: BasicFormItemDto,
    info: BaseInfoDto,
    value: any,
    i18nDatas: any,
    key?: string
  ) {
    setTimeout(() => {
      const defaultDto = this.getDefaultDto(type);
      let differentProps: any[] = [];
      //console.log('calc---findDifferentPropertiesDeep', defaultDto, info);
      this.findDifferentPropertiesDeep(defaultDto, info, differentProps);
      console.log("calc不同属性", defaultDto, info, differentProps);
      if (differentProps.includes(item.name)) {
        item.different = true;
      } else if (
        differentProps.find(da => da === StringifyListMapDatas[item.name])
      ) {
        item.different = true;
      } else item.different = false;
      if (
        item.name === "caption" &&
        (info.name === info.caption || info.name === info.button?.caption)
      )
        item.different = false;
      let dto = document.getElementById(`common_${item.name}`);
      //console.log('calc查询对应节点', dto, item);
      if (item.type === "auto-complete") {
        if (!this.checkRealEmpty(value)) item.different = true;
        else item.different = false;
        if (key && !["Base", "ViewSQL", "Attributes"].includes(key)) {
          dto = document.getElementById(`common_${key}_${item.name}`);
          if (dto) {
            if (item.different) dto.style.fontWeight = "bolder";
            else dto.style.fontWeight = "normal";
          }
        } else {
          if (dto) {
            if (item.different) {
              dto.style.fontWeight = "bolder";
            } else {
              dto.style.fontWeight = "normal";
            }
          }
        }
      } else {
        if (dto) {
          if (item.name.startsWith("$")) {
            //console.log('calc多语言数据', value);
            if (value) item.different = true;
          } else if (item.type === "select") {
            const selectEle = document.getElementsByClassName(
              "ant-select-selection-item"
            );
            // console.log('calc下拉框样式', selectEle, value, i18nDatas[value]);
            Array.prototype.forEach.call(selectEle, e => {
              if (e.innerText === value || e.innerText === i18nDatas[value]) {
                if (item.different) {
                  e.style.fontWeight = "bolder";
                } else {
                  e.style.fontWeight = "normal";
                }
                //console.log('calc-子选项', e);
              }
            });
          } else if (item.type === "checkbox") {
            const boolEle =
              document.getElementsByClassName("ant-checkbox-inner");
            //console.log('calc-checkbox框样式', boolEle, dto);
            Array.prototype.forEach.call(boolEle, d => {
              if (d.previousElementSibling === dto) {
                if (item.different) {
                  d.style.borderColor = "#000000";
                } else {
                  d.style.borderColor = "#d9d9d9";
                }
              }
            });
          } else if (item.type === "checkbox-group") {
            let dto = document.getElementById(`common_${item.name}`);
            //console.log('calc-checkbox-group框样式', dto, info, value, item);
            Array.prototype.forEach.call(dto?.children, item => {
              // 表示该项被勾选为true
              if (differentProps.includes(item?.control?.value)) {
                item.style.fontWeight = "bolder";
              } else {
                item.style.fontWeight = "normal";
              }
            });
          }
          if (item.different) {
            dto.style.fontWeight = "bolder";
          } else {
            dto.style.fontWeight = "normal";
          }
        }
      }
    }, 100);
  }
  public static findDuplicates(arr: string[]) {
    let countMap = arr.reduce((map, item) => {
      map.set(item, (map.get(item) || 0) + 1);
      return map;
    }, new Map());

    return Array.from(countMap.entries())
      .filter(([item, count]) => count > 1)
      .map(([item]) => item); // 只取重复的项
  }
  // 根据不同类型的formArray计算与默认值不同的属性加粗显示
  public static calcFormArrayPropsClass(
    type: WithNil<ActivatedModuleType>,
    info: BaseInfoDto,
    formArray: Record<string, BasicFormItemDto[][]>,
    i18nDatas: any
  ) {
    let defaultDto = null;
    let differentProps: any[] = [];
    const selectEle = document.getElementsByClassName(
      "ant-select-selection-item"
    );
    const boolEle = document.getElementsByClassName("ant-checkbox-inner");
    defaultDto = this.getDefaultDto(type);
    console.log("calcFormArrayPropsClass", type, defaultDto, info);
    this.findDifferentPropertiesDeep(defaultDto, info, differentProps);
    const sameProps = this.findDuplicates(differentProps) || [];
    //console.log('calc不同属性', differentProps, sameProps);
    Object.entries(formArray).forEach(([key, value]) => {
      value.forEach(e => {
        e.forEach(ele => {
          // console.log('calc----', ele);
          let data: any = null;
          if (["Base", "ViewSQL", "Attributes"].includes(key)) {
            data = info[ele.name];
          } else {
            data = info?.[ClassificationMapDatas[key]]?.[ele.name];
          }
          if (
            [
              "name",
              "table_name",
              "field_name",
              "editor",
              "encryption"
            ].includes(ele.name)
          ) {
            ele.different = true;
          } else if (ele.name.startsWith("$")) {
            data = info?.languages?.[ele.name] || info?.button?.[ele.name];
            //console.log('calc多语言数据', data);
            if (data) ele.different = true;
          } else if (ele.type === "auto-complete") {
            //console.log('calc发现auto-complete', ele, data);
            if (!this.checkRealEmpty(data)) ele.different = true;
            else ele.different = false;
          } else {
            if (differentProps.find(item => item === ele.name)) {
              ele.different = true;
            } else if (
              differentProps.find(
                item => item === StringifyListMapDatas[ele.name]
              )
            ) {
              ele.different = true;
            } else {
              ele.different = false;
            }
            if (
              ele.name === "caption" &&
              (info.name === info.caption || info.name === info.button?.caption)
            )
              ele.different = false;
          }
          setTimeout(() => {
            let dto = document.getElementById(`common_${ele.name}`);
            // console.log('calc查询对应节点', dto, ele);
            if (dto) {
              if (ele.different) dto.style.fontWeight = "bolder";
              else dto.style.fontWeight = "normal";
            }
            if (
              !["Base", "ViewSQL", "Attributes"].includes(key) &&
              ele.type === "auto-complete"
            ) {
              dto = document.getElementById(
                `common_${ClassificationMapDatas[key]}_${ele.name}`
              );
              if (dto) {
                if (ele.different) dto.style.fontWeight = "bolder";
                else dto.style.fontWeight = "normal";
              }
            }
            if (ele.type === "select") {
              // console.log('calc下拉框样式', i18nDatas, data);
              Array.prototype.forEach.call(selectEle, item => {
                if (
                  item.innerText === data ||
                  item.innerText === i18nDatas[data]
                ) {
                  if (ele.different) {
                    item.style.fontWeight = "bolder";
                  } else {
                    item.style.fontWeight = "normal";
                  }
                }
              });
            } else if (ele.type === "checkbox") {
              // console.log('calc-checkbox框样式', boolEle, dto, ele);
              Array.prototype.forEach.call(boolEle, item => {
                if (item.previousElementSibling === dto) {
                  if (ele.different) {
                    item.style.borderColor = "#000000";
                  } else {
                    item.style.borderColor = "#d9d9d9";
                  }
                }
              });
            } else if (ele.type === "checkbox-group") {
              // console.log('calc-checkbox-group框样式', dto, info, data, ele);
              if (dto)
                Array.prototype.forEach.call(dto.children, item => {
                  // 表示该项被勾选为true
                  //console.log('calc-子选项', item);
                  if (differentProps.includes(item?.control?.value)) {
                    item.style.fontWeight = "bolder";
                  } else {
                    item.style.fontWeight = "normal";
                  }
                });
            }
          }, 100);
          ele = toRaw(ele);
        });
      });
    });
    //console.log('calc不同属性后的formArray', formArray);
  }
}
