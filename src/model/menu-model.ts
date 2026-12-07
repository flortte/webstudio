import { AccountActionType } from '#/menu';
import { CatalogInfoDto, ModuleInfoDto } from './account-model';
import { WithNil } from './basic-model';
import { MenuOpType } from './properties-model';

/** 主菜单节点模型 */
export class MenuNodeDto {
  constructor(
    // 菜单键值
    public key: string,
    // 菜单名称
    public label: string,
    // 是否禁用
    public disabled: boolean,
    // 子菜单列表
    public hasChildren?: boolean,
    // 菜单图标
    public itemIcon?: string,
    public children?: MenuNodeDto[],
    public fillColor?: string
  ) {}
}

/** 账套操作事件模型 */
export class AccountActionMenuDto {
  constructor(
    // 菜单类型（唯一键）
    public type: AccountActionType,
    // 菜单名称
    public title: string,
    // 是否下方有分割线
    public divided: boolean,
    // 是否禁用
    public disabled?: boolean
  ) {}
}

/** 右键菜单数据模型 */
export class ContextMenuDataDto {
  constructor(
    public type: 'dictionaries' | 'groups',
    public opType: WithNil<MenuOpType>,
    // 数据源，根据菜单类型区分
    public menuData: WithNil<CatalogInfoDto | ModuleInfoDto>,
    // 操作菜单类型
    public menuType:
      | 'catalog'
      | 'module'
      | 'group'
      | 'field'
      | 'link'
      | 'fill'
      | 'query',
    // 操作项位数
    public menuIndex: number,
    // 仅当操作菜单类型为模块时存在
    public parentMenuIndex?: number,
    public extraData?: any[]
  ) {}
  static create(): ContextMenuDataDto {
    return new ContextMenuDataDto('groups', null, null, 'catalog', -1);
  }
}
