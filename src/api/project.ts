import request from '@/utils/http/axios';

const base = '/v1/Project/';

/**
 * 获取账套基础信息
 */
export function GetProjectInfo() {
  return request({
    url: base + 'GetProjectInfo',
    method: 'post'
  });
}

/**
 * 设置上传路径
 */
export function SetBaseUrl(data: any) {
  return request({
    url: base + 'SetBaseUrl',
    method: 'post',
    data
  });
}

/**
 * 合并账套
 * @param {*} data
 */
export function MergeProject(data: any) {
  return request({
    url: base + 'MergeProject',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}

/**
 * 下载账套
 * @param {*} data
 */
export function DownloadProject(data: any) {
  return request({
    url: base + 'DownloadProject',
    method: 'post',
    responseType: 'blob',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/zip'
    },
    data
  });
}

/**
 * 获取依存账套
 * @param {*} data
 */
export function GetMergeProject(data: any) {
  return request({
    url: base + 'GetMergeProject',
    method: 'post',
    headers: {
      'Content-Type': 'application/json'
    },
    data
  });
}

/**
 * 检测依存账套
 * @param {*} data
 */
export function CheckMergeProject(data: any) {
  return request({
    url: base + 'CheckMergeProject',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}

/**
 * 更新依存账套
 * @param {*} data
 */
export function UpdateMergeProject(data: any) {
  return request({
    url: base + 'UpdateMergeProject',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}

/**
 * 上传新版账套zip获取基础信息
 */
export function UploadProjectInfo(data: any) {
  return request({
    url: base + 'UploadProjectInfo',
    method: 'post',
    headers: {
      'content-type': 'multipart/form-data'
    },
    data
  });
}
/**
 * 上传旧版账套xml获取基础信息
 */
export function UploadOldProjectInfo(data: any) {
  return request({
    url: base + 'UploadOldProjectInfo',
    method: 'post',
    headers: {
      'content-type': 'multipart/form-data'
    },
    data
  });
}

/**
 * 获取账套决策分析
 */
export function GetAnalysis(data: any) {
  return request({
    url: base + 'GetAnalysis',
    method: 'post',
    responseType: 'blob',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}
