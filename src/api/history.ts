import request from '@/utils/http/axios';

const base = '/v1/History/';

/**
 * 获取账套列表
 */
export function GetHistoryList() {
  return request({
    url: base + 'GetHistoryList',
    method: 'post'
  });
}

/**
 * 创建账套
 * @param {*} data
 */
export function CreateHistory(data: any) {
  return request({
    url: base + 'CreateHistory',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}

/**
 * 获取历史账套路径
 */
export function GetHistory() {
  return request({
    url: base + 'GetHistory',
    method: 'get',
    headers: {
      'content-type': 'application/json'
    }
  });
}

/**
 * 获取账套文件流
 * @param {*} data
 */
export function GetXmlFile(data: any) {
  return request({
    url: base + 'GetXmlFile',
    method: 'post',
    responseType: 'blob',
    headers: {
      'content-type': 'multipart/form-data'
    },
    data
  });
}
/**
 * 保存模块APP设计json
 * @param {*} data
 */
export function SaveJsonFile(data: any) {
  return request({
    url: base + 'SaveJsonFile',
    method: 'post',
    responseType: 'blob',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}

/**
 * 检查更新
 */
export function UpdateCheck(data: any) {
  return request({
    url: base + 'Check',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}
/**
 * 检查更新后，更新账套
 */
export function UpdateProject(data: any) {
  return request({
    url: base + 'UpdateProject',
    method: 'post',
    headers: {
      'content-type': 'application/json'
    },
    data
  });
}
