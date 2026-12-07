const hexList: string[] = [];
for (let i = 0; i <= 15; i++) {
  hexList[i] = i.toString(16);
}
/**
 * 自动生成guid
 * @param bit 要生成的guid位数,默认为`16`位
 * @description bit最大值为`32`
 */
export function uuid(bit = 32): string {
  if (bit > 32) {
    bit = 32;
  }
  let target = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  if (bit && bit > 0 && bit <= 16) {
    target = target.substring(0, bit);
    if (target.lastIndexOf('-') === target.length - 1) {
      target = target.slice(0, target.length - 1) + 'y';
    }
  }
  target = target.replace(/[xy]/g, c => {
    const rand = (Math.random() * 16) | 0;
    const v = c === 'x' ? rand : (rand & 0x3) | 0x8;
    return v.toString(16);
  });
  return target;
}

export function buildUUID(): string {
  let uuid = '';
  for (let i = 1; i <= 36; i++) {
    if (i === 9 || i === 14 || i === 19 || i === 24) {
      uuid += '-';
    } else if (i === 15) {
      uuid += 4;
    } else if (i === 20) {
      uuid += hexList[(Math.random() * 4) | 8];
    } else {
      uuid += hexList[(Math.random() * 16) | 0];
    }
  }
  return uuid.replace(/-/g, '');
}

let unique = 0;
export function buildShortUUID(prefix = ''): string {
  const time = Date.now();
  const random = Math.floor(Math.random() * 1000000000);
  unique++;
  return prefix + '_' + random + unique + String(time);
}
