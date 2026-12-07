import { message } from 'ant-design-vue';

export interface LoadingOptions {
  message?: string;
  target?: HTMLElement | null;
  positionType?: string;
}

export const LoadingService = {
  open(options?: LoadingOptions | string) {
    const tip =
      typeof options === 'string' ? options : options?.message || '正在加载，请稍候...';
    const hide = message.loading(tip, 0);
    return {
      close: hide,
      loadingInstance: {
        close: hide
      }
    };
  }
};
