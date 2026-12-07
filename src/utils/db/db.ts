import { toRaw } from 'vue';

const db =
  window.indexedDB; /** || window.webkitindexedDB || window.msIndexedDB || mozIndexedDB */
const table = 'user';
const dbName = 'sys';
let this_db: any = null;

export default db;

/**
 * @description 将数据存储到指定位置 | 路径不存在会自动初始化
 * @description 效果类似于取值 dbName.path = value
 * @param {Object} payload value {*} 需要存储的值
 */
export function dbSet(name: string, value: any) {
  return new Promise(resolve => {
    if (this_db !== null) {
      // 这里开启事务，传入的是一个数组，也就是说我们可以对多个对象存储进行操作
      const trans = this_db.transaction([name], 'readwrite');
      // 获取具体的对象存储
      const Person = trans.objectStore(name);
      const result = Person.put({
        id: 1,
        value: toRaw(value)
      });
      // 写入数据的事件监听
      result.onsuccess = () => {
        resolve(true);
      };
      result.onerror = () => {
        resolve(false);
      };
    } else resolve(false);
  });
}

/**
 * @description 获取数据
 * @description 效果类似于取值 dbName.path || defaultValue
 */
export function dbInit(t: 1 | 2, params: any, tableName = 'user') {
  return new Promise(resolve => {
    const request = db.open(dbName, 1);

    // 获取数据库连接失败
    request.onerror = () => {
      console.log('获取数据库连接失败');
      resolve(false);
    };

    // 获取数据库连接成功
    request.onsuccess = (event: any) => {
      this_db = event.target?.result;
      console.log(`dbInit-onsuccess:${tableName}`, t, params);
      if (t === 1)
        dbSet(tableName, params).then(res => {
          resolve(res);
        });
      if (t === 2)
        dbGet(tableName, params).then(res => {
          resolve(res);
        });
    };

    // 创建新的储存空间（当第一次创建数据库、或者数据库版本号变化时会触发）
    request.onupgradeneeded = (event: any) => {
      // 拿到数据库连接的结果对象
      this_db = event.target?.result;
      console.log('触发储存空间创建', this_db);
      // 判断当前数据库中表（对象仓库）是否存在（注意此处是数据库的表名，不是数据库名）
      if (!this_db.objectStoreNames.contains(table)) {
        // 创建对象仓库，并设置主键自增
        this_db.createObjectStore(table, {
          keyPath: 'id',
          autoIncrement: true
        });
      }
      resolve(true);
    };
  });
}

/**
 * @description 获取数据
 * @description 效果类似于取值 dbName.path || defaultValue
 */
export function dbGet(tableName: string, { defaultValue = {} }) {
  return new Promise(resolve => {
    if (this_db !== null) {
      // 这里开启事务，传入的是一个数组，也就是说我们可以对多个对象存储进行操作
      const trans = this_db.transaction([tableName], 'readonly');
      // 获取具体的对象存储
      const Person = trans.objectStore(tableName);
      const result = Person.get(1);
      // 写入数据的事件监听
      result.onsuccess = e => {
        if (e.target.result) resolve(e.target.result.value);
        else resolve(defaultValue);
      };
      result.onerror = () => {
        resolve(defaultValue);
      };
    } else resolve(defaultValue);
  });
}

/**
 * @description 删除存储数据库对象
 * @param {Object} payload user {Boolean} 是否区分用户
 */
export function dbDel() {
  if (this_db !== null) {
    // 这里开启事务，传入的是一个数组，也就是说我们可以对多个对象存储进行操作
    const trans = this_db.transaction([table], 'readwrite');
    // 获取具体的对象存储
    const Person = trans.objectStore(table);
    Person.delete(1);

    this_db.close();
  }
}
