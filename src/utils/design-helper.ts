import {
  AccountDto,
  AppEditFieldDesignDto,
  AppEditGroupDesignDto,
  AppViewFieldDesignDto,
  AppViewModuleDesignDto,
  BaseInfoDto,
  CatalogModuleInfoDto,
  FieldInfoDto,
  ModuleInfoDto,
  TreeNodeDto
} from "@/model/account-model";
import {
  AppDesignPageType,
  AppDesignTemplateType,
  BaseWidgetDto,
  ComponentFieldSettingDto,
  ComponentResourceType,
  ComponentSchemaDto,
  DesignerComponentType
} from "@/model/design-model";
import { AccountHelper } from "./account-helper";
import { omit, pick } from "lodash-es";
import { klona } from "klona";
// import {
//   AppDesignTemplateDatas,
//   COMPONENT_FIELD_SETTING_MAPPED,
//   COMPONENT_NAME_MAPPED,
//   FieldTypeMapping,
//   InputTypeMapping
// } from '@/model/const/app_design';
import { uuid } from "./uuid";
import { WithNil } from "@/model/basic-model";
import { VNode, VNodeArrayChildren, createApp, h, toRaw } from "vue";
// import BasicDiv from "@/components/basic/container/BasicDiv.vue";
import { router } from "@/router";
// import { ANTD_COMPONENT_POOL_DATASET } from "@/model/const/component-pool.data";
import { useAccountListStoreWithOut } from "@/store/modules/account";

