/** 兼容`null`和`undefined`的泛型类型 */
export type WithNil<T> = T | null | undefined;
export const DEFAULT_CACHE_TIME = 60 * 60 * 24 * 7;
/** 选择项模型 */
export class SelectableDto {
  public check? = false;
  public select? = false;
  public expand?: boolean;
  public indeterminate?: boolean;
  /** 推荐使用`disabled` */
  public disable?: WithNil<string | boolean>;
  public disabled?: boolean;
  [prop: string]: any;
}
export class SelectItemDto extends SelectableDto {
  constructor(
    /** 文本 */
    public Text: string,
    /** 值 */
    public Value: WithNil<string> | number | boolean,
    public IsEnable?: boolean,
    /** 源数据 */
    public customData?: any
  ) {
    super();
  }
}