export class DesignHelper {
  /**
   * 映射对象
   * @param source 源对象
   * @param dest 目标对象
   * @param isNullEnable 当源对象的值为null，是否需要覆盖目标对象，默认为`true`,
   * @param isForce 当目标对象没有对应属性时，是否强制赋值，默认为`true`
   * @param skipNotNullField: 当目标对象对应属性有值时，是否跳过该属性赋值,默认为`false`
   *
   * @description 默认为true,映射目标对象不存在的属性,是否强制赋值，请将`isForce`赋值为`true`
   */
  public static MapT<T1 extends object, T2 extends object>(
    source: T1,
    dest: T2,
    isNullEnable = true,
    isForce = true,
    skipNotNullField = false
  ): void {
    const keys = Object.keys(source);
    for (const key of keys) {
      if (isForce || Object.hasOwnProperty.call(dest, key)) {
        if (
          !isNullEnable &&
          (source[key as keyof typeof source] === null ||
            source[key as keyof typeof source] === void 0)
        ) {
          continue;
        }
        if (skipNotNullField && (dest as any)[key] != null) {
          continue;
        } else {
          (dest as any)[key] = source[key as keyof typeof source];
        }
      }
    }
  }
  /**
   * 初始化模块信息中新增的APP属性配置
   * @param info 模块信息数据
   */
  public static initModuleNewProps(info: ModuleInfoDto) {
    if (!info) return;
    if (!info?.app_view) {
      info.app_view = AppViewModuleDesignDto.create();
      if (info.title_field) {
        info.app_view.title_field = info.title_field;
      }
    }
    info.groups.forEach(g => {
      if (!g.app_edit) {
        g.app_edit = AppEditGroupDesignDto.create();
        this.MapT(g.edit, g.app_edit, true, false);
      }
      g.fields.forEach(f => {
        if (!f.app_view) {
          f.app_view = AppViewFieldDesignDto.create();
          console.log("view属性赋值", f);
          this.MapT(f.view, f.app_view, true, false);
        }
        if (!f.app_edit) {
          f.app_edit = AppEditFieldDesignDto.create();
          this.MapT(f.edit, f.app_edit, true, false);
        }
      });
    });
  }
  public static transferTreeNode(
    data: ComponentSchemaDto,
    target: TreeNodeDto
  ) {
    data.children.forEach(e => {
      const dto = TreeNodeDto.create(e.key, e.displayName, toRaw(e));
      target.children.push(dto);
      if (e.children.length) {
        this.transferTreeNode(e, dto);
      }
    });
    return target;
  }
  /**
   * 转换图层树结构
   * @param type 类型
   * @param sourceData 模块数据
   * @returns 树数据
   */
  public static transferLayerTree(
    type: AppDesignPageType,
    jsonData: WithNil<ComponentSchemaDto>
  ): TreeNodeDto[] {
    if (!jsonData || !jsonData.pageKey) return [];
    const rootNode = TreeNodeDto.create(
      jsonData.pageKey,
      jsonData.displayName,
      jsonData
    );
    const target = this.transferTreeNode(jsonData, rootNode);
    console.log("树结构二次转换", target);
    return [target];
    // if (type === 'view') {
    //   const showList: FieldInfoDto[] = [];
    //   sourceData.groups
    //     .filter(g => !g.is_table)
    //     .forEach((e, gi) => {
    //       e.fields.forEach((f: FieldInfoDto, fi: number) => {
    //         const judgeResult =
    //           (typeof f.app_view.show_in_grid === 'boolean' &&
    //             f.app_view.show_in_grid) ||
    //           (typeof f.app_view.show_in_grid === 'string' &&
    //             f.app_view.show_in_grid.includes('sgSearch'));
    //         const judgeViewResult =
    //           (typeof f.view.show_in_grid === 'boolean' &&
    //             f.view.show_in_grid) ||
    //           (typeof f.view.show_in_grid === 'string' &&
    //             f.view.show_in_grid.includes('sgSearch'));
    //         if (
    //           (f.app_view && judgeResult) ||
    //           (!f.app_view && judgeViewResult)
    //         ) {
    //           f.groupIndex = gi;
    //           f.fieldIndex = fi;
    //           showList.push(f);
    //         }
    //       });
    //     });
    //   console.log('view过滤默认显示的字段', showList);
    //   const dto = [
    //     TreeNodeDto.create(
    //       sourceData.rid,
    //       `${sourceData.name}移动列表`,
    //       omit(sourceData, ['groups', 'Fills', 'Links', 'Queries']),
    //       'module'
    //     )
    //   ];
    //   const child = TreeNodeDto.create('wrap-style-1', `信息卡片控件样式1`);
    //   child.children = showList.map(e => {
    //     const data = AccountHelper.transferTreeNode(e);
    //     data.type = 'field';
    //     return data;
    //   });
    //   dto[0].children = [child];
    //   return dto;
    // } else {
    //   return [];
    // }
  }
  /**
   * 根据模板创建模块json
   * @param type 模板类型
   * @param projectInfo 账套数据
   * @param curModule 当前模块
   * @returns 对应json
   */
  // public static createModuleTemplate(
  //   type: AppDesignTemplateType,
  //   projectInfo: AccountDto,
  //   curModule: CatalogModuleInfoDto
  // ) {
  //   if (!curModule || !curModule.module) return;
  //   const rootNode: ComponentSchemaDto = klona(AppDesignTemplateDatas[type]);
  //   rootNode.key = type;
  //   rootNode.name = curModule.module.name;
  //   switch (type) {
  //     case 'SimpleQueryTemplate':
  //       rootNode.pageKey = `${curModule.module.name}_view`;
  //       rootNode.displayName = `${curModule.module.name}查询页面`;
  //       const sumFields: ComponentSchemaDto[] = [];
  //       const fourFields: FieldInfoDto[] = [];
  //       curModule.module.groups.forEach(g => {
  //         g.fields.forEach(f => {
  //           if (
  //             !g.is_table &&
  //             typeof f.view.show_in_grid === 'string' &&
  //             f.view.show_in_grid?.includes('sgSearch') &&
  //             fourFields.length < 4
  //           ) {
  //             f.g_name = g.name;
  //             fourFields.push(f);
  //           }
  //           if (!g.is_table && f.view.summary === 'skSum') {
  //             // 父级key
  //             const nodeData = this.createCompSchema(
  //               '8b5768e4-2b59-66',
  //               'general',
  //               DesignerComponentType.Field
  //             );
  //             nodeData.name = 'count-text';
  //             nodeData.displayName = f.name;
  //             nodeData.componentProps = {
  //               visible: true,
  //               mappedSource: 'Module',
  //               mappedObject: g.is_table
  //                 ? `${curModule.module?.name}.${g.name}.${f.name}`
  //                 : `${curModule.module?.name}.${f.name}`,
  //               mainField: `${curModule.module?.name}.${g.name}.${f.name}`,
  //               defaultData: sumFields.length
  //                 ? `，#{${f.name}}：` + `\${${f.data.field_name}}`
  //                 : `#{${f.name}}：` + `\${${f.data.field_name}}`,
  //               fieldName: f.data.field_name,
  //               type: 'entity',
  //               dataSource: 'footerData'
  //             };
  //             sumFields.push(nodeData);
  //           }
  //         });
  //       });
  //       console.log('合计字段', sumFields, fourFields);
  //       rootNode.children.forEach(e => {
  //         e.parent = rootNode.key;
  //         if (e.key === '8b5768e4-3b59-44') {
  //           e.children[1].componentProps!.visible =
  //             curModule.module?.advanced.thumbnails_class_name !== 'None';
  //         }
  //         if (e.key === '8b5768e4-2b59-66' && e.componentEvents) {
  //           e.componentEvents.heightChange.params = sumFields;
  //         }
  //       });
  //       const cardHeadList = this.findTargetSchemaData(
  //         '8b5768e4-2b59-45',
  //         rootNode.children
  //       );
  //       const cardInfoList = this.findTargetSchemaData(
  //         '8b5768e4-2b59-50',
  //         rootNode.children
  //       );
  //       if (cardHeadList && cardInfoList) {
  //         const titleFieldData = AccountHelper.findNodeDataByPointLevel(
  //           `${curModule.module.name}.${curModule.module.title_field}`,
  //           projectInfo
  //         );
  //         cardHeadList.children[1].name = titleFieldData?.name || 'title_field';
  //         cardHeadList.children[1].displayName = curModule.module.title_field;
  //         cardHeadList.children[1].componentProps = {
  //           visible: true,
  //           mappedSource: 'Module',
  //           mappedObject: `${curModule.module?.name}.${titleFieldData?.name}`,
  //           defaultData: `\${${titleFieldData?.data.field_name}}`,
  //           fieldName: titleFieldData?.data.field_name,
  //           type: 'entity',
  //           dataSource: 'tableData'
  //         };
  //         if (fourFields?.length) {
  //           const childList: ComponentSchemaDto[] = [];
  //           fourFields.forEach((e, i) => {
  //             const node = this.createCompSchema(
  //               cardInfoList.key,
  //               'general',
  //               DesignerComponentType.Field
  //             );
  //             node.name = e?.data?.field_name;
  //             node.displayName = e.name;
  //             node.componentProps = {
  //               visible: true,
  //               mappedSource: 'Module',
  //               mappedObject: `${curModule.module?.name}.${e.name}`,
  //               mainField: `${curModule.module?.name}.${e.g_name}.${e.name}`,
  //               defaultData: `#{${e.name}}：` + `\${${e.data.field_name}}`,
  //               fieldName: e.data.field_name,
  //               type: 'entity',
  //               dataSource: 'tableData'
  //             };
  //             node.componentStyles = {
  //               display: 'block'
  //             };
  //             childList.push(node);
  //           });
  //           cardInfoList.children = childList;
  //         }
  //         const updateNodes = [cardHeadList, cardInfoList];
  //         this.updateJsonSchemaData(
  //           updateNodes,
  //           rootNode.children,
  //           (item: ComponentSchemaDto) =>
  //             updateNodes.find(e => e.key === item.key)
  //         );
  //       }
  //       const dropdownData = this.findTargetSchemaData(
  //         '8b5768e4-2b59-49',
  //         rootNode.children
  //       );
  //       if (dropdownData) {
  //         dropdownData.componentProps = {
  //           visible: true,
  //           menuData: [
  //             {
  //               key: 'open',
  //               label: '打开',
  //               visible: true
  //             },
  //             {
  //               key: 'link',
  //               label: '链接',
  //               children: curModule.module.Links.map(
  //                 l => new BaseWidgetDto(l.name, l.name)
  //               ),
  //               visible: true
  //             },
  //             {
  //               key: 'query',
  //               label: '查询',
  //               children: curModule.module.Queries.map(
  //                 l => new BaseWidgetDto(l.name, l.name)
  //               ),
  //               visible: true
  //             },
  //             {
  //               key: 'extend',
  //               label: '扩展',
  //               children: [],
  //               visible: true
  //             },
  //             {
  //               key: 'more',
  //               label: '更多',
  //               children: [],
  //               visible: true
  //             }
  //           ]
  //         };
  //         const updateNodes = [dropdownData];
  //         this.updateJsonSchemaData(
  //           updateNodes,
  //           rootNode.children,
  //           (item: ComponentSchemaDto) =>
  //             updateNodes.find(e => e.key === item.key)
  //         );
  //       }
  //       break;
  //     case 'StandardEditTemplate':
  //       rootNode.pageKey = `${curModule.module.name}_edit`;
  //       rootNode.displayName = `${curModule.module.name}编辑页面`;
  //       if (rootNode.children[1].componentType === 'tabs') {
  //         rootNode.children[1].children = curModule.module.groups
  //           .filter(e => !e.is_table && e.edit.visible)
  //           .map(e => {
  //             const node = this.createCompSchema(
  //               rootNode.children[1].key,
  //               'void',
  //               DesignerComponentType.ChildTab
  //             );
  //             node.displayName = e.name;
  //             node.componentProps = {
  //               key: e.name,
  //               title: e.caption,
  //               visible: true
  //             };
  //             const formNode = this.createCompSchema(
  //               node.key,
  //               'container',
  //               DesignerComponentType.Form
  //             );
  //             formNode.componentProps!.labelAlign = 'left';
  //             formNode.componentStyles = {
  //               height: '300px',
  //               overflow: 'auto'
  //             };
  //             const formItems = e.fields
  //               .filter(f => f.edit.visible)
  //               .map(f => {
  //                 const formItemNode = this.createCompSchema(
  //                   node.key,
  //                   'container',
  //                   DesignerComponentType.FormItem
  //                 );
  //                 formItemNode.componentProps!.name = f.data.field_name;
  //                 formItemNode.componentProps!.label = f.name;
  //                 formItemNode.componentProps!.colon = false;
  //                 formItemNode.componentProps!.required =
  //                   f.data.attributes.includes('faNotNull');
  //                 const inputNode = this.createCompSchema(
  //                   formItemNode.key,
  //                   'input',
  //                   InputTypeMapping[f.data.data_type]
  //                 );
  //                 inputNode.name = f.data.field_name;
  //                 inputNode.displayName = f.name;
  //                 formItemNode.children.push(inputNode);
  //                 return formItemNode;
  //               });
  //             formNode.children = [...formItems];
  //             node.children.push(formNode);
  //             return node;
  //           });
  //         console.log('编辑页面模板配置', rootNode.children[1]);
  //       }
  //       if (rootNode.children[2].children[0].componentType === 'tabs') {
  //         const childTabs = curModule.module.groups
  //           .filter(e => e.is_table && e.edit.visible)
  //           .map((e, i) => {
  //             const node = this.createCompSchema(
  //               rootNode.children[2].children[0].key,
  //               'void',
  //               DesignerComponentType.ChildTab
  //             );
  //             node.displayName = e.name;
  //             node.componentProps = {
  //               key: e.name,
  //               title: e.caption,
  //               visible: true
  //             };
  //             const visibleFields = e.fields.filter(f => f.edit.visible);
  //             const tableNode = this.createCompSchema(
  //               node.key,
  //               'display',
  //               DesignerComponentType.Table
  //             );
  //             tableNode.componentStyles = {
  //               height: '75%',
  //               overflow: 'auto'
  //             };
  //             const columns = visibleFields.map(v => {
  //               const tableItemNode = this.createCompSchema(
  //                 tableNode.key,
  //                 'display',
  //                 DesignerComponentType.TableItem
  //               );
  //               tableItemNode.name = v.name;
  //               tableItemNode.displayName = v.caption;
  //               tableItemNode.componentProps!.dataIndex = v.name;
  //               tableItemNode.componentProps!.title = v.caption;
  //               tableItemNode.componentProps!.type =
  //                 FieldTypeMapping[v.data.data_type];
  //               return tableItemNode;
  //             });
  //             tableNode.children = columns;
  //             node.children.push(tableNode);
  //             return node;
  //           });
  //         rootNode.children[2].children[0].children.unshift(...childTabs);
  //       }
  //       break;
  //     default:
  //       rootNode.children.forEach(e => {
  //         e.parent = rootNode.key;
  //       });
  //       break;
  //   }
  //   console.log('终极json数据', rootNode);
  //   return rootNode;
  // }
  /**
   * 创建某个类型的组件节点
   * @param parent 父节点
   * @param type 组件所属类别
   * @param componentType 组件类型
   * @returns 对应组件节点
   */
  // public static createCompSchema(
  //   parentKey: string,
  //   type: ComponentResourceType,
  //   componentType: DesignerComponentType
  // ) {
  //   let nodeData: ComponentSchemaDto = {
  //     key: uuid(16),
  //     select: false,
  //     type: type,
  //     componentType: componentType,
  //     name: componentType,
  //     displayName: COMPONENT_NAME_MAPPED[componentType],
  //     parent: parentKey,
  //     // icon: tempCompResourceDto.icon,
  //     componentProps: this.getComponentProps(componentType, {}),
  //     componentStyles: {},
  //     componentEvents: {},
  //     children: []
  //   };
  //   return nodeData;
  // }
  /**
   * 根据组件名称获取默认组件配置
   * @param componentName 组件名称
   */
  // public static getComponentProps(
  //   componentName: DesignerComponentType,
  //   compConfig: Record<string, any>
  // ) {
  //   if (!componentName?.trim()) {
  //     return {};
  //   }
  //   const temp: Record<string, any> = {};
  //   const configDatas: ComponentFieldSettingDto[] =
  //     COMPONENT_FIELD_SETTING_MAPPED[componentName];
  //   configDatas?.forEach(ele => {
  //     // 有值时才进行赋值
  //     if (ele?.defaultValue !== null || compConfig?.[ele.name] !== null) {
  //       temp[ele.name] = compConfig?.[ele.name] || ele.defaultValue;
  //     } else {
  //       temp[ele.name] = null;
  //     }
  //   });
  //   return temp;
  // }
  public static createNodeTree(
    jsonData: ComponentSchemaDto,
    targetNode: VNode
  ) {
    const store = useAccountListStoreWithOut();
    jsonData.children.forEach((e, i) => {
      // let childNode = null;
      const targetComp = ANTD_COMPONENT_POOL_DATASET.find(
        c => c.type === e.type
      )?.children.find(c => c.name === e.componentType) || {
        component: BasicDiv
      };
      if (targetComp) {
        const childProps = {
          id: e.key,
          ...e.componentProps,
          compStyle: toRaw(e.componentStyles),
          compData: e,
          class: "design-comp",
          onClick: (event: any) => {
            console.log("组件点击事件触发", event);
            event.preventDefault();
            event.stopImmediatePropagation();
            if (e.key !== store.selectAppDesignComp?.key) {
              store.onSelectDesignComp(e);
            }
          }
        };
        const childNode = h(targetComp.component, childProps, []);
        if (e.children.length && childNode) {
          this.createNodeTree(e, childNode);
        }
        (targetNode.children as VNodeArrayChildren)?.push(childNode);
      } else {
        console.warn(`不存在对应类型的组件实例！${e.componentType}`);
      }
    });
  }
  public static createInstance(jsonData: ComponentSchemaDto, style: Object) {
    // const node = document.getElementById(jsonData.name);
    // const instance = createApp({
    //   render() {
    //     const root = h('div', { height: '100%' }, []);
    //     const nodeInstanceMap = new Map();
    //     DesignHelper.createNodeTree(jsonData, nodeInstanceMap, null);
    //     for (const [key, value] of nodeInstanceMap) {
    //       console.log(`${key} = ${value}`);
    //       if (key.split('.').length === 1) {
    //         (root.children as VNodeArrayChildren)?.push(value);
    //       } else if (key.split('.').length === 2) {
    //         const keys = key.split('.');
    //         (
    //           ((root.children as VNodeArrayChildren)[Number(keys[0])] as VNode)
    //             ?.children as VNodeArrayChildren
    //         ).push(value);
    //       } else if (key.split('.').length === 3) {
    //         const keys = key.split('.');
    //         const childs = (
    //           (root.children as VNodeArrayChildren)[Number(keys[0])] as VNode
    //         )?.children as VNodeArrayChildren;
    //         (
    //           (childs[Number(keys[1])] as VNode)?.children as VNodeArrayChildren
    //         ).push(value);
    //       } else if (key.split('.').length === 4) {
    //         const keys = key.split('.');
    //         const childs = (
    //           (root.children as VNodeArrayChildren)[Number(keys[0])] as VNode
    //         )?.children as VNodeArrayChildren;
    //         (
    //           (
    //             (
    //               (childs[Number(keys[1])] as VNode)
    //                 ?.children as VNodeArrayChildren
    //             )[Number(keys[2])] as VNode
    //           )?.children as VNodeArrayChildren
    //         ).push(value);
    //       }
    //     }
    //     console.log('树map', nodeInstanceMap, root);

    //     return root;
    //   }
    // });
    // instance.use(router);
    // const mountNode = document.createElement('div');
    // node?.appendChild(mountNode);
    // instance.mount(mountNode);
    // console.log('创建组件实例', instance);
    // return mountNode;
    const root = h("div", { id: jsonData.name, style: style }, []);
    DesignHelper.createNodeTree(jsonData, root);
    // console.log('树map', root);

    return root;
  }
  /**
   * 更新设计稿json数据
   * @param nodes 更新组件节点，可批量修改
   * @param jsonData 要更新的json数据
   * @param predicate 满足何种条件后更新
   */
  public static updateJsonSchemaData(
    nodes: ComponentSchemaDto[],
    list: ComponentSchemaDto[],
    predicate: Fn
  ) {
    for (let i = 0; i < list.length; i++) {
      const findNode = predicate(list[i]);
      if (findNode) {
        console.log("满足条件更新节点：", findNode);
        list[i] = findNode;
      }
      if (list[i].children && list[i].children?.length) {
        // 如果子数组中找到
        this.updateJsonSchemaData(
          nodes,
          list[i].children as ComponentSchemaDto[],
          predicate
        );
      }
    }
  }
  /**
   * 查找目标组件节点元素
   * @param key
   * @param list 整份json数据
   * @returns 目标元素
   */
  public static findTargetSchemaData(
    key: WithNil<string>,
    list: ComponentSchemaDto[]
  ): WithNil<ComponentSchemaDto> {
    for (let i = 0; i < list.length; i++) {
      if (list[i].key === key) {
        return list[i];
      }
      if (list[i].children && list[i].children?.length) {
        // 如果子数组中找到
        const found: any = this.findTargetSchemaData(key, list[i].children);
        if (found) return found;
      }
    }
    return null; // 未找到数据，返回null
  }
  /**
   * 下载导出JSON数据
   * @param content 数据源,如JSON数据
   * @param filename 文件名称,如：hello.json,hello.txt
   * @param type 文件类型(MIME 类型)
   */
  public static downloadByContent(
    content: any,
    filename: string,
    type: "text/plain" | "application/json" | string
  ) {
    const aTag = document.createElement("a");
    aTag.download = filename;
    const blob = new Blob([content], { type });
    const blobUrl = URL.createObjectURL(blob);
    aTag.href = blobUrl;
    aTag.click();
    URL.revokeObjectURL(blobUrl);
  }
  /**
   * JSON Schema导出处理方法，需要忽略`select/check/expand`等属性
   * @param data json schema数据
   * @param space json格式化的缩进量,如`2`
   * @returns 转换后的json
   */
  public static jsonSchemaDataStringifyHandler(
    data: ComponentSchemaDto,
    space = 2
  ): string {
    return JSON.stringify(
      data,
      function replacer(key, value) {
        return ["select", "expand", "check"].indexOf(key) !== -1
          ? void 0
          : value;
      },
      space
    );
  }
}
